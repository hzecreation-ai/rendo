import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  findBrowserLocale,
  isLocale,
  negotiateLocale,
  resolveLocale,
  textDirection,
} from "./locales";

describe("langue proposée par le navigateur", () => {
  it.each([
    ["aucun en-tête", null, "fr"],
    ["en-tête vide", "", "fr"],
    ["arabe du Maroc", "ar-MA,ar;q=0.9", "ar"],
    ["français", "fr-FR,fr;q=0.9,en;q=0.8", "fr"],
    ["anglais seul : français par défaut", "en-US,en;q=0.9", "fr"],
    ["arabe préféré au français", "en;q=1,ar;q=0.9,fr;q=0.8", "ar"],
    ["français préféré à l'arabe par la qualité", "ar;q=0.5,fr;q=0.8", "fr"],
    ["qualité nulle ignorée", "ar;q=0,fr;q=0.2", "fr"],
    ["majuscules et espaces", "  AR-ma ; q=0.7 , en", "ar"],
    ["à égalité, l'ordre du navigateur", "ar,fr", "ar"],
    ["valeur illisible", ";;;,q=abc", "fr"],
  ])("%s", (_label, header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });
});

describe("langue demandée par le navigateur, sans valeur par défaut (ticket 021-e)", () => {
  it.each([
    ["aucun en-tête", null, null],
    ["anglais seul", "en-US,en;q=0.9", null],
    ["arabe après l'anglais", "en,ar;q=0.5", "ar"],
    ["français", "fr-FR", "fr"],
  ])("%s", (_label, header, expected) => {
    expect(findBrowserLocale(header)).toBe(expected);
  });
});

describe("langue de la page", () => {
  it("garde la langue choisie (cookie) même si le navigateur en préfère une autre", () => {
    expect(resolveLocale({ cookieValue: "ar", acceptLanguage: "fr-FR" })).toBe("ar");
    expect(resolveLocale({ cookieValue: "fr", acceptLanguage: "ar-MA" })).toBe("fr");
  });

  it("ignore un cookie inconnu et suit le navigateur", () => {
    expect(resolveLocale({ cookieValue: "en", acceptLanguage: "ar-MA" })).toBe("ar");
    expect(resolveLocale({ cookieValue: undefined, acceptLanguage: undefined })).toBe(DEFAULT_LOCALE);
  });

  // Ticket 021-e (S-044) : cookie, puis langue du rendez-vous, puis navigateur, puis français.
  it("C4 : le cookie l'emporte sur la langue du rendez-vous", () => {
    expect(resolveLocale({ cookieValue: "fr", appointmentLocale: "ar", acceptLanguage: "ar-MA" })).toBe("fr");
  });

  it("C4 : sans cookie valide, la langue du rendez-vous l'emporte sur le navigateur", () => {
    expect(resolveLocale({ cookieValue: undefined, appointmentLocale: "ar", acceptLanguage: "fr-FR" })).toBe(
      "ar",
    );
    expect(resolveLocale({ cookieValue: "en", appointmentLocale: "fr", acceptLanguage: "ar-MA" })).toBe("fr");
  });

  it("C4 : sans cookie ni langue du rendez-vous, le navigateur", () => {
    expect(resolveLocale({ cookieValue: undefined, appointmentLocale: null, acceptLanguage: "ar-MA" })).toBe(
      "ar",
    );
  });

  it("C4 : ni cookie, ni langue du rendez-vous, ni langue connue du navigateur : le français", () => {
    expect(
      resolveLocale({ cookieValue: undefined, appointmentLocale: undefined, acceptLanguage: "en" }),
    ).toBe(DEFAULT_LOCALE);
  });

  it("C4 : une langue du rendez-vous inconnue est ignorée", () => {
    expect(resolveLocale({ cookieValue: undefined, appointmentLocale: "en", acceptLanguage: "ar" })).toBe(
      "ar",
    );
    expect(resolveLocale({ cookieValue: undefined, appointmentLocale: "", acceptLanguage: "fr" })).toBe("fr");
  });

  it("reconnaît seulement fr et ar", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("ar")).toBe(true);
    expect(isLocale("en")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("donne le sens d'écriture", () => {
    expect(textDirection("ar")).toBe("rtl");
    expect(textDirection("fr")).toBe("ltr");
  });
});
