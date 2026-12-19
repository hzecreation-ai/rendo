/**
 * État d'envoi d'un code de connexion WhatsApp (ticket 027-f ; avis de l'architecte du 2026-12-19, partie 2).
 *
 * Meta peut accepter l'envoi d'un code, puis dire quelques secondes plus tard, par un statut « failed » du webhook,
 * qu'il n'a pas pu être remis (code 131026 : numéro sans WhatsApp, conditions non acceptées ou application trop
 * ancienne). L'écran du code demande alors l'état du message pendant un court moment, et « Recevoir un nouveau
 * code » ne renvoie rien si le dernier code de ce numéro a échoué ainsi dans les 24 heures.
 */

/** Statut d'un message de code chez Meta (`AuthCodeMessage.status`). */
export type AuthCodeMessageStatus = "SENT" | "DELIVERED" | "READ" | "FAILED";

/** Ce que l'écran du code peut savoir d'un envoi ; jamais le numéro ni le code. */
export type AuthCodeDelivery =
  /** Meta n'a encore rien dit (ou seulement « parti ») : on redemande plus tard. */
  | "PENDING"
  /** Remis ou lu : on cesse de demander. */
  | "DELIVERED"
  /** Échec 131026 : encadré « ce numéro ne semble pas avoir WhatsApp » (maquette C6, 4g). */
  | "NO_WHATSAPP"
  /** Autre échec : encadré « envoi impossible » (4h). */
  | "FAILED"
  /** Identifiant inconnu, mal formé ou expiré : on cesse de demander, sans rien afficher. */
  | "UNKNOWN";

/** Durée de conservation de l'état d'un envoi (`AuthCodeMessage.expiresAt`) ; effacé ensuite par la purge. */
export const AUTH_CODE_MESSAGE_RETENTION_MS = 24 * 60 * 60 * 1000;

/** Intervalle entre deux demandes de l'état par l'écran du code. */
export const AUTH_CODE_DELIVERY_POLL_INTERVAL_MS = 3_000;

/** Durée au-delà de laquelle l'écran du code ne demande plus l'état (le lien vers l'e-mail reste la sortie). */
export const AUTH_CODE_DELIVERY_POLL_MAX_MS = 30_000;

/** Code d'erreur de Meta « message non remis » (numéro sans WhatsApp…), tel que le webhook l'enregistre. */
export const META_NOT_ON_WHATSAPP_ERROR_CODE = "131026";

/** Rang des statuts : un statut ne remplace qu'un statut de rang plus bas (jamais de retour en arrière). */
const STATUS_RANK: Readonly<Record<Exclude<AuthCodeMessageStatus, "FAILED">, number>> = {
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
};

/**
 * Nouveau statut après un statut reçu par le webhook, ou `null` s'il ne change pas : même règle que les rappels
 * (`nextReminderStatusOnDelivery`). `FAILED` ne remplace que `SENT` ; un statut final ne change plus.
 */
export function nextAuthCodeMessageStatus(
  current: AuthCodeMessageStatus,
  incoming: AuthCodeMessageStatus,
): AuthCodeMessageStatus | null {
  if (current === "FAILED") return null;
  if (incoming === "FAILED") return current === "SENT" ? "FAILED" : null;
  return STATUS_RANK[incoming] > STATUS_RANK[current] ? incoming : null;
}

/** Ce que l'écran doit savoir d'un message de code (`null` : introuvable). */
export function authCodeDeliveryOf(
  message: { status: AuthCodeMessageStatus; errorCode: string | null } | null,
): AuthCodeDelivery {
  if (!message) return "UNKNOWN";
  switch (message.status) {
    case "SENT":
      return "PENDING";
    case "DELIVERED":
    case "READ":
      return "DELIVERED";
    case "FAILED":
      return message.errorCode === META_NOT_ON_WHATSAPP_ERROR_CODE ? "NO_WHATSAPP" : "FAILED";
  }
}

/** Vrai si l'écran doit cesser de demander l'état (réponse définitive). */
export function isAuthCodeDeliveryFinal(delivery: AuthCodeDelivery): boolean {
  return delivery !== "PENDING";
}

/**
 * Vrai s'il reste du temps pour une nouvelle demande : la suivante partirait encore dans les 30 secondes qui
 * suivent l'arrivée sur l'écran du code (`elapsedMs` : temps déjà écoulé).
 */
export function canPollAuthCodeDeliveryAgain(elapsedMs: number): boolean {
  return elapsedMs + AUTH_CODE_DELIVERY_POLL_INTERVAL_MS <= AUTH_CODE_DELIVERY_POLL_MAX_MS;
}

/** Forme d'un identifiant d'envoi (UUID) : toute autre valeur est refusée avant de toucher la base. */
const DELIVERY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isAuthCodeDeliveryId(value: unknown): value is string {
  return typeof value === "string" && DELIVERY_ID_PATTERN.test(value);
}
