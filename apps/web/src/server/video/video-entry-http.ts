import type { VideoEntryOutcome } from "./video-entry";

/**
 * Forme HTTP de l'entrée dans la salle (`POST /api/visio/entree`, ticket 022-b) : lecture du corps et réponse.
 * Sans Next.js, pour être testée seule.
 *
 * Corps attendu (JSON, `Content-Type: application/json`) :
 * - client : `{ "token": "<jeton du lien /visio/{jeton}>" }` ;
 * - professionnel connecté : `{ "appointmentId": "<uuid>" }` (la session dit qui il est).
 *
 * Réponse (`Cache-Control: private, no-store`) :
 * - 200 `{ ok: true, role, token, serverUrl, expiresAt }` ;
 * - refus `{ ok: false, reason, … }` : 400 `BAD_REQUEST`, 401 `UNAUTHENTICATED`, 403 `PRO_NOT_READY`,
 *   404 `LINK_INVALID` / `NOT_FOUND`, 409 `NOT_VIDEO` / `CANCELLED` / `TOO_EARLY` (avec `opensAt`, `opensOnDate`,
 *   `opensAtTime`) / `ENDED` / `ROOM_FULL`, 429 `RATE_LIMITED` (en-tête `Retry-After`), 503 `VIDEO_UNAVAILABLE`.
 * Aucun texte affichable : l'écran C5 (ticket 022-c) traduit la raison.
 */

/** Taille maximale du corps lu : un jeton et un identifiant tiennent largement. */
export const MAX_VIDEO_ENTRY_BODY_LENGTH = 1024;

export type VideoEntryBody =
  { kind: "client"; token: string } | { kind: "professional"; appointmentId: string };

/** Lit le corps reçu ; `null` s'il est illisible, trop long, ou ne porte ni l'un ni l'autre (ou les deux). */
export function readVideoEntryBody(rawBody: string): VideoEntryBody | null {
  if (rawBody.length > MAX_VIDEO_ENTRY_BODY_LENGTH) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
  const { token, appointmentId } = parsed as Record<string, unknown>;
  const hasToken = typeof token === "string" && token.length > 0;
  const hasAppointment = typeof appointmentId === "string" && appointmentId.length > 0;
  if (hasToken === hasAppointment) return null;
  return hasToken
    ? { kind: "client", token: token as string }
    : { kind: "professional", appointmentId: appointmentId as string };
}

/** Le corps est-il annoncé en JSON ? (un formulaire d'un autre site ne peut pas l'envoyer sans permission) */
export function isJsonContentType(contentType: string | null): boolean {
  return (contentType ?? "").split(";")[0]!.trim().toLowerCase() === "application/json";
}

export type VideoEntryHttpRefusal = "BAD_REQUEST" | "UNAUTHENTICATED" | "PRO_NOT_READY";

export interface VideoEntryHttpResponse {
  status: number;
  body: Record<string, unknown>;
  /** Secondes à attendre (refus `RATE_LIMITED`), pour l'en-tête `Retry-After`. */
  retryAfterSec?: number;
}

const REFUSAL_STATUS: Record<string, number> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  PRO_NOT_READY: 403,
  LINK_INVALID: 404,
  NOT_FOUND: 404,
  NOT_VIDEO: 409,
  CANCELLED: 409,
  TOO_EARLY: 409,
  ENDED: 409,
  ROOM_FULL: 409,
  RATE_LIMITED: 429,
  VIDEO_UNAVAILABLE: 503,
};

/** Refus propre à HTTP (corps illisible, pas de session…), avant même le parcours d'entrée. */
export function httpRefusal(reason: VideoEntryHttpRefusal): VideoEntryHttpResponse {
  return { status: REFUSAL_STATUS[reason]!, body: { ok: false, reason } };
}

/** Réponse HTTP d'une issue du parcours d'entrée. */
export function toVideoEntryHttpResponse(outcome: VideoEntryOutcome): VideoEntryHttpResponse {
  if (outcome.kind === "granted") {
    return {
      status: 200,
      body: {
        ok: true,
        role: outcome.role,
        token: outcome.token,
        serverUrl: outcome.serverUrl,
        expiresAt: outcome.expiresAt.toISOString(),
      },
    };
  }
  const status = REFUSAL_STATUS[outcome.reason]!;
  if (outcome.reason === "RATE_LIMITED") {
    const retryAfterSec = Math.max(1, Math.ceil(outcome.retryAfterMs / 1000));
    return { status, body: { ok: false, reason: outcome.reason, retryAfterSec }, retryAfterSec };
  }
  if (outcome.reason === "TOO_EARLY") {
    const { opensAt, opensOnDate, opensAtTime } = outcome;
    return { status, body: { ok: false, reason: outcome.reason, opensAt, opensOnDate, opensAtTime } };
  }
  return { status, body: { ok: false, reason: outcome.reason } };
}
