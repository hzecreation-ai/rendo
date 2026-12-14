import { describe, expect, it } from "vitest";
import { normalizeTimeZone, resolveClientTimeZone } from "./client-time-zone";

describe("normalizeTimeZone", () => {
  it("reconnaît un fuseau IANA et rend son nom exact", () => {
    expect(normalizeTimeZone("Europe/Paris")).toBe("Europe/Paris");
    expect(normalizeTimeZone(" europe/paris ")).toBe("Europe/Paris");
    expect(normalizeTimeZone("UTC")).toBe("UTC");
  });

  it("reconnaît un ancien nom encore envoyé par certains navigateurs (America/Montreal)", () => {
    expect(normalizeTimeZone("America/Montreal")).not.toBeNull();
  });

  it.each([
    ["un fuseau inventé", "Mars/Olympus"],
    ["un texte vide", ""],
    ["des espaces", "   "],
    ["un décalage fixe", "+01:00"],
    ["un décalage négatif", "-05:00"],
    ["un texte trop long", "Europe/".padEnd(200, "x")],
    ["un nombre", 60],
    ["une valeur absente", undefined],
    ["null", null],
    ["un objet", { timeZone: "Europe/Paris" }],
  ])("rend null pour %s", (_label, candidate) => {
    expect(normalizeTimeZone(candidate)).toBeNull();
  });
});

describe("resolveClientTimeZone (CA4)", () => {
  it("garde le fuseau du navigateur s'il est reconnu", () => {
    expect(resolveClientTimeZone("America/Toronto", "Africa/Casablanca")).toBe("America/Toronto");
  });

  it("se replie sur le fuseau du professionnel, sans erreur, si le fuseau reçu est invalide", () => {
    expect(resolveClientTimeZone("Mars/Olympus", "Africa/Casablanca")).toBe("Africa/Casablanca");
    expect(resolveClientTimeZone(undefined, "Africa/Casablanca")).toBe("Africa/Casablanca");
    expect(resolveClientTimeZone(42, "Europe/Paris")).toBe("Europe/Paris");
  });
});
