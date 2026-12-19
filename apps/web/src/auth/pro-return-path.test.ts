import { describe, expect, it } from "vitest";
import { arrivalPathAfterLogin, proLoginPathWithReturn, safeProReturnPath } from "./pro-return-path";

// Ticket 024 (avis de l'architecte, partie 3.3) : session expirée → P1, puis le rendez-vous de la notification.
const P6 = "/pro/rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";

describe("adresse de retour après la connexion", () => {
  it("accepte les adresses de l'espace du professionnel", () => {
    expect(safeProReturnPath(P6)).toBe(P6);
    expect(safeProReturnPath("/pro/reglages/notifications")).toBe("/pro/reglages/notifications");
  });

  it.each([
    undefined,
    ["/pro/x"],
    "",
    "/pro",
    "/demo-salma",
    "https://exemple.com/pro/x",
    "//exemple.com/pro/x",
    "/pro/\\exemple.com",
    "/pro/../rdv/abc",
    "/pro/connexion",
    "/pro/connexion?retour=/pro/x",
    "/pro/rendez-vous/\nabc",
    "/pro/rendez-vous/نص",
    `/pro/${"a".repeat(300)}`,
  ])("refuse %j", (value) => {
    expect(safeProReturnPath(value)).toBeNull();
  });

  it("P1 avec le retour encodé ; une adresse refusée donne P1 seule", () => {
    expect(proLoginPathWithReturn(P6)).toBe(`/pro/connexion?retour=${encodeURIComponent(P6)}`);
    expect(proLoginPathWithReturn("https://exemple.com")).toBe("/pro/connexion");
  });

  it("après la connexion : le rendez-vous si la mise en route est finie, sinon P2", () => {
    expect(arrivalPathAfterLogin("/pro", P6)).toBe(P6);
    expect(arrivalPathAfterLogin("/pro/profil", P6)).toBe("/pro/profil");
    expect(arrivalPathAfterLogin("/pro", "//exemple.com")).toBe("/pro");
    expect(arrivalPathAfterLogin("/pro", null)).toBe("/pro");
  });
});
