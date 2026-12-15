import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

// Vérifications communes aux tests d'écran (tickets 007 et 032-a).

/** Violations axe critiques ou sérieuses, avec les éléments concernés. */
export async function blockingAxeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map(
      (violation) => `${violation.id} : ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`,
    );
}

/** Paires d'éléments visibles qui se chevauchent (texte superposé), et débordement horizontal de la page. */
export async function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1) {
      problems.push(`défilement horizontal : ${root.scrollWidth} > ${root.clientWidth}`);
    }
    const selector = "main h1, main h2, main p, main label, main input, main button, main a, main [role]";
    const elements = [...new Set(document.querySelectorAll<HTMLElement>(selector))].filter(
      (element) => element.getClientRects().length > 0,
    );
    const describe = (element: HTMLElement) =>
      `${element.tagName.toLowerCase()}#${element.id || ""} « ${(element.textContent ?? "").trim().slice(0, 30)} »`;
    for (const element of elements) {
      const box = element.getBoundingClientRect();
      if (box.right > root.clientWidth + 1 || box.left < -1) problems.push(`coupé : ${describe(element)}`);
      // Texte qui déborde de sa propre boîte (libellé trop long pour son bouton) ; un champ défile, lui.
      if (element.tagName !== "INPUT" && element.scrollWidth > element.clientWidth + 1) {
        problems.push(`texte qui déborde : ${describe(element)}`);
      }
    }
    for (let i = 0; i < elements.length; i += 1) {
      for (let j = i + 1; j < elements.length; j += 1) {
        const a = elements[i]!;
        const b = elements[j]!;
        if (a.contains(b) || b.contains(a)) continue;
        const boxA = a.getBoundingClientRect();
        const boxB = b.getBoundingClientRect();
        const overlapX = Math.min(boxA.right, boxB.right) - Math.max(boxA.left, boxB.left);
        const overlapY = Math.min(boxA.bottom, boxB.bottom) - Math.max(boxA.top, boxB.top);
        if (overlapX > 1 && overlapY > 1) problems.push(`superposés : ${describe(a)} / ${describe(b)}`);
      }
    }
    return problems;
  });
}
