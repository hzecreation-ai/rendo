import {
  type DbClient,
  type ProPushTarget,
  deleteExpiredPushSubscriptionForSender,
  findProPushTarget,
  getDb,
} from "@rdv/db";
import type { ProPushEvent } from "@rdv/i18n";
import type { PushSender } from "@rdv/integrations";
import { after } from "next/server";
import { buildProPushMessage } from "../../push/pro-push-message";
import { getPushSetup } from "./push-setup";

/**
 * Notification au professionnel quand un **client** réserve, confirme ou annule (ticket 024, CA4 à CA6).
 *
 * Points d'accroche : la réservation (C2, ticket 015), « Je confirme » / « J'annule » du rappel WhatsApp (021-d) et
 * de l'écran C4 (021-e). Jamais pour une action du professionnel lui-même (annulation sur P6, suppression d'un
 * client ou du compte) : ces chemins n'appellent pas ce module.
 *
 * L'envoi part **après la réponse** (`after()` de Next.js), une fois l'action enregistrée : il ne la ralentit pas
 * et ne la fait jamais échouer (CA6). Appareils en parallèle, 5 s d'attente au plus chacun ; un appareil qui
 * n'existe plus (404 ou 410) est retiré (CA3) ; les autres erreurs sont notées au journal, sans l'adresse de
 * l'appareil ni le nom du client.
 */
export interface ProPushRequest {
  event: ProPushEvent;
  professionalId: string;
  appointmentId: string;
}

export interface ProPushDependencies {
  /** Envoi des notifications, ou `null` si elles ne sont pas disponibles (clés absentes). */
  sender: PushSender | null;
  findTarget(professionalId: string, appointmentId: string): Promise<ProPushTarget | null>;
  deleteExpired(endpoint: string): Promise<void>;
  log(level: "warn" | "error", message: string, details: Record<string, unknown>): void;
}

/** Bilan d'un envoi (pour les tests) : nombre d'appareils prévenus, retirés, en échec. */
export interface ProPushReport {
  sent: number;
  expired: number;
  failed: number;
}

const NOTHING_SENT: ProPushReport = { sent: 0, expired: 0, failed: 0 };

/** Envoie la notification à tous les appareils du professionnel ; ne lève jamais d'erreur. */
export async function sendProPushNotification(
  request: ProPushRequest,
  deps: ProPushDependencies,
): Promise<ProPushReport> {
  if (!deps.sender) return NOTHING_SENT;
  const sender = deps.sender;
  try {
    const target = await deps.findTarget(request.professionalId, request.appointmentId);
    if (!target || target.subscriptions.length === 0) return NOTHING_SENT;
    const { message, topic } = buildProPushMessage(request.event, target);
    const results = await Promise.all(
      target.subscriptions.map(async (subscription) => {
        const result = await sender.send(subscription, message, { topic });
        if (result.kind === "EXPIRED") {
          await deps.deleteExpired(subscription.endpoint);
        } else if (result.kind === "FAILED") {
          deps.log("warn", "Notification au professionnel non envoyée", {
            event: request.event,
            appointmentId: request.appointmentId,
            statusCode: result.statusCode,
          });
        }
        return result.kind;
      }),
    );
    return {
      sent: results.filter((kind) => kind === "SENT").length,
      expired: results.filter((kind) => kind === "EXPIRED").length,
      failed: results.filter((kind) => kind === "FAILED").length,
    };
  } catch (error) {
    deps.log("error", "Notification au professionnel : échec inattendu", {
      event: request.event,
      appointmentId: request.appointmentId,
      name: (error as Error | null)?.name,
    });
    return NOTHING_SENT;
  }
}

/** Dépendances réelles : l'envoi du processus et la base du site. */
export function createProPushDependencies(db: DbClient = getDb()): ProPushDependencies {
  return {
    sender: getPushSetup().sender,
    findTarget: (professionalId, appointmentId) => findProPushTarget(db, professionalId, appointmentId),
    deleteExpired: (endpoint) => deleteExpiredPushSubscriptionForSender(db, endpoint),
    log(level, message, details) {
      if (level === "error") console.error(message, details);
      else console.warn(message, details);
    },
  };
}

/**
 * Met l'envoi de côté, pour après la réponse (à appeler une fois l'action enregistrée, dans une action serveur ou
 * une route). Sans notifications disponibles, rien n'est mis de côté. Une erreur ici n'empêche jamais l'action.
 */
export function notifyProfessionalAfterResponse(request: ProPushRequest): void {
  try {
    if (!getPushSetup().sender) return;
    after(() => sendProPushNotification(request, createProPushDependencies()).then(() => undefined));
  } catch (error) {
    console.error("Notification au professionnel : envoi non programmé", {
      event: request.event,
      name: (error as Error | null)?.name,
    });
  }
}
