import { afterEach, describe, expect, it, vi } from "vitest";
import { FAKE_VIDEO_SERVER_URL, FakeVideoService } from "./fake-video-service";
import { VIDEO_ROOM_MAX_PARTICIPANTS, VideoServiceError } from "./video-service";

function quietService(options: ConstructorParameters<typeof FakeVideoService>[0] = {}) {
  return new FakeVideoService({ log: () => {}, ...options });
}

describe("faux service de visio", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("crée des salles à deux, aux noms aléatoires, sans aucun appel réseau", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const service = quietService();
    const first = await service.createRoom();
    const second = await service.createRoom();
    expect(first.maxParticipants).toBe(VIDEO_ROOM_MAX_PARTICIPANTS);
    expect(first.name).toMatch(/^rdv-/);
    expect(first.name).not.toBe(second.name);
    expect(service.hasRoom(first.name)).toBe(true);
    expect(await service.listParticipantIdentities(first.name)).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("délivre un jeton court, gardé pour les tests, sans l'écrire dans le journal", async () => {
    const lines: string[] = [];
    const now = new Date("2026-12-17T10:00:00Z");
    const service = new FakeVideoService({ log: (line) => lines.push(line), now: () => now });
    const access = await service.createAccessToken({
      roomName: "rdv-salle",
      identity: "client",
      displayName: "Youssef",
      ttlSec: 120,
    });
    expect(access).toEqual({
      token: "fake-video-token-1",
      serverUrl: FAKE_VIDEO_SERVER_URL,
      expiresAt: new Date("2026-12-17T10:02:00Z"),
    });
    expect(service.issuedTokens).toEqual([
      { ...access, roomName: "rdv-salle", identity: "client", displayName: "Youssef" },
    ]);
    expect(lines.join("\n")).not.toContain(access.token);
  });

  it("refuse une troisième personne (salle pleine), accepte le retour d'une personne déjà là", async () => {
    const service = quietService();
    const { name } = await service.createRoom();
    service.join(name, "professional");
    service.join(name, "client");
    service.join(name, "client");
    expect(await service.listParticipantIdentities(name)).toEqual(["professional", "client"]);

    let error: unknown;
    try {
      service.join(name, "intrus");
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(VideoServiceError);
    expect(error).toMatchObject({ kind: "ROOM_FULL", isRetryable: false });
    expect(await service.listParticipantIdentities(name)).toEqual(["professional", "client"]);
  });

  it("la salle vide est fermée ; on peut y revenir (elle est recréée)", async () => {
    const service = quietService();
    const { name } = await service.createRoom();
    service.join(name, "professional");
    service.leave(name, "professional");
    expect(service.hasRoom(name)).toBe(false);
    expect(await service.listParticipantIdentities(name)).toEqual([]);
    service.join(name, "client");
    expect(await service.listParticipantIdentities(name)).toEqual(["client"]);
  });

  it("simule un service injoignable, une fois ou à chaque appel", async () => {
    const service = quietService();
    service.failNextCallWith("UNAVAILABLE");
    await expect(service.createRoom()).rejects.toMatchObject({ kind: "UNAVAILABLE", isRetryable: true });
    await expect(service.createRoom()).resolves.toBeDefined();

    const down = quietService({ failWith: "UNAVAILABLE" });
    await expect(down.createRoom()).rejects.toBeInstanceOf(VideoServiceError);
    await expect(down.listParticipantIdentities("rdv-x")).rejects.toMatchObject({ kind: "UNAVAILABLE" });
    await expect(
      down.createAccessToken({ roomName: "rdv-x", identity: "client", displayName: "Y" }),
    ).rejects.toMatchObject({ kind: "UNAVAILABLE" });
  });

  it("refuse une demande de jeton incomplète, comme le vrai service", async () => {
    const service = quietService();
    await expect(
      service.createAccessToken({ roomName: "", identity: "c", displayName: "Y" }),
    ).rejects.toThrow(/salle/);
    await expect(
      service.createAccessToken({ roomName: "rdv-x", identity: "c", displayName: "Y", ttlSec: -1 }),
    ).rejects.toThrow(/durée/);
  });
});
