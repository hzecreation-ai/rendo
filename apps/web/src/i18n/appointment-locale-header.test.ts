import { describe, expect, it, vi } from "vitest";
import {
  APPOINTMENT_LOCALE_HEADER,
  appointmentLinkFromPath,
  withAppointmentLocale,
} from "./appointment-locale-header";

// Ticket 021-e (S-044) et BUG-013 : langue du rendez-vous passée à C4 et à C5 par le relais.
const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";

describe("jeton et usage de l'adresse de C4 ou de C5", () => {
  it.each([
    [`/rdv/${TOKEN}`, { token: TOKEN, purpose: "MANAGE" }],
    [`/rdv/${TOKEN}/`, { token: TOKEN, purpose: "MANAGE" }],
    [`/visio/${TOKEN}`, { token: TOKEN, purpose: "JOIN_VIDEO" }],
    [`/visio/${TOKEN}/`, { token: TOKEN, purpose: "JOIN_VIDEO" }],
    [`/rdv/${TOKEN}/autre`, null],
    [`/visio/${TOKEN}/autre`, null],
    ["/rdv", null],
    ["/rdv/", null],
    ["/visio", null],
    ["/visio/", null],
    [`/pro/rendez-vous/${TOKEN}/visio`, null],
    [`/demo-salma`, null],
  ])("%s", (path, expected) => {
    expect(appointmentLinkFromPath(path)).toEqual(expected);
  });
});

describe("en-tête de la langue du rendez-vous", () => {
  it("sans cookie : la langue du rendez-vous est ajoutée", async () => {
    const lookup = vi.fn().mockResolvedValue("ar");
    const headers = await withAppointmentLocale(
      new Headers({ "accept-language": "fr-FR" }),
      { pathname: `/rdv/${TOKEN}`, cookieLocale: undefined },
      lookup,
    );
    expect(lookup).toHaveBeenCalledWith({ token: TOKEN, purpose: "MANAGE" });
    expect(headers.get(APPOINTMENT_LOCALE_HEADER)).toBe("ar");
    expect(headers.get("accept-language")).toBe("fr-FR");
  });

  it("C5 sans cookie : la langue du rendez-vous est lue avec un lien `JOIN_VIDEO` (BUG-013)", async () => {
    const lookup = vi.fn().mockResolvedValue("ar");
    const headers = await withAppointmentLocale(
      new Headers({ "accept-language": "fr-FR" }),
      { pathname: `/visio/${TOKEN}`, cookieLocale: undefined },
      lookup,
    );
    expect(lookup).toHaveBeenCalledWith({ token: TOKEN, purpose: "JOIN_VIDEO" });
    expect(headers.get(APPOINTMENT_LOCALE_HEADER)).toBe("ar");
  });

  it("C5 avec un cookie de langue valide : rien n'est lu ni ajouté", async () => {
    const lookup = vi.fn().mockResolvedValue("ar");
    const headers = await withAppointmentLocale(
      new Headers({ [APPOINTMENT_LOCALE_HEADER]: "ar" }),
      { pathname: `/visio/${TOKEN}`, cookieLocale: "fr" },
      lookup,
    );
    expect(lookup).not.toHaveBeenCalled();
    expect(headers.has(APPOINTMENT_LOCALE_HEADER)).toBe(false);
  });

  it("avec un cookie de langue valide : rien n'est lu ni ajouté", async () => {
    const lookup = vi.fn().mockResolvedValue("ar");
    const headers = await withAppointmentLocale(
      new Headers(),
      { pathname: `/rdv/${TOKEN}`, cookieLocale: "fr" },
      lookup,
    );
    expect(lookup).not.toHaveBeenCalled();
    expect(headers.has(APPOINTMENT_LOCALE_HEADER)).toBe(false);
  });

  it("un cookie inconnu ne compte pas : la langue du rendez-vous est lue", async () => {
    const headers = await withAppointmentLocale(
      new Headers(),
      { pathname: `/rdv/${TOKEN}`, cookieLocale: "en" },
      async () => "fr",
    );
    expect(headers.get(APPOINTMENT_LOCALE_HEADER)).toBe("fr");
  });

  it("l'en-tête envoyé par le navigateur est toujours effacé", async () => {
    const forged = new Headers({ [APPOINTMENT_LOCALE_HEADER]: "ar" });
    for (const cookieLocale of [undefined, "fr"]) {
      const headers = await withAppointmentLocale(
        forged,
        { pathname: `/rdv/${TOKEN}`, cookieLocale },
        async () => null,
      );
      expect(headers.has(APPOINTMENT_LOCALE_HEADER)).toBe(false);
    }
  });

  it("lien inconnu ou expiré, langue inconnue, base injoignable : pas d'en-tête", async () => {
    const context = { pathname: `/rdv/${TOKEN}`, cookieLocale: undefined };
    expect(
      (await withAppointmentLocale(new Headers(), context, async () => null)).has(APPOINTMENT_LOCALE_HEADER),
    ).toBe(false);
    expect(
      (await withAppointmentLocale(new Headers(), context, async () => "en")).has(APPOINTMENT_LOCALE_HEADER),
    ).toBe(false);
    const failing = async () => {
      throw new Error("base injoignable");
    };
    expect(
      (await withAppointmentLocale(new Headers(), context, failing)).has(APPOINTMENT_LOCALE_HEADER),
    ).toBe(false);
  });
});
