import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WHATSAPP_SIGNATURE_HEADER, signWhatsAppWebhookBody } from "@rdv/integrations";
import { GET, POST } from "./route";

// Ticket 021-d, CA1 : vérification de l'abonnement au webhook par Meta (GET). Jeton fictif, sans valeur secrète.
const TOKEN = "jeton-de-verification-de-test";

function verify(query: Record<string, string>) {
  const search = new URLSearchParams(query).toString();
  return GET(new NextRequest(`http://localhost/api/webhooks/whatsapp?${search}`));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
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

// Passe revue + QA (18/12/2026) : la route elle-même (POST), sans base. Une charge d'un autre `object` ne donne
// aucun événement : aucune requête n'est faite, l'adresse de base fictive n'est jamais jointe.
describe("route du webhook WhatsApp : réception (POST)", () => {
  const SECRET = "cle-secrete-de-test-route";
  // Corps volontairement non canonique (espaces, retour à la ligne) : seule la signature du corps **brut** passe.
  const RAW_BODY = '{ "object" : "page",\n  "entry": [] }';

  function receive(body: string, signature: string | null) {
    const headers = new Headers({ "content-type": "application/json" });
    if (signature !== null) headers.set(WHATSAPP_SIGNATURE_HEADER, signature);
    return POST(new NextRequest("http://localhost/api/webhooks/whatsapp", { method: "POST", body, headers }));
  }

  function stubDatabase() {
    vi.stubEnv("DATABASE_URL", "postgresql://rdv:rdv@127.0.0.1:1/injoignable");
    // Le refus est noté au journal (« Webhook WhatsApp refusé ») : on le tait ici.
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  }

  it("corps brut signé : 200, sans cache", async () => {
    stubDatabase();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const response = await receive(RAW_BODY, signWhatsAppWebhookBody(RAW_BODY, SECRET));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toBe("");
  });

  it("signature calculée sur le JSON remis en forme (et non sur le corps brut) : 401", async () => {
    stubDatabase();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const reformatted = JSON.stringify(JSON.parse(RAW_BODY));
    expect((await receive(RAW_BODY, signWhatsAppWebhookBody(reformatted, SECRET))).status).toBe(401);
  });

  it("aucune clé configurée : 401, même avec une signature faite d'une clé vide", async () => {
    stubDatabase();
    vi.stubEnv("WHATSAPP_APP_SECRET", "");
    expect((await receive(RAW_BODY, signWhatsAppWebhookBody(RAW_BODY, ""))).status).toBe(401);
  });

  it("sans en-tête de signature : 401", async () => {
    stubDatabase();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    expect((await receive(RAW_BODY, null)).status).toBe(401);
  });
});

// BUG-017 (trouvé à la passe revue + QA du 021-d, 18/12/2026) : le corps est lu en entier, sans borne, avant la
// vérification de la signature. Test reproducteur désactivé : à activer avec la correction (borne proposée : 1 Mio).
describe("route du webhook WhatsApp : taille du corps (BUG-017)", () => {
  it.skip("BUG-017 : corps de plus de 1 Mio refusé (413), même bien signé", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://rdv:rdv@127.0.0.1:1/injoignable");
    vi.stubEnv("WHATSAPP_APP_SECRET", "cle-secrete-de-test-route");
    const body = JSON.stringify({ object: "page", entry: [], padding: "a".repeat(2 * 1024 * 1024) });
    const headers = new Headers({
      "content-type": "application/json",
      [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(body, "cle-secrete-de-test-route"),
    });
    const response = await POST(
      new NextRequest("http://localhost/api/webhooks/whatsapp", { method: "POST", body, headers }),
    );
    expect(response.status).toBe(413);
  });
});
