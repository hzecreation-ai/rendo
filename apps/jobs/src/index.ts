// Petits scripts lancés par la tâche planifiée (envoi des rappels dus, purge des jetons expirés).
// Assemble `domain`, `db`, `integrations` et `i18n` (architecture, partie 4).
//
// Chaque tâche a un nom, donné à `scripts/run-job.mjs` (voir `package.json`). La tâche planifiée de l'hébergeur
// lance `scheduled` toutes les 5 minutes (ticket 021-c) ; les autres servent à la main.
import { randomUUID } from "node:crypto";
import { getDb } from "@rdv/db";
import { type WhatsAppClient, createWhatsAppClient } from "@rdv/integrations";
import { runDailyPurge } from "./daily-purge";
import { isVideoVisible } from "./feature-flags";
import { assertJobEnvironment } from "./job-environment";
import { runScheduledPass } from "./scheduled-pass";
import { type SendDueRemindersDeps, sendDueReminders } from "./send-due-reminders";

export { runDailyPurge, type DailyPurgeDeps, type DailyPurgeResult } from "./daily-purge";
export {
  MissingEnvironmentVariableError,
  ProductionJobConfigError,
  assertJobEnvironment,
} from "./job-environment";
export { runScheduledPass, type ScheduledPassResult, type ScheduledPassTasks } from "./scheduled-pass";
export {
  describeError,
  sendDueReminders,
  type SendDueRemindersDeps,
  type SendDueRemindersResult,
} from "./send-due-reminders";

const log = (message: string) => console.log(message);

/**
 * Client WhatsApp choisi par `WHATSAPP_MODE` (ticket 021-a) : le faux tant que la variable n'est pas `real`. Le
 * faux reçoit un début d'identifiant propre à ce passage (`Reminder.waMessageId` est unique en base).
 */
function createJobWhatsAppClient(): WhatsAppClient {
  return createWhatsAppClient({
    mode: process.env.WHATSAPP_MODE,
    accessToken: process.env.WHATSAPP_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    fake: { messageIdPrefix: `wamid.FAKE-${randomUUID()}-` },
  });
}

/**
 * Dépendances de l'envoi des rappels. Interrupteur `VIDEO_VISIBLE` lu à chaque lancement (ticket 022-d, CA2) :
 * allumé, un rendez-vous en visio reçoit `rappel_visio` ; éteint (défaut), `rappel_sur_place`.
 */
function reminderDeps(): SendDueRemindersDeps {
  return {
    db: getDb(),
    whatsApp: createJobWhatsAppClient(),
    clock: () => new Date(),
    log,
    isVideoVisible: isVideoVisible(),
  };
}

/** Tâches lançables par leur nom. */
export const JOBS: Record<string, () => Promise<unknown>> = {
  // Ticket 021-c : passage toutes les 5 minutes (messages dus, puis purge pendant l'heure de 03:00 GMT ; e-mails
  // d'abonnement à partir de 9 h, ticket 059-h).
  scheduled: () => runScheduledPass(reminderDeps()),
  // Ticket 021-c : envoi des messages dus seul (à la main).
  "send-reminders": () => sendDueReminders(reminderDeps()),
  // Ticket 021-b : purge seule (à la main).
  "daily-purge": () => runDailyPurge({ db: getDb(), now: new Date(), log }),
};

/**
 * Lance une tâche par son nom, puis ferme la connexion à la base. Les variables obligatoires de la tâche sont
 * vérifiées d'abord (BUG-022) : si l'une manque, rien ne tourne et la base n'est pas ouverte.
 */
export async function runJob(name: string): Promise<void> {
  const job = JOBS[name];
  if (!job) {
    throw new Error(`Tâche inconnue : « ${name} ». Tâches connues : ${Object.keys(JOBS).join(", ")}.`);
  }
  assertJobEnvironment(name);
  try {
    await job();
  } finally {
    await getDb().$disconnect();
  }
}
