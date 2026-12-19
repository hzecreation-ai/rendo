import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { maskPhoneNumber } from "@rdv/domain";
import {
  type WhatsAppClient,
  type WhatsAppSendErrorKind,
  type WhatsAppSendResult,
  type WhatsAppTemplateMessage,
  WhatsAppSendError,
} from "./whatsapp-client";

export interface FakeWhatsAppClientOptions {
  /** Où écrire une ligne par message « envoyé » (par défaut : le journal du serveur). Numéro masqué. */
  log?: (line: string) => void;
  /** Simule une erreur à chaque envoi (tests des messages d'erreur et de la reprise). */
  failWith?: WhatsAppSendErrorKind;
  /**
   * Début des identifiants rendus (défaut `wamid.FAKE-`, suivi d'un numéro d'ordre). La tâche planifiée en pose un
   * propre à chaque passage (ticket 021-c) : `Reminder.waMessageId` est unique en base, et chaque passage est un
   * nouveau processus qui recompte à partir de 1.
   */
  messageIdPrefix?: string;
  /**
   * Dossier où ajouter chaque message « envoyé » (une ligne JSON par message, un fichier par numéro :
   * `whatsAppOutboxFileName`), pour que les tests de bout en bout lisent le code de connexion (ticket 027-a).
   * **Seulement en test** : le fichier contient les variables du message, donc le code. Jamais posé en recette ni en
   * production.
   *
   * Ticket 027-d : un fichier `<chiffres du numéro>.fail` posé dans ce dossier, contenant un genre d'erreur
   * (`NOT_ON_WHATSAPP`, `RATE_LIMITED`…), fait échouer chaque envoi à ce numéro (encadrés « pas de WhatsApp » et
   * « envoi suspendu » de C6, vus de bout en bout).
   */
  outboxDirectory?: string;
}

/** Message gardé par le faux, avec l'identifiant qu'il a rendu. */
export interface FakeSentWhatsAppMessage extends WhatsAppTemplateMessage {
  messageId: string;
}

/** Texte de chaque erreur simulée (aucun numéro dedans). */
const SIMULATED_ERRORS: Record<WhatsAppSendErrorKind, { message: string; metaCode: number }> = {
  NOT_ON_WHATSAPP: { message: "Numéro sans WhatsApp (simulation).", metaCode: 131026 },
  RATE_LIMITED: { message: "Limite d'envoi atteinte (simulation).", metaCode: 131048 },
  REJECTED: { message: "Envoi refusé par Meta (simulation).", metaCode: 132001 },
  UNAVAILABLE: { message: "Service WhatsApp indisponible (simulation).", metaCode: 131016 },
};

/**
 * Faux client WhatsApp (ticket 021-a, CA3) : rien ne part sur le réseau. Le message est gardé en mémoire
 * (`sentMessages`) et résumé dans le journal (modèle, langue, numéro masqué ; jamais les variables, qui
 * contiennent le nom du professionnel et le jeton du lien personnel).
 */
export class FakeWhatsAppClient implements WhatsAppClient {
  readonly sentMessages: FakeSentWhatsAppMessage[] = [];
  private nextFailures: (WhatsAppSendErrorKind | "TIMEOUT")[] = [];
  private sequence = 0;

  constructor(private readonly options: FakeWhatsAppClientOptions = {}) {}

  /** Fait échouer le prochain envoi (un seul) avec cette erreur ; les appels s'empilent dans l'ordre. */
  failNextSendWith(kind: WhatsAppSendErrorKind): void {
    this.nextFailures.push(kind);
  }

  /**
   * Simule un délai dépassé au prochain envoi (un seul) : on ne sait pas si Meta a reçu le message (ticket 021-c,
   * `isOutcomeUnknown`). S'empile avec `failNextSendWith`.
   */
  timeOutNextSend(): void {
    this.nextFailures.push("TIMEOUT");
  }

  async sendTemplate(message: WhatsAppTemplateMessage): Promise<WhatsAppSendResult> {
    const failure = this.nextFailures.shift() ?? this.outboxFailureFor(message.to) ?? this.options.failWith;
    if (failure === "TIMEOUT") {
      throw new WhatsAppSendError("UNAVAILABLE", "Délai d'attente dépassé (simulation).", {
        isTimeout: true,
      });
    }
    if (failure) {
      const simulated = SIMULATED_ERRORS[failure];
      throw new WhatsAppSendError(failure, simulated.message, { metaCode: simulated.metaCode });
    }
    this.sequence += 1;
    const messageId = `${this.options.messageIdPrefix ?? "wamid.FAKE-"}${this.sequence}`;
    this.sentMessages.push({ ...message, messageId });
    if (this.options.outboxDirectory) {
      mkdirSync(this.options.outboxDirectory, { recursive: true });
      appendFileSync(
        path.join(this.options.outboxDirectory, whatsAppOutboxFileName(message.to)),
        `${JSON.stringify({ ...message, messageId })}\n`,
        "utf8",
      );
    }
    const log = this.options.log ?? ((line: string) => console.info(line));
    log(
      `[WhatsApp factice] modèle ${message.templateName} (${message.language}) à ${maskPhoneNumber(message.to)} : ${messageId}`,
    );
    return { messageId };
  }

  /** Échec demandé pour ce numéro dans le dossier de dépôt (`<chiffres>.fail`), s'il y en a un. */
  private outboxFailureFor(to: string): WhatsAppSendErrorKind | undefined {
    if (!this.options.outboxDirectory) return undefined;
    let kind: string;
    try {
      kind = readFileSync(
        path.join(this.options.outboxDirectory, whatsAppFailureFileName(to)),
        "utf8",
      ).trim();
    } catch {
      return undefined;
    }
    return Object.hasOwn(SIMULATED_ERRORS, kind) ? (kind as WhatsAppSendErrorKind) : undefined;
  }

  /** Dernier message envoyé à ce numéro, s'il y en a un. */
  lastMessageTo(to: string): FakeSentWhatsAppMessage | undefined {
    return this.sentMessages.findLast((message) => message.to === to);
  }
}

/** Nom du fichier des messages d'un numéro, dans le dossier de dépôt du faux (`+212612345678` → `212612345678.jsonl`). */
export function whatsAppOutboxFileName(to: string): string {
  return `${to.replace(/[^0-9]/g, "")}.jsonl`;
}

/** Nom du fichier qui fait échouer les envois à un numéro (`+212612345678` → `212612345678.fail`, ticket 027-d). */
export function whatsAppFailureFileName(to: string): string {
  return `${to.replace(/[^0-9]/g, "")}.fail`;
}
