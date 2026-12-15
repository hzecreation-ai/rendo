import { describe, expect, it } from "vitest";
import { safeReturnPath } from "../i18n/return-path";
import { linkInLocale } from "./site-links";

// Ticket 033, CA2 bis : les liens vers le reste du site gardent la langue de la page de présentation.
describe("linkInLocale", () => {
  it("passe par `/langue` avec la langue de la page et l'adresse voulue", () => {
    expect(linkInLocale("ar", "/pro/connexion")).toBe("/langue?vers=ar&retour=%2Fpro%2Fconnexion");
    expect(linkInLocale("fr", "/pro/connexion")).toBe("/langue?vers=fr&retour=%2Fpro%2Fconnexion");
  });

  it("donne une adresse de retour acceptée par `/langue`", () => {
    const url = new URL(linkInLocale("ar", "/pro/connexion"), "http://localhost");
    expect(safeReturnPath(url.searchParams.get("retour"))).toBe("/pro/connexion");
  });
});
