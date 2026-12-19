import { describe, expect, it, vi } from "vitest";
import {
  assertProductionPrivacySettings,
  findMissingProductionPrivacySettings,
  readCndpReceipt,
  readPrivacyControllerName,
  readPrivacySettings,
} from "./privacy-settings";

// Ticket 037 : réglages de la page « Confidentialité » (avis de l'architecte du 2026-12-19, partie 1.1). Valeurs
// fictives seulement : jamais une vraie valeur dans le dépôt.
describe("nom du responsable (PRIVACY_CONTROLLER_NAME)", () => {
  it("rend le nom réglé, sans espaces au bord et avec des espaces simples", () => {
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "  Exemple   SARL\t" })).toBe("Exemple SARL");
  });

  it("garde un nom en arabe", () => {
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "مثال ش.م.م" })).toBe("مثال ش.م.م");
  });

  it("accepte 2 et 120 caractères, refuse 1 et 121", () => {
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "AB" })).toBe("AB");
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "A" })).toBeNull();
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "x".repeat(120) })).toHaveLength(120);
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "x".repeat(121) })).toBeNull();
  });

  it("absent, vide ou avec un caractère de contrôle : rien (la ligne est omise)", () => {
    expect(readPrivacyControllerName({})).toBeNull();
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "   " })).toBeNull();
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "Exemple\u0000SARL" })).toBeNull();
    expect(readPrivacyControllerName({ PRIVACY_CONTROLLER_NAME: "Exemple\u009BSARL" })).toBeNull();
  });
});

describe("récépissé de la CNDP (CNDP_RECEIPT)", () => {
  it("rend le numéro réglé, sans espaces au bord", () => {
    expect(readCndpReceipt({ CNDP_RECEIPT: " D-GC-123/2027 " }, () => {})).toBe("D-GC-123/2027");
    expect(readCndpReceipt({ CNDP_RECEIPT: "A.1 2" }, () => {})).toBe("A.1 2");
  });

  it("vide ou absent : rien, sans avertissement (formalité pas encore faite)", () => {
    const warn = vi.fn();
    expect(readCndpReceipt({}, warn)).toBeNull();
    expect(readCndpReceipt({ CNDP_RECEIPT: "  " }, warn)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("invalide : rien, et un seul avertissement qui ne cite pas la valeur", () => {
    const warn = vi.fn();
    expect(readCndpReceipt({ CNDP_RECEIPT: "-123" }, warn)).toBeNull();
    expect(readCndpReceipt({ CNDP_RECEIPT: "<b>123</b>" }, warn)).toBeNull();
    expect(readCndpReceipt({ CNDP_RECEIPT: "رقم 12" }, warn)).toBeNull();
    expect(readCndpReceipt({ CNDP_RECEIPT: "1".repeat(41) }, warn)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("CNDP_RECEIPT");
    expect(warn.mock.calls[0]?.[0]).not.toContain("123");
  });

  it("accepte 40 caractères", () => {
    expect(readCndpReceipt({ CNDP_RECEIPT: "1".repeat(40) }, () => {})).toHaveLength(40);
  });
});

describe("les trois réglages ensemble", () => {
  it("lit le nom, l'adresse (règle de CONTACT_EMAIL) et le récépissé", () => {
    expect(
      readPrivacySettings({
        PRIVACY_CONTROLLER_NAME: "Exemple SARL",
        CONTACT_EMAIL: "Contact@Example.INVALID",
        CNDP_RECEIPT: "D-GC-123/2027",
      }),
    ).toEqual({
      controllerName: "Exemple SARL",
      contactEmail: "contact@example.invalid",
      cndpReceipt: "D-GC-123/2027",
    });
  });

  it("aucune valeur par défaut dans le code", () => {
    expect(readPrivacySettings({})).toEqual({ controllerName: null, contactEmail: null, cndpReceipt: null });
  });
});

describe("garde de production (next.config.ts)", () => {
  const complete = { PRIVACY_CONTROLLER_NAME: "Exemple SARL", CONTACT_EMAIL: "contact@example.invalid" };

  it("hors production (sans SEARCH_INDEXING=1) : jamais d'erreur, même sans réglage", () => {
    expect(findMissingProductionPrivacySettings({})).toEqual([]);
    expect(findMissingProductionPrivacySettings({ SEARCH_INDEXING: "0" })).toEqual([]);
    expect(() => assertProductionPrivacySettings({})).not.toThrow();
  });

  it("en production avec les deux réglages valides : aucune erreur", () => {
    expect(findMissingProductionPrivacySettings({ ...complete, SEARCH_INDEXING: "1" })).toEqual([]);
    expect(() => assertProductionPrivacySettings({ ...complete, SEARCH_INDEXING: "1" })).not.toThrow();
  });

  it("en production sans nom du responsable : erreur claire qui nomme le réglage", () => {
    expect(() =>
      assertProductionPrivacySettings({ CONTACT_EMAIL: complete.CONTACT_EMAIL, SEARCH_INDEXING: "1" }),
    ).toThrow(/PRIVACY_CONTROLLER_NAME manquant/);
  });

  it("en production avec une adresse invalide : erreur claire, sans la valeur", () => {
    const problems = findMissingProductionPrivacySettings({
      PRIVACY_CONTROLLER_NAME: complete.PRIVACY_CONTROLLER_NAME,
      CONTACT_EMAIL: "pas-une-adresse",
      SEARCH_INDEXING: "1",
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("CONTACT_EMAIL");
    expect(problems[0]).not.toContain("pas-une-adresse");
  });

  it("en production sans aucun des deux : deux messages", () => {
    expect(findMissingProductionPrivacySettings({ SEARCH_INDEXING: "1" })).toHaveLength(2);
  });

  it("le récépissé de la CNDP n'est jamais exigé", () => {
    expect(
      findMissingProductionPrivacySettings({ ...complete, SEARCH_INDEXING: "1", CNDP_RECEIPT: "" }),
    ).toEqual([]);
  });
});
