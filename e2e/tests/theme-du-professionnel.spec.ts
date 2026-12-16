import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createProfessionalProfile, setProfessionalTheme } from "./helpers/database";
import { LOGIN_PATH, signIn, useOwnClientIp } from "./helpers/pro-login";
import { pageBackground, singleThemeOf } from "./support/page-checks";

// Ticket 032-b : le thème suit le professionnel (CA1, CA2, CA4, CA6, CA7, CA12).
// Les trois professionnels de démonstration (`pnpm db:seed`, chargé avant les tests par playwright.config.ts).

const SETS = {
  clay: { bar: "#fbf6f1", background: "rgb(251, 246, 241)" },
  "night-saffron": { bar: "#f7f7fb", background: "rgb(247, 247, 251)" },
  ink: { bar: "#ffffff", background: "rgb(255, 255, 255)" },
  brand: { bar: "#f6f1e9", background: "rgb(246, 241, 233)" },
} as const;
type ThemeSet = keyof typeof SETS;

const DEMO_PROFESSIONALS = [
  { slug: "demo-salma", name: "Salma Idrissi", theme: "clay" },
  { slug: "demo-karim", name: "Karim Alaoui", theme: "night-saffron" },
  { slug: "demo-yasmine", name: "ياسمين التازي", theme: "ink" },
] as const;

/** Jeu de la page : un seul, posé par le serveur, avec sa couleur de barre et le fond de `<html>`. */
async function expectPageTheme(page: Page, theme: ThemeSet) {
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", theme);
  expect(await singleThemeOf(page)).toBe(theme);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", SETS[theme].bar);
  expect(await pageBackground(page)).toBe(SETS[theme].background);
}

test.describe("pages du lien d'un professionnel (CA1, CA2, CA6)", () => {
  for (const demo of DEMO_PROFESSIONALS) {
    test(`/${demo.slug} : thème « ${demo.theme} » de son professionnel`, async ({ page }) => {
      const response = await page.goto(`/${demo.slug}`);
      expect(response?.status()).toBe(200);
      // Écran C1 (ticket 014) : le nom du professionnel est dans l'en-tête, le titre est « Choisissez un créneau ».
      await expect(page.getByText(demo.name, { exact: true })).toBeVisible();
      await expectPageTheme(page, demo.theme);
    });
  }

  test("le HTML reçu porte déjà le thème, sans aucun script", async ({ request }) => {
    for (const demo of DEMO_PROFESSIONALS) {
      const html = await (await request.get(`/${demo.slug}`)).text();
      expect(html, demo.slug).toContain(`data-theme="${demo.theme}"`);
      expect(html.match(/name="theme-color"/g), demo.slug).toHaveLength(1);
    }
  });

  test.describe("sans JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("couleurs et fond de toute la page dans le thème du professionnel (CA12)", async ({ page }) => {
      await page.goto("/demo-karim");
      expect(await pageBackground(page)).toBe(SETS["night-saffron"].background);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", "rgb(27, 26, 51)");
    });
  });
});

test.describe("espace du professionnel (CA1, CA4)", () => {
  test("nouveau compte : Argile dès P2, puis le thème enregistré, quel qu'il soit", async ({ page }) => {
    await useOwnClientIp(page);
    const email = await signIn(page);
    // P2, profil pas encore rempli : thème A, sans rien faire.
    await expectPageTheme(page, "clay");

    // Profil rempli (thème A par défaut de la base), puis thèmes B et C (menu « Thème » : ticket 032-z).
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    await page.goto("/pro");
    await expect(page.getByRole("heading", { level: 1, name: "Votre agenda" })).toBeVisible();
    await expectPageTheme(page, "clay");
    for (const [stored, expected] of [
      ["NIGHT_SAFFRON", "night-saffron"],
      ["INK", "ink"],
    ] as const) {
      setProfessionalTheme(email, stored);
      for (const path of ["/pro", "/pro/profil"]) {
        await page.goto(path);
        await expectPageTheme(page, expected);
      }
    }
  });
});

test.describe("pages du produit (CA3, CA7)", () => {
  test("P1 : identité du produit, un seul jeu, fond de toute la page", async ({ page }) => {
    await page.goto(LOGIN_PATH);
    await expectPageTheme(page, "brand");
  });

  test("pages communes : identité du produit, même pour un professionnel connecté en Encre", async ({
    page,
  }) => {
    await useOwnClientIp(page);
    const email = await signIn(page);
    createProfessionalProfile(email, "INK", `e2e-${randomUUID()}`);
    await page.goto("/pro");
    await expectPageTheme(page, "ink");

    // P1 renvoie un professionnel connecté dans son espace : les pages communes ouvertes avec sa session
    // gardent l'identité du produit.
    for (const path of ["/une/adresse/inconnue", `/lien-inconnu-${randomUUID()}`]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectPageTheme(page, "brand");
    }
  });
});

test.describe("un seul jeu par page (CA12)", () => {
  test("page d'exemple : un seul jeu dans chacun des quatre", async ({ page }) => {
    for (const theme of Object.keys(SETS) as ThemeSet[]) {
      await page.goto(`/exemples/elements-de-base?theme=${theme}`);
      await expectPageTheme(page, theme);
    }
  });

  test("le contrôle échoue si une page contient deux jeux", async ({ page }) => {
    // Page fabriquée : deux `data-theme` imbriqués, puis deux couleurs de barre.
    await page.setContent(
      '<meta name="theme-color" content="#fbf6f1"><div data-theme="clay"><div data-theme="ink"></div></div>',
    );
    await expect(singleThemeOf(page)).rejects.toThrow("un seul jeu attendu");
    await page.setContent(
      '<meta name="theme-color" content="#fbf6f1"><meta name="theme-color" content="#ffffff"><div data-theme="clay"></div>',
    );
    await expect(singleThemeOf(page)).rejects.toThrow("un seul jeu attendu");
    await page.setContent('<meta name="theme-color" content="#fbf6f1"><div data-theme="clay"></div>');
    expect(await singleThemeOf(page)).toBe("clay");
  });
});
