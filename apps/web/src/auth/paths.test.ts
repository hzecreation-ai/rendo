import type { ProAccount, Professional } from "@rdv/db";
import { describe, expect, it } from "vitest";
import {
  PRO_HOME_PATH,
  PRO_LINK_FROM_SETTINGS_PATH,
  PRO_PROFILE_PATH,
  PRO_SETTINGS_AFTER_LANGUAGE_PATH,
  PRO_SETTINGS_AFTER_SLOTS_PATH,
  PRO_SETTINGS_PATH,
  PRO_SETTINGS_SLOTS_PATH,
  homePathOf,
  NO_PHONE_PROOF,
  isClientOnlyAccount,
  onboardingStepOf,
} from "./paths";

// Ticket 009, CA6 : P2 tant qu'il manque le profil ou le numéro, l'espace ensuite.
const PROFESSIONAL = { displayName: "Nadia", declaredPhoneE164: null } as unknown as Professional;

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

describe("page d'arrivée du professionnel (ticket 009, CA6)", () => {
  it("nouveau compte : P2", () => {
    expect(homePathOf(account())).toBe(PRO_PROFILE_PATH);
    expect(homePathOf(null)).toBe(PRO_PROFILE_PATH);
  });

  it("profil sans numéro (compte créé avant le ticket 009) : P2", () => {
    expect(homePathOf(account({ professional: PROFESSIONAL }))).toBe(PRO_PROFILE_PATH);
    expect(onboardingStepOf(account({ professional: PROFESSIONAL }))).toEqual({
      step: "PROFILE",
      missing: ["PHONE"],
    });
  });

  it("profil et numéro déclaré : l'agenda", () => {
    const complete = { ...PROFESSIONAL, declaredPhoneE164: "+212661234567" } as Professional;
    expect(homePathOf(account({ professional: complete }))).toBe(PRO_HOME_PATH);
  });

  it("profil et numéro prouvé (connexion par WhatsApp, plus tard) : l'agenda", () => {
    expect(homePathOf(account({ professional: PROFESSIONAL, hasProvenPhone: true }))).toBe(PRO_HOME_PATH);
  });
});

describe("adresses des Réglages (ticket 020)", () => {
  it("P3 et P4 ouverts depuis les Réglages, et les retours, sous /pro/reglages", () => {
    expect(PRO_SETTINGS_PATH).toBe("/pro/reglages");
    expect(PRO_SETTINGS_SLOTS_PATH).toBe("/pro/reglages/creneaux");
    expect(PRO_SETTINGS_AFTER_SLOTS_PATH).toBe("/pro/reglages?enregistre=creneaux");
    expect(PRO_SETTINGS_AFTER_LANGUAGE_PATH).toBe("/pro/reglages?langue=changee");
    expect(PRO_LINK_FROM_SETTINGS_PATH).toBe("/pro/lien?depuis=reglages");
  });
});

describe("compte seulement client (ticket 027-a, CA4)", () => {
  it("ouvert par un code WhatsApp, sans adresse prouvée ni profil : hors de l'espace du professionnel", () => {
    expect(isClientOnlyAccount(account({ hasProvenEmail: false, hasProvenPhone: true }))).toBe(true);
  });

  it("adresse prouvée (P1) ou profil de professionnel : compte de professionnel", () => {
    expect(isClientOnlyAccount(account())).toBe(false);
    expect(isClientOnlyAccount(account({ hasProvenEmail: false, professional: PROFESSIONAL }))).toBe(false);
  });
});

describe("interrupteur PRO_WHATSAPP_LOGIN_VISIBLE (ticket 040-a, CA1, CA5, CA7 bis)", () => {
  const declared = { ...PROFESSIONAL, declaredPhoneE164: "+212661234567" } as Professional;
  const required = { isPhoneProofRequired: true, isPhoneProofPaused: false };

  it("éteint (par défaut) : le ticket 009 tel quel", () => {
    expect(homePathOf(account({ professional: declared }), NO_PHONE_PROOF)).toBe(PRO_HOME_PATH);
  });

  it("allumé : numéro seulement déclaré → P2 pour la preuve ; numéro prouvé → l'agenda", () => {
    expect(onboardingStepOf(account({ professional: declared }), required)).toEqual({
      step: "PROFILE",
      missing: ["PHONE_PROOF"],
    });
    expect(homePathOf(account({ professional: PROFESSIONAL, hasProvenPhone: true }), required)).toBe(
      PRO_HOME_PATH,
    );
  });

  it("allumé, plafond général atteint : le numéro déclaré suffit pour l'instant", () => {
    expect(homePathOf(account({ professional: declared }), { ...required, isPhoneProofPaused: true })).toBe(
      PRO_HOME_PATH,
    );
  });
});
