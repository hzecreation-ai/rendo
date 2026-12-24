import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hashWhatsAppMessageId } from "@rdv/db";
import { WHATSAPP_SIGNATURE_HEADER, signWhatsAppWebhookBody } from "@rdv/integrations";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { GET, POST } from "./route";

// La base n'est jamais ouverte par ces tests : `getDb` échoue s'il est appelé, et on vérifie qu'il ne l'est pas
// avant la signature (BUG-017, point mineur de la QA du 021-d : 401 et non 500 sans base configurée).
const { getDbMock } = vi.hoisted(() => ({
  getDbMock: vi.fn((): unknown => {
    throw new Error("DATABASE_URL n'est pas définie (test).");
  }),
}));
vi.mock("@rdv/db", async (importOriginal) => ({ ...(await importOriginal<object>()), getDb: getDbMock }));

// Ticket 021-d, CA1 : vérification de l'abonnement au webhook par Meta (GET). Jeton fictif, sans valeur secrète.
const TOKEN = "jeton-de-verification-de-test";

function verify(query: Record<string, string>) {
  const search = new URLSearchParams(query).toString();
  return GET(new NextRequest(`http://localhost/api/webhooks/whatsapp?${search}`));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  getDbMock.mockClear();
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

// BUG-017 (trouvé à la passe revue + QA du 021-d, 18/12/2026) : le corps était lu en entier, sans borne, avant la
// vérification de la signature. Reproducteur réactivé avec la correction (borne : 1 Mio).
describe("route du webhook WhatsApp : taille et lecture du corps (BUG-017)", () => {
  const SECRET = "cle-secrete-de-test-route";
  const MIB = 1024 * 1024;

  function post(body: BodyInit, headers: Record<string, string>) {
    return POST(
      new NextRequest("http://localhost/api/webhooks/whatsapp", {
        method: "POST",
        body,
        headers: new Headers({ "content-type": "application/json", ...headers }),
        duplex: "half",
      } as ConstructorParameters<typeof NextRequest>[1]),
    );
  }

  /** Corps JSON valide d'exactement `size` octets (sans événement : la base n'est pas touchée). */
  function bodyOfSize(size: number) {
    const empty = JSON.stringify({ object: "page", entry: [], padding: "" });
    return JSON.stringify({ object: "page", entry: [], padding: "a".repeat(size - empty.length) });
  }

  function mute() {
    return vi.spyOn(console, "warn").mockImplementation(() => undefined);
  }

  it("BUG-017 : corps de plus de 1 Mio refusé (413), même bien signé", async () => {
    const warn = mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const body = JSON.stringify({ object: "page", entry: [], padding: "a".repeat(2 * MIB) });
    const response = await post(body, { [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(body, SECRET) });
    expect(response.status).toBe(413);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(warn).toHaveBeenCalledWith("Webhook WhatsApp refusé", { reason: "BODY_TOO_LARGE" });
    expect(getDbMock).not.toHaveBeenCalled();
  });

  it("corps d'un octet de plus que 1 Mio : 413", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const body = bodyOfSize(MIB + 1);
    const response = await post(body, { [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(body, SECRET) });
    expect(response.status).toBe(413);
  });

  it("corps d'exactement 1 Mio, signé : traité normalement (200)", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const body = bodyOfSize(MIB);
    expect(new TextEncoder().encode(body).byteLength).toBe(MIB);
    const response = await post(body, { [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(body, SECRET) });
    expect(response.status).toBe(200);
  });

  it("Content-Length annoncé au-delà de 1 Mio : 413 sans lire le corps", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (pulled === 100) return controller.close();
          pulled += 1;
          controller.enqueue(new Uint8Array(1024));
        },
      },
      { highWaterMark: 0 },
    );
    const response = await post(stream, { "content-length": String(2 * MIB) });
    expect(response.status).toBe(413);
    expect(pulled).toBe(0);
  });

  it("envoi par morceaux, sans Content-Length, au-delà de 1 Mio : 413, lecture arrêtée à la borne", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    let pulled = 0;
    // 100 morceaux, bien au-delà de la borne : sans borne, le tout serait lu (et le test échouerait sur le compte).
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (pulled === 100) return controller.close();
          pulled += 1;
          controller.enqueue(new Uint8Array(64 * 1024).fill(97));
        },
      },
      { highWaterMark: 0 },
    );
    const response = await post(stream, {});
    expect(response.status).toBe(413);
    expect(pulled).toBe(17);
  });

  it("signature calculée sur les octets reçus : une BOM en tête ne fait pas refuser un envoi juste", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const bytes = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode('{"object":"page","entry":[]}'),
    ]);
    const response = await post(bytes, {
      [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(bytes, SECRET),
    });
    expect(response.status).toBe(200);
  });

  it("envoi Meta légitime (BOM, accents, arabe), découpé au milieu d'un caractère : signature juste, 200", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const json = JSON.stringify({ object: "page", entry: [], note: "Réservé à 10 h — أؤكد الموعد" });
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(json)]);
    // Coupure au milieu du premier caractère arabe (2 octets en UTF-8) : chaque morceau seul est de l'UTF-8 invalide.
    const cut = bytes.indexOf(0xd8);
    expect(cut).toBeGreaterThan(0);
    const parts = [bytes.slice(0, cut + 1), bytes.slice(cut + 1)];
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        const part = parts.shift();
        if (part) controller.enqueue(part);
        else controller.close();
      },
    });
    const response = await post(stream, {
      [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(bytes, SECRET),
    });
    expect(response.status).toBe(200);
  });

  it("corps signé mais qui n'est pas de l'UTF-8 valide : 400 (jamais « réparé »)", async () => {
    const warn = mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const bytes = new Uint8Array([
      ...new TextEncoder().encode('{"object":"page","entry":[],"x":"'),
      0xff,
      0x22,
      0x7d,
    ]);
    const response = await post(bytes, {
      [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(bytes, SECRET),
    });
    expect(response.status).toBe(400);
    expect(warn).toHaveBeenCalledWith("Webhook WhatsApp refusé", { reason: "MALFORMED_BODY" });
  });

  it("sans base configurée, signature fausse : 401 (et non 500), la base n'est jamais ouverte", async () => {
    mute();
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    const body = '{"object":"whatsapp_business_account","entry":[]}';
    const response = await post(body, {
      [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(body, "autre"),
    });
    expect(response.status).toBe(401);
    expect(getDbMock).not.toHaveBeenCalled();
  });
});

// Passe revue + QA du BUG-031 (24/12/2026) : clé des empreintes des identifiants de Meta, lue par la route.
describe("route du webhook WhatsApp : clé des empreintes (BUG-031)", () => {
  const SECRET = "cle-secrete-de-test-route";
  const MESSAGE_ID = "wamid.TEST-CLE-DES-EMPREINTES";
  const message = {
    from: "212600000981",
    id: MESSAGE_ID,
    timestamp: "1750091045",
    type: "text",
    text: { body: "Bonjour" },
  };
  const BODY = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{ changes: [{ field: "messages", value: { messages: [message] } }] }],
  });

  /** Base factice : garde ce que la route veut écrire dans `ProcessedWebhook`. */
  function useFakeDatabase() {
    const create = vi.fn(async (args: unknown) => args);
    getDbMock.mockReturnValueOnce({
      $transaction: (run: (tx: unknown) => unknown) => run({ processedWebhook: { create } }),
    });
    return create;
  }

  function receive() {
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    return POST(
      new NextRequest("http://localhost/api/webhooks/whatsapp", {
        method: "POST",
        body: BODY,
        headers: { [WHATSAPP_SIGNATURE_HEADER]: signWhatsAppWebhookBody(BODY, SECRET) },
      }),
    );
  }

  it("même clé que l'envoi des codes (`rateLimitHashKey`) : seule l'empreinte est écrite", async () => {
    const authSecret = "cle-de-connexion-de-test";
    vi.stubEnv("BETTER_AUTH_SECRET", authSecret);
    const create = useFakeDatabase();
    expect((await receive()).status).toBe(200);
    const hashKey = rateLimitHashKey({ BETTER_AUTH_SECRET: authSecret });
    const externalId = hashWhatsAppMessageId(hashKey, MESSAGE_ID);
    expect(create.mock.calls).toEqual([
      [{ data: { provider: "WHATSAPP", externalId, kind: "INBOUND_TEXT" } }],
    ]);
  });

  it("clé absente en production : 500 (Meta renverra), rien d'écrit, ni identifiant ni détail au journal", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const create = useFakeDatabase();
    expect((await receive()).status).toBe(500);
    expect(create).not.toHaveBeenCalled();
    expect(error.mock.calls).toEqual([
      ["Webhook WhatsApp : enregistrement impossible", { kind: "INBOUND_TEXT", name: "Error" }],
    ]);
  });
});
