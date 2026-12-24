import { getDb } from "@rdv/db";
import { WHATSAPP_SIGNATURE_HEADER, readWhatsAppSubscriptionChallenge } from "@rdv/integrations";
import { type NextRequest, NextResponse } from "next/server";
import { WHATSAPP_WEBHOOK_MAX_BODY_BYTES, readLimitedBody } from "../../../../server/read-limited-body";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { notifyProfessionalAfterResponse } from "../../../../server/push/pro-push-notifier";
import { handleWhatsAppWebhook } from "../../../../server/whatsapp/whatsapp-webhook-handler";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Webhook WhatsApp (ticket 021-d, CA1) : `GET /api/webhooks/whatsapp` vérifie l'abonnement déclaré dans l'appli Meta
 * (jeton `WHATSAPP_VERIFY_TOKEN` ; sans lui, refus) ; `POST` reçoit les événements. Le corps est lu **en octets,
 * tels que reçus**, avec une borne de taille (BUG-017 : 413 au-delà de 1 Mio, sans tout lire), avant toute lecture
 * JSON (la signature porte sur le corps brut, clé `WHATSAPP_APP_SECRET` ; sans elle, tout est refusé). La base
 * n'est ouverte qu'après la signature. Traitement : `server/whatsapp/whatsapp-webhook-handler.ts`.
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

function log(level: "warn" | "error", message: string, details?: Record<string, unknown>) {
  if (level === "error") console.error(message, details);
  else console.warn(message, details);
}

export async function POST(request: NextRequest) {
  const body = await readLimitedBody(request, WHATSAPP_WEBHOOK_MAX_BODY_BYTES);
  if (!body.ok) {
    log("warn", "Webhook WhatsApp refusé", { reason: "BODY_TOO_LARGE" });
    return new NextResponse(null, { status: 413, headers: NO_STORE });
  }
  const result = await handleWhatsAppWebhook(body.bytes, request.headers.get(WHATSAPP_SIGNATURE_HEADER), {
    // Lue seulement après la signature : sans base configurée, un envoi non signé reçoit 401, pas 500.
    get db() {
      return getDb();
    },
    appSecret: process.env.WHATSAPP_APP_SECRET ?? "",
    // BUG-031 : la même clé que l'envoi des codes de connexion ; lue elle aussi seulement après la signature.
    get hashKey() {
      return rateLimitHashKey(process.env);
    },
    now: () => new Date(),
    log,
    // Ticket 024 : « Je confirme » / « J'annule » du rappel préviennent le professionnel, après la réponse à Meta.
    onClientReply: ({ appointmentId, professionalId, status }) =>
      notifyProfessionalAfterResponse({
        event: status === "CONFIRMED" ? "CONFIRMED" : "CANCELLED",
        professionalId,
        appointmentId,
      }),
  });
  return new NextResponse(null, { status: result.status, headers: NO_STORE });
}
