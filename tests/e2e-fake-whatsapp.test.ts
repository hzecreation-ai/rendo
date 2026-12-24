import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 027-y : le site envoie les codes de connexion par le client que choisit `WHATSAPP_MODE`, et lit `.env.local`.
// Les serveurs des tests de bout en bout doivent donc fixer eux-mêmes le faux : sinon, un poste réglé sur `real`
// enverrait de vrais messages à chaque lancement.
const config = readFileSync(path.resolve(import.meta.dirname, "../e2e/playwright.config.ts"), "utf8");

describe("serveurs des tests de bout en bout : jamais de vrai WhatsApp", () => {
  it("l'environnement commun fixe WHATSAPP_MODE à fake, et aucun serveur ne le change", () => {
    const common = /const serverEnvironment = \{([\s\S]*?)\n\};/.exec(config)?.[1] ?? "";
    expect(common).toMatch(/^\s*WHATSAPP_MODE: "fake",$/m);
    expect(config.match(/WHATSAPP_MODE:/g)).toHaveLength(1);
  });

  it("chaque serveur reprend l'environnement commun", () => {
    const servers = config.match(/command: /g)?.length ?? 0;
    const shared = config.match(/env: serverEnvironment,|\.\.\.serverEnvironment,/g)?.length ?? 0;
    expect(servers).toBeGreaterThan(0);
    expect(shared).toBe(servers);
  });
});
