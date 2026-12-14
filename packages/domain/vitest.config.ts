import { defineConfig } from "vitest/config";

// Logique métier pure : seuil de couverture fixé par l'architecture (partie 11) à 90 % des lignes.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/index.ts"],
      reporter: ["text-summary"],
      thresholds: { lines: 90 },
    },
  },
});
