import { VideoPresets } from "livekit-client";
import { describe, expect, it } from "vitest";
import { VIDEO_RECONNECT_POLICY } from "./video-connection";
import { VIDEO_ROOM_OPTIONS } from "./video-room-options";

// Ticket 022-e, CA1 : réglages de la salle pour un réseau mobile instable (ADR 003 ; architecture, partie 8.2).
describe("réglages de la salle", () => {
  it("image de 540p au plus", () => {
    const resolution = VIDEO_ROOM_OPTIONS.videoCaptureDefaults?.resolution;
    expect(resolution).toEqual(VideoPresets.h540.resolution);
    expect(resolution!.height).toBeLessThanOrEqual(540);
  });

  it("plusieurs qualités envoyées (simulcast), réception adaptée, couches inutiles coupées", () => {
    expect(VIDEO_ROOM_OPTIONS.publishDefaults?.simulcast).toBe(true);
    expect(VIDEO_ROOM_OPTIONS.publishDefaults?.videoSimulcastLayers).toEqual([
      VideoPresets.h180,
      VideoPresets.h360,
    ]);
    expect(VIDEO_ROOM_OPTIONS.adaptiveStream).toBe(true);
    expect(VIDEO_ROOM_OPTIONS.dynacast).toBe(true);
  });

  it("reconnexion automatique, abandonnée après environ 30 secondes", () => {
    expect(VIDEO_ROOM_OPTIONS.reconnectPolicy).toBe(VIDEO_RECONNECT_POLICY);
    expect(VIDEO_RECONNECT_POLICY.nextRetryDelayInMs({ retryCount: 0, elapsedMs: 0 })).toBe(0);
    expect(VIDEO_RECONNECT_POLICY.nextRetryDelayInMs({ retryCount: 12, elapsedMs: 29_000 })).toBeNull();
  });
});
