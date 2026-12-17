/**
 * Webhooks LiveKit (ADR 003 ; architecture, parties 8.2 et 9.3 ; ticket 022-a, CA2).
 *
 * LiveKit signe chaque requête : en-tête `Authorization` portant un jeton JWT (HS256) signé avec le secret
 * d'API et émis par la clé d'API, qui contient l'empreinte sha256 (en base64) du **corps brut** de la
 * requête. Corps en JSON (`Content-Type: application/webhook+json`) ; chaque événement porte `id` (unique),
 * `event` (son nom) et `createdAt` (secondes Unix). LiveKit peut renvoyer un événement : le traitement doit
 * être idempotent (`ProcessedWebhook`, ticket 022-b). Documentation officielle lue le 2026-12-16 :
 * https://docs.livekit.io/intro/basics/rooms-participants-tracks/webhooks-events.md
 *
 * La vérification reprend celle de `WebhookReceiver` du SDK (`livekit-server-sdk` 2.20.2), découpée pour
 * distinguer une signature fausse (`BAD_SIGNATURE`) d'un corps illisible (`MALFORMED`).
 */
import { createHash } from "node:crypto";
import { AccessToken, TokenVerifier, WebhookEvent } from "livekit-server-sdk";

/** Nom de l'en-tête porteur de la signature (Node et Next.js le rendent en minuscules). */
export const LIVEKIT_WEBHOOK_AUTH_HEADER = "authorization";

/** Décalage d'horloge toléré entre le serveur LiveKit et le nôtre pour la validité du jeton. */
const CLOCK_TOLERANCE_SEC = 30;

/** Durée de validité du jeton des webhooks signés par `signLiveKitWebhookBody` (tests et recette). */
const TEST_SIGNATURE_TTL_SEC = 5 * 60;

export interface LiveKitWebhookCredentials {
  /** `LIVEKIT_API_KEY` : émetteur attendu du jeton. */
  apiKey: string;
  /** `LIVEKIT_API_SECRET` : clé de la signature ; jamais écrite dans un journal. */
  apiSecret: string;
}

/** Entrée ou sortie d'une personne : de quoi compter les minutes passées en salle (ticket 022-b). */
export interface LiveKitParticipantEvent {
  kind: "PARTICIPANT_JOINED" | "PARTICIPANT_LEFT";
  /** Identifiant unique de l'événement chez LiveKit (pour l'idempotence). */
  eventId: string;
  occurredAt: Date;
  roomName: string;
  /** Identité donnée dans le jeton d'accès (`professional`, `client`…). */
  participantIdentity: string;
  /** Moment où la personne est entrée dans la salle, si LiveKit le donne. */
  participantJoinedAt: Date | undefined;
}

/** Salle fermée (vide depuis le délai de départ, ou fermée par le serveur). */
export interface LiveKitRoomFinishedEvent {
  kind: "ROOM_FINISHED";
  eventId: string;
  occurredAt: Date;
  roomName: string;
}

/** Tout autre événement (`room_started`, `track_published`…) : reçu, vérifié, mais sans usage pour nous. */
export interface LiveKitOtherEvent {
  kind: "OTHER";
  eventId: string;
  occurredAt: Date;
  /** Nom de l'événement chez LiveKit. */
  name: string;
}

export type LiveKitWebhookEvent = LiveKitParticipantEvent | LiveKitRoomFinishedEvent | LiveKitOtherEvent;

/**
 * Webhook refusé :
 * - `BAD_SIGNATURE` : en-tête absent, jeton faux, expiré ou d'un autre émetteur, empreinte différente du corps ;
 * - `MALFORMED` : signature juste, mais corps illisible ou incomplet.
 */
export type LiveKitWebhookErrorReason = "BAD_SIGNATURE" | "MALFORMED";

export class LiveKitWebhookError extends Error {
  readonly reason: LiveKitWebhookErrorReason;

  constructor(reason: LiveKitWebhookErrorReason, message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "LiveKitWebhookError";
    this.reason = reason;
  }
}

/** Empreinte que LiveKit met dans le jeton : sha256 du corps brut, en base64. */
function bodyDigest(rawBody: string): string {
  return createHash("sha256").update(rawBody, "utf8").digest("base64");
}

/** Convertit des secondes (ou millisecondes) Unix de LiveKit en date ; `undefined` si absentes (0). */
function dateFromUnix(value: bigint, unit: "s" | "ms"): Date | undefined {
  if (value <= 0n) return undefined;
  return new Date(Number(unit === "s" ? value * 1000n : value));
}

/**
 * Vérifie la signature d'un webhook LiveKit puis le lit. Lève une `LiveKitWebhookError` si la signature est
 * fausse ou le corps illisible ; le corps doit être lu tel quel, **avant** toute lecture JSON.
 */
export async function parseLiveKitWebhook(
  rawBody: string,
  authorizationHeader: string | null | undefined,
  credentials: LiveKitWebhookCredentials,
): Promise<LiveKitWebhookEvent> {
  // Sans clé, toute « signature » se vérifierait avec un secret vide : on refuse tout.
  if (!credentials.apiKey || !credentials.apiSecret) {
    throw new LiveKitWebhookError("BAD_SIGNATURE", "Webhook LiveKit : clés de vérification absentes.");
  }
  const token = (authorizationHeader ?? "").trim().replace(/^Bearer\s+/i, "");
  if (!token) throw new LiveKitWebhookError("BAD_SIGNATURE", "Webhook LiveKit : signature absente.");

  let claimedDigest: string | undefined;
  try {
    const claims = await new TokenVerifier(credentials.apiKey, credentials.apiSecret).verify(
      token,
      CLOCK_TOLERANCE_SEC,
    );
    claimedDigest = claims.sha256;
  } catch (error) {
    throw new LiveKitWebhookError("BAD_SIGNATURE", "Webhook LiveKit : signature invalide.", { cause: error });
  }
  if (!claimedDigest || claimedDigest !== bodyDigest(rawBody)) {
    throw new LiveKitWebhookError(
      "BAD_SIGNATURE",
      "Webhook LiveKit : le corps ne correspond pas à la signature.",
    );
  }

  let event: WebhookEvent;
  try {
    event = WebhookEvent.fromJson(JSON.parse(rawBody), { ignoreUnknownFields: true });
  } catch (error) {
    throw new LiveKitWebhookError("MALFORMED", "Webhook LiveKit : corps illisible.", { cause: error });
  }
  return toLiveKitWebhookEvent(event);
}

function toLiveKitWebhookEvent(event: WebhookEvent): LiveKitWebhookEvent {
  if (!event.id || !event.event) {
    throw new LiveKitWebhookError("MALFORMED", "Webhook LiveKit : identifiant ou nom d'événement manquant.");
  }
  const occurredAt = dateFromUnix(event.createdAt, "s") ?? new Date();
  const roomName = event.room?.name ?? "";

  switch (event.event) {
    case "participant_joined":
    case "participant_left": {
      const participant = event.participant;
      if (!roomName || !participant?.identity) {
        throw new LiveKitWebhookError("MALFORMED", "Webhook LiveKit : salle ou participant manquant.");
      }
      return {
        kind: event.event === "participant_joined" ? "PARTICIPANT_JOINED" : "PARTICIPANT_LEFT",
        eventId: event.id,
        occurredAt,
        roomName,
        participantIdentity: participant.identity,
        participantJoinedAt:
          dateFromUnix(participant.joinedAtMs, "ms") ?? dateFromUnix(participant.joinedAt, "s"),
      };
    }
    case "room_finished":
      if (!roomName) throw new LiveKitWebhookError("MALFORMED", "Webhook LiveKit : salle manquante.");
      return { kind: "ROOM_FINISHED", eventId: event.id, occurredAt, roomName };
    default:
      return { kind: "OTHER", eventId: event.id, occurredAt, name: event.event };
  }
}

/**
 * Signature que LiveKit enverrait pour ce corps (valeur de l'en-tête `Authorization`) : pour les tests et
 * la recette (faux webhooks signés avec les clés publiques du serveur local).
 */
export async function signLiveKitWebhookBody(
  rawBody: string,
  credentials: LiveKitWebhookCredentials,
): Promise<string> {
  const token = new AccessToken(credentials.apiKey, credentials.apiSecret, { ttl: TEST_SIGNATURE_TTL_SEC });
  token.sha256 = bodyDigest(rawBody);
  return token.toJwt();
}
