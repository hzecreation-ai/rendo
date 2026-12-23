import { describe, expect, it } from "vitest";
import {
  clientArrivalPath,
  clientGoogleSignInTarget,
  clientLoginMethodPath,
  clientLoginPathWithReturn,
  parseClientLoginMethod,
  safeClientReturnPath,
} from "./client-return-path";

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

  it("ticket 027-d : `?moyen=email` est la seule valeur lue ; toute autre donne WhatsApp", () => {
    expect(parseClientLoginMethod("email")).toBe("email");
    for (const other of [undefined, null, "", "EMAIL", "whatsapp", ["email"], "sms"]) {
      expect(parseClientLoginMethod(other)).toBe("whatsapp");
    }
  });

  it("ticket 027-d : adresse de C6 pour un moyen, retour gardé s'il est accepté", () => {
    expect(clientLoginMethodPath("whatsapp", null)).toBe("/connexion");
    expect(clientLoginMethodPath("email", null)).toBe("/connexion?moyen=email");
    expect(clientLoginMethodPath("email", C4_FROM_C7)).toBe(
      `/connexion?moyen=email&retour=${encodeURIComponent(C4_FROM_C7)}`,
    );
    expect(clientLoginMethodPath("whatsapp", C4_FROM_C7)).toBe(
      `/connexion?retour=${encodeURIComponent(C4_FROM_C7)}`,
    );
    expect(clientLoginMethodPath("email", "https://exemple.com")).toBe("/connexion?moyen=email");
  });
});

describe("« Continuer avec Google » sur C6 (ticket 027-g, CA4)", () => {
  it("arrivée sur C7, échec sur C6 (formulaire WhatsApp)", () => {
    expect(clientGoogleSignInTarget(null)).toEqual({
      callbackURL: "/mes-rendez-vous",
      errorCallbackURL: "/connexion",
    });
  });

  it("page du client demandée : arrivée sur elle, l'échec revient sur C6 qui la garde", () => {
    expect(clientGoogleSignInTarget(C4_FROM_C7)).toEqual({
      callbackURL: C4_FROM_C7,
      errorCallbackURL: `/connexion?retour=${encodeURIComponent(C4_FROM_C7)}`,
    });
  });

  it.each([
    "/pro",
    "/pro/agenda",
    "https://exemple.com/mes-rendez-vous",
    "//exemple.com",
    // Revue + QA du 027-g : autres formes de redirection ouverte.
    "/\\exemple.com/mes-rendez-vous",
    "javascript:alert(1)",
    "/mes-rendez-vous/../pro",
    "/mes-rendez-vous/%2e%2e/pro",
    "/mes-rendez-vousX",
    "/mes-rendez-vous\n/pro",
    "",
  ])("jamais ailleurs, même demandé (%s) : C7", (returnPath) => {
    expect(clientGoogleSignInTarget(returnPath)).toEqual({
      callbackURL: "/mes-rendez-vous",
      errorCallbackURL: "/connexion",
    });
  });
});
