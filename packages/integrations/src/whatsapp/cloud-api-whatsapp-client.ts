/**
 * Vrai client WhatsApp : WhatsApp Cloud API de Meta, en direct (ADR 004 ; ticket 021-a, CA2).
 * Écrit au ticket 021-a, **branché seulement au ticket 021-z** (`WHATSAPP_MODE=real`) ; jamais appelé en test
 * (les tests lui passent une fausse fonction `fetch`).
 *
 * Documentation officielle de Meta, lue le 2026-12-16 :
 * - envoi d'un modèle (`POST /<VERSION>/<PHONE_NUMBER_ID>/messages`, `type: "template"`, variables du corps
 *   par position ou par nom, réponse `messages[0].id`) :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/utility-templates/utility-templates
 *   et https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages
 * - variable d'un bouton « lien » (`type: "button"`, `sub_type: "url"`, `index`, valeur encodée en URL) :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components
 * - codes d'erreur (« construire la gestion des erreurs sur `code` ») :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes
 * - version de l'API Graph : v27.0, la plus récente du journal des versions de Meta à cette date.
 */
import {
  type WhatsAppClient,
  type WhatsAppSendErrorKind,
  type WhatsAppSendResult,
  type WhatsAppTemplateMessage,
  WhatsAppSendError,
} from "./whatsapp-client";

/** Version de l'API Graph de Meta, vérifiée le 2026-12-16 (à revérifier au ticket 021-z). */
export const WHATSAPP_GRAPH_API_VERSION = "v27.0";

/** Délai d'attente par défaut d'un envoi : au-delà, l'envoi est compté comme une panne (`UNAVAILABLE`). */
export const DEFAULT_WHATSAPP_TIMEOUT_MS = 10_000;

export interface CloudApiWhatsAppClientOptions {
  /** Jeton permanent de l'utilisateur système (variable `WHATSAPP_TOKEN`) ; jamais écrit dans un journal. */
  accessToken: string;
  /** Identifiant du numéro d'envoi chez Meta (variable `WHATSAPP_PHONE_NUMBER_ID`). */
  phoneNumberId: string;
  timeoutMs?: number;
  /** Remplacée seulement par les tests. */
  fetch?: typeof fetch;
}

/** Codes d'erreur de Meta classés par cause (page « Error codes », lue le 2026-12-16). */
const NOT_ON_WHATSAPP_CODES = new Set([131026]);
const RATE_LIMITED_CODES = new Set([4, 80007, 130429, 131048, 131056, 131064]);
const UNAVAILABLE_CODES = new Set([1, 2, 131000, 131016, 133004]);

/** Classe un code d'erreur de Meta ; tout code inconnu est un refus (inutile de réessayer tel quel). */
export function classifyWhatsAppErrorCode(code: number): WhatsAppSendErrorKind {
  if (NOT_ON_WHATSAPP_CODES.has(code)) return "NOT_ON_WHATSAPP";
  if (RATE_LIMITED_CODES.has(code)) return "RATE_LIMITED";
  if (UNAVAILABLE_CODES.has(code)) return "UNAVAILABLE";
  return "REJECTED";
}

export class CloudApiWhatsAppClient implements WhatsAppClient {
  private readonly endpoint: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: CloudApiWhatsAppClientOptions) {
    if (!options.accessToken || !options.phoneNumberId) {
      throw new Error("Client WhatsApp réel : jeton ou identifiant du numéro manquant.");
    }
    this.endpoint = `https://graph.facebook.com/${WHATSAPP_GRAPH_API_VERSION}/${encodeURIComponent(options.phoneNumberId)}/messages`;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_WHATSAPP_TIMEOUT_MS;
    this.fetchFn = options.fetch ?? fetch;
  }

  async sendTemplate(message: WhatsAppTemplateMessage): Promise<WhatsAppSendResult> {
    let response: Response;
    try {
      response = await this.fetchFn(this.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildTemplateRequestBody(message)),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === "TimeoutError";
      throw new WhatsAppSendError(
        "UNAVAILABLE",
        isTimeout
          ? `WhatsApp : délai d'attente dépassé (${this.timeoutMs} ms).`
          : "WhatsApp : service injoignable.",
        // Connexion jamais ouverte : la demande n'est pas partie, l'issue est connue (rien d'envoyé).
        { isTimeout, isOutcomeUnknown: isTimeout || !isConnectionNeverOpened(error), cause: error },
      );
    }

    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw errorFromResponse(response.status, body);

    const messageId = readMessageId(body);
    if (!messageId)
      throw new WhatsAppSendError("UNAVAILABLE", "WhatsApp : réponse illisible (aucun identifiant).", {
        isOutcomeUnknown: true,
      });
    return { messageId };
  }
}

/** Corps de la demande d'envoi d'un modèle, tel que Meta l'attend. */
export function buildTemplateRequestBody(message: WhatsAppTemplateMessage): Record<string, unknown> {
  const components: Record<string, unknown>[] = [];
  const bodyParameters = Array.isArray(message.bodyVariables)
    ? (message.bodyVariables as readonly string[]).map((text) => ({ type: "text", text }))
    : Object.entries(message.bodyVariables).map(([name, text]) => ({
        type: "text",
        parameter_name: name,
        text,
      }));
  if (bodyParameters.length > 0) components.push({ type: "body", parameters: bodyParameters });
  if (message.urlButton) {
    components.push({
      type: "button",
      sub_type: "url",
      index: String(message.urlButton.index),
      parameters: [{ type: "text", text: encodeURIComponent(message.urlButton.value) }],
    });
  }
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: message.to,
    type: "template",
    template: {
      name: message.templateName,
      language: { code: message.language },
      ...(components.length > 0 ? { components } : {}),
    },
  };
}

function readMessageId(body: unknown): string | undefined {
  if (!isRecord(body) || !Array.isArray(body.messages)) return undefined;
  const first: unknown = body.messages[0];
  return isRecord(first) && typeof first.id === "string" && first.id !== "" ? first.id : undefined;
}

/**
 * Erreur typée tirée d'une réponse en échec. Le message ne reprend que le code de Meta et le statut HTTP :
 * le texte de Meta peut citer le destinataire, il n'est donc pas recopié.
 */
function errorFromResponse(httpStatus: number, body: unknown): WhatsAppSendError {
  const metaError = isRecord(body) && isRecord(body.error) ? body.error : undefined;
  const code = metaError && typeof metaError.code === "number" ? metaError.code : undefined;
  if (code !== undefined) {
    return new WhatsAppSendError(
      classifyWhatsAppErrorCode(code),
      `WhatsApp : envoi refusé (code ${code}, HTTP ${httpStatus}).`,
      { metaCode: code },
    );
  }
  const kind: WhatsAppSendErrorKind =
    httpStatus === 429 ? "RATE_LIMITED" : httpStatus >= 500 ? "UNAVAILABLE" : "REJECTED";
  // Panne sans code de Meta (par ex. 502 d'un intermédiaire) : Meta a pu traiter la demande.
  return new WhatsAppSendError(kind, `WhatsApp : envoi refusé (HTTP ${httpStatus}).`, {
    isOutcomeUnknown: kind === "UNAVAILABLE",
  });
}

/**
 * Codes d'erreur de Node pour une connexion jamais ouverte (adresse introuvable, refus, réseau absent) : la
 * demande d'envoi n'a pas pu partir. Toute autre coupure peut survenir après l'envoi de la demande.
 */
const CONNECTION_NEVER_OPENED_CODES = new Set([
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "UND_ERR_CONNECT_TIMEOUT",
]);

/** `fetch` de Node range la cause réseau dans `cause`, parfois sur plusieurs niveaux. */
function isConnectionNeverOpened(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && isRecord(current); depth += 1) {
    if (typeof current.code === "string" && CONNECTION_NEVER_OPENED_CODES.has(current.code)) return true;
    current = current.cause;
  }
  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
