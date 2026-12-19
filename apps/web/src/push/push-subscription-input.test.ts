import { describe, expect, it } from "vitest";
import { readPushSubscriptionInput } from "./push-subscription-input";

// Ticket 024 (CA3) : seul un abonnement bien formé, vers un service connu, est enregistré.
const VALID = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc:def",
  expirationTime: null,
  keys: {
    p256dh: Buffer.alloc(65, 4).toString("base64url"),
    auth: Buffer.alloc(16, 1).toString("base64url"),
  },
};

describe("abonnement envoyé par le navigateur", () => {
  it("garde l'adresse et les deux clés, rien d'autre", () => {
    expect(readPushSubscriptionInput(VALID)).toEqual({
      endpoint: VALID.endpoint,
      p256dh: VALID.keys.p256dh,
      auth: VALID.keys.auth,
    });
  });

  it.each([
    ["rien", null],
    ["texte", "abonnement"],
    ["adresse inconnue", { ...VALID, endpoint: "https://exemple.com/push" }],
    ["sans clés", { endpoint: VALID.endpoint }],
    ["clé publique trop courte", { ...VALID, keys: { ...VALID.keys, p256dh: "abc" } }],
    ["secret absent", { ...VALID, keys: { p256dh: VALID.keys.p256dh } }],
  ])("refuse : %s", (_label, input) => {
    expect(readPushSubscriptionInput(input)).toBeNull();
  });
});
