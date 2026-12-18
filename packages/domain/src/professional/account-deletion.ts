/**
 * Suppression du compte du professionnel (ticket 036 ; architecture, partie 5.5 ; décision 50 du porteur ; règle [P]
 * S-059 du PO). Règles pures : la base et la tâche planifiée les appliquent.
 *
 * **En deux temps.**
 * 1. Au « Oui » (P11) : la demande est posée (`Professional.deletionRequestedAt`), les rendez-vous qui n'ont pas
 *    commencé sont annulés par le professionnel (message WhatsApp d'annulation planifié, comme au ticket 018), les
 *    sessions et les abonnements aux notifications sont supprimés. Un rendez-vous déjà commencé n'est pas annulé
 *    (pas de message) : il est effacé avec le reste.
 * 2. La tâche planifiée efface ensuite tout le compte, dès que plus aucun message d'annulation de ce professionnel
 *    n'attend son envoi (`PLANNED`), et **au plus tard une heure** après la demande.
 */

const MINUTE_MS = 60_000;

/** Délai maximal entre la demande et l'effacement, promis à l'écran (« Dans l'heure, tout sera effacé »). */
export const ACCOUNT_ERASURE_MAX_DELAY_MIN = 60;

/** Intervalle des passages de la tâche planifiée (`render.yaml`, ticket 021-c : toutes les 5 minutes). */
export const SCHEDULED_PASS_INTERVAL_MIN = 5;

/**
 * Au-delà de ce délai, l'effacement se fait même si un message d'annulation attend encore : un passage de la tâche
 * tombe forcément entre ce délai et l'heure promise (marge d'un passage).
 */
export const ACCOUNT_ERASURE_FORCED_AFTER_MIN = ACCOUNT_ERASURE_MAX_DELAY_MIN - SCHEDULED_PASS_INTERVAL_MIN;

/** Ce que la tâche planifiée sait d'un compte dont la suppression est demandée. */
export interface AccountErasureInput {
  deletionRequestedAt: Date;
  /** Un message d'annulation de ce professionnel est encore `PLANNED` (pas encore envoyé, ni en échec, ni sauté). */
  hasPlannedCancellationMessages: boolean;
}

/** Vrai si le compte doit être effacé maintenant (CA4). */
export function isAccountErasureDue(input: AccountErasureInput, now: Date): boolean {
  if (!input.hasPlannedCancellationMessages) return true;
  const forcedAt = input.deletionRequestedAt.getTime() + ACCOUNT_ERASURE_FORCED_AFTER_MIN * MINUTE_MS;
  return now.getTime() >= forcedAt;
}

/** Un rendez-vous qui commence dans moins de ce délai est signalé par l'encadré (`deleteConfirm.soon`, S-059). */
export const STARTS_SOON_WITHIN_MIN = 60;

/**
 * Vrai si le rendez-vous à venir le plus proche commence dans moins d'une heure (`deleteConfirm.soon`). « Dans moins
 * d'une heure » plutôt qu'« aujourd'hui », qui serait faux autour de minuit (PO, 2026-12-18).
 */
export function isStartingSoon(startsAt: Date, now: Date): boolean {
  const delayMs = startsAt.getTime() - now.getTime();
  return delayMs > 0 && delayMs < STARTS_SOON_WITHIN_MIN * MINUTE_MS;
}

/**
 * Durée de garde des copies de secours de l'hébergeur, en jours (CA8 ; architecte, 2026-12-18 : exports de Render
 * gardés 7 jours quel que soit le plan). Le texte affiché (« 7 jours », « 7 أيام ») est la clé
 * `common.hostBackupDuration`, partagée avec la page « Confidentialité » (ticket 037) ; un test vérifie qu'il dit
 * bien ce nombre.
 */
export const HOST_BACKUP_RETENTION_DAYS = 7;
