// Envoi des messages WhatsApp dus (ticket 021-c) : rappels de la veille et d'une heure avant, message d'annulation
// par le professionnel. Lancé à chaque passage de la tâche planifiée (toutes les 5 minutes, `scheduled-pass.ts`).
//
// Un message à la fois : choisi et marqué « envoi en cours » (`FOR UPDATE SKIP LOCKED`), revérifié sous verrou,
// envoyé, résultat écrit (détail dans `packages/db/src/reminder-dispatch.ts`). Règles d'envoi, de saut et de
// nouvel essai : `packages/domain/src/reminders/reminder-dispatch.ts`.
//
// La tâche ne lit pas `REMINDERS_VISIBLE` (décision de l'architecte du 2026-12-16) : les messages partent là où
// `WHATSAPP_MODE` les envoie (au faux tant que ce n'est pas `real`).
//
// Journal (CA7) : identifiant du message (`Reminder.id`), modèle, cause d'un échec, totaux. Jamais un numéro
// complet, un nom, ni un jeton (le faux WhatsApp n'écrit que le numéro masqué).
import {
  type DbClient,
  type DueReminderForJob,
  type ReminderClaimForJob,
  type ReminderOutcomeForJob,
  type ReminderSendTools,
  claimDueReminderForJob,
  failInterruptedRemindersForJob,
  releaseClaimedReminderForJob,
  sendClaimedReminderForJob,
} from "@rdv/db";
import {
  DEFAULT_IS_VIDEO_VISIBLE,
  cleanTemplateVariable,
  decideAfterFailedAttempt,
  decideReminderDispatch,
  getMessageDateTime,
  selectReminderTemplate,
} from "@rdv/domain";
import { formatMessageTime } from "@rdv/i18n";
import { type WhatsAppClient, type WhatsAppUrlButton, WhatsAppSendError } from "@rdv/integrations";

/** Position du bouton « Rejoindre la visio » dans `rappel_visio`, après « Je confirme » et « J'annule » (ADR 004). */
const JOIN_VIDEO_BUTTON_INDEX = 2;

export type SendDueRemindersDeps = {
  db: DbClient;
  whatsApp: WhatsAppClient;
  /** Horloge (simulée dans les tests) ; relue avant chaque message. */
  clock: () => Date;
  log: (line: string) => void;
  /**
   * Interrupteur `VIDEO_VISIBLE` (ticket 004, CA6) : faux par défaut, tous les rappels partent avec
   * `rappel_sur_place`. Lu dans la variable `VIDEO_VISIBLE` par le point d'entrée (`index.ts`, ticket 022-d).
   */
  isVideoVisible?: boolean;
};

export type SendDueRemindersResult = {
  sent: number;
  skipped: number;
  /** Échec passager : nouvel essai au passage suivant. */
  retryLater: number;
  failed: number;
  /** Envois interrompus lors d'un passage précédent, passés en échec (issue inconnue). */
  interrupted: number;
};

/** Envoie tous les messages dus maintenant ; un message en échec passager attend le passage suivant. */
export async function sendDueReminders(deps: SendDueRemindersDeps): Promise<SendDueRemindersResult> {
  const { db, clock, log } = deps;
  const result: SendDueRemindersResult = { sent: 0, skipped: 0, retryLater: 0, failed: 0, interrupted: 0 };

  result.interrupted = await failInterruptedRemindersForJob(db, clock());
  if (result.interrupted > 0) {
    log(`Rappels : ${result.interrupted} envoi(s) interrompu(s) au passage précédent, passé(s) en échec.`);
  }

  const handledIds: string[] = [];
  for (;;) {
    const claim = await claimDueReminderForJob(db, clock(), handledIds);
    if (!claim) break;
    handledIds.push(claim.reminderId);
    const outcome = await sendOne(deps, claim);
    if (!outcome) continue;
    if (outcome.status === "SENT") result.sent += 1;
    else if (outcome.status === "SKIPPED") result.skipped += 1;
    else if (outcome.status === "PLANNED") result.retryLater += 1;
    else result.failed += 1;
  }

  log(
    handledIds.length === 0 && result.interrupted === 0
      ? "Rappels : aucun message dû."
      : `Rappels : ${result.sent} envoyé(s), ${result.skipped} sauté(s), ${result.retryLater} à réessayer, ` +
          `${result.failed} en échec.`,
  );
  return result;
}

/** Envoie un message choisi ; une erreur hors de l'envoi lui-même est rattrapée ici et n'arrête pas le passage. */
async function sendOne(
  deps: SendDueRemindersDeps,
  claim: ReminderClaimForJob,
): Promise<ReminderOutcomeForJob | null> {
  const { db, clock, log } = deps;
  const progress = { hasSendStarted: false };
  try {
    return await sendClaimedReminderForJob(db, claim, clock(), (reminder, tools) =>
      dispatchReminder(deps, reminder, tools, progress),
    );
  } catch (error) {
    // Transaction annulée (base coupée, erreur inattendue) : rien d'écrit, la marque « envoi en cours » reste.
    // Si l'envoi avait commencé, Meta a peut-être reçu le message : jamais de nouvel essai.
    const outcome = progress.hasSendStarted
      ? ({ status: "FAILED", errorCode: "OUTCOME_UNKNOWN" } as const)
      : decideAfterFailedAttempt(
          { attempts: claim.attempt, dueAt: claim.dueAt },
          { kind: "UNAVAILABLE", isOutcomeUnknown: false },
          clock(),
        );
    log(`Message ${claim.reminderId} : erreur ${describeError(error)} ; ${describeNext(outcome.status)}.`);
    try {
      await releaseClaimedReminderForJob(db, claim, outcome);
    } catch {
      // La base ne répond pas : le passage suivant passera ce message en échec (envoi interrompu).
    }
    return outcome;
  }
}

/** Décide, prépare et envoie un message, dans la transaction ouverte par `sendClaimedReminderForJob`. */
async function dispatchReminder(
  deps: SendDueRemindersDeps,
  reminder: DueReminderForJob,
  tools: ReminderSendTools,
  progress: { hasSendStarted: boolean },
): Promise<ReminderOutcomeForJob> {
  const { whatsApp, clock, log } = deps;
  const { appointment, locale } = reminder;

  // CA4 et CA6 : revérifié avant chaque tentative, y compris un nouvel essai ; ticket 054 : rien pour un
  // professionnel en cours de suppression, sauf le message d'annulation.
  const decision = decideReminderDispatch(
    { kind: reminder.kind, appointment, isAccountDeletionRequested: appointment.isAccountDeletionRequested },
    clock(),
  );
  if (decision.action === "SKIP") return { status: "SKIPPED" };

  // CA2 et CA3 : modèle, langue du rendez-vous, date et heure au Maroc, liens personnels.
  const { templateName } = selectReminderTemplate(
    { kind: reminder.kind, mode: appointment.mode, locale },
    deps.isVideoVisible ?? DEFAULT_IS_VIDEO_VISIBLE,
  );
  const { date, time } = getMessageDateTime(appointment.startsAt, locale);
  const bodyVariables: Record<string, string> = {
    pro_name: cleanTemplateVariable(appointment.professionalName),
    date,
    time: formatMessageTime(locale, time),
  };
  let urlButton: WhatsAppUrlButton | undefined;
  if (templateName !== "annulation_par_le_professionnel") {
    bodyVariables.manage_token = await tools.createAccessLink("MANAGE");
  }
  if (templateName === "rappel_visio") {
    urlButton = { index: JOIN_VIDEO_BUTTON_INDEX, value: await tools.createAccessLink("JOIN_VIDEO") };
  }

  progress.hasSendStarted = true;
  try {
    const { messageId } = await whatsApp.sendTemplate({
      to: appointment.clientPhoneE164,
      templateName,
      language: locale,
      bodyVariables,
      ...(urlButton ? { urlButton } : {}),
    });
    return { status: "SENT", waMessageId: messageId, templateName };
  } catch (error) {
    if (!(error instanceof WhatsAppSendError)) throw error;
    // CA5 : nouvel essai, abandon, ou issue inconnue (jamais renvoyé).
    const outcome = decideAfterFailedAttempt(
      { attempts: reminder.attempt, dueAt: reminder.dueAt },
      { kind: error.kind, isOutcomeUnknown: error.isOutcomeUnknown },
      clock(),
    );
    log(
      `Message ${reminder.id} (${templateName}, tentative ${reminder.attempt}) : ${describeError(error)} ; ` +
        `${describeNext(outcome.status)}.`,
    );
    return outcome;
  }
}

function describeNext(status: "PLANNED" | "FAILED"): string {
  return status === "PLANNED" ? "nouvel essai au passage suivant" : "abandonné";
}

/**
 * Cause d'une erreur pour le journal : les messages de `WhatsAppSendError` ne contiennent ni numéro ni jeton
 * (ticket 021-a) ; pour toute autre erreur, seulement son type et son code, jamais son texte (une erreur de la
 * base peut citer des valeurs).
 */
export function describeError(error: unknown): string {
  if (error instanceof WhatsAppSendError) {
    return `${error.kind}${error.metaCode === undefined ? "" : ` (code ${error.metaCode})`} : ${error.message}`;
  }
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? `${error.name} (${code})` : error.name;
  }
  return "inconnue";
}
