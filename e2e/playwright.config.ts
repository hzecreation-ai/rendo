import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Port propre aux tests de bout en bout (3000 reste libre pour `pnpm dev`).
// Changer E2E_PORT si plusieurs worktrees lancent leurs tests en même temps.
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

// Base des tests de bout en bout (ticket 008) : une base par port, sur le PostgreSQL local de docker-compose.yml
// (ou celui de la CI), migrée au lancement du site. Deux worktrees qui testent en même temps ne se gênent pas.
// Identifiants locaux du conteneur de développement : pas un secret.
const databaseUrl = process.env.E2E_DATABASE_URL || `postgresql://rdv:rdv@localhost:5433/rdv_e2e_${port}`;

// Dossier où le faux service d'e-mail dépose le dernier e-mail de chaque adresse : les tests y lisent le code
// de connexion (`tests/helpers/pro-login.ts`). Hors du dépôt.
const outboxDirectory = path.join(tmpdir(), `rdv-e2e-outbox-${port}`);
process.env.E2E_OUTBOX_DIR = outboxDirectory;
// Lue par le test de la session glissante (`tests/session-glissante.spec.ts`), qui vieillit une session en base.
process.env.E2E_RESOLVED_DATABASE_URL = databaseUrl;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  // Formats téléphone et ordinateur, moteurs de Chrome (Android) et de Safari (iPhone) : architecture, partie 11.
  projects: [
    { name: "chromium-phone", use: { ...devices["Pixel 7"] } },
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit-phone", use: { ...devices["iPhone 15"] } },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"] } },
  ],
  // Le site construit (`next build`, fait par `pnpm test:e2e`) est servi en mode production, après avoir
  // appliqué les migrations sur la base des tests (créée au besoin par Prisma) et chargé le jeu de démonstration
  // (trois professionnels fictifs, un par thème, ticket 032-b, CA6 : leurs pages `/demo-salma`, `/demo-karim`,
  // `/demo-yasmine`). Chargé une fois, avant les tests : aucun test ne le recharge.
  webServer: {
    command: `pnpm --filter @rdv/db db:deploy && pnpm --filter @rdv/db db:seed && pnpm --filter @rdv/web start --port ${port}`,
    url: baseURL,
    env: {
      // Pages d'exemple internes (ticket 007) : absentes en production, montrées seulement aux tests.
      ENABLE_SAMPLE_PAGES: "1",
      DATABASE_URL: databaseUrl,
      // Valeur de test seulement, sans rien de secret (connexion du ticket 008).
      BETTER_AUTH_SECRET: "e2e-only-secret-value-not-used-anywhere-else-0123456789",
      BETTER_AUTH_URL: baseURL,
      FAKE_EMAIL_OUTBOX_DIR: outboxDirectory,
      // Adresse publique du site (ticket 011, CA3 : le lien de l'écran P4 en est tiré) : celle du site des tests.
      // La page de présentation, rendue à l'avance au moment du build, n'en dépend pas.
      SITE_URL: baseURL,
    },
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
