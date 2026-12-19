import { describe, expect, it } from "vitest";
import { clientArrivalPath, clientLoginPathWithReturn, safeClientReturnPath } from "./client-return-path";

// Ticket 027-a (avis de l'architecte du 2026-12-19, partie 1) : `?retour=` limité à « Mes rendez-vous ».
const C4_FROM_C7 = "/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";

describe("adresse de retour après la connexion du client", () => {
  it("accepte « Mes rendez-vous » et ses sous-adresses", () => {
    expect(safeClientReturnPath("/mes-rendez-vous")).toBe("/mes-rendez-vous");
    expect(safeClientReturnPath(C4_FROM_C7)).toBe(C4_FROM_C7);
    expect(safeClientReturnPath("/mes-rendez-vous?n=40")).toBe("/mes-rendez-vous?n=40");
  });

  it.each([
    undefined,
    ["/mes-rendez-vous"],
    "",
    "/",
    "/pro",
    "/pro/rendez-vous/abc",
    "/mes-rendez-vous-faux",
    "/connexion",
    "/demo-salma",
    "https://exemple.com/mes-rendez-vous",
    "//exemple.com/mes-rendez-vous",
    "/mes-rendez-vous/\\exemple.com",
    "/mes-rendez-vous/../pro",
    "/mes-rendez-vous/%2e%2e/pro",
    "/mes-rendez-vous/%2E%2E/pro",
    "/mes-rendez-vous/\nabc",
    "/mes-rendez-vous/نص",
    `/mes-rendez-vous/${"a".repeat(300)}`,
  ])("refuse %j", (value) => {
    expect(safeClientReturnPath(value)).toBeNull();
  });

  it("C6 avec le retour encodé ; une adresse refusée donne C6 seule", () => {
    expect(clientLoginPathWithReturn(C4_FROM_C7)).toBe(`/connexion?retour=${encodeURIComponent(C4_FROM_C7)}`);
    expect(clientLoginPathWithReturn("/pro")).toBe("/connexion");
  });

  it("arrivée : l'adresse acceptée, sinon C7", () => {
    expect(clientArrivalPath(C4_FROM_C7)).toBe(C4_FROM_C7);
    expect(clientArrivalPath("//exemple.com")).toBe("/mes-rendez-vous");
    expect(clientArrivalPath(null)).toBe("/mes-rendez-vous");
  });
});
