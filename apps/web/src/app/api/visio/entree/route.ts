import { getDb } from "@rdv/db";
import { type NextRequest, NextResponse } from "next/server";
import { requestLocale } from "../../../../server/agenda/agenda-request-context";
import { clientIpFrom } from "../../../../server/client-ip";
import { isVideoVisible } from "../../../../server/feature-flags";
import { readReadyProForApi } from "../../../../server/pro-guard";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { VIDEO_ENTRY_MAX_BODY_BYTES, readLimitedBody } from "../../../../server/read-limited-body";
import { type VideoEntryRequest, enterVideoRoom } from "../../../../server/video/video-entry";
import {
  type VideoEntryHttpResponse,
  httpRefusal,
  isJsonContentType,
  readVideoEntryBody,
  toVideoEntryHttpResponse,
} from "../../../../server/video/video-entry-http";
import { createVideoEntryServices, getVideoService } from "../../../../server/video/video-services";

/** Réponse jamais gardée en cache : elle porte un jeton d'accès propre à une personne. */
const NO_STORE = { "Cache-Control": "private, no-store" };

function respond({ status, body, retryAfterSec }: VideoEntryHttpResponse): NextResponse {
  const headers: Record<string, string> = { ...NO_STORE };
  if (retryAfterSec !== undefined) headers["Retry-After"] = String(retryAfterSec);
  return NextResponse.json(body, { status, headers });
}

/**
 * Entrer dans la salle de visio d'un rendez-vous (ticket 022-b, CA1 à CA3, CA6) : `POST /api/visio/entree`.
 * Le client envoie le jeton de son lien `/visio/{jeton}` ; le professionnel connecté envoie l'identifiant de son
 * rendez-vous. Forme du corps et des réponses : `server/video/video-entry-http.ts`. Le jeton reçu et le jeton
 * d'accès rendu ne sont jamais écrits dans un journal. Le corps est lu avec une borne de taille (BUG-040 : 413
 * au-delà de 1 Kio, sans tout lire), avant la session et la base.
 *
 * Interrupteur `VIDEO_VISIBLE` éteint (défaut, ticket 022-c) : 404 `NOT_FOUND`, comme l'écran C5 ; aucune salle
 * n'est créée tant que la visio est cachée.
 */
export async function POST(request: NextRequest) {
  if (!isVideoVisible())
    return NextResponse.json({ ok: false, reason: "NOT_FOUND" }, { status: 404, headers: NO_STORE });
  if (!isJsonContentType(request.headers.get("content-type"))) return respond(httpRefusal("BAD_REQUEST"));
  const received = await readLimitedBody(request, VIDEO_ENTRY_MAX_BODY_BYTES);
  if (!received.ok) return respond(httpRefusal("BODY_TOO_LARGE"));
  const body = readVideoEntryBody(new TextDecoder().decode(received.bytes));
  if (!body) return respond(httpRefusal("BAD_REQUEST"));

  const ip = clientIpFrom(request.headers);
  const locale = await requestLocale();
  let entry: VideoEntryRequest;
  if (body.kind === "client") {
    entry = { kind: "client", token: body.token, ip, locale };
  } else {
    const access = await readReadyProForApi();
    if (!access.isAllowed) {
      return respond(httpRefusal(access.status === 401 ? "UNAUTHENTICATED" : "PRO_NOT_READY"));
    }
    entry = {
      kind: "professional",
      professionalId: access.professional.id,
      appointmentId: body.appointmentId,
      ip,
      locale,
    };
  }

  try {
    const services = createVideoEntryServices({
      db: getDb(),
      video: getVideoService(),
      rateLimitHashKey: rateLimitHashKey(process.env),
    });
    return respond(toVideoEntryHttpResponse(await enterVideoRoom(entry, services)));
  } catch (error) {
    console.error("Visio : entrée impossible", { name: (error as Error | null)?.name });
    return NextResponse.json({ ok: false, reason: "VIDEO_UNAVAILABLE" }, { status: 503, headers: NO_STORE });
  }
}
