import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

// Ticket 021-d, CA1 : vérification de l'abonnement au webhook par Meta (GET). Jeton fictif, sans valeur secrète.
const TOKEN = "jeton-de-verification-de-test";

function verify(query: Record<string, string>) {
  const search = new URLSearchParams(query).toString();
  return GET(new NextRequest(`http://localhost/api/webhooks/whatsapp?${search}`));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("route du webhook WhatsApp : vérification de l'abonnement", () => {
  it("jeton juste : renvoie le défi en texte, sans cache", async () => {
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", TOKEN);
    const response = verify({
      "hub.mode": "subscribe",
      "hub.verify_token": TOKEN,
      "hub.challenge": "1158201444",
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("1158201444");
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("jeton faux : 403, rien de renvoyé", async () => {
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", TOKEN);
    const response = verify({ "hub.mode": "subscribe", "hub.verify_token": "autre", "hub.challenge": "1" });
    expect(response.status).toBe(403);
    expect(await response.text()).toBe("");
  });

  it("aucun jeton configuré : 403, même avec un jeton vide", () => {
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "");
    expect(verify({ "hub.mode": "subscribe", "hub.verify_token": "", "hub.challenge": "1" }).status).toBe(
      403,
    );
  });
});
