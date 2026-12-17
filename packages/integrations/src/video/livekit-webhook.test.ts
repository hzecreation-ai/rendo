import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { AccessToken, WebhookReceiver } from "livekit-server-sdk";
import { describe, expect, it } from "vitest";
import {
  LiveKitWebhookError,
  type LiveKitWebhookErrorReason,
  parseLiveKitWebhook,
  signLiveKitWebhookBody,
} from "./livekit-webhook";

// Charges construites le 2026-12-16 d'après la page officielle des webhooks LiveKit (champs `event`, `id`,
// `createdAt`, `room`, `participant` de chaque événement) et le schéma `WebhookEvent` du SDK 2.20.2 :
// la documentation ne donne aucun exemple JSON complet (voir `livekit-webhook.ts`).
// Lues comme texte brut : la signature porte sur les octets exacts du corps.
function fixture(name: string): string {
  return readFileSync(path.join(import.meta.dirname, "fixtures", `${name}.json`), "utf8");
}

// Clés publiques du serveur local de développement (`livekit-server --dev`) : pas un secret.
const CREDENTIALS = { apiKey: "devkey", apiSecret: "secret" };

async function signedParse(body: string) {
  return parseLiveKitWebhook(body, await signLiveKitWebhookBody(body, CREDENTIALS), CREDENTIALS);
}

async function rejection(promise: Promise<unknown>): Promise<LiveKitWebhookErrorReason | undefined> {
  try {
    await promise;
    return undefined;
  } catch (error) {
    expect(error).toBeInstanceOf(LiveKitWebhookError);
    return (error as LiveKitWebhookError).reason;
  }
}

describe("lecture d'un webhook LiveKit signé", () => {
  it("participant_joined : salle, identité, entrée et identifiant de l'événement", async () => {
    expect(await signedParse(fixture("participant-joined"))).toEqual({
      kind: "PARTICIPANT_JOINED",
      eventId: "EV_3dDQaC9fPnzW",
      occurredAt: new Date(1765965605 * 1000),
      roomName: "rdv-9mQ2c7bVxYkT3pLr0aZf1w",
      participantIdentity: "professional",
      participantJoinedAt: new Date(1765965605250),
    });
  });

  it("participant_left : de quoi compter les minutes passées en salle", async () => {
    const event = await signedParse(fixture("participant-left"));
    expect(event).toEqual({
      kind: "PARTICIPANT_LEFT",
      eventId: "EV_q7hWmZ2LbR8k",
      occurredAt: new Date(1765968305 * 1000),
      roomName: "rdv-9mQ2c7bVxYkT3pLr0aZf1w",
      participantIdentity: "professional",
      participantJoinedAt: new Date(1765965605250),
    });
  });

  it("room_finished", async () => {
    expect(await signedParse(fixture("room-finished"))).toEqual({
      kind: "ROOM_FINISHED",
      eventId: "EV_Xc4RtN1sVm6J",
      occurredAt: new Date(1765968400 * 1000),
      roomName: "rdv-9mQ2c7bVxYkT3pLr0aZf1w",
    });
  });

  it("autre événement (room_started) : reçu et vérifié, sans usage", async () => {
    expect(await signedParse(fixture("room-started"))).toEqual({
      kind: "OTHER",
      eventId: "EV_b2KpQw8YfT5d",
      occurredAt: new Date(1765965600 * 1000),
      name: "room_started",
    });
  });

  it("sans joinedAtMs, l'heure d'entrée vient de joinedAt (secondes)", async () => {
    const body = JSON.parse(fixture("participant-joined")) as { participant: Record<string, unknown> };
    delete body.participant.joinedAtMs;
    const event = await signedParse(JSON.stringify(body));
    expect(event).toMatchObject({ participantJoinedAt: new Date(1765965605 * 1000) });
  });

  it("notre signature est celle de LiveKit : le récepteur officiel du SDK l'accepte", async () => {
    const body = fixture("participant-joined");
    const header = await signLiveKitWebhookBody(body, CREDENTIALS);
    const event = await new WebhookReceiver(CREDENTIALS.apiKey, CREDENTIALS.apiSecret).receive(body, header);
    expect(event.event).toBe("participant_joined");
  });
});

describe("webhook LiveKit refusé", () => {
  const body = fixture("participant-joined");

  it("signature absente", async () => {
    expect(await rejection(parseLiveKitWebhook(body, undefined, CREDENTIALS))).toBe("BAD_SIGNATURE");
    expect(await rejection(parseLiveKitWebhook(body, "", CREDENTIALS))).toBe("BAD_SIGNATURE");
    expect(await rejection(parseLiveKitWebhook(body, "n-importe-quoi", CREDENTIALS))).toBe("BAD_SIGNATURE");
  });

  it("signée avec un autre secret ou par une autre clé", async () => {
    const otherSecret = await signLiveKitWebhookBody(body, { apiKey: "devkey", apiSecret: "autre-secret" });
    expect(await rejection(parseLiveKitWebhook(body, otherSecret, CREDENTIALS))).toBe("BAD_SIGNATURE");
    const otherKey = await signLiveKitWebhookBody(body, { apiKey: "autre-cle", apiSecret: "secret" });
    expect(await rejection(parseLiveKitWebhook(body, otherKey, CREDENTIALS))).toBe("BAD_SIGNATURE");
  });

  it("corps modifié après la signature (un seul caractère suffit)", async () => {
    const header = await signLiveKitWebhookBody(body, CREDENTIALS);
    const tampered = body.replace('"identity": "professional"', '"identity": "client"');
    expect(tampered).not.toBe(body);
    expect(await rejection(parseLiveKitWebhook(tampered, header, CREDENTIALS))).toBe("BAD_SIGNATURE");
    expect(await rejection(parseLiveKitWebhook(`${body} `, header, CREDENTIALS))).toBe("BAD_SIGNATURE");
  });

  it("jeton valide mais sans empreinte du corps", async () => {
    const withoutDigest = await new AccessToken(CREDENTIALS.apiKey, CREDENTIALS.apiSecret, {
      ttl: 60,
    }).toJwt();
    expect(await rejection(parseLiveKitWebhook(body, withoutDigest, CREDENTIALS))).toBe("BAD_SIGNATURE");
  });

  it("clés de vérification absentes : tout est refusé", async () => {
    const header = await signLiveKitWebhookBody(body, CREDENTIALS);
    expect(await rejection(parseLiveKitWebhook(body, header, { apiKey: "devkey", apiSecret: "" }))).toBe(
      "BAD_SIGNATURE",
    );
  });

  it("clés absentes : une signature forgée avec un secret vide est refusée", async () => {
    // Ce que pourrait tenter un tiers si les clés ne sont pas saisies : JWT HS256 signé avec un secret vide.
    const base64url = (value: string | Buffer) => Buffer.from(value).toString("base64url");
    const nowSec = Math.floor(Date.now() / 1000);
    const digest = createHash("sha256").update(body, "utf8").digest("base64");
    for (const credentials of [
      { apiKey: "", apiSecret: "" },
      { apiKey: "devkey", apiSecret: "" },
    ]) {
      const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
      const claims = base64url(
        JSON.stringify({ iss: credentials.apiKey, nbf: nowSec - 10, exp: nowSec + 600, sha256: digest }),
      );
      const signature = base64url(createHmac("sha256", "").update(`${header}.${claims}`).digest());
      const forged = `${header}.${claims}.${signature}`;
      expect(await rejection(parseLiveKitWebhook(body, forged, credentials))).toBe("BAD_SIGNATURE");
    }
  });

  it("signature juste mais corps illisible ou incomplet", async () => {
    expect(await rejection(signedParse("pas du json"))).toBe("MALFORMED");
    expect(await rejection(signedParse(JSON.stringify({ event: "room_finished" })))).toBe("MALFORMED");
    expect(await rejection(signedParse(JSON.stringify({ id: "EV_1", event: "room_finished" })))).toBe(
      "MALFORMED",
    );
    expect(
      await rejection(
        signedParse(JSON.stringify({ id: "EV_1", event: "participant_left", room: { name: "rdv-x" } })),
      ),
    ).toBe("MALFORMED");
    expect(await rejection(signedParse(JSON.stringify({ id: "EV_1", event: 42 })))).toBe("MALFORMED");
  });
});
