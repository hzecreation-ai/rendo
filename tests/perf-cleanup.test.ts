// Nettoyage de `pnpm perf` (ticket 029-c), sans navigateur, site ni base.
import { describe, expect, it } from "vitest";
import { createCleanupStack } from "../scripts/perf-cleanup";

const failOnError = (label: string, error: unknown) => {
  throw new Error(`Nettoyage de « ${label} » en échec`, { cause: error });
};

describe("nettoyage de la mesure de performance", () => {
  it("défait tout dans l'ordre inverse, une seule fois, même demandé deux fois", async () => {
    const done: string[] = [];
    const cleanups = createCleanupStack();
    for (const label of ["base", "site", "navigateur"]) cleanups.add(label, async () => done.push(label));
    await Promise.all([cleanups.runAll(failOnError), cleanups.runAll(failOnError)]);
    expect(done).toEqual(["navigateur", "site", "base"]);
  });

  it("n'oublie pas le site quand la mesure interrompue retire son navigateur pendant le nettoyage", async () => {
    const done: string[] = [];
    const cleanups = createCleanupStack();
    cleanups.add("base", async () => done.push("base"));
    cleanups.add("site", async () => done.push("site"));
    const removeBrowser = cleanups.add("navigateur", async () => {
      done.push("navigateur");
      removeBrowser();
    });
    await cleanups.runAll(failOnError);
    expect(done).toEqual(["navigateur", "site", "base"]);
  });

  it("défait aussi une étape ajoutée pendant le nettoyage", async () => {
    const done: string[] = [];
    const cleanups = createCleanupStack();
    cleanups.add("base", async () => {
      cleanups.add("site", async () => done.push("site"));
    });
    await cleanups.runAll(failOnError);
    expect(done).toEqual(["site"]);
  });

  it("continue après une étape en échec et la signale", async () => {
    const done: string[] = [];
    const failed: string[] = [];
    const cleanups = createCleanupStack();
    cleanups.add("base", async () => done.push("base"));
    cleanups.add("site", async () => Promise.reject(new Error("panne")));
    await cleanups.runAll((label) => failed.push(label));
    expect(done).toEqual(["base"]);
    expect(failed).toEqual(["site"]);
  });
});
