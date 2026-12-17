/**
 * Demande d'un jeton d'accès à la salle, depuis le navigateur (ticket 022-c) : `POST /api/visio/entree` (ticket
 * 022-b). Le client envoie le jeton de son lien `/visio/{jeton}`, le professionnel l'identifiant de son rendez-vous.
 * Le jeton d'accès reçu n'est gardé qu'en mémoire, le temps d'entrer ; il n'est jamais écrit dans un journal.
 */

export const VIDEO_ENTRY_PATH = "/api/visio/entree";

export type VideoEntryBody = { token: string } | { appointmentId: string };

export type VideoEntryResult =
  | { kind: "GRANTED"; token: string; serverUrl: string }
  /**
   * Lien plus valable (expiré, inconnu) : la page, rechargée, montre « lien plus valable » (C4), comme le veut
   * l'avis du PO sur 022-b (« Revenir dans la visio » après la fermeture).
   */
  | { kind: "LINK_INVALID" }
  /**
   * Tout autre refus (trop tôt, terminé, annulé, salle pleine, service injoignable, réseau coupé…), montré selon
   * `entryRefusalScreen` (ticket 022-e). `reason` : code du serveur, `NETWORK`, ou `HTTP_<statut>`.
   */
  | { kind: "REFUSED"; reason: string };

/**
 * Ce que montre l'écran après un refus d'entrer (ticket 022-e, CA3 ; maquette `c5-visio.md`, tableau 2.4) :
 * - `RELOAD` : l'état du rendez-vous a changé depuis l'affichage (trop tôt, terminé, annulé, lien plus valable,
 *   session du professionnel finie…) ; la page, rechargée, montre la bonne page, calculée par le serveur ;
 * - `ROOM_FULL` : page « déjà deux personnes », avec « Réessayer » ;
 * - `SERVER_UNAVAILABLE` : `video.error.serverUnavailable` sous le bouton d'entrée, qui réessaie (service de visio
 *   injoignable, trop de demandes, réseau coupé, réponse illisible).
 */
export type EntryRefusalScreen = "RELOAD" | "ROOM_FULL" | "SERVER_UNAVAILABLE";

const RELOAD_REASONS = new Set([
  "LINK_INVALID",
  "NOT_FOUND",
  "NOT_VIDEO",
  "CANCELLED",
  "TOO_EARLY",
  "ENDED",
  "UNAUTHENTICATED",
  "PRO_NOT_READY",
]);

export function entryRefusalScreen(reason: string): EntryRefusalScreen {
  if (reason === "ROOM_FULL") return "ROOM_FULL";
  return RELOAD_REASONS.has(reason) ? "RELOAD" : "SERVER_UNAVAILABLE";
}

/** Lit la réponse de la route d'entrée (statut HTTP et corps JSON déjà lu, ou `null` s'il est illisible). */
export function readVideoEntryResponse(status: number, body: unknown): VideoEntryResult {
  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  if (
    status === 200 &&
    record.ok === true &&
    typeof record.token === "string" &&
    record.token !== "" &&
    typeof record.serverUrl === "string" &&
    record.serverUrl !== ""
  ) {
    return { kind: "GRANTED", token: record.token, serverUrl: record.serverUrl };
  }
  const reason = typeof record.reason === "string" ? record.reason : `HTTP_${status}`;
  return reason === "LINK_INVALID" ? { kind: "LINK_INVALID" } : { kind: "REFUSED", reason };
}

/** Demande l'entrée ; une coupure du réseau donne un refus `NETWORK`, jamais une exception. */
export async function requestVideoEntry(
  body: VideoEntryBody,
  fetchImpl: typeof fetch = fetch,
): Promise<VideoEntryResult> {
  try {
    const response = await fetchImpl(VIDEO_ENTRY_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "same-origin",
    });
    let json: unknown = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }
    return readVideoEntryResponse(response.status, json);
  } catch {
    return { kind: "REFUSED", reason: "NETWORK" };
  }
}
