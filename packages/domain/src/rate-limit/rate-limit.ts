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
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * Règles de la connexion du professionnel (valeurs du ticket 008, partie « Décisions »).
 * - envoi d'un code : 5 par adresse e-mail et 20 par adresse IP, par quart d'heure ; 10 par adresse e-mail et par
 *   jour, comme par numéro WhatsApp (BUG-041) ;
 * - saisie d'un code : 60 essais par adresse IP par quart d'heure (chaque code n'en permet que 3).
 * L'adresse IP est large : au Maroc, beaucoup de téléphones partagent la même adresse de l'opérateur.
 */
export const PRO_LOGIN_RATE_LIMITS = {
  sendCodePerEmail: { name: "pro-login-send-email", limit: 5, windowMs: 15 * MINUTE_MS },
  sendCodePerEmailDay: { name: "pro-login-send-email-day", limit: 10, windowMs: DAY_MS },
  sendCodePerIp: { name: "pro-login-send-ip", limit: 20, windowMs: 15 * MINUTE_MS },
  verifyCodePerIp: { name: "pro-login-verify-ip", limit: 60, windowMs: 15 * MINUTE_MS },
} as const satisfies Record<string, RateLimitRule>;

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

/**
 * Règles des codes de connexion envoyés sur WhatsApp (ticket 027-a, CA5 ; avis de l'architecte du 2026-12-19,
 * partie 7). Les **mêmes compteurs** pour C6, C7 « ajouter le numéro », P1, P2 et P9 : la clé est le numéro E.164
 * (ou l'adresse IP), jamais l'écran. Chaque code coûte ≈ 0,23 DH (plus vers l'étranger).
 * - par numéro : 3 codes par quart d'heure et 10 par jour ;
 * - par adresse IP, large (adresses partagées des opérateurs mobiles) : 10 par quart d'heure et 50 par jour ;
 * - saisie d'un code : la règle de P1 (60 essais par adresse IP et par quart d'heure), reprise telle quelle.
 * Le plafond général (tous numéros confondus) est à part : `waAuthDailyCapRule`.
 */
export const WHATSAPP_CODE_RATE_LIMITS = {
  sendCodePerPhone: { name: "wa-code-send-phone", limit: 3, windowMs: 15 * MINUTE_MS },
  sendCodePerPhoneDay: { name: "wa-code-send-phone-day", limit: 10, windowMs: DAY_MS },
  sendCodePerIp: { name: "wa-code-send-ip", limit: 10, windowMs: 15 * MINUTE_MS },
  // Décision de l'architecte du 2026-12-19 : 15 (au lieu de 50), au plus 30 % du plafond général par défaut.
  sendCodePerIpDay: { name: "wa-code-send-ip-day", limit: 15, windowMs: DAY_MS },
  verifyCodePerIp: PRO_LOGIN_RATE_LIMITS.verifyCodePerIp,
} as const satisfies Record<string, RateLimitRule>;

/**
 * Règles du second facteur de l'administration (ticket 059-g). Chaque essai compte, juste ou faux, code de
 * l'application ou code de secours, mise en place comprise. Les limites valent pour toutes les sessions du compte ;
 * déblocage : `docs/deploiement.md`, « Débloquer l'accès à l'administration ». Un essai refusé par une limite du quart
 * d'heure ne compte pas dans la journée.
 * - par compte : 5 par quart d'heure et 50 par jour (une journée de travail redemande un code tous les quarts d'heure) ;
 * - par adresse IP : 10 par quart d'heure.
 */
export const ADMIN_CODE_RATE_LIMITS = {
  perAccount: { name: "admin-code-account", limit: 5, windowMs: 15 * MINUTE_MS },
  perAccountDay: { name: "admin-code-account-day", limit: 50, windowMs: DAY_MS },
  perIp: { name: "admin-code-ip", limit: 10, windowMs: 15 * MINUTE_MS },
} as const satisfies Record<string, RateLimitRule>;

/**
 * Plafond général des codes WhatsApp par 24 h (fenêtre fixe), tous numéros et tous écrans confondus : valeur par
 * défaut du réglage `WA_AUTH_DAILY_CAP`. Meta limite un compte neuf à 250 destinataires par 24 h, **partagés avec
 * les rappels** : 50 codes laissent la place aux rappels et bornent le pire cas à ≈ 12 DH par jour. À remonter
 * quand Meta relève la limite du compte.
 *
 * Règle durable (architecte, 2026-12-19) : la limite par adresse IP sur 24 h reste **au plus 30 %** de ce plafond,
 * pour qu'il faille au moins quatre adresses IP pour couper l'envoi des codes à tout le site.
 */
export const WA_AUTH_DAILY_CAP_DEFAULT = 50;

/** Part du plafond général permise vers des numéros non marocains (tarifs plus chers). Comprise dans les 50. */
export const WA_AUTH_FOREIGN_DAILY_CAP = 10;

/** Sujet unique des compteurs du plafond général (un seul compteur pour tout le site). */
export const WA_AUTH_DAILY_CAP_SUBJECT = "all";

/** Règle du plafond général pour la valeur réglée. */
export function waAuthDailyCapRule(cap: number): RateLimitRule {
  return { name: "wa-code-daily-cap", limit: cap, windowMs: DAY_MS };
}

/** Règle du plafond des numéros non marocains (comptée en plus du plafond général). */
export const WA_AUTH_FOREIGN_DAILY_CAP_RULE: RateLimitRule = {
  name: "wa-code-daily-cap-foreign",
  limit: WA_AUTH_FOREIGN_DAILY_CAP,
  windowMs: DAY_MS,
};

/**
 * Valeur du réglage `WA_AUTH_DAILY_CAP` : un entier d'au moins 1 ; absente ou illisible, la valeur par défaut
 * (la production ne s'arrête pas pour une variable mal écrite).
 */
export function readWaAuthDailyCap(value: string | undefined): number {
  const trimmed = (value ?? "").trim();
  if (!/^[0-9]+$/.test(trimmed)) return WA_AUTH_DAILY_CAP_DEFAULT;
  const cap = Number(trimmed);
  return Number.isSafeInteger(cap) && cap >= 1 ? cap : WA_AUTH_DAILY_CAP_DEFAULT;
}

/**
 * Alerte à écrire au journal quand le plafond général se remplit : une seule fois à 80 %, une seule fois à 100 %
 * (le compteur passe exactement par ces valeurs). `count` est le total de la fenêtre, envoi en cours compris.
 */
export function waAuthCapAlert(count: number, cap: number): "80" | "100" | null {
  if (count === cap) return "100";
  const eightyPercent = Math.ceil(cap * 0.8);
  if (count === eightyPercent && eightyPercent < cap) return "80";
  return null;
}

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
