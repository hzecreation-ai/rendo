// Comparaison au budget de `pnpm perf` (ticket 029-c), sur un relevé enregistré : aucun navigateur ni site ici.
import { describe, expect, it } from "vitest";
import {
  budgetExcesses,
  buildReport,
  median,
  medianMeasure,
  PAGE_TARGETS,
  readMeasure,
  transferredBodyBytes,
  type DevtoolsEvent,
  type PageMeasure,
} from "../scripts/perf-budget";
// Passage réel de Lighthouse 13.9.1 sur `/demo-karim`, réduit aux champs lus.
import recorded from "./fixtures/perf-demo-karim.json";

const events: DevtoolsEvent[] = recorded.devtoolsLog;
const target = (path: string) => PAGE_TARGETS.find((page) => page.path === path)!;
const KB = 1024;

describe("lecture d'un relevé enregistré", () => {
  it("compte le corps compressé des scripts et des polices, sans les en-têtes", () => {
    // Totaux recomptés à la main sur le relevé : 10 scripts, 1 police.
    expect(transferredBodyBytes(events, "Script")).toBe(165_341 - 8_401);
    expect(transferredBodyBytes(events, "Font")).toBe(32_153 - 761);
  });

  it("rend la mesure de la page, dans le budget de C1", () => {
    const measure = readMeasure(recorded.lcpMs, events);
    expect(measure.lcpMs).toBe(recorded.lcpMs);
    expect(budgetExcesses(measure, target("/demo-karim").budget)).toEqual([]);
  });

  it("refuse un relevé sans affichage principal ou sans JavaScript, au lieu de le compter pour zéro", () => {
    expect(() => readMeasure(undefined, events)).toThrow("affichage principal");
    expect(() => readMeasure(0, events)).toThrow("affichage principal");
    expect(() => readMeasure(900, [])).toThrow("Aucun JavaScript");
  });

  it("ne compte pas une réponse jamais terminée ni une fin sans réponse", () => {
    const partial: DevtoolsEvent[] = [
      {
        method: "Network.responseReceived",
        params: { requestId: "1", type: "Script", response: { url: "/a.js", encodedDataLength: 100 } },
      },
      { method: "Network.loadingFinished", params: { requestId: "2", encodedDataLength: 5_000 } },
    ];
    expect(transferredBodyBytes(partial, "Script")).toBe(0);
  });
});

describe("médiane", () => {
  it("garde la valeur du milieu, quel que soit l'ordre", () => {
    expect(median([2_600, 900, 1_000])).toBe(1_000);
    expect(median([9, 100, 20])).toBe(20);
    expect(median([1, 3])).toBe(2);
  });

  it("ne change pas la liste reçue et refuse une liste vide", () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
    expect(() => median([])).toThrow("liste vide");
  });

  it("prend chaque grandeur séparément", () => {
    const runs: PageMeasure[] = [
      { scriptBytes: 1, fontBytes: 30, lcpMs: 200 },
      { scriptBytes: 2, fontBytes: 10, lcpMs: 300 },
      { scriptBytes: 3, fontBytes: 20, lcpMs: 100 },
    ];
    expect(medianMeasure(runs)).toEqual({ scriptBytes: 2, fontBytes: 20, lcpMs: 200 });
  });
});

describe("comparaison au budget", () => {
  it("applique les budgets de l'architecture (partie 11)", () => {
    const budgets = PAGE_TARGETS.map(({ path, budget }) => [
      path,
      budget.scriptBytes / KB,
      budget.fontBytes / KB,
      budget.lcpMs,
    ]);
    expect(budgets).toEqual([
      ["/", 150, 100, 2_500],
      ["/ar", 150, 100, 2_500],
      ["/demo-salma", 180, 100, 2_500],
      ["/demo-karim", 180, 100, 2_500],
      ["/demo-yasmine", 180, 100, 2_500],
    ]);
  });

  it("accepte une mesure égale au budget et signale chaque dépassement", () => {
    const { budget } = target("/");
    expect(budgetExcesses(budget, budget)).toEqual([]);
    const over = { scriptBytes: 151 * KB, fontBytes: 100 * KB + 1, lcpMs: 2_501 };
    expect(budgetExcesses(over, budget).map(({ metric }) => metric)).toEqual([
      "JavaScript",
      "polices",
      "affichage principal",
    ]);
  });
});

describe("tableau", () => {
  const good: PageMeasure = { scriptBytes: 135 * KB, fontBytes: 18 * KB, lcpMs: 900 };

  it("reste vert quand un seul passage sur trois dépasse", () => {
    const { table, failedPages } = buildReport([
      { target: target("/"), runs: [good, { ...good, lcpMs: 4_000 }, good] },
    ]);
    expect(failedPages).toBe(0);
    expect(table).toContain("| 900 ms / 2500 ms | 900, 4000, 900 | tenu |");
  });

  it("compte et nomme les pages hors budget", () => {
    const heavy = { ...good, scriptBytes: 165 * KB };
    const { table, failedPages } = buildReport([
      { target: target("/"), runs: [heavy, heavy, heavy] },
      { target: target("/demo-salma"), runs: [heavy, heavy, heavy] },
    ]);
    expect(failedPages).toBe(1);
    expect(table.split("\n")).toHaveLength(4);
    expect(table).toContain("DÉPASSÉ : JavaScript");
  });
});
