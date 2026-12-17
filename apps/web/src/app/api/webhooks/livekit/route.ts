import { getDb } from "@rdv/db";
import { LIVEKIT_WEBHOOK_AUTH_HEADER } from "@rdv/integrations";
import { type NextRequest, NextResponse } from "next/server";
import { handleLiveKitWebhook } from "../../../../server/video/livekit-webhook-handler";

/**
 * Webhooks LiveKit (ticket 022-b, CA4) : `POST /api/webhooks/livekit`. Le corps est lu **tel quel** avant toute
 * lecture JSON (la signature porte sur le corps brut). Clés de vérification : `LIVEKIT_API_KEY` et
 * `LIVEKIT_API_SECRET` ; sans elles, tout est refusé (401). Traitement : `server/video/livekit-webhook-handler.ts`.
 */
export async function POST(request: NextRequest) {
  const result = await handleLiveKitWebhook(
    await request.text(),
    request.headers.get(LIVEKIT_WEBHOOK_AUTH_HEADER),
    {
      db: getDb(),
      credentials: {
        apiKey: process.env.LIVEKIT_API_KEY ?? "",
        apiSecret: process.env.LIVEKIT_API_SECRET ?? "",
      },
      log(level, message, details) {
        if (level === "error") console.error(message, details);
        else console.warn(message, details);
      },
    },
  );
  return new NextResponse(null, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
