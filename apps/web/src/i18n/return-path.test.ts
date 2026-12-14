import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./return-path";

describe("adresse de retour après le choix de la langue", () => {
  it.each([
    ["chemin du site", "/exemples/elements-de-base", "/exemples/elements-de-base"],
    ["chemin avec paramètres", "/pro/connexion?etape=2", "/pro/connexion?etape=2"],
    ["accueil", "/", "/"],
    ["chemin encodé", "/pro?q=%D9%86", "/pro?q=%D9%86"],
  ])("garde un %s", (_label, value, expected) => {
    expect(safeReturnPath(value)).toBe(expected);
  });

  it.each([
    ["absente", null],
    ["vide", ""],
    ["adresse d'un autre site", "https://exemple.com/"],
    ["autre site sans protocole", "//exemple.com"],
    ["autre site avec barre inversée", "/\\exemple.com"],
    ["chemin relatif", "exemples"],
    ["retour à la ligne", "/a\r\nSet-Cookie: x=1"],
    ["protocole javascript", "javascript:alert(1)"],
    ["avec un caractère arabe non encodé", "/pro?q=ن"],
    ["avec une espace idéographique", "/　/exemple.com"],
  ])("refuse une adresse %s et renvoie à l'accueil", (_label, value) => {
    expect(safeReturnPath(value)).toBe("/");
  });
});
