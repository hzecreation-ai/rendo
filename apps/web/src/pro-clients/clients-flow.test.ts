import { describe, expect, it } from "vitest";
import { clientHref, clientsHref, firstParam, searchTextOf } from "./clients-flow";

// Ticket 019 : adresses des écrans P7 et P8.
const ID = "8f2c1a0e-1111-4222-8333-944455556666";

describe("adresses de P7", () => {
  it("sans recherche ni page de plus : l'adresse nue", () => {
    expect(clientsHref()).toBe("/pro/clients");
    expect(clientsHref({ query: "   ", shown: 50 })).toBe("/pro/clients");
  });

  it("avec la recherche et le nombre de clients affichés, encodés", () => {
    expect(clientsHref({ query: " Chraïbi ", shown: 100 })).toBe("/pro/clients?q=Chra%C3%AFbi&n=100");
    expect(clientsHref({ query: "612 345" })).toBe("/pro/clients?q=612+345");
  });
});

describe("adresses de P8", () => {
  it("la fiche, puis la fiche avec plus d'historique", () => {
    expect(clientHref(ID)).toBe(`/pro/clients/${ID}`);
    expect(clientHref(ID, 40)).toBe(`/pro/clients/${ID}?n=40`);
  });
});

describe("paramètres", () => {
  it("première valeur, ou rien", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam(undefined)).toBe("");
  });

  it("la recherche affichée garde les accents mais pas les espaces autour", () => {
    expect(searchTextOf("  Karim ")).toBe("Karim");
    expect(searchTextOf("x".repeat(500))).toHaveLength(100);
  });
});
