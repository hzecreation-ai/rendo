import { defineConfig } from "vitest/config";

// `*.test.ts` : tests sans base ; `*.int.test.ts` : tests d'intégration avec PostgreSQL (docker-compose.yml).
// Avant les tests : une base jetable est créée et toutes les migrations y sont rejouées (ticket 002, CA7).
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    globalSetup: ["src/vitest-global-setup.ts"],
    testTimeout: 15000,
    hookTimeout: 60000,
  },
});
