// E-mails d'abonnement liés aux dates (ticket 059-h ; ADR 010, partie 6), lancés à chaque passage de la tâche
// planifiée, **après** les rappels WhatsApp et l'effacement des comptes. Quel e-mail, quand le réessayer :
// `getDueSubscriptionNotice` (`@rdv/domain`) ; réservation : `reserveSubscriptionNotice` (`@rdv/db`).
//
// Deux temps : une lecture de tous les comptes pour trouver ceux qui ont un e-mail dû, puis, compte par compte, l'état
// relu juste avant l'envoi. Un paiement noté entre les deux annule l'e-mail.
//
// Le passage suivant, donc les rappels suivants, attend la fin de celui-ci : une panne du service d'e-mail arrête
// cette partie au premier échec, et elle dure deux minutes au plus (plus l'envoi en cours).
//
// Journal : des nombres, des noms de réglages et des causes d'échec. L'adresse n'y est que masquée ; jamais un nom, un
// prix, une consigne ni un identifiant.
import {
  type DbClient,
  type SubscriptionNoticeRecipient,
  countSubscriptionNoticesSince,
  findSubscriptionNoticeRecipientForJob,
  getProfessionalSubscription,
  incrementRateLimitCounter,
  listSubscriptionFactsForJob,
  listSubscriptionNoticesForJob,
  markSubscriptionNotice,
  readRateLimitCounter,
  reserveSubscriptionNotice,
  toSubscriptionFacts,
} from "@rdv/db";
import {
  type CalendarDay,
  DATED_SUBSCRIPTION_NOTICE_KINDS,
  type DueSubscriptionNotice,
  MAX_SUBSCRIPTION_NOTICES_PER_DAY,
  type OpenSubscriptionSettings,
  SUBSCRIPTION_TERMS_PATHS,
  type SubscriptionStatus,
  getDueSubscriptionNotice,
  getSubscriptionDayStart,
  getSubscriptionStatus,
  isSubscriptionNoticeTime,
} from "@rdv/domain";
import {
  type SubscriptionEmailDate,
  type SubscriptionEmailText,
  buildSubscriptionGraceEmail,
  buildSubscriptionOpenedEmail,
  buildSubscriptionReminderEmail,
  buildSubscriptionSuspendedEmail,
  formatDirhams,
} from "@rdv/i18n";
import {
  type EmailSender,
  type SubscriptionEmailFailure,
  isUndeliverableEmailAddress,
  sendSubscriptionEmail,
} from "@rdv/integrations";
import { describeError } from "./send-due-reminders";
import { readSubscriptionConfig } from "./subscription-config";
import { createSubscriptionEmailConfig } from "./subscription-email-config";

/** Durée au bout de laquelle plus aucun envoi ne commence : un passage part toutes les 5 minutes. */
export const MAX_SUBSCRIPTION_NOTICES_DURATION_MS = 2 * 60_000;

const DAY_MS = 24 * 60 * 60_000;

/** Échecs d'affilée qui arrêtent le passage, quelle que soit leur cause : le défaut n'est plus propre à une adresse. */
const MAX_CONSECUTIVE_FAILURES = 3;

/** Échecs qui toucheraient aussi l'e-mail suivant : le passage s'arrête sans entamer ses essais. */
const SERVICE_FAILURES: readonly SubscriptionEmailFailure[] = ["UNAVAILABLE", "QUOTA", "SANDBOX_RECIPIENT"];

/**
 * Quota du service d'e-mail épuisé, retenu jusqu'à la fin de la journée dans la table des compteurs : sans cela, chaque
 * passage de la journée userait un essai de plus. La purge quotidienne efface la ligne.
 */
const QUOTA_COUNTER_KEY = "subscription-email-quota";

export interface SendSubscriptionNoticesDeps {
  db: DbClient;
  /** Horloge (simulée dans les tests) ; relue avant chaque envoi. */
  clock: () => Date;
  log: (line: string) => void;
  /** Réglages de la tâche (par défaut : les variables d'environnement). */
  environment?: Readonly<Record<string, string | undefined>>;
  /** Service d'e-mail des tests ; sinon celui des réglages. */
  sender?: EmailSender;
  maxPerDay?: number;
}

export interface SendSubscriptionNoticesResult {
  sent: number;
  failed: number;
  /** Adresse pas encore prouvée : rien de réservé, aucun essai compté. */
  withoutProvenAddress: number;
  /** Plus rien à envoyer au moment de relire l'état : paiement noté, compte supprimé, autre passage. */
  noLongerDue: number;
  /** Dus, mais laissés à un passage suivant (plafond, quota, panne, durée). */
  postponed: number;
}

/** `null` quand cette partie n'a pas lieu d'être : avant 9 h, ou abonnement pas ouvert. Lève si un e-mail a échoué. */
export async function sendSubscriptionNotices(
  deps: SendSubscriptionNoticesDeps,
): Promise<SendSubscriptionNoticesResult | null> {
  const { db, clock, log, environment = process.env, maxPerDay = MAX_SUBSCRIPTION_NOTICES_PER_DAY } = deps;
  const startedAt = clock();
  if (!isSubscriptionNoticeTime(startedAt)) return null;
  const settings = readSubscriptionConfig(environment, startedAt, log);
  if (!settings.isOpen) return null;

  let config;
  try {
    config = createSubscriptionEmailConfig(environment, log);
  } catch (error) {
    log(
      `E-mails d'abonnement : ${error instanceof Error ? error.message : "réglage illisible."} Rien n'est envoyé.`,
    );
    throw error;
  }
  const context: SendContext = {
    ...deps,
    settings,
    contact: config.contact,
    siteOrigin: config.siteOrigin,
    sender: deps.sender ?? config.sender,
  };

  const { professionalIds, unreadableCount } = await findProfessionalsWithDueNotice(db, settings, startedAt);
  const result: SendSubscriptionNoticesResult = {
    sent: 0,
    failed: 0,
    withoutProvenAddress: 0,
    noLongerDue: 0,
    postponed: 0,
  };

  const findStopReason = async (): Promise<string | null> => {
    const now = clock();
    if (!isSubscriptionNoticeTime(now)) return "journée finie";
    if (now.getTime() - startedAt.getTime() >= MAX_SUBSCRIPTION_NOTICES_DURATION_MS)
      return "durée du passage atteinte";
    const dayStart = getSubscriptionDayStart(now);
    if ((await readRateLimitCounter(db, { key: QUOTA_COUNTER_KEY, windowStart: dayStart })) > 0) {
      return "quota du service d'e-mail épuisé, reprise demain";
    }
    if ((await countSubscriptionNoticesSince(db, dayStart)) >= maxPerDay) {
      return `plafond de ${maxPerDay} e-mails par jour atteint`;
    }
    return null;
  };

  let consecutiveFailures = 0;
  for (const [index, professionalId] of professionalIds.entries()) {
    const stopReason = await findStopReason();
    if (stopReason !== null) {
      result.postponed = professionalIds.length - index;
      log(`E-mails d'abonnement : arrêt, ${stopReason}.`);
      break;
    }

    const outcome = await sendOne(context, professionalId);
    if (outcome.status !== "FAILED") {
      if (outcome.status === "SENT") {
        result.sent += 1;
        consecutiveFailures = 0;
      } else if (outcome.status === "UNPROVEN") result.withoutProvenAddress += 1;
      else result.noLongerDue += 1;
      continue;
    }

    result.failed += 1;
    consecutiveFailures += 1;
    log(`E-mails d'abonnement : un envoi en échec (${outcome.cause}).`);
    if (outcome.isServiceDown || consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      result.postponed = professionalIds.length - index - 1;
      break;
    }
  }

  log(
    professionalIds.length === 0
      ? "E-mails d'abonnement : aucun à envoyer."
      : `E-mails d'abonnement : ${result.sent} envoyé(s), ${result.failed} en échec, ` +
          `${result.withoutProvenAddress} sans adresse prouvée, ${result.noLongerDue} plus à envoyer, ` +
          `${result.postponed} reporté(s).`,
  );
  if (unreadableCount > 0) log(`E-mails d'abonnement : ${unreadableCount} compte(s) au registre illisible.`);
  if (result.failed > 0 || unreadableCount > 0) throw new Error("E-mails d'abonnement incomplets.");
  return result;
}

/** Comptes qui ont un e-mail dû, le plus pressé d'abord ; à égalité, un premier essai passe avant une reprise. */
async function findProfessionalsWithDueNotice(db: DbClient, settings: OpenSubscriptionSettings, now: Date) {
  const { accounts, unreadableCount } = await listSubscriptionFactsForJob(db);
  // D'abord selon les dates seules : on ne lit les e-mails déjà notés que de ces comptes-là.
  const candidates = accounts.flatMap(({ professionalId, facts }) => {
    const situation = {
      status: getSubscriptionStatus(toSubscriptionFacts(facts, settings), now),
      startsOn: settings.startsOn,
      profileCreatedAt: facts.createdAt,
    };
    return getDueSubscriptionNotice({ ...situation, notices: [] }, now)
      ? [{ professionalId, situation }]
      : [];
  });
  const noticesById = await listSubscriptionNoticesForJob(
    db,
    candidates.map((candidate) => candidate.professionalId),
  );
  const due = candidates.flatMap(({ professionalId, situation }) => {
    const notices = noticesById.get(professionalId) ?? [];
    const notice = getDueSubscriptionNotice({ ...situation, notices }, now);
    if (notice === null) return [];
    const isRetry = notices.some(
      ({ kind, eventKey }) => kind === notice.kind && eventKey === notice.eventKey,
    );
    const urgency = DATED_SUBSCRIPTION_NOTICE_KINDS.indexOf(notice.kind);
    return [{ professionalId, rank: urgency * 2 + (isRetry ? 1 : 0) }];
  });
  due.sort((a, b) => a.rank - b.rank);
  return { professionalIds: due.map(({ professionalId }) => professionalId), unreadableCount };
}

interface SendContext extends SendSubscriptionNoticesDeps {
  settings: OpenSubscriptionSettings;
  contact: string;
  siteOrigin: string;
  sender: EmailSender;
}

type SendOutcome =
  { status: "SENT" | "UNPROVEN" | "NOT_DUE" } | { status: "FAILED"; cause: string; isServiceDown: boolean };

/** Relit l'état d'un compte, puis envoie son e-mail du jour s'il en a encore un. Ne lève jamais. */
async function sendOne(context: SendContext, professionalId: string): Promise<SendOutcome> {
  const { db, clock, log, settings, sender } = context;
  try {
    const recipient = await findSubscriptionNoticeRecipientForJob(db, professionalId);
    const now = clock();
    const status = await getProfessionalSubscription(db, professionalId, settings, now);
    if (!recipient || !status) return { status: "NOT_DUE" };
    const { profileCreatedAt, notices } = recipient;
    const notice = getDueSubscriptionNotice(
      { status, startsOn: settings.startsOn, profileCreatedAt, notices },
      now,
    );
    if (!notice) return { status: "NOT_DUE" };
    // Vérifié avant de réserver : l'essai resterait compté alors que rien ne peut partir.
    if (!recipient.isEmailVerified || isUndeliverableEmailAddress(recipient.email))
      return { status: "UNPROVEN" };

    const { subject, text } = buildEmail(context, recipient, status, notice);
    const result = await sendSubscriptionEmail({
      sender,
      message: { to: recipient.email, locale: recipient.locale, subject, text },
      isAddressProven: recipient.isEmailVerified,
      tracking: {
        // L'heure est relue ici : celle du début du passage ferait passer un envoi en cours pour interrompu.
        reserve: () => reserveSubscriptionNotice(db, { professionalId, ...notice }, clock()),
        mark: (claim, noticeStatus) => markSubscriptionNotice(db, claim, noticeStatus, clock()),
      },
      log,
    });
    if (result.status === "SKIPPED") return { status: "NOT_DUE" };
    if (result.status === "SENT") {
      if (result.isRecorded) return { status: "SENT" };
      return { status: "FAILED", cause: "envoyé, mais pas noté", isServiceDown: false };
    }
    if (result.cause === "QUOTA") await rememberQuotaReached(db, clock());
    return {
      status: "FAILED",
      cause: result.cause,
      isServiceDown: SERVICE_FAILURES.includes(result.cause),
    };
  } catch (error) {
    return { status: "FAILED", cause: describeError(error), isServiceDown: false };
  }
}

async function rememberQuotaReached(db: DbClient, now: Date): Promise<void> {
  const windowStart = getSubscriptionDayStart(now);
  await incrementRateLimitCounter(db, {
    key: QUOTA_COUNTER_KEY,
    windowStart,
    expiresAt: new Date(windowStart.getTime() + DAY_MS),
  });
}

function toEmailDate(day: CalendarDay): SubscriptionEmailDate {
  const date = new Date(day);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, dayOfMonth: date.getUTCDate() };
}

function buildEmail(
  { settings, contact, siteOrigin }: SendContext,
  { locale }: SubscriptionNoticeRecipient,
  { dueOn, graceEndsOn, hasValidPayment }: SubscriptionStatus,
  { kind }: DueSubscriptionNotice,
): SubscriptionEmailText {
  // Un e-mail dû suppose un abonnement ouvert, donc une échéance.
  if (dueOn === null || graceEndsOn === null) throw new Error("E-mail dû sans échéance.");
  const { WITHOUT_VIDEO: basic, WITH_VIDEO: video } = settings.pricesCentimes;
  const prices = {
    basicMonthlyPrice: formatDirhams(basic[1], locale),
    basicYearlyPrice: formatDirhams(basic[12], locale),
    videoMonthlyPrice: formatDirhams(video[1], locale),
    videoYearlyPrice: formatDirhams(video[12], locale),
  };
  const date = toEmailDate(dueOn);
  const termsUrl = `${siteOrigin}${SUBSCRIPTION_TERMS_PATHS[locale]}`;
  const payment = { ...prices, contact, termsUrl, instructions: settings.instructions[locale] };
  const period = hasValidPayment ? "ACTIVE" : "TRIAL";
  switch (kind) {
    case "OPENED":
      return buildSubscriptionOpenedEmail(locale, { ...prices, contact, termsUrl, date });
    case "REMINDER_7":
    case "REMINDER_1":
      return buildSubscriptionReminderEmail(locale, { ...payment, period, date });
    case "GRACE":
      return buildSubscriptionGraceEmail(locale, {
        ...payment,
        period,
        date,
        graceEnd: toEmailDate(graceEndsOn),
      });
    case "SUSPENDED_UNPAID":
      return buildSubscriptionSuspendedEmail(locale, payment);
  }
}
