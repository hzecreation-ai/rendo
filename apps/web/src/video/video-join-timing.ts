/**
 * Mise à jour d'une page restée ouverte à l'heure d'ouverture de la visio (ticket 022-d ; maquette `c5-visio.md`,
 * critère 15). Règles pures, utilisées par `VideoJoinLine`.
 */

/**
 * Attente au-delà de laquelle la page ne programme pas de mise à jour (un jour) : une page gardée ouverte plus
 * longtemps se met à jour au prochain chargement. Évite aussi le plafond des minuteries du navigateur (environ
 * 24 jours, au-delà duquel elles partent tout de suite).
 */
export const MAX_OPENING_WAIT_MS = 24 * 60 * 60 * 1000;

/** Marge après l'heure d'ouverture : la page redemandée au serveur doit le trouver ouvert. */
export const OPENING_MARGIN_MS = 1000;

/** Après l'heure d'ouverture, nouvelle demande de la page à cet intervalle tant qu'elle ne montre pas le bouton. */
export const OPENING_RETRY_MS = 30_000;

/** Programme de mise à jour d'une page avant l'ouverture. */
export interface OpeningRefreshPlan {
  /** Première demande de la page, juste après l'heure d'ouverture. */
  firstDelayMs: number;
  /** Puis toutes les `retryEveryMs`, tant que la page ne montre pas la visio ouverte (demande échouée, réseau). */
  retryEveryMs: number;
  /** Plus aucune demande à partir de ce délai (fermeture de la fenêtre) : jamais de boucle sans fin. */
  stopAfterMs: number;
}

/**
 * Programme de mise à jour (revue + QA du 022-d, I1 : une seule demande ne suffit pas sur un réseau faible), ou
 * `null` quand il n'y en a pas : fenêtre déjà ouverte (ou sans objet), ou ouverture à plus d'un jour.
 */
export function openingRefreshPlan(
  msUntilOpen: number | null,
  msUntilClose: number | null,
): OpeningRefreshPlan | null {
  if (msUntilOpen === null || msUntilClose === null) return null;
  if (!Number.isFinite(msUntilOpen) || !Number.isFinite(msUntilClose)) return null;
  if (msUntilOpen <= 0 || msUntilOpen > MAX_OPENING_WAIT_MS || msUntilClose <= msUntilOpen) return null;
  return {
    firstDelayMs: msUntilOpen + OPENING_MARGIN_MS,
    retryEveryMs: OPENING_RETRY_MS,
    stopAfterMs: msUntilClose,
  };
}
