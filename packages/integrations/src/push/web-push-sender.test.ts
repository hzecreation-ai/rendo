import { createECDH, randomBytes } from "node:crypto";
import { generateRequestDetails, WebPushError } from "web-push";
import { describe, expect, it, vi } from "vitest";
import { PUSH_TIMEOUT_MS, PUSH_TTL_SEC, pushTopicOf } from "./push-sender";
import { generateVapidKeyPair } from "./vapid-keys";
import { type SendNotificationFunction, WebPushSender } from "./web-push-sender";

// Ticket 024 (CA1, CA3) : aucun envoi réel ; la fonction d'envoi de `web-push` est remplacée.
const VAPID = { ...generateVapidKeyPair(), subject: "https://rendo.example" };

/** Abonnement d'un faux appareil, avec de vraies clés (le chiffrement de `web-push` doit les accepter). */
function deviceTarget(endpoint = "https://fcm.googleapis.com/fcm/send/appareil-1") {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    endpoint,
    p256dh: ecdh.getPublicKey().toString("base64url"),
    auth: randomBytes(16).toString("base64url"),
  };
}

const MESSAGE = {
  title: "Nouveau rendez-vous",
  body: "Karim Benali · mardi 22 décembre à 14 h 30",
  url: "/pro/rendez-vous/0b8f1c2e-1111-4222-8333-944455556666",
  tag: "0b8f1c2e-1111-4222-8333-944455556666",
  lang: "fr",
};
const TOPIC = pushTopicOf(MESSAGE.tag);

describe("envoi Web Push (web-push 4.0.0)", () => {
  it("chiffre le message, garde 24 h, urgent, topic du rendez-vous, 5 s d'attente au plus", async () => {
    const sendNotification = vi.fn<SendNotificationFunction>(async () => ({
      statusCode: 201,
      body: "",
      headers: {},
    }));
    const target = deviceTarget();
    const result = await new WebPushSender(VAPID, sendNotification).send(target, MESSAGE, { topic: TOPIC });
    expect(result).toEqual({ kind: "SENT" });
    expect(sendNotification).toHaveBeenCalledWith(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(MESSAGE),
      { vapidDetails: VAPID, TTL: PUSH_TTL_SEC, urgency: "high", topic: TOPIC, timeout: PUSH_TIMEOUT_MS },
    );
    expect(PUSH_TTL_SEC).toBe(86_400);
    expect(TOPIC).toBe("0b8f1c2e111142228333944455556666");
  });

  it("la bibliothèque accepte ces réglages : en-têtes TTL, Urgency, Topic, signature VAPID, contenu chiffré", () => {
    const target = deviceTarget();
    const details = generateRequestDetails(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(MESSAGE),
      { vapidDetails: VAPID, TTL: PUSH_TTL_SEC, urgency: "high", topic: TOPIC, timeout: PUSH_TIMEOUT_MS },
    );
    expect(details.headers).toMatchObject({ TTL: PUSH_TTL_SEC, Urgency: "high", Topic: TOPIC });
    expect(details.headers.Authorization).toMatch(/^vapid t=.+, k=/);
    // Le texte n'est jamais lisible en clair dans ce qui part.
    expect(details.body?.toString("utf8")).not.toContain("Karim");
  });

  it.each([404, 410])("réponse %i : appareil expiré", async (statusCode) => {
    const sendNotification = vi.fn<SendNotificationFunction>(async () => {
      throw new WebPushError("expiré", statusCode, {}, "", "https://fcm.googleapis.com/x");
    });
    const result = await new WebPushSender(VAPID, sendNotification).send(deviceTarget(), MESSAGE, {
      topic: TOPIC,
    });
    expect(result).toEqual({ kind: "EXPIRED", statusCode });
  });

  it("autre réponse ou panne réseau : échec, sans lever d'erreur", async () => {
    const refused = vi.fn<SendNotificationFunction>(async () => {
      throw new WebPushError("refusé", 403, {}, "", "https://fcm.googleapis.com/x");
    });
    expect(await new WebPushSender(VAPID, refused).send(deviceTarget(), MESSAGE, { topic: TOPIC })).toEqual({
      kind: "FAILED",
      statusCode: 403,
    });
    const offline = vi.fn<SendNotificationFunction>(async () => {
      throw new Error("ETIMEDOUT");
    });
    expect(await new WebPushSender(VAPID, offline).send(deviceTarget(), MESSAGE, { topic: TOPIC })).toEqual({
      kind: "FAILED",
      statusCode: null,
    });
  });
});
