import { describe, expect, it } from "vitest";
import { type ProOnboardingFacts, getProOnboardingStep } from "./onboarding";

const NOTHING: ProOnboardingFacts = {
  hasProfessional: false,
  hasProvenEmail: false,
  hasProvenPhone: false,
  hasDeclaredPhone: false,
  isPhoneProofRequired: false,
  isPhoneProofPaused: false,
};

/** Toutes les combinaisons des quatre faits, pour un réglage de l'interrupteur. */
function allFacts(isPhoneProofRequired: boolean, isPhoneProofPaused = false): ProOnboardingFacts[] {
  const result: ProOnboardingFacts[] = [];
  for (let bits = 0; bits < 16; bits += 1) {
    result.push({
      hasProfessional: Boolean(bits & 1),
      hasProvenEmail: Boolean(bits & 2),
      hasProvenPhone: Boolean(bits & 4),
      hasDeclaredPhone: Boolean(bits & 8),
      isPhoneProofRequired,
      isPhoneProofPaused,
    });
  }
  return result;
}

describe("où en est un professionnel (ticket 009, CA6 ; ADR 005, complément 2, point 7)", () => {
  it("sans preuve exigée : prêt = profil + numéro prouvé ou déclaré (table complète)", () => {
    for (const facts of [...allFacts(false), ...allFacts(false, true)]) {
      const isReady = facts.hasProfessional && (facts.hasProvenPhone || facts.hasDeclaredPhone);
      const expectedMissing = [
        ...(facts.hasProfessional ? [] : ["PROFILE"]),
        ...(facts.hasProvenPhone || facts.hasDeclaredPhone ? [] : ["PHONE"]),
      ];
      expect(getProOnboardingStep(facts), JSON.stringify(facts)).toEqual(
        isReady ? { step: "READY" } : { step: "PROFILE", missing: expectedMissing },
      );
    }
  });

  it("preuve exigée (040-a) : prêt = profil + adresse prouvée + numéro prouvé (table complète)", () => {
    for (const facts of allFacts(true)) {
      const expectedMissing = [
        ...(facts.hasProfessional ? [] : ["PROFILE"]),
        ...(facts.hasProvenPhone ? [] : [facts.hasDeclaredPhone ? "PHONE_PROOF" : "PHONE"]),
        ...(facts.hasProvenEmail ? [] : ["EMAIL"]),
      ];
      expect(getProOnboardingStep(facts), JSON.stringify(facts)).toEqual(
        expectedMissing.length === 0 ? { step: "READY" } : { step: "PROFILE", missing: expectedMissing },
      );
    }
  });

  it("cas du ticket 009 : nouveau compte, compte d'essai sans numéro, profil complet", () => {
    expect(getProOnboardingStep({ ...NOTHING, hasProvenEmail: true })).toEqual({
      step: "PROFILE",
      missing: ["PROFILE", "PHONE"],
    });
    expect(getProOnboardingStep({ ...NOTHING, hasProvenEmail: true, hasProfessional: true })).toEqual({
      step: "PROFILE",
      missing: ["PHONE"],
    });
    expect(
      getProOnboardingStep({
        ...NOTHING,
        hasProvenEmail: true,
        hasProfessional: true,
        hasDeclaredPhone: true,
      }),
    ).toEqual({ step: "READY" });
  });
});

describe("codes suspendus par le plafond général (ticket 040-a, CA7 bis)", () => {
  it("preuve exigée et plafond atteint : un numéro déclaré suffit, l'adresse reste exigée (table complète)", () => {
    for (const facts of allFacts(true, true)) {
      const expectedMissing = [
        ...(facts.hasProfessional ? [] : ["PROFILE"]),
        ...(facts.hasProvenPhone || facts.hasDeclaredPhone ? [] : ["PHONE"]),
        ...(facts.hasProvenEmail ? [] : ["EMAIL"]),
      ];
      expect(getProOnboardingStep(facts), JSON.stringify(facts)).toEqual(
        expectedMissing.length === 0 ? { step: "READY" } : { step: "PROFILE", missing: expectedMissing },
      );
    }
  });

  it("numéro déclaré : prêt pendant le plafond, renvoyé sur P2 pour la preuve dès qu'il se libère", () => {
    const declared: ProOnboardingFacts = {
      ...NOTHING,
      hasProfessional: true,
      hasProvenEmail: true,
      hasDeclaredPhone: true,
      isPhoneProofRequired: true,
    };
    expect(getProOnboardingStep({ ...declared, isPhoneProofPaused: true })).toEqual({ step: "READY" });
    expect(getProOnboardingStep(declared)).toEqual({ step: "PROFILE", missing: ["PHONE_PROOF"] });
    expect(getProOnboardingStep({ ...declared, hasProvenEmail: false, isPhoneProofPaused: true })).toEqual({
      step: "PROFILE",
      missing: ["EMAIL"],
    });
  });
});
