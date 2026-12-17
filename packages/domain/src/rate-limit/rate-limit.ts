/**
 * Limitation de débit (architecture, partie 9.3 ; ticket 008, CA6) : règles et calculs purs, réutilisables
 * par les tickets suivants (réservation, code WhatsApp du client…). Le comptage lui-même est fait par
 * l'application, dans la base.
 *
 * Fenêtres fixes : chaque règle découpe le temps en tranches de `windowMs`, alignées sur l'époque Unix (UTC).
 * Dans une tranche, au plus `limit` actions sont permises. Une rafale à cheval sur deux tranches peut aller
 * jusqu'à deux fois la limite : c'est accepté (règle simple, compteur atomique en une requête).
 */

export interface RateLimitRule {
  /** Nom stable de la règle (sert de préfixe au compteur) : ne pas le changer sans raison. */
  name: string;
  /** Nombre d'actions permises dans une fenêtre. */
  limit: number;
  /** Durée d'une fenêtre. */
  windowMs: number;
}

const MINUTE_MS = 60 * 1000;

/**
 * Règles de la connexion du professionnel (valeurs du ticket 008, partie « Décisions »).
 * - envoi d'un code : 5 par adresse e-mail et 20 par adresse IP, par quart d'heure ;
 * - saisie d'un code : 60 essais par adresse IP par quart d'heure (chaque code n'en permet que 3).
 * L'adresse IP est large : au Maroc, beaucoup de téléphones partagent la même adresse de l'opérateur.
 */
export const PRO_LOGIN_RATE_LIMITS = {
  sendCodePerEmail: { name: "pro-login-send-email", limit: 5, windowMs: 15 * MINUTE_MS },
  sendCodePerIp: { name: "pro-login-send-ip", limit: 20, windowMs: 15 * MINUTE_MS },
  verifyCodePerIp: { name: "pro-login-verify-ip", limit: 60, windowMs: 15 * MINUTE_MS },
} as const satisfies Record<string, RateLimitRule>;

const HOUR_MS = 60 * MINUTE_MS;

/**
 * Règles de la réservation par un client (ticket 015, CA8 ; valeurs de l'architecte du 2026-12-15) :
 * - par adresse IP, large (les opérateurs mobiles partagent leurs adresses) : 20 par quart d'heure, 200 par jour,
 *   comptés à chaque envoi du formulaire ;
 * - par numéro (tous professionnels), la vraie protection : 5 par heure, 10 par jour ;
 * - par professionnel : 40 par heure ;
 * ces trois dernières comptées seulement pour un envoi valable, juste avant l'enregistrement.
 */
export const BOOKING_RATE_LIMITS = {
  perIp: { name: "booking-ip", limit: 20, windowMs: 15 * MINUTE_MS },
  perIpDay: { name: "booking-ip-day", limit: 200, windowMs: 24 * HOUR_MS },
  perPhone: { name: "booking-phone", limit: 5, windowMs: HOUR_MS },
  perPhoneDay: { name: "booking-phone-day", limit: 10, windowMs: 24 * HOUR_MS },
  perProfessional: { name: "booking-professional", limit: 40, windowMs: HOUR_MS },
} as const satisfies Record<string, RateLimitRule>;

/**
 * Règles de l'entrée dans la salle de visio (ticket 022-b, CA6). Chaque entrée crée un jeton et, la première fois,
 * une salle chez LiveKit : on borne pour éviter l'abus et la facture, sans gêner une séance où le réseau coupe
 * souvent (chaque reconnexion après expiration du jeton redemande l'entrée).
 * - par adresse IP, large (adresses partagées des opérateurs mobiles) : 60 par quart d'heure ;
 * - par lien personnel ou par rendez-vous côté professionnel : 30 par quart d'heure (une entrée toutes les
 *   30 secondes en moyenne : bien plus qu'une vraie séance, même sur un réseau très instable).
 */
export const VIDEO_ENTRY_RATE_LIMITS = {
  perIp: { name: "video-entry-ip", limit: 60, windowMs: 15 * MINUTE_MS },
  perSubject: { name: "video-entry-subject", limit: 30, windowMs: 15 * MINUTE_MS },
} as const satisfies Record<string, RateLimitRule>;

/** Début de la fenêtre qui contient `now`. */
export function rateLimitWindowStart(now: Date, rule: RateLimitRule): Date {
  assertValidRule(rule);
  return new Date(Math.floor(now.getTime() / rule.windowMs) * rule.windowMs);
}

/** Fin de la fenêtre qui contient `now` : le compteur peut être effacé ensuite. */
export function rateLimitWindowEnd(now: Date, rule: RateLimitRule): Date {
  return new Date(rateLimitWindowStart(now, rule).getTime() + rule.windowMs);
}

export interface RateLimitDecision {
  isAllowed: boolean;
  /** Attente avant que la règle permette de nouveau l'action (0 si elle est permise). */
  retryAfterMs: number;
}

/**
 * Décision après avoir compté l'action en cours : `countInWindow` inclut cette action.
 * Une action refusée compte quand même (un robot qui insiste reste bloqué jusqu'à la fin de la fenêtre).
 */
export function decideRateLimit(countInWindow: number, now: Date, rule: RateLimitRule): RateLimitDecision {
  assertValidRule(rule);
  const isAllowed = countInWindow <= rule.limit;
  return {
    isAllowed,
    retryAfterMs: isAllowed ? 0 : rateLimitWindowEnd(now, rule).getTime() - now.getTime(),
  };
}

function assertValidRule(rule: RateLimitRule): void {
  if (!Number.isInteger(rule.windowMs) || rule.windowMs <= 0) {
    throw new RangeError(`Fenêtre invalide pour la règle « ${rule.name} » : ${rule.windowMs} ms.`);
  }
  if (!Number.isInteger(rule.limit) || rule.limit < 1) {
    throw new RangeError(`Limite invalide pour la règle « ${rule.name} » : ${rule.limit}.`);
  }
}
