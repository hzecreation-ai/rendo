import { describe, expect, it, vi } from "vitest";
import {
  type ProfileFormValues,
  type ProfileServices,
  type ProfileToSave,
  runProfileStep,
  validateProfile,
} from "./profile-flow";

// Ticket 009 : décisions de l'écran P2, sans base (services factices).

function fakeServices(save: ProfileServices["saveProfile"] = async () => ({ status: "SAVED" })) {
  const saved: ProfileToSave[] = [];
  const logs: { message: string; details: Record<string, string> }[] = [];
  const services: ProfileServices = {
    async saveProfile(profile) {
      saved.push(profile);
      return save(profile);
    },
    logError: (message, details) => logs.push({ message, details }),
  };
  return { services, saved, logs };
}

const VALID: ProfileFormValues = {
  displayName: "  Nadia   Tazi ",
  profession: " Coach  en prise de parole ",
  phone: "06 61 23 45 67",
};

describe("P2 : vérification de la saisie (CA2, CA3, CA6 bis)", () => {
  it("saisie correcte : textes nettoyés, numéro au format international", () => {
    expect(validateProfile(VALID)).toEqual({
      ok: true,
      profile: {
        displayName: "Nadia Tazi",
        profession: "Coach en prise de parole",
        declaredPhoneE164: "+212661234567",
      },
    });
  });

  it("métier vide accepté", () => {
    expect(validateProfile({ ...VALID, profession: "   " })).toMatchObject({
      ok: true,
      profile: { profession: "" },
    });
  });

  it("nom et numéro vides : les deux erreurs à la fois", () => {
    expect(validateProfile({ displayName: "   ", profession: "", phone: "" })).toEqual({
      ok: false,
      errors: { displayName: "nameRequired", phone: "phoneRequired" },
    });
  });

  it("bornes : nom 1 / 61, métier 81", () => {
    expect(validateProfile({ ...VALID, displayName: "N" })).toMatchObject({
      errors: { displayName: "nameTooShort" },
    });
    expect(validateProfile({ ...VALID, displayName: "x".repeat(61) })).toMatchObject({
      errors: { displayName: "nameTooLong" },
    });
    expect(validateProfile({ ...VALID, profession: "x".repeat(81) })).toMatchObject({
      errors: { profession: "professionTooLong" },
    });
  });

  it("numéro incomplet, fixe, étranger : message de la maquette", () => {
    expect(validateProfile({ ...VALID, phone: "06 61 23" })).toMatchObject({
      errors: { phone: "invalidPhone" },
    });
    expect(validateProfile({ ...VALID, phone: "05 22 12 34 56" })).toMatchObject({
      errors: { phone: "notMoroccanMobile" },
    });
    expect(validateProfile({ ...VALID, phone: "+33 6 12 34 56 78" })).toMatchObject({
      errors: { phone: "notMoroccanMobile" },
    });
  });
});

describe("P2 : enregistrement", () => {
  it("réussite : enregistré une fois, puis écran suivant", async () => {
    const { services, saved } = fakeServices();
    expect(await runProfileStep(VALID, services)).toEqual({ kind: "saved" });
    expect(saved).toHaveLength(1);
  });

  it("erreur de saisie : rien n'est enregistré, saisie gardée", async () => {
    const { services, saved } = fakeServices();
    const values = { ...VALID, phone: "06a" };
    expect(await runProfileStep(values, services)).toEqual({
      kind: "state",
      state: { values, errors: { phone: "invalidPhone" }, isSaveFailed: false },
    });
    expect(saved).toEqual([]);
  });

  it("numéro déjà utilisé par un autre compte : phoneTaken, saisie gardée", async () => {
    const { services } = fakeServices(async () => ({ status: "PHONE_TAKEN" }));
    expect(await runProfileStep(VALID, services)).toEqual({
      kind: "state",
      state: { values: VALID, errors: { phone: "phoneTaken" }, isSaveFailed: false },
    });
  });

  it("échec de la base : encadré saveFailed, saisie gardée ; journal sans numéro entier ni message d'erreur", async () => {
    const { services, logs } = fakeServices(async () => {
      throw new Error('violates check constraint, Failing row contains (+212661234567, "Nadia Tazi")');
    });
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await runProfileStep(VALID, services)).toEqual({
      kind: "state",
      state: { values: VALID, errors: {}, isSaveFailed: true },
    });
    expect(logs).toHaveLength(1);
    const written = JSON.stringify(logs);
    expect(written).not.toContain("661234567");
    expect(written).not.toContain("Failing row");
    expect(written).not.toContain("Nadia");
    expect(logs[0]?.details.phone).toBe("+2126••••67");
    consoleError.mockRestore();
  });
});
