import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VISIBLE_SETTINGS } from "../apps/web/src/server/production-config";

// Ticket 029-a : le cinquième serveur des tests de bout en bout est réglé comme la future production. Un interrupteur
// ajouté à la liste de la production doit l'être aussi ici, sinon les parcours complets ne prouvent plus rien pour lui.
const config = readFileSync(path.resolve(import.meta.dirname, "../e2e/playwright.config.ts"), "utf8");
const allOnServer = config.split("start --port ${allOnPort}`,")[1] ?? "";

describe("cinquième serveur des tests de bout en bout : comme la production, avec des services faux", () => {
  it.each([...VISIBLE_SETTINGS, "AGENDA_VIEWS_VISIBLE"])("%s est allumé", (name) => {
    expect(allOnServer).toMatch(new RegExp(`^\\s*${name}: "true",$`, "m"));
  });

  it.each(["SEARCH_INDEXING", "STAGING_MANAGE_LINK_VISIBLE", "ENABLE_SAMPLE_PAGES"])(
    "%s est vide",
    (name) => {
      expect(allOnServer).toMatch(new RegExp(`^\\s*${name}: "",$`, "m"));
    },
  );

  it("a sa propre base : la tâche planifiée des parcours ne touche pas celle des autres serveurs", () => {
    expect(config).toMatch(/url\.pathname \+= "_all_on";/);
    expect(allOnServer).toMatch(/^\s*DATABASE_URL: allOnDatabaseUrl,$/m);
  });
});
