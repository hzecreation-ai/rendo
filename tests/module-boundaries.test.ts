import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

// Contre-épreuve automatique de la règle des dépendances entre modules (ticket 001, CA4) :
// un import interdit fait échouer le lint, donc `pnpm check`.
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const eslint = new ESLint({ cwd: repositoryRoot });

/** Erreurs de dépendance trouvées par ESLint pour ce code, s'il était écrit dans ce fichier. */
async function boundaryErrors(relativeFilePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, {
    filePath: path.join(repositoryRoot, relativeFilePath),
  });
  return (result?.messages ?? [])
    .filter(
      (message) =>
        message.ruleId === "import/no-restricted-paths" || message.ruleId === "no-restricted-imports",
    )
    .map((message) => message.message);
}

describe("dépendances entre modules (architecture, partie 4)", () => {
  describe("interdites", () => {
    it.each([
      ["domain → db (nom de paquet)", "packages/domain/src/sample.ts", 'import { getDb } from "@rdv/db";'],
      [
        "domain → db (chemin relatif)",
        "packages/domain/src/sample.ts",
        'import { getDb } from "../../db/src/index";',
      ],
      ["domain → integrations", "packages/domain/src/sample.ts", 'import "@rdv/integrations";'],
      ["domain → React", "packages/domain/src/sample.ts", 'import { useState } from "react";'],
      ["domain → Prisma", "packages/domain/src/sample.ts", 'import { PrismaClient } from "@prisma/client";'],
      [
        "domain → fichiers (node:fs)",
        "packages/domain/src/sample.ts",
        'import { readFileSync } from "node:fs";',
      ],
      ["db → integrations", "packages/db/src/sample.ts", 'import "@rdv/integrations";'],
      ["integrations → db", "packages/integrations/src/sample.ts", 'import { getDb } from "@rdv/db";'],
      ["i18n → domain", "packages/i18n/src/sample.ts", 'import { getUtcOffsetMinutes } from "@rdv/domain";'],
      [
        "un paquet → une appli",
        "packages/db/src/sample.ts",
        'import "../../../apps/web/src/security-headers";',
      ],
      [
        "web → LiveKit serveur hors d'integrations",
        "apps/web/src/sample.ts",
        'import { AccessToken } from "livekit-server-sdk";',
      ],
      ["jobs → web-push hors d'integrations", "apps/jobs/src/sample.ts", 'import webPush from "web-push";'],
    ])("%s", async (_label, filePath, code) => {
      const errors = await boundaryErrors(filePath, `${code}\nexport {};\n`);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.join("\n")).toContain("architecture.md, partie 4");
    });
  });

  describe("autorisées", () => {
    it.each([
      ["db → domain", "packages/db/src/sample.ts", 'import { getUtcOffsetMinutes } from "@rdv/domain";'],
      [
        "integrations → domain",
        "packages/integrations/src/sample.ts",
        'import { getUtcOffsetMinutes } from "@rdv/domain";',
      ],
      [
        "integrations → LiveKit serveur",
        "packages/integrations/src/sample.ts",
        'import "livekit-server-sdk";',
      ],
      ["web → db", "apps/web/src/sample.ts", 'import { getDb } from "@rdv/db";'],
      ["web → domain", "apps/web/src/sample.ts", 'import { getUtcOffsetMinutes } from "@rdv/domain";'],
      ["jobs → db", "apps/jobs/src/sample.ts", 'import { getDb } from "@rdv/db";'],
      [
        "domain → domain (relatif)",
        "packages/domain/src/sample.ts",
        'import { getUtcOffsetMinutes } from "./time/time-zone";',
      ],
    ])("%s", async (_label, filePath, code) => {
      expect(await boundaryErrors(filePath, `${code}\nexport {};\n`)).toEqual([]);
    });
  });
});
