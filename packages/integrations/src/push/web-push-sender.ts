import { sendNotification, WebPushError } from "web-push";
import {
  PUSH_TIMEOUT_MS,
  PUSH_TTL_SEC,
  type PushMessage,
  type PushSendResult,
  type PushSender,
  type PushTarget,
  isExpiredPushStatus,
} from "./push-sender";
import type { VapidConfig } from "./vapid-keys";

/** Fonction d'envoi de `web-push` (remplacée dans les tests : aucun envoi réel). */
export type SendNotificationFunction = typeof sendNotification;

/**
 * Vrai envoi Web Push par la bibliothèque `web-push` 4.0.0 (ticket 024, CA1) : contenu chiffré (JSON du message),
 * signé par les clés VAPID, gardé 24 heures par le service si l'appareil est hors réseau (`TTL`), « urgent » pour
 * réveiller un téléphone en veille, `topic` pour remplacer une notification pas encore livrée du même rendez-vous,
 * délai d'attente de 5 secondes.
 */
export class WebPushSender implements PushSender {
  constructor(
    private readonly vapid: VapidConfig,
    private readonly sendNotificationImpl: SendNotificationFunction = sendNotification,
  ) {}

  async send(target: PushTarget, message: PushMessage, options: { topic: string }): Promise<PushSendResult> {
    try {
      await this.sendNotificationImpl(
        { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
        JSON.stringify(message),
        {
          vapidDetails: this.vapid,
          TTL: PUSH_TTL_SEC,
          urgency: "high",
          topic: options.topic,
          timeout: PUSH_TIMEOUT_MS,
        },
      );
      return { kind: "SENT" };
    } catch (error) {
      const statusCode = error instanceof WebPushError ? error.statusCode : null;
      if (isExpiredPushStatus(statusCode)) return { kind: "EXPIRED", statusCode: statusCode ?? 410 };
      return { kind: "FAILED", statusCode };
    }
  }
}
