import { getDb } from "@rdv/db";
import { WHATSAPP_SIGNATURE_HEADER, readWhatsAppSubscriptionChallenge } from "@rdv/integrations";
import { type NextRequest, NextResponse } from "next/server";
import { handleWhatsAppWebhook } from "../../../../server/whatsapp/whatsapp-webhook-handler";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Webhook WhatsApp (ticket 021-d, CA1) : `GET /api/webhooks/whatsapp` vérifie l'abonnement déclaré dans l'appli Meta
 * (jeton `WHATSAPP_VERIFY_TOKEN` ; sans lui, refus) ; `POST` reçoit les événements. Le corps est lu **tel quel**
 * avant toute lecture JSON (la signature porte sur le corps brut, clé `WHATSAPP_APP_SECRET` ; sans elle, tout est
 * refusé). Traitement : `server/whatsapp/whatsapp-webhook-handler.ts`.
 */
export function GET(request: NextRequest) {
  const challenge = readWhatsAppSubscriptionChallenge(
    request.nextUrl.searchParams,
    process.env.WHATSAPP_VERIFY_TOKEN ?? "",
  );
  if (challenge === null) return new NextResponse(null, { status: 403, headers: NO_STORE });
  return new NextResponse(challenge, {
    status: 200,
    headers: { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(request: NextRequest) {
  const result = await handleWhatsAppWebhook(
    await request.text(),
    request.headers.get(WHATSAPP_SIGNATURE_HEADER),
    {
      db: getDb(),
      appSecret: process.env.WHATSAPP_APP_SECRET ?? "",
      now: () => new Date(),
      log(level, message, details) {
        if (level === "error") console.error(message, details);
        else console.warn(message, details);
      },
      // Ticket 024 : la notification au professionnel se branchera ici (`onClientReply`).
    },
  );
  return new NextResponse(null, { status: result.status, headers: NO_STORE });
}
