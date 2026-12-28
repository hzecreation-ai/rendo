import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SUBSCRIPTION_SETTING_NAMES } from "../packages/domain/src/subscription/subscription-settings";

// Garde-fous sur la description de la recette Render (ticket 005). Le dépôt est public : aucune valeur
// secrète ne doit y entrer. Lecture du texte, sans analyseur YAML (aucune bibliothèque de plus).
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const blueprint = readFileSync(path.join(repositoryRoot, "render.yaml"), "utf8");
const lines = blueprint.split(/\r?\n/).filter((line) => !line.trimStart().startsWith("#"));

/** Variables dont la valeur est écrite en clair dans le fichier : seulement des réglages publics. */
const PUBLIC_VALUES = new Set([
  "PORT",
  "COREPACK_ENABLE_DOWNLOAD_PROMPT",
  "NEXT_TELEMETRY_DISABLED",
  "DEMO_DATA",
]);

describe("render.yaml (recette)", () => {
  it("n'écrit en clair que des réglages publics", () => {
    const keysWithValue: string[] = [];
    lines.forEach((line, index) => {
      const key = /^\s*- key: (\S+)/.exec(line)?.[1];
      if (key && /^\s*value:/.test(lines[index + 1] ?? "")) keysWithValue.push(key);
    });
    expect(keysWithValue.filter((key) => !PUBLIC_VALUES.has(key))).toEqual([]);
    // Toute autre écriture d'une valeur (par ex. `- { key: X, value: Y }` sur une ligne) est refusée :
    // il y a exactement une valeur en clair par réglage public.
    expect(lines.filter((line) => /\bvalue:/.test(line))).toHaveLength(PUBLIC_VALUES.size);
  });

  it("autorise le jeu de démonstration sur la recette (DEMO_DATA=allowed, ticket 028-a)", () => {
    const index = lines.findIndex((line) => /^\s*- key: DEMO_DATA$/.test(line));
    expect(index).toBeGreaterThan(-1);
    expect(lines[index + 1]?.trim()).toBe("value: allowed");
  });

  it("ferme la base à Internet et déploie dès la fusion (décision 39)", () => {
    const databases = blueprint.slice(blueprint.search(/^databases:/m));
    expect(databases).toMatch(/^\s*ipAllowList: \[\]$/m);
    expect(databases).toMatch(/^\s*postgresMajorVersion: "18"$/m);
    expect(blueprint).toMatch(/^\s*autoDeployTrigger: commit$/m);
  });

  it("reste sur l'offre gratuite, en région Francfort, pour le site et la base", () => {
    expect(lines.filter((line) => /^\s*plan:/.test(line)).map((line) => line.trim())).toEqual([
      "plan: free",
      "plan: free",
    ]);
    expect(lines.filter((line) => /^\s*region:/.test(line)).map((line) => line.trim())).toEqual([
      "region: frankfurt",
      "region: frankfurt",
    ]);
  });

  it("publie la branche develop, surveillée par /api/health", () => {
    expect(blueprint).toMatch(/^\s*branch: develop$/m);
    expect(blueprint).toMatch(/^\s*healthCheckPath: \/api\/health$/m);
  });

  // BUG-042 : avec l'une de ces deux adresses, ou une autre branche, la garde de production pourrait refuser la recette.
  it("ne règle ni SITE_URL, ni BETTER_AUTH_URL, ni le marqueur de production : la garde laisse la recette démarrer", () => {
    const keys = lines.flatMap((line) => /^\s*- key: (\S+)/.exec(line)?.[1] ?? []);
    for (const name of ["SITE_URL", "BETTER_AUTH_URL", "SEARCH_INDEXING"]) expect(keys).not.toContain(name);
    expect(lines.filter((line) => /^\s*branch:/.test(line)).map((line) => line.trim())).toEqual([
      "branch: develop",
    ]);
  });

  it("applique les migrations avant de construire le site (pas de pre-deploy en gratuit)", () => {
    const buildCommand = /^\s*buildCommand: (.+)$/m.exec(blueprint)?.[1] ?? "";
    expect(buildCommand.split(" && ")).toEqual([
      "mkdir -p .bin",
      "corepack enable --install-directory .bin",
      'export PATH="$PWD/.bin:$PATH"',
      "pnpm install --frozen-lockfile",
      "pnpm --filter @rdv/db db:deploy",
      "pnpm --filter @rdv/db db:seed",
      "pnpm --filter @rdv/web build",
    ]);
  });

  it("prend l'adresse de la base chez Render, jamais en clair", () => {
    expect(blueprint).toMatch(/- key: DATABASE_URL\n\s+fromDatabase:/);
    expect(blueprint).not.toMatch(/postgres(ql)?:\/\//);
  });

  // Ticket 059-c : saisis par le porteur chez l'hébergeur ; `sync: false` ne change rien au service en ligne.
  it("déclare les réglages de l'abonnement et de l'administration sans valeur", () => {
    for (const name of [...SUBSCRIPTION_SETTING_NAMES, "ADMIN_EMAIL", "ADMIN_SETUP_ALLOWED"]) {
      const index = lines.findIndex((line) => line.trim() === `- key: ${name}`);
      expect(index, name).toBeGreaterThan(-1);
      expect(lines[index + 1]?.trim(), name).toBe("sync: false");
    }
  });
});
