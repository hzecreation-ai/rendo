import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 012-a : le site envoie ses e-mails par le service que choisit `EMAIL_MODE`, et lit `.env.local`. Les serveurs
// des tests de bout en bout doivent donc fixer eux-mêmes le faux : sinon, un poste réglé sur `real` enverrait de vrais
// e-mails à chaque lancement.
const config = readFileSync(path.resolve(import.meta.dirname, "../e2e/playwright.config.ts"), "utf8");

describe("serveurs des tests de bout en bout : jamais de vrai e-mail", () => {
  it("l'environnement commun fixe EMAIL_MODE à fake, et aucun serveur ne le change", () => {
    const common = /const serverEnvironment = \{([\s\S]*?)\n\};/.exec(config)?.[1] ?? "";
    expect(common).toMatch(/^\s*EMAIL_MODE: "fake",$/m);
    expect(config.match(/EMAIL_MODE:/g)).toHaveLength(1);
  });

  it("chaque serveur reprend l'environnement commun", () => {
    const servers = config.match(/command: /g)?.length ?? 0;
    const shared = config.match(/env: serverEnvironment,|\.\.\.serverEnvironment,/g)?.length ?? 0;
    expect(servers).toBeGreaterThan(0);
    expect(shared).toBe(servers);
  });
});
