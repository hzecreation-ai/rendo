import { describe, expect, it } from "vitest";
import {
  MAX_OPENING_WAIT_MS,
  OPENING_MARGIN_MS,
  OPENING_RETRY_MS,
  openingRefreshPlan,
} from "./video-join-timing";

const MIN = 60_000;

describe("mise à jour de la page à l'heure d'ouverture de la visio (ticket 022-d, critère 15)", () => {
  it("ouverture dans 20 minutes : demande juste après l'ouverture, puis toutes les 30 s jusqu'à la fermeture", () => {
    expect(openingRefreshPlan(20 * MIN, 125 * MIN)).toEqual({
      firstDelayMs: 20 * MIN + OPENING_MARGIN_MS,
      retryEveryMs: OPENING_RETRY_MS,
      stopAfterMs: 125 * MIN,
    });
  });

  it("fenêtre ouverte ou sans objet : rien à programmer", () => {
    expect(openingRefreshPlan(null, null)).toBeNull();
    expect(openingRefreshPlan(0, 60 * MIN)).toBeNull();
    expect(openingRefreshPlan(-1, 60 * MIN)).toBeNull();
    expect(openingRefreshPlan(Number.NaN, 60 * MIN)).toBeNull();
    expect(openingRefreshPlan(10 * MIN, Number.NaN)).toBeNull();
  });

  it("fermeture avant l'ouverture (données incohérentes) : rien, jamais de boucle", () => {
    expect(openingRefreshPlan(10 * MIN, 10 * MIN)).toBeNull();
  });

  it("ouverture dans plus d'un jour : rien (au prochain chargement), jamais une minuterie qui partirait tout de suite", () => {
    expect(openingRefreshPlan(MAX_OPENING_WAIT_MS, MAX_OPENING_WAIT_MS + 60 * MIN)?.firstDelayMs).toBe(
      MAX_OPENING_WAIT_MS + OPENING_MARGIN_MS,
    );
    expect(openingRefreshPlan(MAX_OPENING_WAIT_MS + 1, MAX_OPENING_WAIT_MS + 60 * MIN)).toBeNull();
  });
});
