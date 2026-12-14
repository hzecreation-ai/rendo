import { readVapidKeys } from "@/essai-006/trial-config";
import { isAllowedPushEndpoint, isTrialDelaySec, sendEmptyPush } from "@/essai-006/web-push-trial";

// ESSAI JETABLE du ticket 006 : envoie une notification, tout de suite ou après un délai (le temps de
// fermer l'appli). Rien n'est enregistré : l'abonnement est renvoyé par la page à chaque demande.
export const dynamic = "force-dynamic";

/** Plafond d'envois en attente (évite qu'un inconnu remplisse la mémoire du serveur). */
const MAX_PENDING_SENDS = 20;
let pendingSends = 0;

function reply(status: number, result: string): Response {
  return Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request): Promise<Response> {
  const keys = readVapidKeys();
  if (!keys) return reply(503, "not-configured");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400, "invalid-body");
  }
  const { endpoint, delaySec } = (body ?? {}) as { endpoint?: unknown; delaySec?: unknown };
  if (typeof endpoint !== "string" || !isAllowedPushEndpoint(endpoint) || !isTrialDelaySec(delaySec)) {
    return reply(400, "invalid-body");
  }
  if (pendingSends >= MAX_PENDING_SENDS) return reply(429, "too-many");

  // Adresse de contact demandée par les services de notification : l'adresse du site lui-même.
  const subject = new URL(request.url).origin.replace(/^http:/, "https:");
  const send = async () => {
    try {
      const status = await sendEmptyPush(endpoint, keys, subject);
      // Journal sans l'adresse d'abonnement (propre à un téléphone).
      console.info(`[essai-006] notification envoyée après ${delaySec} s : réponse ${status}`);
      return status;
    } catch {
      console.info(`[essai-006] notification après ${delaySec} s : service injoignable`);
      return 0;
    }
  };

  if (delaySec === 0) {
    const status = await send();
    return status >= 200 && status < 300 ? reply(200, "sent") : reply(502, `push-service-${status}`);
  }
  pendingSends += 1;
  setTimeout(() => {
    void send().finally(() => {
      pendingSends -= 1;
    });
  }, delaySec * 1000);
  return reply(202, "scheduled");
}
