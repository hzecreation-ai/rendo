import type { ProAccount, Professional } from "@rdv/db";
import { describe, expect, it } from "vitest";
import { PRO_AFTER_PROFILE_PATH, PRO_HOME_PATH } from "../auth/paths";
import { hasOnlyDeclaredPhone, profileNextPath } from "./profile-next-path";

// Ticket 040-a, CA3 et CA5 : écran ouvert après la preuve du numéro sur P2.

const professional = (declaredPhoneE164: string | null) =>
  ({ displayName: "Nadia", declaredPhoneE164 }) as unknown as Professional;

function account(overrides: Partial<ProAccount> = {}): ProAccount {
  return {
    userName: "",
    hasProvenEmail: true,
    hasProvenPhone: false,
    provenPhoneE164: null,
    professional: null,
    ...overrides,
  };
}

describe("après P2, interrupteur allumé (ticket 040-a)", () => {
  it("mise en route (nouveau compte, ou profil sans numéro) : P3, même avec une adresse de retour", () => {
    expect(profileNextPath(account(), { isBackFromSlots: false, returnPath: "/pro/clients" })).toBe(
      PRO_AFTER_PROFILE_PATH,
    );
    expect(profileNextPath(account({ professional: professional(null) }), { isBackFromSlots: false })).toBe(
      PRO_AFTER_PROFILE_PATH,
    );
  });

  it("numéro seulement déclaré : la page demandée si elle est acceptée, sinon l'agenda", () => {
    const declared = account({ professional: professional("+212661234567") });
    expect(hasOnlyDeclaredPhone(declared)).toBe(true);
    expect(profileNextPath(declared, { isBackFromSlots: false, returnPath: "/pro/clients?page=2" })).toBe(
      "/pro/clients?page=2",
    );
    expect(
      profileNextPath(declared, { isBackFromSlots: false, returnPath: "https://exemple.test/pro/x" }),
    ).toBe(PRO_HOME_PATH);
    expect(profileNextPath(declared, { isBackFromSlots: false })).toBe(PRO_HOME_PATH);
  });

  it("retour depuis P3 : P3", () => {
    const declared = account({ professional: professional("+212661234567") });
    expect(profileNextPath(declared, { isBackFromSlots: true, returnPath: "/pro/clients" })).toBe(
      PRO_AFTER_PROFILE_PATH,
    );
  });

  it("numéro prouvé : rien à prouver", () => {
    expect(hasOnlyDeclaredPhone(account({ hasProvenPhone: true, provenPhoneE164: "+212661234567" }))).toBe(
      false,
    );
  });
});
