import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 037 (maquette `confidentialite.md`, critère 3) : le nom du responsable, l'adresse de contact et le
// récépissé de la CNDP ne sont jamais écrits dans le dépôt (dépôt public ; décisions du porteur du 2026-12-18 et 53).
// Seules des valeurs fictives vivent dans la configuration des tests ; aucune valeur par défaut dans le code.
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const read = (relativePath: string) => readFileSync(path.join(repositoryRoot, relativePath), "utf8");

const SETTINGS = ["CONTACT_EMAIL", "PRIVACY_CONTROLLER_NAME", "CNDP_RECEIPT"] as const;

/** Valeurs fictives admises dans la configuration des tests de bout en bout. */
const FICTIVE_VALUES: Record<string, string> = {
  CONTACT_EMAIL: "contact@example.invalid",
  PRIVACY_CONTROLLER_NAME: "Exemple SARL",
};

describe("réglages de la page « Confidentialité » hors du dépôt", () => {
  it(".env.example : chaque réglage est présent, sans valeur", () => {
    const example = read(".env.example");
    for (const setting of SETTINGS) {
      expect(example).toMatch(new RegExp(`^${setting}=$`, "m"));
    }
  });

  it("render.yaml : chaque réglage est saisi dans le tableau de bord (`sync: false`)", () => {
    const blueprint = read("render.yaml");
    for (const setting of SETTINGS) {
      expect(blueprint).toMatch(new RegExp(`- key: ${setting}\\r?\\n\\s+sync: false`));
    }
  });

  it("tests de bout en bout : seulement des valeurs fictives", () => {
    const config = read("e2e/playwright.config.ts");
    for (const setting of SETTINGS) {
      const values = [...config.matchAll(new RegExp(`\\b${setting}: "([^"]*)"`, "g"))].map(
        (match) => match[1],
      );
      expect(values.every((value) => value === FICTIVE_VALUES[setting])).toBe(true);
    }
  });

  it("le module des réglages n'a aucune valeur par défaut (ni adresse ni nom écrits)", () => {
    const source = read("apps/web/src/server/privacy-settings.ts");
    expect(source).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(source).not.toMatch(/\?\?\s*"[^"]+"/);
    expect(source).not.toContain("Exemple SARL");
  });
});
