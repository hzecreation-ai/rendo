import { describe, expect, it, vi } from "vitest";
import {
  APPOINTMENT_LOCALE_HEADER,
  manageTokenFromPath,
  withAppointmentLocale,
} from "./appointment-locale-header";

// Ticket 021-e (S-044) : langue du rendez-vous passée à C4 par le relais.
const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";

describe("jeton de l'adresse de C4", () => {
  it.each([
    [`/rdv/${TOKEN}`, TOKEN],
    [`/rdv/${TOKEN}/`, TOKEN],
    [`/rdv/${TOKEN}/autre`, null],
    ["/rdv", null],
    ["/rdv/", null],
    [`/visio/${TOKEN}`, null],
    [`/demo-salma`, null],
  ])("%s", (path, expected) => {
    expect(manageTokenFromPath(path)).toBe(expected);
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
    expect(lookup).toHaveBeenCalledWith(TOKEN);
    expect(headers.get(APPOINTMENT_LOCALE_HEADER)).toBe("ar");
    expect(headers.get("accept-language")).toBe("fr-FR");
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
