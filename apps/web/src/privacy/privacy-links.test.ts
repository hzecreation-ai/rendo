import { describe, expect, it } from "vitest";
import { isOpenedFromSettings, privacyPathFromSettings, privacyPathOf } from "./privacy-links";

// Ticket 037 : adresses de la page « Confidentialité » et retour aux Réglages (maquette, critères 6 et 7).
describe("liens de la page « Confidentialité »", () => {
  it("une adresse par langue", () => {
    expect(privacyPathOf("fr")).toBe("/confidentialite");
    expect(privacyPathOf("ar")).toBe("/ar/confidentialite");
  });

  it("depuis les Réglages : l'adresse de la langue du professionnel, avec ?depuis=reglages", () => {
    expect(privacyPathFromSettings("fr")).toBe("/confidentialite?depuis=reglages");
    expect(privacyPathFromSettings("ar")).toBe("/ar/confidentialite?depuis=reglages");
  });

  it("seule la valeur « reglages » ouvre le retour aux Réglages", () => {
    expect(isOpenedFromSettings("reglages")).toBe(true);
    expect(isOpenedFromSettings(undefined)).toBe(false);
    expect(isOpenedFromSettings("")).toBe(false);
    expect(isOpenedFromSettings("Reglages")).toBe(false);
    expect(isOpenedFromSettings("https://exemple.invalid")).toBe(false);
    expect(isOpenedFromSettings(["reglages", "reglages"])).toBe(false);
  });
});
