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
   * Tout autre refus (trop tôt, terminé, annulé, salle pleine, service injoignable, réseau coupé…) : message
   * général pour l'instant ; chaque refus aura sa page au ticket 022-e. `reason` : code du serveur, ou `NETWORK`.
   */
  | { kind: "REFUSED"; reason: string };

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
