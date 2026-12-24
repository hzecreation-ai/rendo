/**
 * Lecture bornée du corps d'une requête (BUG-017, BUG-040), pour toute route qui en lit un : un corps plus grand que
 * `maxBytes` est refusé **sans être lu en entier**, avant toute vérification de signature et toute base.
 *
 * - `Content-Length` annoncé au-delà de la borne : refus immédiat, sans rien lire.
 * - Sinon (envoi « chunked » sans `Content-Length`, ou longueur annoncée fausse) : le flux est lu en comptant les
 *   octets, et la lecture s'arrête (flux annulé) dès que la borne est dépassée.
 *
 * Le corps est rendu en **octets**, tels que reçus : la signature se calcule dessus, avant tout décodage.
 */
/** Borne du webhook WhatsApp : 1 Mio, très au-dessus d'un lot d'événements de Meta (quelques Ko). */
export const WHATSAPP_WEBHOOK_MAX_BODY_BYTES = 1024 * 1024;
/** Borne du webhook LiveKit : 64 Kio ; un événement (salle, participant) pèse environ 1 Ko. */
export const LIVEKIT_WEBHOOK_MAX_BODY_BYTES = 64 * 1024;
/** Borne de l'entrée en visio : 1 Kio ; un jeton ou un identifiant de rendez-vous pèse moins de 100 octets. */
export const VIDEO_ENTRY_MAX_BODY_BYTES = 1024;

export type LimitedBodyResult = { ok: true; bytes: Uint8Array } | { ok: false; reason: "TOO_LARGE" };

export async function readLimitedBody(request: Request, maxBytes: number): Promise<LimitedBodyResult> {
  const declared = request.headers.get("content-length");
  if (declared !== null && /^\d+$/.test(declared.trim()) && Number(declared.trim()) > maxBytes) {
    return { ok: false, reason: "TOO_LARGE" };
  }
  if (!request.body) return { ok: true, bytes: new Uint8Array(0) };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      // On n'attend pas la fin de l'annulation : le reste du flux n'est jamais lu.
      reader.cancel().catch(() => undefined);
      return { ok: false, reason: "TOO_LARGE" };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}
