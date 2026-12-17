import { afterEach, describe, expect, it, vi } from "vitest";
import { createVideoService, readVideoServiceMode } from "./create-video-service";
import { FakeVideoService } from "./fake-video-service";
import { LiveKitVideoService } from "./livekit-video-service";

const REAL = { serverUrl: "ws://localhost:7880", apiKey: "cle", apiSecret: "secret" };

describe("choix du service de visio (LIVEKIT_MODE)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sans réglage, c'est le faux", () => {
    expect(createVideoService()).toBeInstanceOf(FakeVideoService);
    expect(createVideoService({ mode: "" })).toBeInstanceOf(FakeVideoService);
  });

  it("en mode fake, même avec des clés, aucun appel réseau vers LiveKit n'est possible", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const service = createVideoService({ mode: "fake", ...REAL, fake: { log: () => {} } });
    expect(service).toBeInstanceOf(FakeVideoService);
    const room = await service.createRoom();
    await service.listParticipantIdentities(room.name);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("en mode real, le vrai client, qui exige l'adresse, la clé et le secret", () => {
    expect(createVideoService({ mode: "real", ...REAL })).toBeInstanceOf(LiveKitVideoService);
    expect(() => createVideoService({ mode: "real" })).toThrow(/LIVEKIT_URL/);
    expect(() => createVideoService({ mode: "real", ...REAL, apiSecret: "" })).toThrow(/LIVEKIT_API_SECRET/);
  });

  it("refuse une valeur inconnue plutôt que de deviner", () => {
    expect(readVideoServiceMode(" real ")).toBe("real");
    expect(() => readVideoServiceMode("REAL")).toThrow(/LIVEKIT_MODE/);
    expect(() => readVideoServiceMode("livekit")).toThrow(/LIVEKIT_MODE/);
  });
});
