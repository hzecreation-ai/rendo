// Partie sans navigateur ni réseau de `pnpm perf` (ticket 029-c) : lecture d'un relevé, médiane, comparaison au budget
// et tableau. Chargée telle quelle par Node (types retirés à la volée) ; testée par `tests/perf-budget.test.ts`.

const KB = 1024;

export type PageBudget = { scriptBytes: number; fontBytes: number; lcpMs: number };
export type PageMeasure = PageBudget;
export type PageTarget = { path: string; label: string; budget: PageBudget };
export type BudgetExcess = { metric: string; measured: string; allowed: string };
export type PageResult = { target: PageTarget; runs: PageMeasure[] };

/** Budgets de l'architecture (partie 11 ; ADR 007, complément 2). Ils ne se changent que par décision écrite. */
const LANDING_BUDGET: PageBudget = { scriptBytes: 150 * KB, fontBytes: 100 * KB, lcpMs: 2_500 };
const BOOKING_BUDGET: PageBudget = { scriptBytes: 180 * KB, fontBytes: 100 * KB, lcpMs: 2_500 };

export const PAGE_TARGETS: readonly PageTarget[] = [
  { path: "/", label: "Présentation (fr)", budget: LANDING_BUDGET },
  { path: "/ar", label: "Présentation (ar)", budget: LANDING_BUDGET },
  { path: "/demo-salma", label: "C1, thème A", budget: BOOKING_BUDGET },
  { path: "/demo-karim", label: "C1, thème B", budget: BOOKING_BUDGET },
  { path: "/demo-yasmine", label: "C1, thème C", budget: BOOKING_BUDGET },
];

/** Événement du protocole de Chromium, tel que Lighthouse le garde dans son journal (`DevtoolsLog`). */
export type DevtoolsEvent = {
  method: string;
  params: {
    requestId?: string;
    type?: string;
    encodedDataLength?: number;
    response?: { url: string; encodedDataLength: number };
  };
};

/**
 * Octets du corps transféré (compressé), par type de fichier, **sans les en-têtes** : même mesure que l'ADR 007
 * (complément 2) et que les tests Playwright. Total reçu moins les en-têtes, connus à l'arrivée de la réponse.
 */
export function transferredBodyBytes(events: readonly DevtoolsEvent[], type: "Script" | "Font"): number {
  const headerBytes = new Map<string, number>();
  let total = 0;
  for (const { method, params } of events) {
    if (params.requestId === undefined) continue;
    if (method === "Network.responseReceived" && params.type === type && params.response) {
      headerBytes.set(params.requestId, params.response.encodedDataLength);
    } else if (method === "Network.loadingFinished") {
      const headers = headerBytes.get(params.requestId);
      if (headers !== undefined) total += Math.max(0, (params.encodedDataLength ?? 0) - headers);
    }
  }
  return total;
}

/** Relevé d'un passage de Lighthouse. Un passage sans affichage principal ou sans script est une panne, pas un zéro. */
export function readMeasure(lcpMs: number | undefined, events: readonly DevtoolsEvent[]): PageMeasure {
  const scriptBytes = transferredBodyBytes(events, "Script");
  if (lcpMs === undefined || !Number.isFinite(lcpMs) || lcpMs <= 0) {
    throw new Error("Lighthouse n'a pas mesuré l'affichage principal.");
  }
  if (scriptBytes === 0)
    throw new Error("Aucun JavaScript relevé : la page ne s'est pas chargée normalement.");
  return { scriptBytes, fontBytes: transferredBodyBytes(events, "Font"), lcpMs };
}

export function median(values: readonly number[]): number {
  if (values.length === 0) throw new Error("Médiane d'une liste vide.");
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** Médiane de chaque grandeur, prise séparément. */
export function medianMeasure(runs: readonly PageMeasure[]): PageMeasure {
  return {
    scriptBytes: median(runs.map((run) => run.scriptBytes)),
    fontBytes: median(runs.map((run) => run.fontBytes)),
    lcpMs: median(runs.map((run) => run.lcpMs)),
  };
}

const formatKb = (bytes: number) => `${(bytes / KB).toFixed(1).replace(".", ",")} Ko`;
const formatMs = (ms: number) => `${Math.round(ms)} ms`;

/** Budgets dépassés par une mesure (« au plus » : une valeur égale au budget est tenue). */
export function budgetExcesses(measure: PageMeasure, budget: PageBudget): BudgetExcess[] {
  const checks = [
    { metric: "JavaScript", key: "scriptBytes", format: formatKb },
    { metric: "polices", key: "fontBytes", format: formatKb },
    { metric: "affichage principal", key: "lcpMs", format: formatMs },
  ] as const;
  return checks
    .filter(({ key }) => measure[key] > budget[key])
    .map(({ metric, key, format }) => ({
      metric,
      measured: format(measure[key]),
      allowed: format(budget[key]),
    }));
}

/** Tableau (Markdown, à coller dans `docs/tests.md`) et nombre de pages hors budget. */
export function buildReport(results: readonly PageResult[]): { table: string; failedPages: number } {
  let failedPages = 0;
  const rows = results.map(({ target, runs }) => {
    const measure = medianMeasure(runs);
    const excesses = budgetExcesses(measure, target.budget);
    if (excesses.length > 0) failedPages += 1;
    return [
      `\`${target.path}\``,
      target.label,
      `${formatKb(measure.scriptBytes)} / ${formatKb(target.budget.scriptBytes)}`,
      `${formatKb(measure.fontBytes)} / ${formatKb(target.budget.fontBytes)}`,
      `${formatMs(measure.lcpMs)} / ${formatMs(target.budget.lcpMs)}`,
      runs.map((run) => Math.round(run.lcpMs)).join(", "),
      excesses.length === 0 ? "tenu" : `DÉPASSÉ : ${excesses.map(({ metric }) => metric).join(", ")}`,
    ];
  });
  const header = [
    "Page",
    "Écran",
    "JavaScript compressé",
    "Polices",
    "Affichage principal (LCP)",
    "LCP de chaque passage (ms)",
    "Budget",
  ];
  const lines = [header, header.map(() => "---"), ...rows].map((cells) => `| ${cells.join(" | ")} |`);
  return { table: lines.join("\n"), failedPages };
}
