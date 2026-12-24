import { describe, expect, it } from "vitest";
import {
  arrivalPathAfterLogin,
  parseProLoginMethod,
  proGoogleSignInTarget,
  proLoginMethodPath,
  proLoginPathWithReturn,
  safeProReturnPath,
} from "./pro-return-path";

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
    // BUG-041 : même règle que côté client, « .. » encodé compris.
    "/pro/%2e%2e/rdv/abc",
    "/pro/%2E%2E/rdv/abc",
    "/pro/.%2e/rdv/abc",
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

// Ticket 040-b : moyen du code sur P1 (`?moyen=whatsapp`), lu seulement quand l'interrupteur est allumé.
describe("moyen du code sur P1", () => {
  it("e-mail par défaut ; WhatsApp seulement si demandé et visible", () => {
    expect(parseProLoginMethod(undefined, true)).toBe("email");
    expect(parseProLoginMethod("whatsapp", true)).toBe("whatsapp");
    expect(parseProLoginMethod("whatsapp", false)).toBe("email");
    expect(parseProLoginMethod(["whatsapp"], true)).toBe("email");
    expect(parseProLoginMethod("sms", true)).toBe("email");
  });

  it("adresse de P1 avec le moyen et le retour accepté", () => {
    expect(proLoginMethodPath("email", null)).toBe("/pro/connexion");
    expect(proLoginMethodPath("whatsapp", null)).toBe("/pro/connexion?moyen=whatsapp");
    expect(proLoginMethodPath("whatsapp", P6)).toBe(
      `/pro/connexion?moyen=whatsapp&retour=${encodeURIComponent(P6)}`,
    );
    expect(proLoginMethodPath("email", "//exemple.com")).toBe("/pro/connexion");
  });
});

describe("connexion Google lancée depuis P1 (ticket 013)", () => {
  it("arrivée sur /pro, échec sur P1", () => {
    expect(proGoogleSignInTarget(null)).toEqual({ callbackURL: "/pro", errorCallbackURL: "/pro/connexion" });
  });

  it("adresse de retour acceptée : arrivée sur elle, échec sur P1 qui la garde", () => {
    expect(proGoogleSignInTarget("/pro/rendez-vous/abc")).toEqual({
      callbackURL: "/pro/rendez-vous/abc",
      errorCallbackURL: "/pro/connexion?retour=%2Fpro%2Frendez-vous%2Fabc",
    });
  });

  it("adresse de retour refusée (autre site, hors de l'espace) : comme sans retour", () => {
    for (const value of [
      "https://evil.example/pro",
      "//evil.example",
      "/mes-rendez-vous",
      "/pro/connexion",
    ]) {
      expect(proGoogleSignInTarget(value)).toEqual({
        callbackURL: "/pro",
        errorCallbackURL: "/pro/connexion",
      });
    }
  });
});
