import {
  type AdminProfessionalRecord,
  type AdminScope,
  type DbClient,
  type SubscriptionOpening,
  markSubscriptionNotice,
  reserveSubscriptionNotice,
} from "@rdv/db";
import { type CalendarDay, type PaidPlanLine, getPaidPlanLine } from "@rdv/domain";
import {
  type SubscriptionEmailDate,
  type SubscriptionPlanLine,
  buildSubscriptionPaidEmail,
  buildSubscriptionSuspendedManuallyEmail,
  formatDirhams,
} from "@rdv/i18n";
import { type EmailSender, sendSubscriptionEmail } from "@rdv/integrations";
import { describeAuthError } from "../auth/auth-journal";

/**
 * E-mails « paiement reçu » (ticket 059-m, CA7 et CA14) et « suspendu à la main » (059-n, CA2), envoyés par le site juste
 * après l'enregistrement (ADR 010, partie 6). Réservés **hors** de la transaction de l'action, pour un seul essai : un
 * échec n'annule rien et se voit dans la fiche. Deux envois du même formulaire : un seul e-mail, réservé par
 * l'identifiant de la ligne ou de la suspension.
 */

export interface AdminEmailDependencies {
  db: DbClient;
  admin: AdminScope;
  opening: SubscriptionOpening;
  /** Adresse de contact du produit, écrite dans l'e-mail ; `null` : réglage absent. */
  contact: string | null;
  /** Lève si le service d'e-mail est mal réglé. */
  getSender: () => EmailSender;
  clock?: () => Date;
}

const toEmailDate = (day: CalendarDay): SubscriptionEmailDate => {
  const date = new Date(day);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, dayOfMonth: date.getUTCDate() };
};

function toEmailPlanLine(line: PaidPlanLine): SubscriptionPlanLine {
  switch (line.kind) {
    case "VIDEO_LATER":
      return { kind: line.kind, videoStart: toEmailDate(line.videoStartsOn) };
    case "BASIC_LATER":
      return { kind: line.kind, videoEnd: toEmailDate(line.videoEndsOn) };
    default:
      return line;
  }
}

/** Service d'e-mail, ou un service qui échoue toujours : l'essai est alors noté, et l'échec visible dans la fiche. */
function senderOrFailing({ contact, getSender }: AdminEmailDependencies): EmailSender {
  try {
    if (contact !== null) return getSender();
    console.error("Administration : CONTACT_EMAIL absente ou illisible, e-mail d'abonnement non envoyé.");
  } catch (error) {
    console.error("Administration : service d'e-mail mal réglé.", describeAuthError([error]));
  }
  return { send: () => Promise.reject(new Error("Service d'e-mail indisponible.")) };
}

/** Réserve l'e-mail, l'envoie une fois et note le résultat. */
async function sendOnce(
  dependencies: AdminEmailDependencies,
  record: AdminProfessionalRecord,
  notice: { kind: "PAYMENT_RECEIVED" | "SUSPENDED_MANUALLY"; eventKey: string },
  { subject, text }: { subject: string; text: string },
): Promise<void> {
  const { db, clock = () => new Date() } = dependencies;
  await sendSubscriptionEmail({
    sender: senderOrFailing(dependencies),
    message: { to: record.email, locale: record.locale, subject, text },
    isAddressProven: record.isEmailProven,
    tracking: {
      reserve: () =>
        reserveSubscriptionNotice(db, { professionalId: record.id, ...notice }, clock(), { maxAttempts: 1 }),
      mark: (claim, status) => markSubscriptionNotice(db, claim, status, clock()),
    },
  });
}

/** Ne lève jamais : le paiement est déjà noté. */
export async function sendPaymentReceivedEmail(
  dependencies: AdminEmailDependencies,
  professionalId: string,
  entryId: string,
): Promise<void> {
  const { admin, opening, contact, clock = () => new Date() } = dependencies;
  try {
    const now = clock();
    const record = await admin.findProfessional(professionalId, { opening, now });
    const entry = record?.entries.find(({ id }) => id === entryId);
    // Déjà annulé (autre onglet), ou compte en suppression : rien à annoncer.
    const planLine = record && getPaidPlanLine(record.facts, entryId, now);
    const dueOn = entry?.recordedEffect?.dueAfter;
    if (!record || !entry || !planLine || record.status.state === "DELETING") return;
    if (entry.amountCentimes === null || !entry.method || entry.receivedOn === null || !dueOn) return;

    const email = buildSubscriptionPaidEmail(record.locale, {
      contact: contact ?? "",
      amount: formatDirhams(entry.amountCentimes, record.locale),
      method: entry.method,
      receivedOn: toEmailDate(entry.receivedOn),
      date: toEmailDate(dueOn),
      planLine: toEmailPlanLine(planLine),
      isManuallySuspended: record.facts.isManuallySuspended,
    });
    await sendOnce(dependencies, record, { kind: "PAYMENT_RECEIVED", eventKey: entryId }, email);
  } catch (error) {
    console.error("Administration : e-mail « paiement reçu » non préparé.", describeAuthError([error]));
  }
}

/** Sans le motif, qui reste dans l'administration. Ne lève jamais : le compte est déjà suspendu. */
export async function sendManualSuspensionEmail(
  dependencies: AdminEmailDependencies,
  professionalId: string,
  suspensionId: string,
): Promise<void> {
  const { admin, opening, contact, clock = () => new Date() } = dependencies;
  try {
    const record = await admin.findProfessional(professionalId, { opening, now: clock() });
    // Déjà réactivé (autre onglet), ou compte en suppression : rien à annoncer.
    const isStillOpen = record?.suspensions.some(({ id, liftedAt }) => id === suspensionId && !liftedAt);
    if (!record || !isStillOpen || record.status.state === "DELETING") return;
    const email = buildSubscriptionSuspendedManuallyEmail(record.locale, { contact: contact ?? "" });
    await sendOnce(dependencies, record, { kind: "SUSPENDED_MANUALLY", eventKey: suspensionId }, email);
  } catch (error) {
    console.error("Administration : e-mail « suspendu à la main » non préparé.", describeAuthError([error]));
  }
}
