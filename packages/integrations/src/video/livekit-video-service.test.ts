import { TokenVerifier } from "livekit-server-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveKitVideoService } from "./livekit-video-service";
import { VIDEO_ROOM_MAX_PARTICIPANTS, VideoServiceError } from "./video-service";

// Clés fictives : aucun serveur n'est joint, `fetch` est remplacée dans chaque test.
const CREDENTIALS = { apiKey: "cle-de-test", apiSecret: "secret-de-test-assez-long-pour-hs256" };
const SERVER_URL = "ws://localhost:7880";

function service(): LiveKitVideoService {
  return new LiveKitVideoService({ serverUrl: SERVER_URL, ...CREDENTIALS, timeoutSec: 2 });
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

/** Remplace `fetch` et rend la fonction espionne, pour lire les requêtes envoyées. */
function stubFetch(implementation: (url: string, init: RequestInit) => Promise<Response>) {
  const spy = vi.fn(async (input: string | URL | Request, init?: RequestInit) =>
    implementation(String(input), init ?? {}),
  );
  vi.stubGlobal("fetch", spy);
  return spy;
}

describe("service de visio LiveKit (vrai client, réseau simulé)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("refuse d'être créé sans adresse, clé ou secret (le SDK irait sinon lire l'environnement)", () => {
    expect(() => new LiveKitVideoService({ serverUrl: "", ...CREDENTIALS })).toThrow(/manquant/);
    expect(() => new LiveKitVideoService({ serverUrl: SERVER_URL, apiKey: "", apiSecret: "x" })).toThrow();
    expect(() => new LiveKitVideoService({ serverUrl: SERVER_URL, apiKey: "x", apiSecret: "" })).toThrow();
  });

  it("crée une salle à deux, au nom aléatoire, fermée quand elle est vide", async () => {
    const fetchSpy = stubFetch(async (_url, init) => {
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      return jsonResponse(200, { sid: "RM_1", name: body.name, maxParticipants: body.maxParticipants });
    });
    const first = await service().createRoom();
    const second = await service().createRoom();

    expect(first.maxParticipants).toBe(VIDEO_ROOM_MAX_PARTICIPANTS);
    expect(first.name).toMatch(/^rdv-[A-Za-z0-9_-]{22}$/);
    expect(second.name).not.toBe(first.name);

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toBe("http://localhost:7880/twirp/livekit.RoomService/CreateRoom");
    expect(JSON.parse(String(init?.body))).toEqual({
      name: first.name,
      maxParticipants: 2,
      emptyTimeout: 300,
      departureTimeout: 60,
    });
    // L'appel est signé par un jeton qui porte la clé d'API, jamais le secret en clair.
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toMatch(/^Bearer /);
    expect(JSON.stringify(init)).not.toContain(CREDENTIALS.apiSecret);
  });

  it("serveur injoignable : erreur UNAVAILABLE, à réessayer plus tard", async () => {
    stubFetch(async () => {
      throw new TypeError("fetch failed");
    });
    const error = await service()
      .createRoom()
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(VideoServiceError);
    expect(error).toMatchObject({ kind: "UNAVAILABLE", isRetryable: true });
  });

  it("panne du serveur (5xx) : UNAVAILABLE ; clés refusées (401) : REJECTED", async () => {
    stubFetch(async () => jsonResponse(503, { code: "unavailable", msg: "en panne" }));
    await expect(service().createRoom()).rejects.toMatchObject({ kind: "UNAVAILABLE" });

    stubFetch(async () => jsonResponse(401, { code: "unauthenticated", msg: "clé inconnue" }));
    const error = await service()
      .createRoom()
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ kind: "REJECTED", isRetryable: false });
    expect((error as Error).message).not.toContain(CREDENTIALS.apiSecret);
  });

  it("liste les identités présentes ; salle inconnue = personne", async () => {
    stubFetch(async () =>
      jsonResponse(200, { participants: [{ identity: "professional" }, { identity: "client" }] }),
    );
    expect(await service().listParticipantIdentities("rdv-salle")).toEqual(["professional", "client"]);

    stubFetch(async () => jsonResponse(404, { code: "not_found", msg: "requested room does not exist" }));
    expect(await service().listParticipantIdentities("rdv-fermee")).toEqual([]);

    stubFetch(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(service().listParticipantIdentities("rdv-salle")).rejects.toMatchObject({
      kind: "UNAVAILABLE",
    });
  });

  it("jeton d'accès court : une salle, une identité, caméra et micro seulement, sans aucun appel réseau", async () => {
    const fetchSpy = stubFetch(async () => jsonResponse(500, {}));
    const before = Date.now();
    const access = await service().createAccessToken({
      roomName: "rdv-salle",
      identity: "client",
      displayName: "Youssef",
      ttlSec: 600,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(access.serverUrl).toBe(SERVER_URL);
    expect(access.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 600_000);
    expect(access.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 600_000);

    const claims = await new TokenVerifier(CREDENTIALS.apiKey, CREDENTIALS.apiSecret).verify(access.token);
    expect(claims.sub).toBe("client");
    expect(claims.name).toBe("Youssef");
    expect(claims.iss).toBe(CREDENTIALS.apiKey);
    expect(claims.exp! - claims.nbf!).toBe(600);
    expect(claims.video).toEqual({
      room: "rdv-salle",
      roomJoin: true,
      canPublish: true,
      canPublishSources: ["camera", "microphone"],
      canSubscribe: true,
      canPublishData: false,
      canUpdateOwnMetadata: false,
      roomAdmin: false,
      roomCreate: false,
      roomList: false,
      roomRecord: false,
      recorder: false,
      hidden: false,
    });
    // Si la salle est recréée par une entrée, elle garde la limite de deux personnes.
    expect(claims.roomConfig).toMatchObject({ maxParticipants: 2, emptyTimeout: 300, departureTimeout: 60 });
  });

  it("durée par défaut de 10 minutes ; durée, salle ou identité invalides refusées", async () => {
    const access = await service().createAccessToken({
      roomName: "rdv-salle",
      identity: "professional",
      displayName: "Salma",
    });
    const claims = await new TokenVerifier(CREDENTIALS.apiKey, CREDENTIALS.apiSecret).verify(access.token);
    expect(claims.exp! - claims.nbf!).toBe(600);

    const base = { roomName: "rdv-salle", identity: "client", displayName: "Y" };
    await expect(service().createAccessToken({ ...base, ttlSec: 0 })).rejects.toThrow(/durée/);
    await expect(service().createAccessToken({ ...base, ttlSec: 3601 })).rejects.toThrow(/durée/);
    await expect(service().createAccessToken({ ...base, ttlSec: 1.5 })).rejects.toThrow(/durée/);
    await expect(service().createAccessToken({ ...base, roomName: " " })).rejects.toThrow(/salle/);
    await expect(service().createAccessToken({ ...base, identity: "" })).rejects.toThrow(/identité/);
  });

  it("un jeton signé avec d'autres clés est refusé par le serveur (vérification)", async () => {
    const access = await service().createAccessToken({
      roomName: "rdv-salle",
      identity: "client",
      displayName: "Y",
    });
    await expect(
      new TokenVerifier(CREDENTIALS.apiKey, "un-autre-secret-tout-aussi-long").verify(access.token),
    ).rejects.toThrow();
  });
});
