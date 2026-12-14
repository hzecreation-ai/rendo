import { defineConfig } from "vitest/config";

// Tests propres au dépôt (règles d'architecture). Chaque paquet a ses propres tests et sa configuration.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 60000,
  },
});
