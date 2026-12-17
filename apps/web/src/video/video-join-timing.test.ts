import { describe, expect, it } from "vitest";
import { MAX_OPENING_WAIT_MS, OPENING_MARGIN_MS, openingRefreshDelayMs } from "./video-join-timing";

describe("mise à jour de la page à l'heure d'ouverture de la visio (ticket 022-d, critère 15)", () => {
  it("ouverture dans 20 minutes : mise à jour juste après l'heure d'ouverture", () => {
    expect(openingRefreshDelayMs(20 * 60_000)).toBe(20 * 60_000 + OPENING_MARGIN_MS);
  });

  it("fenêtre ouverte ou sans objet : rien à programmer", () => {
    expect(openingRefreshDelayMs(null)).toBeNull();
    expect(openingRefreshDelayMs(0)).toBeNull();
    expect(openingRefreshDelayMs(-1)).toBeNull();
    expect(openingRefreshDelayMs(Number.NaN)).toBeNull();
  });

  it("ouverture dans plus d'un jour : rien (au prochain chargement), jamais une minuterie qui partirait tout de suite", () => {
    expect(openingRefreshDelayMs(MAX_OPENING_WAIT_MS)).toBe(MAX_OPENING_WAIT_MS + OPENING_MARGIN_MS);
    expect(openingRefreshDelayMs(MAX_OPENING_WAIT_MS + 1)).toBeNull();
    expect(openingRefreshDelayMs(30 * 24 * 60 * 60_000)).toBeNull();
  });
});
