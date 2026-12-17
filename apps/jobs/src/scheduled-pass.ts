// Passage de la tâche planifiée unique de `apps/jobs` (ticket 021-c ; décision de l'architecte du 2026-12-16),
// lancé toutes les 5 minutes (`render.yaml`, bloc `rendo-recette-jobs`) :
// 1. envoi des messages WhatsApp dus, **toujours en premier** ;
// 2. si le passage commence entre 03:00 et 03:59 GMT, purge quotidienne. Les douze passages de cette heure-là la
//    lancent : sans effet quand il n'y a plus rien à effacer, et un passage retardé ne fait pas sauter la purge.
//
// Un échec d'une partie est journalisé (sans numéro ni jeton) et n'empêche pas l'autre ; le passage se termine
// ensuite en erreur (code de sortie 1, visible chez l'hébergeur).
import { isDailyPurgeTime } from "@rdv/domain";
import { type DailyPurgeResult, runDailyPurge } from "./daily-purge";
import {
  type SendDueRemindersDeps,
  type SendDueRemindersResult,
  describeError,
  sendDueReminders,
} from "./send-due-reminders";

export type ScheduledPassResult = {
  reminders: SendDueRemindersResult | null;
  /** `null` hors de l'heure de la purge (ou si elle a échoué). */
  purge: DailyPurgeResult | null;
};

/** Les deux parties du passage ; remplaçables dans les tests. */
export type ScheduledPassTasks = {
  sendReminders: (deps: SendDueRemindersDeps) => Promise<SendDueRemindersResult>;
  purge: typeof runDailyPurge;
};

const DEFAULT_TASKS: ScheduledPassTasks = { sendReminders: sendDueReminders, purge: runDailyPurge };

export async function runScheduledPass(
  deps: SendDueRemindersDeps,
  tasks: ScheduledPassTasks = DEFAULT_TASKS,
): Promise<ScheduledPassResult> {
  const startedAt = deps.clock();
  const failures: string[] = [];
  const result: ScheduledPassResult = { reminders: null, purge: null };

  try {
    result.reminders = await tasks.sendReminders(deps);
  } catch (error) {
    deps.log(`Échec de l'envoi des rappels : ${describeError(error)}.`);
    failures.push("envoi des rappels");
  }

  if (isDailyPurgeTime(startedAt)) {
    try {
      result.purge = await tasks.purge({ db: deps.db, now: deps.clock(), log: deps.log });
    } catch (error) {
      deps.log(`Échec de la purge quotidienne : ${describeError(error)}.`);
      failures.push("purge quotidienne");
    }
  }

  if (failures.length > 0) {
    throw new Error(`Passage incomplet : ${failures.join(", ")}.`);
  }
  return result;
}
