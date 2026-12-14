import { defineConfig } from "vitest/config";

// `*.test.ts` : tests sans base ; `*.int.test.ts` : tests d'intégration avec PostgreSQL (docker-compose.yml).
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    testTimeout: 15000,
  },
});
