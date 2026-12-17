import { defineConfig } from "vitest/config";

// `*.test.ts` : tests sans base ; `*.int.test.ts` : tests d'intégration avec PostgreSQL (docker-compose.yml),
// chacun sur sa base jetable et migrée (`@rdv/db/testing`).
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    testTimeout: 15000,
    hookTimeout: 60000,
  },
});
