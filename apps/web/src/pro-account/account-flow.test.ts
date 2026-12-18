import { describe, expect, it, vi } from "vitest";
import { type AccountServices, runAccountSave, validateAccount } from "./account-flow";

// Ticket 034 : écran P11 « Votre compte », sans base (services doublés).

const CURRENT = { displayName: "Nadia Tazi", profession: "Coach" };

function fakeServices(overrides: Partial<AccountServices> = {}): AccountServices {
  return { saveProfile: vi.fn(async () => {}), logError: vi.fn(), ...overrides };
}

describe("vérification de P11 (mêmes règles que P2)", () => {
  it("retire les espaces en trop et accepte un métier effacé", () => {
    expect(validateAccount({ displayName: "  Nadia   Tazi ", profession: "   " })).toEqual({
      ok: true,
      profile: { displayName: "Nadia Tazi", profession: "" },
    });
  });

  it("nom vide, trop court, trop long ; métier trop long", () => {
    expect(validateAccount({ displayName: "  ", profession: "" })).toEqual({
      ok: false,
      errors: { displayName: "nameRequired" },
    });
    expect(validateAccount({ displayName: "N", profession: "" })).toEqual({
      ok: false,
      errors: { displayName: "nameTooShort" },
    });
    expect(validateAccount({ displayName: "N".repeat(61), profession: "m".repeat(81) })).toEqual({
      ok: false,
      errors: { displayName: "nameTooLong", profession: "professionTooLong" },
    });
  });

  it("accepte un nom en arabe et un nom de 60 caractères tout juste", () => {
    expect(validateAccount({ displayName: "نادية التازي", profession: "مدربة" }).ok).toBe(true);
    expect(validateAccount({ displayName: "N".repeat(60), profession: "m".repeat(80) }).ok).toBe(true);
  });
});

describe("enregistrement de P11", () => {
  it("un changement : enregistre le nom et le métier normalisés, et rien d'autre", async () => {
    const services = fakeServices();
    const outcome = await runAccountSave(
      { displayName: " Nadia  El Tazi ", profession: "Coach en prise de parole" },
      CURRENT,
      services,
    );
    expect(outcome).toEqual({ kind: "saved" });
    expect(services.saveProfile).toHaveBeenCalledExactlyOnceWith({
      displayName: "Nadia El Tazi",
      profession: "Coach en prise de parole",
    });
  });

  it("métier effacé : c'est un changement", async () => {
    const services = fakeServices();
    expect(await runAccountSave({ displayName: "Nadia Tazi", profession: "" }, CURRENT, services)).toEqual({
      kind: "saved",
    });
    expect(services.saveProfile).toHaveBeenCalledWith({ displayName: "Nadia Tazi", profession: "" });
  });

  it("sans changement (aux espaces près) : rien n'est écrit, retour sans message", async () => {
    const services = fakeServices();
    const outcome = await runAccountSave(
      { displayName: " Nadia Tazi", profession: "Coach " },
      CURRENT,
      services,
    );
    expect(outcome).toEqual({ kind: "unchanged" });
    expect(services.saveProfile).not.toHaveBeenCalled();
  });

  it("saisie refusée : erreurs sous les champs, saisie gardée, aucune écriture", async () => {
    const services = fakeServices();
    const values = { displayName: "", profession: "Coach" };
    expect(await runAccountSave(values, CURRENT, services)).toEqual({
      kind: "state",
      state: { values, errors: { displayName: "nameRequired" }, isSaveFailed: false },
    });
    expect(services.saveProfile).not.toHaveBeenCalled();
  });

  it("échec de la base : encadré d'échec, saisie gardée, journal sans le nom ni le message de l'erreur", async () => {
    const services = fakeServices({
      saveProfile: vi.fn(async () => {
        throw new Error("violation : Nadia Secret");
      }),
    });
    const values = { displayName: "Nadia Secret", profession: "" };
    expect(await runAccountSave(values, CURRENT, services)).toEqual({
      kind: "state",
      state: { values, errors: {}, isSaveFailed: true },
    });
    expect(services.logError).toHaveBeenCalledExactlyOnceWith("P11 : nom et métier non enregistrés", {
      error: "Error",
    });
    expect(JSON.stringify(vi.mocked(services.logError).mock.calls)).not.toContain("Secret");
  });
});
