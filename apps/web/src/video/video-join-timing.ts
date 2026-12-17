/**
 * Mise à jour d'une page restée ouverte à l'heure d'ouverture de la visio (ticket 022-d ; maquette `c5-visio.md`,
 * critère 15). Règle pure, utilisée par `VideoJoinLine`.
 */

/**
 * Attente au-delà de laquelle la page ne programme pas de mise à jour (un jour) : une page gardée ouverte plus
 * longtemps se met à jour au prochain chargement. Évite aussi le plafond des minuteries du navigateur (environ
 * 24 jours, au-delà duquel elles partent tout de suite).
 */
export const MAX_OPENING_WAIT_MS = 24 * 60 * 60 * 1000;

/** Marge après l'heure d'ouverture : la page redemandée au serveur doit le trouver ouvert. */
export const OPENING_MARGIN_MS = 1000;

/**
 * Délai avant la mise à jour de la page, ou `null` quand il n'y en a pas à programmer : fenêtre déjà ouverte (ou sans
 * objet), ou ouverture à plus d'un jour.
 */
export function openingRefreshDelayMs(msUntilOpen: number | null): number | null {
  if (msUntilOpen === null || !Number.isFinite(msUntilOpen)) return null;
  if (msUntilOpen <= 0 || msUntilOpen > MAX_OPENING_WAIT_MS) return null;
  return msUntilOpen + OPENING_MARGIN_MS;
}
