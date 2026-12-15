import { execSync } from "node:child_process";
import path from "node:path";

const repositoryRoot = path.resolve(import.meta.dirname, "../../..");

/**
 * Lance une requête SQL sur la base des tests de bout en bout (adresse posée par playwright.config.ts), pour
 * préparer un cas qu'aucun écran ne permet encore de créer. Jamais de donnée venue de l'extérieur dans `sql`.
 */
export function runSql(sql: string): void {
  execSync("pnpm --filter @rdv/db exec prisma db execute --stdin", {
    cwd: repositoryRoot,
    input: sql,
    env: { ...process.env, DATABASE_URL: process.env.E2E_RESOLVED_DATABASE_URL },
    stdio: ["pipe", "ignore", "pipe"],
  });
}

/** Thèmes enregistrés d'un professionnel (énumération `Theme` de la base). */
export type ProfessionalTheme = "CLAY" | "NIGHT_SAFFRON" | "INK";

/**
 * Profil de professionnel (P2) pour le compte de cette adresse, dans ce thème (ticket 032-b) : les écrans P2 et
 * « Thème » n'existent pas encore. Valeurs fabriquées par les tests seulement.
 */
export function createProfessionalProfile(email: string, theme: ProfessionalTheme, slug: string): void {
  runSql(
    `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme") ` +
      `SELECT gen_random_uuid(), "id", 'Professionnel e2e', 'Coach', '${slug}', '${theme}' ` +
      `FROM "User" WHERE "email" = '${email}';`,
  );
}

/** Change le thème enregistré du professionnel de cette adresse (en attendant le menu « Thème », 032-z). */
export function setProfessionalTheme(email: string, theme: ProfessionalTheme): void {
  runSql(
    `UPDATE "Professional" SET "theme" = '${theme}' ` +
      `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}');`,
  );
}

/** Professionnel dont la suppression du compte est en cours (ticket 036) : son lien ne doit plus rien montrer. */
export function createProfessionalBeingDeleted(slug: string, displayName: string): void {
  runSql(
    `WITH u AS (INSERT INTO "User" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") ` +
      `VALUES (gen_random_uuid(), '${displayName}', '${slug}@example.com', true, now(), now()) RETURNING "id") ` +
      `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug", "theme", "deletionRequestedAt") ` +
      `SELECT gen_random_uuid(), "id", '${displayName}', 'Coach', '${slug}', 'INK', now() FROM u;`,
  );
}
