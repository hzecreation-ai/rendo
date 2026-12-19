import { describe, expect, it } from "vitest";
import { isAllowedPushEndpoint, isValidPushAuthSecret, isValidPushPublicKey } from "./push-endpoint";

// Ticket 024 (avis de l'architecte, partie 3.2) : le serveur n'envoie jamais qu'aux services de notification connus.
describe("adresses d'abonnement acceptées", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc:def",
    "https://updates.push.services.mozilla.com/wpush/v2/xyz",
    "https://web.push.apple.com/QGx",
    "https://wns2-par02p.notify.windows.com/w/?token=1",
  ])("accepte %s", (endpoint) => {
    expect(isAllowedPushEndpoint(endpoint)).toBe(true);
  });

  it.each([
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com:8443/fcm/send/abc",
    "https://user:pass@fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com.example.com/x",
    "https://evil.push.apple.com/x",
    "https://.notify.windows.com/x",
    "https://localhost/x",
    "https://169.254.169.254/latest",
    "pas une adresse",
    `https://fcm.googleapis.com/${"a".repeat(1100)}`,
  ])("refuse %s", (endpoint) => {
    expect(isAllowedPushEndpoint(endpoint)).toBe(false);
  });
});

describe("clés de l'appareil", () => {
  it("clé publique de 65 octets, secret de 16 octets, en base64url", () => {
    expect(isValidPushPublicKey(Buffer.alloc(65, 4).toString("base64url"))).toBe(true);
    expect(isValidPushPublicKey(Buffer.alloc(64, 4).toString("base64url"))).toBe(false);
    expect(isValidPushAuthSecret(Buffer.alloc(16, 1).toString("base64url"))).toBe(true);
    expect(isValidPushAuthSecret(`${Buffer.alloc(16, 1).toString("base64url")}==`)).toBe(true);
    expect(isValidPushAuthSecret("pas+du/base64url")).toBe(false);
    expect(isValidPushAuthSecret("")).toBe(false);
  });
});
