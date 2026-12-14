import { defineConfig, devices } from "@playwright/test";

// Port propre aux tests de bout en bout (3000 reste libre pour `pnpm dev`).
// Changer E2E_PORT si plusieurs worktrees lancent leurs tests en même temps.
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${port}`;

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
  // Le site construit (`next build`, fait par `pnpm test:e2e`) est servi en mode production.
  webServer: {
    command: `pnpm --filter @rdv/web start --port ${port}`,
    url: baseURL,
    // Pages d'exemple internes (ticket 007) : absentes en production, montrées seulement aux tests.
    env: { ENABLE_SAMPLE_PAGES: "1" },
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
