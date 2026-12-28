import { beforeEach, describe, expect, it, vi } from "vitest";

// Ticket 059-c. Adresses fictives seulement.
describe("readAdminSettings", () => {
  let adminConfig: typeof import("./admin-config");
  const warn = vi.fn<(message: string) => void>();

  // Module rechargé : la mémoire des avertissements déjà écrits repart de zéro à chaque test.
  beforeEach(async () => {
    vi.resetModules();
    warn.mockClear();
    adminConfig = await import("./admin-config");
  });

  it("aucun réglage, ou vides : pas d'administrateur, mise en place refusée, rien au journal", () => {
    for (const environment of [{}, { ADMIN_EMAIL: "", ADMIN_SETUP_ALLOWED: "" }, { ADMIN_EMAIL: "  " }]) {
      expect(adminConfig.readAdminSettings(environment, warn)).toEqual({
        adminEmail: null,
        isSetupAllowed: false,
      });
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("adresse lue sans majuscules ni espaces autour, et comparée de la même façon", () => {
    const settings = adminConfig.readAdminSettings({ ADMIN_EMAIL: " Admin@Example.invalid \n" }, warn);
    expect(settings.adminEmail).toBe("admin@example.invalid");
    expect(adminConfig.isAdminEmail(settings, " ADMIN@example.INVALID ")).toBe(true);
    expect(adminConfig.isAdminEmail(settings, "autre@example.invalid")).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it("sans administrateur, aucune adresse ne correspond, même vide", () => {
    const settings = adminConfig.readAdminSettings({}, warn);
    expect(adminConfig.isAdminEmail(settings, "")).toBe(false);
    expect(adminConfig.isAdminEmail(settings, "admin@example.invalid")).toBe(false);
  });

  it("adresse mal écrite : pas d'administrateur, réglage nommé une fois au journal, sans sa valeur", () => {
    for (let index = 0; index < 2; index += 1) {
      expect(adminConfig.readAdminSettings({ ADMIN_EMAIL: "VALEUR-adresse" }, warn).adminEmail).toBeNull();
    }
    expect(warn.mock.calls.flat()).toEqual([
      "Réglage ADMIN_EMAIL illisible : l'administration reste fermée.",
    ]);
  });

  it("plusieurs adresses, ou une adresse avec un nom : refusées, un seul administrateur", () => {
    for (const value of [
      "a@example.invalid,b@example.invalid",
      "a@example.invalid b@example.invalid",
      "Admin <a@example.invalid>",
    ]) {
      expect(adminConfig.readAdminSettings({ ADMIN_EMAIL: value }, warn).adminEmail, value).toBeNull();
    }
  });

  it("mise en place permise seulement par la valeur exacte « true », avec un avertissement sans adresse", () => {
    for (const value of ["TRUE", " true ", "1", "oui", "false"]) {
      expect(adminConfig.readAdminSettings({ ADMIN_SETUP_ALLOWED: value }, warn).isSetupAllowed).toBe(false);
    }
    expect(warn).not.toHaveBeenCalled();

    const environment = { ADMIN_EMAIL: "admin@example.invalid", ADMIN_SETUP_ALLOWED: "true" };
    expect(adminConfig.readAdminSettings(environment, warn).isSetupAllowed).toBe(true);
    adminConfig.readAdminSettings(environment, warn);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("ADMIN_SETUP_ALLOWED");
    expect(warn.mock.calls[0]?.[0]).not.toContain("admin@");
  });
});
