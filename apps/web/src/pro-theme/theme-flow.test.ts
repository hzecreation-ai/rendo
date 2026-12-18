import { describe, expect, it, vi } from "vitest";
import {
  INITIAL_THEME_APPLY_STATE,
  PROFESSIONAL_THEMES,
  THEME_FIELD,
  type ThemeServices,
  readThemeChoice,
  runThemeApply,
  shownThemeOf,
} from "./theme-flow";

// Ticket 032-z (CA2, CA4) : décision de l'écran P10, sans base.

function fakeServices(overrides: Partial<ThemeServices> = {}) {
  const services = {
    saveTheme: vi.fn(async () => {}),
    refreshPages: vi.fn(),
    logError: vi.fn(),
    ...overrides,
  };
  return services;
}

function formWith(value: string | null): FormData {
  const form = new FormData();
  if (value !== null) form.set(THEME_FIELD, value);
  return form;
}

describe("thème demandé par le formulaire", () => {
  it("accepte les trois thèmes de la liste, dans l'ordre du menu", () => {
    expect(PROFESSIONAL_THEMES).toEqual(["CLAY", "NIGHT_SAFFRON", "INK"]);
    for (const theme of PROFESSIONAL_THEMES) expect(readThemeChoice(formWith(theme))).toBe(theme);
  });

  it("refuse une valeur hors liste, absente ou au format du CSS", () => {
    for (const value of ["brand", "BRAND", "clay", "night-saffron", "", " CLAY", "INK;DROP", null]) {
      expect(readThemeChoice(formWith(value)), String(value)).toBeNull();
    }
  });

  it("un thème enregistré illisible s'affiche comme Argile", () => {
    expect(shownThemeOf("INK")).toBe("INK");
    expect(shownThemeOf("?")).toBe("CLAY");
    expect(shownThemeOf(undefined)).toBe("CLAY");
  });
});

describe("appliquer un thème", () => {
  it("enregistre le thème choisi, puis recalcule les pages ; rien d'autre n'est demandé", async () => {
    const services = fakeServices();
    const state = await runThemeApply(INITIAL_THEME_APPLY_STATE, "INK", "CLAY", services);
    expect(state).toEqual({ kind: "applied", theme: "INK", count: 1 });
    expect(services.saveTheme).toHaveBeenCalledExactlyOnceWith("INK");
    expect(services.refreshPages).toHaveBeenCalledOnce();
    expect(services.logError).not.toHaveBeenCalled();
  });

  it("valeur hors liste : refusée, rien n'est enregistré", async () => {
    const services = fakeServices();
    const state = await runThemeApply(INITIAL_THEME_APPLY_STATE, null, "CLAY", services);
    expect(state).toEqual({ kind: "failed", count: 1 });
    expect(services.saveTheme).not.toHaveBeenCalled();
    expect(services.refreshPages).not.toHaveBeenCalled();
  });

  it("le thème déjà en place (double appui, deux onglets) : « appliqué », sans réécrire", async () => {
    const services = fakeServices();
    const state = await runThemeApply(INITIAL_THEME_APPLY_STATE, "NIGHT_SAFFRON", "NIGHT_SAFFRON", services);
    expect(state).toEqual({ kind: "applied", theme: "NIGHT_SAFFRON", count: 1 });
    expect(services.saveTheme).not.toHaveBeenCalled();
  });

  it("échec de la base : « échec », pages inchangées, journal sans détail de la base", async () => {
    const services = fakeServices({
      saveTheme: vi.fn(async () => {
        throw new TypeError("connexion perdue vers db:5432 user=secret");
      }),
    });
    const state = await runThemeApply(INITIAL_THEME_APPLY_STATE, "INK", "CLAY", services);
    expect(state).toEqual({ kind: "failed", count: 1 });
    expect(services.refreshPages).not.toHaveBeenCalled();
    expect(services.logError).toHaveBeenCalledExactlyOnceWith("P10 : thème non enregistré", {
      error: "TypeError",
    });
  });

  it("chaque réponse porte un nouveau numéro (le message reprend le focus à chaque fois)", async () => {
    const services = fakeServices();
    const first = await runThemeApply(INITIAL_THEME_APPLY_STATE, "INK", "CLAY", services);
    const second = await runThemeApply(first, null, "INK", services);
    const third = await runThemeApply(second, "CLAY", "INK", services);
    expect([first, second, third].map((state) => (state.kind === "idle" ? 0 : state.count))).toEqual([
      1, 2, 3,
    ]);
  });
});
