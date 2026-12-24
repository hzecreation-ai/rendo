/**
 * Modèles WhatsApp chez Meta : dépôt et lecture de l'état (ticket 021-y), et envoi du modèle d'essai `hello_world`.
 * Sert seulement aux commandes `wa:*` de `apps/jobs`, lancées à la main ; jamais appelé par le site ni par la tâche
 * planifiée. Les tests passent une fausse fonction `fetch`.
 *
 * Documentation officielle de Meta, lue le 2026-12-24 :
 * - `POST` et `GET /<VERSION>/<WABA_ID>/message_templates` (réponse `id`, `status`, `category`) :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-account/template-api
 * - `fields`, `limit`, pages (`paging.cursors.after`, `paging.next`) ; un nom déjà pris dans une langue est refusé :
 *   https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-management
 * - champ `rejected_reason` : https://developers.facebook.com/docs/graph-api/reference/whats-app-business-hsm/
 * - codes d'erreur : https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes
 */
import {
  DEFAULT_WHATSAPP_TIMEOUT_MS,
  WHATSAPP_GRAPH_API_VERSION,
  classifyWhatsAppErrorCode,
} from "./cloud-api-whatsapp-client";

/** Modèle à déposer ; `components` est envoyé tel quel (son contenu est décrit dans `@rdv/i18n`). */
export interface MessageTemplateDefinition {
  name: string;
  language: string;
  category: string;
  parameter_format?: string;
  components: readonly unknown[];
}

export interface CreatedMessageTemplate {
  id: string;
  /** État donné par Meta (`PENDING`, `APPROVED`, `REJECTED`…). */
  status: string;
  /** Catégorie retenue par Meta, si elle est donnée. */
  category: string | undefined;
}

export interface MessageTemplateState {
  name: string;
  language: string;
  status: string;
  /** Motif de refus, s'il y en a un (`NONE` de Meta n'est pas un motif). */
  rejectedReason: string | undefined;
  /** Contenu gardé par Meta, tel quel ; absent si Meta ne le donne pas. */
  components: readonly unknown[] | undefined;
}

/**
 * - `ACCESS` : jeton refusé ou droit manquant ; rien ne passera avant de l'avoir corrigé ;
 * - `REJECTED` : cette demande-ci est refusée ;
 * - `RATE_LIMITED`, `UNAVAILABLE` : relancer plus tard.
 */
export type WhatsAppAdminErrorKind = "ACCESS" | "REJECTED" | "RATE_LIMITED" | "UNAVAILABLE";

/** Échec d'une commande ; son message peut être affiché : ni jeton, ni identifiant du compte, ni numéro. */
export class WhatsAppAdminError extends Error {
  constructor(
    readonly kind: WhatsAppAdminErrorKind,
    message: string,
    readonly metaCode?: number,
  ) {
    super(message);
    this.name = "WhatsAppAdminError";
  }
}

export interface WhatsAppAdminConnection {
  /** Valeur de `WHATSAPP_TOKEN` ; jamais affichée. */
  accessToken: string;
  timeoutMs?: number;
  /** Remplacée seulement par les tests. */
  fetch?: typeof fetch;
}

const TEMPLATES_PAGE_SIZE = 100;
/** Meta garde 6 000 modèles au plus par compte : au-delà de 60 pages, la pagination tourne en rond. */
const MAX_TEMPLATE_PAGES = 60;

export class MessageTemplatesApi {
  constructor(private readonly options: WhatsAppAdminConnection & { businessAccountId: string }) {}

  /** Dépose un modèle dans une langue ; Meta l'examine ensuite. */
  async createTemplate(definition: MessageTemplateDefinition): Promise<CreatedMessageTemplate> {
    const body = await this.request("", {
      name: definition.name,
      language: definition.language,
      category: definition.category,
      ...(definition.parameter_format ? { parameter_format: definition.parameter_format } : {}),
      components: definition.components,
    });
    if (!isRecord(body) || typeof body.id !== "string" || typeof body.status !== "string") {
      throw unreadableResponse();
    }
    return {
      id: body.id,
      status: body.status,
      category: typeof body.category === "string" ? body.category : undefined,
    };
  }

  /** Tous les modèles du compte, toutes langues et tous états confondus. */
  async listTemplates(): Promise<MessageTemplateState[]> {
    const templates: MessageTemplateState[] = [];
    let after: string | undefined;
    for (let page = 0; page < MAX_TEMPLATE_PAGES; page += 1) {
      const query = new URLSearchParams({
        fields: "name,language,status,rejected_reason,components",
        limit: String(TEMPLATES_PAGE_SIZE),
        ...(after === undefined ? {} : { after }),
      });
      const body = await this.request(`?${query}`);
      if (!isRecord(body) || !Array.isArray(body.data)) throw unreadableResponse();
      templates.push(...body.data.map(readTemplateState));

      // `paging.next` n'est pas suivie telle quelle : cette adresse peut contenir le jeton.
      const paging = isRecord(body.paging) ? body.paging : {};
      if (typeof paging.next !== "string") return templates;
      const cursors = isRecord(paging.cursors) ? paging.cursors : {};
      if (typeof cursors.after !== "string") throw unreadableResponse();
      after = cursors.after;
    }
    throw unreadableResponse();
  }

  private request(query: string, payload?: unknown): Promise<unknown> {
    const { businessAccountId } = this.options;
    return callGraph(this.options, {
      path: `${encodeURIComponent(businessAccountId)}/message_templates${query}`,
      payload,
      describeRefusal: (error) => redact(readMetaExplanation(error), businessAccountId),
    });
  }
}

/** Code de Meta : le destinataire n'est pas dans la liste du numéro de test. */
const RECIPIENT_NOT_ALLOWED_CODE = 131030;

/**
 * Envoie `hello_world`, le modèle d'essai fourni par Meta avec chaque compte (en anglais seulement), pour vérifier le
 * jeton et le numéro d'envoi avant l'acceptation de nos modèles.
 */
export async function sendHelloWorld(
  connection: WhatsAppAdminConnection & { phoneNumberId: string },
  to: string,
): Promise<void> {
  await callGraph(connection, {
    path: `${encodeURIComponent(connection.phoneNumberId)}/messages`,
    payload: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "template",
      template: { name: "hello_world", language: { code: "en_US" } },
    },
    // Le texte de Meta peut citer le destinataire : il n'est pas recopié.
    describeRefusal: (error) =>
      error.code === RECIPIENT_NOT_ALLOWED_CODE
        ? "ce destinataire n'est pas dans la liste autorisée du numéro de test (à ajouter chez Meta)"
        : "",
  });
}

interface GraphCall {
  path: string;
  /** Corps JSON ; absent pour une lecture (`GET`). */
  payload?: unknown;
  /** Explication d'un refus, affichable ; vide s'il n'y en a pas. */
  describeRefusal: (metaError: Record<string, unknown>) => string;
}

async function callGraph(connection: WhatsAppAdminConnection, call: GraphCall): Promise<unknown> {
  const { accessToken, timeoutMs = DEFAULT_WHATSAPP_TIMEOUT_MS, fetch: fetchFn = fetch } = connection;
  let response: Response;
  try {
    response = await fetchFn(`https://graph.facebook.com/${WHATSAPP_GRAPH_API_VERSION}/${call.path}`, {
      method: call.payload === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(call.payload === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(call.payload === undefined ? {} : { body: JSON.stringify(call.payload) }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    // L'erreur d'origine n'est pas gardée : `fetch` peut y citer un en-tête, donc le jeton.
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    throw new WhatsAppAdminError(
      "UNAVAILABLE",
      isTimeout
        ? `Meta ne répond pas (délai de ${timeoutMs} ms dépassé).`
        : "Meta est injoignable : vérifiez la connexion à Internet.",
    );
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (response.ok) return body;
  throw readRefusal(response.status, body, call.describeRefusal, accessToken);
}

function readRefusal(
  httpStatus: number,
  body: unknown,
  describeRefusal: GraphCall["describeRefusal"],
  accessToken: string,
): WhatsAppAdminError {
  const metaError = isRecord(body) && isRecord(body.error) ? body.error : {};
  const code = typeof metaError.code === "number" ? metaError.code : undefined;
  const kind = classifyRefusal(httpStatus, code);
  const reference = code === undefined ? `HTTP ${httpStatus}` : `code ${code}, HTTP ${httpStatus}`;
  if (kind === "ACCESS") {
    // Texte de Meta jamais recopié ici : « Malformed access token … » cite le jeton.
    return new WhatsAppAdminError(
      kind,
      `Meta refuse l'accès (${reference}) : jeton faux ou expiré, ou droit manquant.`,
      code,
    );
  }
  const explanation = redact(describeRefusal(metaError), accessToken);
  const summary = {
    REJECTED: "Meta refuse la demande",
    RATE_LIMITED: "Trop de demandes chez Meta, à relancer plus tard",
    UNAVAILABLE: "Panne chez Meta, à relancer plus tard",
  }[kind];
  return new WhatsAppAdminError(
    kind,
    `${summary} (${reference})${explanation === "" ? "" : ` : ${explanation}`}.`,
    code,
  );
}

function classifyRefusal(httpStatus: number, code: number | undefined): WhatsAppAdminErrorKind {
  if (code === undefined) {
    if (httpStatus === 401 || httpStatus === 403) return "ACCESS";
    if (httpStatus === 429) return "RATE_LIMITED";
    return httpStatus >= 500 ? "UNAVAILABLE" : "REJECTED";
  }
  if ([0, 3, 10, 190].includes(code) || (code >= 200 && code <= 299)) return "ACCESS";
  const kind = classifyWhatsAppErrorCode(code);
  return kind === "NOT_ON_WHATSAPP" ? "REJECTED" : kind;
}

/** Explication de Meta : la phrase destinée à l'utilisateur si elle existe, sinon le message technique. */
function readMetaExplanation(error: Record<string, unknown>): string {
  const text = [error.error_user_msg, error.message].find(
    (candidate) => typeof candidate === "string" && candidate.trim() !== "",
  );
  return typeof text === "string" ? text.replace(/\s+/g, " ").trim().replace(/\.$/, "") : "";
}

function redact(text: string, secret: string): string {
  return secret === "" ? text : text.replaceAll(secret, "•••");
}

function readTemplateState(item: unknown): MessageTemplateState {
  if (
    !isRecord(item) ||
    typeof item.name !== "string" ||
    typeof item.language !== "string" ||
    typeof item.status !== "string"
  ) {
    throw unreadableResponse();
  }
  const reason = item.rejected_reason;
  return {
    name: item.name,
    language: item.language,
    status: item.status,
    rejectedReason: typeof reason === "string" && reason !== "" && reason !== "NONE" ? reason : undefined,
    components: Array.isArray(item.components) ? item.components : undefined,
  };
}

function unreadableResponse(): WhatsAppAdminError {
  return new WhatsAppAdminError("UNAVAILABLE", "Réponse de Meta illisible.");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
