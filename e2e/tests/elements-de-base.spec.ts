import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Ticket 007 : langues, mise en page et éléments de base, sur la page d'exemple interne (thème A « Argile »).
const PAGE_PATH = "/exemples/elements-de-base";

const CLAY_PRIMARY = "rgb(166, 61, 31)";
const DANGER = "rgb(176, 20, 74)";

async function openInArabic(page: Page) {
  await page.goto(PAGE_PATH);
  await page.getByRole("link", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
}

async function blockingAxeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map(
      (violation) => `${violation.id} : ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`,
    );
}

/** Paires d'éléments visibles qui se chevauchent (texte superposé), et débordement horizontal de la page. */
async function layoutProblems(page: Page): Promise<string[]> {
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

test.describe("langue de la page", () => {
  test("français par défaut, posé par le serveur", async ({ page }) => {
    await page.goto(PAGE_PATH);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1, name: "Éléments de base" })).toBeVisible();
  });

  test("le lien de langue passe en arabe, de droite à gauche, et le choix est retenu", async ({
    page,
    context,
  }) => {
    await page.goto(PAGE_PATH);
    const toArabic = page.getByRole("link", { name: "العربية" });
    await expect(toArabic).toHaveAttribute("lang", "ar");
    await expect(toArabic).toHaveAttribute("hreflang", "ar");

    await toArabic.click();
    await expect(page).toHaveURL(new RegExp(`${PAGE_PATH}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1, name: "العناصر الأساسية" })).toBeVisible();

    const toFrench = page.getByRole("link", { name: "Français" });
    await expect(toFrench).toHaveAttribute("lang", "fr");
    await expect(toFrench).toHaveAttribute("hreflang", "fr");

    const cookies = await context.cookies();
    expect(cookies.find((cookie) => cookie.name === "NEXT_LOCALE")?.value).toBe("ar");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");

    await toFrench.click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });

  test.describe("navigateur réglé en arabe", () => {
    test.use({ locale: "ar-MA" });

    test("l'arabe est proposé au premier passage", async ({ page }) => {
      await page.goto(PAGE_PATH);
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    });
  });
});

test.describe("éléments de base", () => {
  test("champ en erreur : bord framboise, aria-invalid et message relié", async ({ page }) => {
    await page.goto(PAGE_PATH);
    const field = page.locator("#sample-name-error");
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription("Indiquez le nom que verront vos clients.");
    await expect(field).toHaveCSS("border-top-color", DANGER);
    await expect(field).toHaveCSS("border-top-width", "2px");
    // Le champ sans erreur n'est pas marqué invalide.
    await expect(page.locator("#sample-name")).not.toHaveAttribute("aria-invalid", /.*/);
    await expect(page.locator("#sample-name")).toHaveAccessibleDescription(
      "Votre nom, ou celui de votre activité.",
    );
  });

  test("champs : nom en sens automatique, e-mail de gauche à droite aligné au début en arabe", async ({
    page,
  }) => {
    await page.goto(PAGE_PATH);
    await expect(page.locator("#sample-name")).toHaveAttribute("dir", "auto");
    await expect(page.locator("#sample-email")).toHaveAttribute("dir", "ltr");

    await openInArabic(page);
    const email = page.locator("#sample-email");
    await expect(email).toHaveAttribute("dir", "ltr");
    await expect(email).toHaveCSS("text-align", "end");
  });

  test("bouton en cours : occupé, et un second appui ne renvoie rien", async ({ page }) => {
    await page.goto(PAGE_PATH);
    const busy = page.getByRole("button", { name: "Enregistrement…" });
    await expect(busy).toHaveAttribute("aria-busy", "true");
    await expect(busy).toHaveAttribute("type", "button");
    // Playwright refuse de cliquer un bouton marqué indisponible : on force les deux appuis.
    await busy.click({ force: true });
    await busy.click({ force: true });
    await expect(page).toHaveURL(new RegExp(`${PAGE_PATH}$`));
  });

  test("messages annoncés au lecteur d'écran", async ({ page }) => {
    await page.goto(PAGE_PATH);
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      "Une erreur est survenue. Réessayez dans un instant.",
    );
    await expect(page.getByRole("status").filter({ hasText: "Lien copié." })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Chargement…" })).toBeVisible();
  });

  test("zones à toucher d'au moins 48 px, boutons d'au moins 52 px", async ({ page }) => {
    await page.goto(PAGE_PATH);
    for (const target of await page.locator("main button, main input, main a").all()) {
      const box = await target.boundingBox();
      expect(
        box?.height,
        await target.evaluate((element) => element.outerHTML.slice(0, 80)),
      ).toBeGreaterThanOrEqual(48);
    }
    for (const button of await page.locator("main button").all()) {
      expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(51.5);
    }
  });

  test("couleurs du thème A « Argile » seulement", async ({ page }) => {
    await page.goto(PAGE_PATH);
    await expect(page.getByRole("button", { name: "Continuer" }).first()).toHaveCSS(
      "background-color",
      CLAY_PRIMARY,
    );
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "clay");
  });
});

test.describe("clavier", () => {
  test("le contour du focus est visible sur chaque élément atteint au clavier", async ({
    page,
    browserName,
  }) => {
    // Safari ne passe pas d'un lien à l'autre avec Tab sans réglage de l'utilisateur : vérifié dans Chromium.
    test.skip(browserName === "webkit", "Tab de Safari : réglage de l'utilisateur");
    await page.goto(PAGE_PATH);
    const reached: string[] = [];
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element || element === document.body) return null;
        const style = getComputedStyle(element);
        return {
          name: `${element.tagName.toLowerCase()}#${element.id}`,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineColor: style.outlineColor,
        };
      });
      if (!focus) continue;
      reached.push(focus.name);
      expect(focus.outlineStyle, focus.name).toBe("solid");
      expect(focus.outlineWidth, focus.name).toBe("3px");
      expect(focus.outlineColor, focus.name).toBe(CLAY_PRIMARY);
    }
    // Boutons, champs et lien de langue sont tous atteints ; le bouton désactivé est sauté.
    expect(reached).toContain("input#sample-email");
    expect(reached).toContain("a#");
  });
});

test.describe("accessibilité (axe)", () => {
  test("aucune violation critique ou sérieuse en français", async ({ page }) => {
    await page.goto(PAGE_PATH);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test("aucune violation critique ou sérieuse en arabe", async ({ page }) => {
    await openInArabic(page);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
});

test.describe("police agrandie à 200 %", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`rien n'est coupé ni superposé (${locale})`, async ({ page }, testInfo) => {
      if (locale === "ar") await openInArabic(page);
      else await page.goto(PAGE_PATH);
      await page.screenshot({ path: testInfo.outputPath(`elements-${locale}-100.png`), fullPage: true });

      // Même effet que la taille de texte maximale du système : toutes les tailles sont en rem.
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
      const capture = await page.screenshot({
        path: testInfo.outputPath(`elements-${locale}-200.png`),
        fullPage: true,
      });
      await testInfo.attach(`elements-${locale}-200`, { body: capture, contentType: "image/png" });
    });

    // Ajouté par la QA (maquette « Éléments de base », critère 10) : le plus petit téléphone visé.
    test(`à 320 px de large, rien n'est coupé ni superposé (${locale})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      if (locale === "ar") await openInArabic(page);
      else await page.goto(PAGE_PATH);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

// Ajouté par la QA : le lien de langue ne sort jamais du site, même avec une adresse de retour fabriquée.
test.describe("lien de langue fabriqué", () => {
  for (const returnTo of ["//exemple.com", "/\\exemple.com", "https://exemple.com", "/نادية"]) {
    test(`retour « ${returnTo} » : reste sur notre site`, async ({ request, baseURL }) => {
      const response = await request.get(`/langue?vers=ar&retour=${encodeURIComponent(returnTo)}`, {
        maxRedirects: 0,
      });
      expect(response.status()).toBe(303);
      const location = new URL(response.headers()["location"] ?? "", baseURL);
      expect(location.origin).toBe(new URL(baseURL!).origin);
    });
  }
});
