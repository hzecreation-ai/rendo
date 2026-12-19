import { describe, expect, it, vi } from "vitest";
import {
  LANGUAGE_FIELD,
  isFromSettings,
  isLanguageJustChanged,
  otherLocaleOf,
  readLanguageChoice,
  runLanguageSwitch,
  settingsNoticeOf,
} from "./settings-flow";

function formWith(value: string | null): FormData {
  const formData = new FormData();
  if (value !== null) formData.set(LANGUAGE_FIELD, value);
  return formData;
}

describe("paramètres d'adresse des Réglages", () => {
  it("montre le message des créneaux enregistrés seulement pour « enregistre=creneaux »", () => {
    expect(settingsNoticeOf("creneaux")).toBe("slotsSaved");
    expect(settingsNoticeOf(["autre", "creneaux"])).toBe("slotsSaved");
    expect(settingsNoticeOf(undefined)).toBeNull();
    expect(settingsNoticeOf("autre")).toBeNull();
  });

  it("montre le message de « Votre compte » pour « enregistre=compte » (ticket 034)", () => {
    expect(settingsNoticeOf("compte")).toBe("accountSaved");
    expect(settingsNoticeOf(["compte"])).toBe("accountSaved");
  });

  it("montre le message du numéro changé pour « enregistre=whatsapp » (ticket 040-c)", () => {
    expect(settingsNoticeOf("whatsapp")).toBe("phoneChanged");
    expect(settingsNoticeOf(["whatsapp"])).toBe("phoneChanged");
  });

  it("reconnaît l'arrivée après un changement de langue", () => {
    expect(isLanguageJustChanged("changee")).toBe(true);
    expect(isLanguageJustChanged(undefined)).toBe(false);
    expect(isLanguageJustChanged("ar")).toBe(false);
  });

  it("reconnaît P4 ouvert depuis les Réglages, et pas l'ancienne adresse du premier passage", () => {
    expect(isFromSettings("reglages")).toBe(true);
    expect(isFromSettings("creneaux")).toBe(false);
    expect(isFromSettings(undefined)).toBe(false);
  });
});

describe("lien de langue", () => {
  it("propose toujours l'autre langue", () => {
    expect(otherLocaleOf("fr")).toBe("ar");
    expect(otherLocaleOf("ar")).toBe("fr");
  });

  it("lit la langue demandée, et refuse une langue inconnue ou absente", () => {
    expect(readLanguageChoice(formWith("ar"))).toBe("ar");
    expect(readLanguageChoice(formWith("fr"))).toBe("fr");
    expect(readLanguageChoice(formWith("en"))).toBeNull();
    expect(readLanguageChoice(formWith(null))).toBeNull();
  });
});

describe("changement de langue", () => {
  it("enregistre la langue sur le compte, puis la retient dans le cookie", async () => {
    const calls: string[] = [];
    const outcome = await runLanguageSwitch("ar", {
      saveLocale: async (locale) => void calls.push(`compte:${locale}`),
      rememberLocale: async (locale) => void calls.push(`cookie:${locale}`),
    });
    expect(outcome).toEqual({ kind: "switched", locale: "ar" });
    expect(calls).toEqual(["compte:ar", "cookie:ar"]);
  });

  it("ne pose pas le cookie si l'enregistrement échoue : la langue reste celle d'avant", async () => {
    const rememberLocale = vi.fn(async () => undefined);
    const logFailure = vi.fn();
    const outcome = await runLanguageSwitch("fr", {
      saveLocale: async () => {
        throw new Error("base injoignable");
      },
      rememberLocale,
      logFailure,
    });
    expect(outcome).toEqual({ kind: "failed" });
    expect(rememberLocale).not.toHaveBeenCalled();
    expect(logFailure).toHaveBeenCalledOnce();
  });

  it("ne change rien pour une langue inconnue", async () => {
    const saveLocale = vi.fn(async () => undefined);
    const rememberLocale = vi.fn(async () => undefined);
    expect(await runLanguageSwitch(null, { saveLocale, rememberLocale })).toEqual({ kind: "invalid" });
    expect(saveLocale).not.toHaveBeenCalled();
    expect(rememberLocale).not.toHaveBeenCalled();
  });
});
