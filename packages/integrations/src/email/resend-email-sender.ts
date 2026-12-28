/**
 * Vrai service d'e-mail : l'API de Resend (architecture, partie 8.3 ; ticket 012-a), choisie par `EMAIL_MODE=real`.
 * Jamais appelée en test (les tests lui passent une fausse fonction `fetch`).
 *
 * Documentation officielle de Resend, lue le 2026-12-24 :
 * - envoi (`POST /emails`, corps `from`, `to`, `subject`, `text`, `html`, en-tête `Idempotency-Key` de
 *   256 caractères au plus, gardé 24 heures) : https://resend.com/docs/api-reference/emails/send-email
 * - erreurs (statut HTTP, `name`, `message`) : https://resend.com/docs/api-reference/errors
 * - clés d'idempotence (même clé et même contenu : même réponse, sans second e-mail ; même clé et contenu différent :
 *   409 `invalid_idempotent_request`), relu le 2026-12-28 : https://resend.com/docs/dashboard/emails/idempotency-keys
 * - débit et quotas (`retry-after` en secondes) : https://resend.com/docs/api-reference/rate-limit
 */
import { randomUUID } from "node:crypto";
import { buildEmailHtml } from "./email-html";
import {
  type EmailMessage,
  type EmailSender,
  EmailSendError,
  type EmailSendErrorKind,
  isUndeliverableEmailAddress,
  maskEmailAddress,
} from "./email-sender";

const RESEND_EMAILS_ENDPOINT = "https://api.resend.com/emails";

/** Délai d'attente par défaut d'une tentative. */
export const DEFAULT_EMAIL_TIMEOUT_MS = 10_000;

/** Attente avant la 2e puis la 3e tentative ; leur nombre fixe celui des tentatives (3 au plus). */
const RETRY_DELAYS_MS = [500, 1_500];

/** `retry-after` n'est suivi qu'en dessous de cette durée : la personne attend son code devant l'écran. */
const MAX_RETRY_AFTER_MS = 3_000;

export interface ResendEmailSenderOptions {
  /** Clé de Resend (variable `RESEND_API_KEY`) ; jamais écrite dans un journal ni dans une erreur. */
  apiKey: string;
  /** Expéditeur (variable `EMAIL_FROM`), par exemple `Nom <adresse@domaine>`. */
  from: string;
  timeoutMs?: number;
  /** Remplacée seulement par les tests. */
  fetch?: typeof fetch;
  /** Où écrire une ligne par envoi raté (par défaut : le journal d'erreurs du serveur). */
  log?: (line: string) => void;
}

/** Résultat d'une tentative ratée : l'erreur, et s'il est utile de réessayer. */
interface FailedAttempt {
  error: EmailSendError;
  canRetry: boolean;
  retryAfterMs?: number | undefined;
}

export class ResendEmailSender implements EmailSender {
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly log: (line: string) => void;

  constructor(private readonly options: ResendEmailSenderOptions) {
    if (!options.apiKey || !options.from) {
      throw new Error("Service d'e-mail réel : clé ou expéditeur manquant.");
    }
    this.timeoutMs = options.timeoutMs ?? DEFAULT_EMAIL_TIMEOUT_MS;
    this.fetchFn = options.fetch ?? fetch;
    this.log = options.log ?? ((line) => console.error(line));
  }

  async send(message: EmailMessage): Promise<void> {
    try {
      await this.sendWithRetries(message);
    } catch (error) {
      // Les écrans n'affichent que « réessayez » : la cause n'est gardée qu'ici. Ni objet ni corps (ils portent le code).
      const kind = error instanceof EmailSendError ? error.kind : "UNAVAILABLE";
      this.log(`[e-mail] envoi impossible à ${maskEmailAddress(message.to)} : ${kind}`);
      throw error;
    }
  }

  private async sendWithRetries(message: EmailMessage): Promise<void> {
    if (isUndeliverableEmailAddress(message.to)) {
      throw new EmailSendError("REJECTED", "Adresse sans boîte aux lettres (.invalid) : rien n'est envoyé.");
    }
    // Une seule clé pour toutes les tentatives : si une tentative « ratée » était en fait passée, Resend ne renvoie
    // pas l'e-mail une deuxième fois. Celle de l'appelant (ticket 059-d) protège aussi d'un appel à l'autre.
    const idempotencyKey = message.idempotencyKey ?? randomUUID();
    for (let attempt = 0; ; attempt += 1) {
      const failure = await this.tryOnce(message, idempotencyKey);
      if (!failure) return;
      const defaultDelayMs = RETRY_DELAYS_MS[attempt];
      if (!failure.canRetry || defaultDelayMs === undefined) throw failure.error;
      await wait(failure.retryAfterMs ?? defaultDelayMs);
    }
  }

  /** Une tentative ; rend `undefined` si Resend a accepté l'e-mail. */
  private async tryOnce(message: EmailMessage, idempotencyKey: string): Promise<FailedAttempt | undefined> {
    const controller = new AbortController();
    // Couvre aussi la lecture de la réponse, pas seulement l'arrivée de ses en-têtes.
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchFn(RESEND_EMAILS_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          from: this.options.from,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: buildEmailHtml(message),
        }),
        signal: controller.signal,
      });
      if (response.ok) return undefined;
      return failureFromResponse(response, await response.json().catch(() => undefined));
    } catch {
      // L'erreur d'origine n'est pas jointe : celle de `fetch` peut citer un en-tête, donc la clé.
      const reason = controller.signal.aborted
        ? `délai d'attente dépassé (${this.timeoutMs} ms)`
        : "service injoignable";
      return { error: new EmailSendError("UNAVAILABLE", `Resend : ${reason}.`), canRetry: true };
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Pannes passagères : 500 et 503 documentés par Resend ; 502 et 504 viennent d'un relais. */
const TRANSIENT_STATUSES = new Set([500, 502, 503, 504]);

const QUOTA_ERROR_NAMES = new Set(["daily_quota_exceeded", "monthly_quota_exceeded"]);

/** Début du message du 403 « sans domaine vérifié » ; Resend lui donne le même `name` qu'aux autres refus. */
const SANDBOX_RECIPIENT_MESSAGE = /only send testing emails to your own email address/i;

/**
 * Erreur tirée d'une réponse en échec. Elle ne reprend que le statut HTTP : le message de Resend peut citer une
 * adresse (celle du titulaire du compte, par exemple).
 */
function failureFromResponse(response: Response, body: unknown): FailedAttempt {
  const { status } = response;
  const name = readText(body, "name");
  const isRateLimited = status === 429 && name === "rate_limit_exceeded";
  // Une tentative précédente est encore en cours chez Resend : la même clé rendra son résultat, sans second e-mail.
  const isStillInProgress = status === 409 && name === "concurrent_idempotent_requests";
  return {
    error: new EmailSendError(
      classifyFailure(status, name, readText(body, "message")),
      `Resend : envoi refusé (HTTP ${status}).`,
    ),
    canRetry: isRateLimited || isStillInProgress || TRANSIENT_STATUSES.has(status),
    retryAfterMs: readRetryAfterMs(response.headers.get("retry-after")),
  };
}

function classifyFailure(status: number, name: string, message: string): EmailSendErrorKind {
  if (QUOTA_ERROR_NAMES.has(name)) return "QUOTA";
  if (status === 403 && SANDBOX_RECIPIENT_MESSAGE.test(message)) return "SANDBOX_RECIPIENT";
  // « En cours » jusqu'à la dernière tentative : envoi déclaré raté, même si l'e-mail peut encore arriver.
  if (status === 429 || status >= 500 || name === "concurrent_idempotent_requests") return "UNAVAILABLE";
  return "REJECTED";
}

/** Attente demandée par Resend (en secondes), ou `undefined` si elle est absente, illisible ou trop longue. */
function readRetryAfterMs(value: string | null): number | undefined {
  if (value === null || !/^\d+(\.\d+)?$/.test(value.trim())) return undefined;
  const delayMs = Number(value) * 1_000;
  return delayMs < MAX_RETRY_AFTER_MS ? delayMs : undefined;
}

function readText(body: unknown, field: "name" | "message"): string {
  if (typeof body !== "object" || body === null) return "";
  const value = (body as Record<string, unknown>)[field];
  return typeof value === "string" ? value : "";
}

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}
