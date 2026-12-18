import { getDb } from "@rdv/db";
import { LIVEKIT_WEBHOOK_AUTH_HEADER } from "@rdv/integrations";
import { type NextRequest, NextResponse } from "next/server";
import { LIVEKIT_WEBHOOK_MAX_BODY_BYTES, readLimitedBody } from "../../../../server/read-limited-body";
import { handleLiveKitWebhook } from "../../../../server/video/livekit-webhook-handler";

const NO_STORE = { "Cache-Control": "no-store" };

function log(level: "warn" | "error", message: string, details?: Record<string, unknown>) {
  if (level === "error") console.error(message, details);
  else console.warn(message, details);
}

/**
 * Webhooks LiveKit (ticket 022-b, CA4) : `POST /api/webhooks/livekit`. Le corps est lu avec une borne de taille
 * (BUG-017 : 413 au-delà de 64 Kio, sans tout lire), puis **tel quel** avant toute lecture JSON (la signature
 * porte sur le corps brut). Clés de vérification : `LIVEKIT_API_KEY` et `LIVEKIT_API_SECRET` ; sans elles, tout
 * est refusé (401). La base n'est ouverte qu'après la signature. Traitement :
 * `server/video/livekit-webhook-handler.ts`.
 */
export async function POST(request: NextRequest) {
  const body = await readLimitedBody(request, LIVEKIT_WEBHOOK_MAX_BODY_BYTES);
  if (!body.ok) {
    log("warn", "Webhook LiveKit refusé", { reason: "BODY_TOO_LARGE" });
    return new NextResponse(null, { status: 413, headers: NO_STORE });
  }
  // L'empreinte signée par LiveKit est calculée sur le texte (`parseLiveKitWebhook` prend une chaîne, comme le
  // SDK officiel) : décodage UTF-8 ici, après la borne.
  const result = await handleLiveKitWebhook(
    new TextDecoder().decode(body.bytes),
    request.headers.get(LIVEKIT_WEBHOOK_AUTH_HEADER),
    {
      // Lue seulement après la signature : sans base configurée, un envoi non signé reçoit 401, pas 500.
      get db() {
        return getDb();
      },
      credentials: {
        apiKey: process.env.LIVEKIT_API_KEY ?? "",
        apiSecret: process.env.LIVEKIT_API_SECRET ?? "",
      },
      log,
    },
  );
  return new NextResponse(null, { status: result.status, headers: NO_STORE });
}
