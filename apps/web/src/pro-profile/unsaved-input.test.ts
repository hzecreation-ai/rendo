import type { ProAccount, Professional } from "@rdv/db";
import { describe, expect, it } from "vitest";
import { hasUnsavedIdentifier, hasUnsavedInput, refusedProfileState } from "./unsaved-input";

// BUG-058 : envoi de P2 depuis une page périmée, comparé à ce qui est enregistré.

const EMAIL = "nadia@example.com";
const PHONE = "+212661234567";

function account(proven: string | null, declared: string | null): ProAccount {
  return {
    userName: "",
    hasProvenEmail: true,
    hasProvenPhone: proven !== null,
    provenPhoneE164: proven,
    professional: {
      displayName: "Nadia Tazi",
      profession: "Coach",
      declaredPhoneE164: declared,
    } as unknown as Professional,
  };
}
const PROVEN = account(PHONE, null);
const DECLARED = account(null, PHONE);

describe("saisie qui serait perdue (BUG-058)", () => {
  it("rien de différent, à la mise en forme près : rien à perdre", () => {
    const same = { displayName: "  Nadia  Tazi ", profession: "Coach", phone: "06 61 23 45 67" };
    expect(hasUnsavedInput(same, PROVEN, EMAIL)).toBe(false);
    expect(hasUnsavedInput(same, DECLARED, EMAIL)).toBe(false);
    expect(hasUnsavedInput({ email: " Nadia@Example.com " }, PROVEN, EMAIL)).toBe(false);
  });

  it("second temps (champs absents) et champs vides : rien à perdre", () => {
    expect(hasUnsavedInput({}, PROVEN, EMAIL)).toBe(false);
    expect(hasUnsavedInput({ displayName: "", phone: " ", email: "" }, PROVEN, EMAIL)).toBe(false);
  });

  it("nom, métier (même vidé), numéro ou adresse différents : la saisie serait perdue", () => {
    for (const sent of [
      { displayName: "Nadia Alami" },
      { profession: "Pianiste" },
      { profession: "" },
      { phone: "0661234568" },
      { phone: "0661" },
      { email: "autre@example.com" },
    ]) {
      expect(hasUnsavedInput(sent, PROVEN, EMAIL), JSON.stringify(sent)).toBe(true);
    }
  });

  it("identifiants seuls : le nom et le métier, que P2 peut enregistrer, ne comptent pas", () => {
    expect(hasUnsavedIdentifier({ displayName: "Nadia Alami", profession: "" }, PROVEN, EMAIL)).toBe(false);
    expect(hasUnsavedIdentifier({ phone: "0661234568" }, PROVEN, EMAIL)).toBe(true);
  });

  it("refus : encadré d'échec, saisie gardée, champs absents repris de ce qui est enregistré", () => {
    expect(refusedProfileState({ phone: "0661234568" }, PROVEN)).toEqual({
      values: { displayName: "Nadia Tazi", profession: "Coach", phone: "0661234568" },
      errors: {},
      isSaveFailed: true,
    });
  });
});
