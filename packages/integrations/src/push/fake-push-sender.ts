import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { PushMessage, PushSendResult, PushSender, PushTarget } from "./push-sender";

export interface FakePushSenderOptions {
  /** Où écrire une ligne par notification « envoyée » (par défaut : le journal du serveur). */
  log?: (line: string) => void;
  /**
   * Dossier où déposer chaque notification (un fichier JSON par envoi), pour les tests de bout en bout. Seulement
   * en test : jamais posé en recette ni en production.
   */
  outboxDirectory?: string;
}

/** Notification gardée par le faux, avec l'appareil et le `topic`. */
export interface FakeSentPush {
  target: PushTarget;
  message: PushMessage;
  topic: string;
}

/**
 * Faux envoi de notifications (ticket 024, CA1) : rien ne part sur le réseau. La notification est gardée en mémoire
 * (`sentPushes`), résumée dans le journal (étiquette seulement : ni le nom du client, ni l'adresse de l'appareil),
 * et, au besoin, déposée dans un dossier. Les tests peuvent simuler un appareil expiré ou une panne.
 */
export class FakePushSender implements PushSender {
  readonly sentPushes: FakeSentPush[] = [];
  private readonly expiredEndpoints = new Set<string>();
  private readonly failingEndpoints = new Set<string>();
  private sequence = 0;

  constructor(private readonly options: FakePushSenderOptions = {}) {}

  /** Cet appareil répondra « n'existe plus » (410) à chaque envoi. */
  expireEndpoint(endpoint: string): void {
    this.expiredEndpoints.add(endpoint);
  }

  /** Cet appareil répondra par une panne (500) à chaque envoi. */
  failEndpoint(endpoint: string): void {
    this.failingEndpoints.add(endpoint);
  }

  async send(target: PushTarget, message: PushMessage, options: { topic: string }): Promise<PushSendResult> {
    if (this.expiredEndpoints.has(target.endpoint)) return { kind: "EXPIRED", statusCode: 410 };
    if (this.failingEndpoints.has(target.endpoint)) return { kind: "FAILED", statusCode: 500 };
    this.sequence += 1;
    this.sentPushes.push({ target, message, topic: options.topic });
    const log = this.options.log ?? ((line: string) => console.info(line));
    log(`[notification factice] ${message.tag} (${message.lang})`);
    if (this.options.outboxDirectory) {
      mkdirSync(this.options.outboxDirectory, { recursive: true });
      writeFileSync(
        path.join(this.options.outboxDirectory, `push-${Date.now()}-${process.pid}-${this.sequence}.json`),
        JSON.stringify({ endpoint: target.endpoint, topic: options.topic, message }),
        "utf8",
      );
    }
    return { kind: "SENT" };
  }
}
