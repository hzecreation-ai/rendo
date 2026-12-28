import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  type EmailMessage,
  type EmailSender,
  EmailSendError,
  isUndeliverableEmailAddress,
  maskEmailAddress,
} from "./email-sender";

export interface FakeEmailSenderOptions {
  /**
   * Où écrire une ligne par e-mail « envoyé » (par défaut : le journal du serveur). La ligne donne l'objet,
   * qui contient le code de connexion, et l'adresse masquée.
   */
  log?: (line: string) => void;
  /**
   * Dossier où déposer le dernier e-mail de chaque destinataire (`<adresse encodée>.json`), pour que les tests
   * de bout en bout lisent le code. Seulement en test : jamais posé en recette ni en production.
   */
  outboxDirectory?: string;
  /** Simule un envoi refusé (tests des messages d'erreur). */
  shouldFail?: boolean;
}

/**
 * Faux service d'e-mail (ticket 008, CA3) : rien ne part sur le réseau. Le message est gardé en mémoire
 * (`sentMessages`), écrit dans le journal et, au besoin, déposé dans un dossier.
 */
export class FakeEmailSender implements EmailSender {
  readonly sentMessages: EmailMessage[] = [];
  /** Contenu envoyé sous chaque clé d'idempotence, comme chez Resend (sans l'expiration au bout de 24 heures). */
  private readonly contentByKey = new Map<string, string>();

  constructor(private readonly options: FakeEmailSenderOptions = {}) {}

  async send(message: EmailMessage): Promise<void> {
    if (isUndeliverableEmailAddress(message.to)) {
      throw new EmailSendError("REJECTED", "Adresse sans boîte aux lettres (.invalid) : rien n'est envoyé.");
    }
    if (this.options.shouldFail) {
      throw new EmailSendError("UNAVAILABLE", "Envoi refusé par le faux service d'e-mail (simulation).");
    }
    if (message.idempotencyKey !== undefined) {
      const content = JSON.stringify([message.to, message.locale, message.subject, message.text]);
      const alreadySent = this.contentByKey.get(message.idempotencyKey);
      if (alreadySent === content) return;
      if (alreadySent !== undefined) {
        throw new EmailSendError("REJECTED", "Clé d'idempotence déjà employée pour un autre message.");
      }
      this.contentByKey.set(message.idempotencyKey, content);
    }
    this.sentMessages.push(message);
    const log = this.options.log ?? ((line: string) => console.info(line));
    log(`[e-mail factice] à ${maskEmailAddress(message.to)} : ${message.subject}`);
    if (this.options.outboxDirectory) {
      mkdirSync(this.options.outboxDirectory, { recursive: true });
      writeFileSync(
        path.join(this.options.outboxDirectory, outboxFileName(message.to)),
        JSON.stringify(message),
        "utf8",
      );
    }
  }

  /** Dernier message envoyé à cette adresse, s'il y en a un. */
  lastMessageTo(to: string): EmailMessage | undefined {
    return this.sentMessages.findLast((message) => message.to === to);
  }
}

/** Nom du fichier du dernier e-mail d'un destinataire, dans le dossier de dépôt. */
export function outboxFileName(to: string): string {
  return `${encodeURIComponent(to.toLowerCase())}.json`;
}
