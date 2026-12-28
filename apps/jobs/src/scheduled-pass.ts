// Passage de la tâche planifiée unique de `apps/jobs` (ticket 021-c ; décision de l'architecte du 2026-12-16),
// lancé toutes les 5 minutes (`render.yaml`, bloc `rendo-recette-jobs`) :
// 1. envoi des messages WhatsApp dus, **toujours en premier** ;
// 2. effacement des comptes de professionnels dont la suppression est due (ticket 036, CA4), après l'envoi : le
//    message d'annulation d'un compte qui s'efface part d'abord ;
// 3. si le passage commence entre 03:00 et 03:59 GMT, purge quotidienne. Les douze passages de cette heure-là la
//    lancent : sans effet quand il n'y a plus rien à effacer, et un passage retardé ne fait pas sauter la purge ;
// 4. à partir de 9 h, heure du Maroc, et une fois l'abonnement ouvert, e-mails d'abonnement (ticket 059-h), en
//    dernier et en temps limité : une panne des e-mails ne retarde rien d'autre.
//
// Un échec d'une partie est journalisé (sans numéro ni jeton) et n'empêche pas les autres ; le passage se termine
// ensuite en erreur (code de sortie 1, visible chez l'hébergeur).
import { isDailyPurgeTime } from "@rdv/domain";
import { type DailyPurgeResult, runDailyPurge } from "./daily-purge";
import { eraseDeletedAccounts } from "./erase-deleted-accounts";
import {
  type SendDueRemindersDeps,
  type SendDueRemindersResult,
  describeError,
  sendDueReminders,
} from "./send-due-reminders";
import { type SendSubscriptionNoticesResult, sendSubscriptionNotices } from "./send-subscription-notices";

export type ScheduledPassResult = {
  reminders: SendDueRemindersResult | null;
  /**
   * Comptes effacés à ce passage (ticket 036) ; `null` si l'effacement a échoué, même pour un seul compte (les
   * autres sont effacés quand même, et leur nombre est dans le journal).
   */
  erasedAccounts: number | null;
  /** `null` hors de l'heure de la purge (ou si elle a échoué). */
  purge: DailyPurgeResult | null;
  /** `null` avant 9 h, tant que l'abonnement n'est pas ouvert, ou si un e-mail a échoué (nombres dans le journal). */
  subscriptionNotices: SendSubscriptionNoticesResult | null;
};

/** Les parties du passage ; remplaçables dans les tests. */
export type ScheduledPassTasks = {
  sendReminders: (deps: SendDueRemindersDeps) => Promise<SendDueRemindersResult>;
  eraseAccounts: typeof eraseDeletedAccounts;
  purge: typeof runDailyPurge;
  sendSubscriptionNotices: typeof sendSubscriptionNotices;
};

const DEFAULT_TASKS: ScheduledPassTasks = {
  sendReminders: sendDueReminders,
  eraseAccounts: eraseDeletedAccounts,
  purge: runDailyPurge,
  sendSubscriptionNotices,
};

export async function runScheduledPass(
  deps: SendDueRemindersDeps,
  tasks: ScheduledPassTasks = DEFAULT_TASKS,
): Promise<ScheduledPassResult> {
  const startedAt = deps.clock();
  const failures: string[] = [];
  const result: ScheduledPassResult = {
    reminders: null,
    erasedAccounts: null,
    purge: null,
    subscriptionNotices: null,
  };

  try {
    result.reminders = await tasks.sendReminders(deps);
  } catch (error) {
    deps.log(`Échec de l'envoi des rappels : ${describeError(error)}.`);
    failures.push("envoi des rappels");
  }

  try {
    result.erasedAccounts = await tasks.eraseAccounts({ db: deps.db, now: deps.clock(), log: deps.log });
  } catch (error) {
    deps.log(`Échec de l'effacement des comptes supprimés : ${describeError(error)}.`);
    failures.push("effacement des comptes supprimés");
  }

  if (isDailyPurgeTime(startedAt)) {
    try {
      result.purge = await tasks.purge({ db: deps.db, now: deps.clock(), log: deps.log });
    } catch (error) {
      deps.log(`Échec de la purge quotidienne : ${describeError(error)}.`);
      failures.push("purge quotidienne");
    }
  }

  try {
    const { db, clock, log } = deps;
    result.subscriptionNotices = await tasks.sendSubscriptionNotices({ db, clock, log });
  } catch (error) {
    deps.log(`Échec des e-mails d'abonnement : ${describeError(error)}.`);
    failures.push("e-mails d'abonnement");
  }

  if (failures.length > 0) {
    throw new Error(`Passage incomplet : ${failures.join(", ")}.`);
  }
  return result;
}
