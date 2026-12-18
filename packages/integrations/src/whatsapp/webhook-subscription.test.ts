import { describe, expect, it } from "vitest";
import { readWhatsAppSubscriptionChallenge } from "./webhook-subscription";

// Jeton fictif, sans valeur secrète.
const TOKEN = "jeton-de-verification-de-test";

function params(values: Record<string, string>): URLSearchParams {
  return new URLSearchParams(values);
}

describe("readWhatsAppSubscriptionChallenge", () => {
  it("renvoie le défi quand le mode et le jeton sont justes", () => {
    const query = params({
      "hub.mode": "subscribe",
      "hub.verify_token": TOKEN,
      "hub.challenge": "1158201444",
    });
    expect(readWhatsAppSubscriptionChallenge(query, TOKEN)).toBe("1158201444");
  });

  it("refuse un autre jeton, un jeton absent ou un préfixe du jeton", () => {
    for (const received of ["autre", TOKEN.slice(0, -1), `${TOKEN}x`, ""]) {
      const query = params({ "hub.mode": "subscribe", "hub.verify_token": received, "hub.challenge": "1" });
      expect(readWhatsAppSubscriptionChallenge(query, TOKEN)).toBeNull();
    }
    expect(
      readWhatsAppSubscriptionChallenge(params({ "hub.mode": "subscribe", "hub.challenge": "1" }), TOKEN),
    ).toBeNull();
  });

  it("refuse un autre mode ou un mode absent", () => {
    const query = params({ "hub.mode": "unsubscribe", "hub.verify_token": TOKEN, "hub.challenge": "1" });
    expect(readWhatsAppSubscriptionChallenge(query, TOKEN)).toBeNull();
    expect(
      readWhatsAppSubscriptionChallenge(params({ "hub.verify_token": TOKEN, "hub.challenge": "1" }), TOKEN),
    ).toBeNull();
  });

  it("refuse tout quand aucun jeton n'est configuré, même un jeton vide envoyé", () => {
    const query = params({ "hub.mode": "subscribe", "hub.verify_token": "", "hub.challenge": "1" });
    expect(readWhatsAppSubscriptionChallenge(query, "")).toBeNull();
  });

  it("ne renvoie jamais un défi absent, trop long ou porteur de balises", () => {
    for (const challenge of ["", "<script>alert(1)</script>", "a".repeat(201), "1 2"]) {
      const query = params({
        "hub.mode": "subscribe",
        "hub.verify_token": TOKEN,
        "hub.challenge": challenge,
      });
      expect(readWhatsAppSubscriptionChallenge(query, TOKEN)).toBeNull();
    }
  });
});
