import { describe, expect, it } from "vitest";
import { MAX_OPENING_WAIT_MS, OPENING_MARGIN_MS } from "./video-join-timing";
import { videoPageStateOf } from "./video-page-state";

// Ticket 022-e, CA2 et CA3 : page montrée à l'ouverture de l'écran C5, calculée par le serveur.
const MINUTE_MS = 60_000;
const startsAt = new Date("2026-12-16T16:00:00Z");
const endsAt = new Date("2026-12-16T17:00:00Z");
const video = { startsAt, endsAt, mode: "VIDEO" as const, status: "BOOKED" as const };
const at = (iso: string) => new Date(iso);

describe("page à l'ouverture de l'écran C5", () => {
  it("fenêtre ouverte : l'entrée", () => {
    expect(videoPageStateOf(video, at("2026-12-16T15:45:00Z"), false)).toEqual({ kind: "ENTRY" });
    expect(videoPageStateOf(video, at("2026-12-16T17:29:59Z"), false)).toEqual({ kind: "ENTRY" });
  });

  it("trop tôt : heure d'ouverture et délai pour passer seul à l'entrée", () => {
    const now = at("2026-12-16T15:00:00Z");
    expect(videoPageStateOf(video, now, false)).toEqual({
      kind: "TOO_EARLY",
      opensAt: at("2026-12-16T15:45:00Z"),
      opensInMs: 45 * MINUTE_MS + OPENING_MARGIN_MS,
    });
  });

  it("trop tôt, ouverture dans plus d'un jour : la page ne bascule pas seule", () => {
    const now = new Date(at("2026-12-16T15:45:00Z").getTime() - MAX_OPENING_WAIT_MS - MINUTE_MS);
    expect(videoPageStateOf(video, now, false)).toEqual({
      kind: "TOO_EARLY",
      opensAt: at("2026-12-16T15:45:00Z"),
      opensInMs: null,
    });
  });

  it("après la fermeture (fin + 30 min) : terminé", () => {
    expect(videoPageStateOf(video, at("2026-12-16T17:30:00Z"), false)).toEqual({ kind: "ENDED" });
  });

  it("annulé : annulé, avant comme pendant la fenêtre", () => {
    const cancelled = { ...video, status: "CANCELLED" as const };
    expect(videoPageStateOf(cancelled, at("2026-12-16T15:00:00Z"), false)).toEqual({ kind: "CANCELLED" });
    expect(videoPageStateOf(cancelled, at("2026-12-16T16:10:00Z"), false)).toEqual({ kind: "CANCELLED" });
  });

  it("rendez-vous sur place : pas de visio", () => {
    expect(videoPageStateOf({ ...video, mode: "IN_PERSON" }, at("2026-12-16T16:00:00Z"), false)).toEqual({
      kind: "NOT_VIDEO",
    });
  });

  it("navigateur qui ne convient pas : avant « trop tôt » et avant l'entrée", () => {
    expect(videoPageStateOf(video, at("2026-12-16T16:00:00Z"), true)).toEqual({
      kind: "UNSUPPORTED_BROWSER",
    });
    expect(videoPageStateOf(video, at("2026-12-16T15:00:00Z"), true)).toEqual({
      kind: "UNSUPPORTED_BROWSER",
    });
  });

  it("navigateur qui ne convient pas, mais rendez-vous annulé ou terminé : annulé ou terminé", () => {
    expect(videoPageStateOf({ ...video, status: "CANCELLED" }, at("2026-12-16T16:00:00Z"), true)).toEqual({
      kind: "CANCELLED",
    });
    expect(videoPageStateOf(video, at("2026-12-16T18:00:00Z"), true)).toEqual({ kind: "ENDED" });
  });
});
