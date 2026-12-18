import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LIVEKIT_WEBHOOK_AUTH_HEADER, signLiveKitWebhookBody } from "@rdv/integrations";
import { POST } from "./route";

// BUG-017 : la route du webhook LiveKit, sans base. `getDb` rend une base factice et l'écriture est remplacée :
// on vérifie seulement que la base n'est atteinte qu'après la borne de taille et la signature.
const { getDbMock, recordMock } = vi.hoisted(() => ({
  getDbMock: vi.fn(() => ({})),
  recordMock: vi.fn(async () => "NOTHING_TO_COUNT" as const),
}));
vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: getDbMock,
  recordLiveKitEventForWebhook: recordMock,
}));

// Clés fictives, sans valeur secrète.
const CREDENTIALS = { apiKey: "cle-de-test", apiSecret: "secret-de-test-assez-long-pour-hs256" };
const KIB = 1024;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  getDbMock.mockClear();
  recordMock.mockClear();
});

function configure() {
  vi.stubEnv("LIVEKIT_API_KEY", CREDENTIALS.apiKey);
  vi.stubEnv("LIVEKIT_API_SECRET", CREDENTIALS.apiSecret);
  return vi.spyOn(console, "warn").mockImplementation(() => undefined);
}

function post(body: BodyInit, headers: Record<string, string>) {
  return POST(
    new NextRequest("http://localhost/api/webhooks/livekit", {
      method: "POST",
      body,
      headers: new Headers({ "content-type": "application/webhook+json", ...headers }),
      duplex: "half",
    } as ConstructorParameters<typeof NextRequest>[1]),
  );
}

/** Événement LiveKit sans effet (`room_started`), d'exactement `size` octets grâce à un champ de remplissage. */
function eventOfSize(size: number) {
  const make = (padding: string) =>
    JSON.stringify({ event: "room_started", id: "EV_test", createdAt: "1800000000", padding });
  return make("a".repeat(size - make("").length));
}

describe("route du webhook LiveKit : taille du corps (BUG-017)", () => {
  it("corps de plus de 64 Kio refusé (413), même bien signé, sans ouvrir la base", async () => {
    const warn = configure();
    const body = eventOfSize(64 * KIB + 1);
    const response = await post(body, {
      [LIVEKIT_WEBHOOK_AUTH_HEADER]: await signLiveKitWebhookBody(body, CREDENTIALS),
    });
    expect(response.status).toBe(413);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(warn).toHaveBeenCalledWith("Webhook LiveKit refusé", { reason: "BODY_TOO_LARGE" });
    expect(getDbMock).not.toHaveBeenCalled();
  });

  it("corps d'exactement 64 Kio, signé : traité normalement (200, événement noté)", async () => {
    configure();
    const body = eventOfSize(64 * KIB);
    expect(new TextEncoder().encode(body).byteLength).toBe(64 * KIB);
    const response = await post(body, {
      [LIVEKIT_WEBHOOK_AUTH_HEADER]: await signLiveKitWebhookBody(body, CREDENTIALS),
    });
    expect(response.status).toBe(200);
    expect(recordMock).toHaveBeenCalledTimes(1);
  });

  it("Content-Length annoncé au-delà de 64 Kio : 413 sans lire le corps", async () => {
    configure();
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (pulled === 100) return controller.close();
          pulled += 1;
          controller.enqueue(new Uint8Array(KIB));
        },
      },
      { highWaterMark: 0 },
    );
    const response = await post(stream, { "content-length": String(10 * 1024 * KIB) });
    expect(response.status).toBe(413);
    expect(pulled).toBe(0);
  });

  it("envoi par morceaux, sans Content-Length, au-delà de 64 Kio : 413, lecture arrêtée à la borne", async () => {
    configure();
    let pulled = 0;
    // 100 morceaux, bien au-delà de la borne : sans borne, le tout serait lu (et le test échouerait sur le compte).
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (pulled === 100) return controller.close();
          pulled += 1;
          controller.enqueue(new Uint8Array(16 * KIB).fill(97));
        },
      },
      { highWaterMark: 0 },
    );
    const response = await post(stream, {});
    expect(response.status).toBe(413);
    expect(pulled).toBe(5);
  });
});

describe("route du webhook LiveKit : la base après la signature", () => {
  it("signature fausse : 401, la base n'est jamais ouverte", async () => {
    configure();
    const body = eventOfSize(200);
    const forged = await signLiveKitWebhookBody(body, {
      ...CREDENTIALS,
      apiSecret: "un-autre-secret-assez-long-xx",
    });
    const response = await post(body, { [LIVEKIT_WEBHOOK_AUTH_HEADER]: forged });
    expect(response.status).toBe(401);
    expect(getDbMock).not.toHaveBeenCalled();
  });

  it("sans clés configurées : 401, la base n'est jamais ouverte", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("LIVEKIT_API_KEY", "");
    vi.stubEnv("LIVEKIT_API_SECRET", "");
    const body = eventOfSize(200);
    const response = await post(body, {
      [LIVEKIT_WEBHOOK_AUTH_HEADER]: await signLiveKitWebhookBody(body, CREDENTIALS),
    });
    expect(response.status).toBe(401);
    expect(getDbMock).not.toHaveBeenCalled();
  });
});
