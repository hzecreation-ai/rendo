import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { signInAsClient } from "./helpers/client-login";
import {
  createBookableProfessional,
  createManagedAppointment,
  type ProfessionalTheme,
} from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import { enlargeText } from "./support/page-checks";

// Ticket 027-x : captures pour la validation du porteur (C3 avec la proposition de compte, C3 client connecté, pied de
// C1, bas de C4, C6 prérempli, « Confidentialité » interrupteurs éteints puis allumés). Ne tournent que si
// `CAPTURES_DIR` est donné (dossier hors du dépôt Git) ; `CAPTURES_PHASE=avant` nomme les captures faites avant le
// ticket. Interrupteurs allumés : troisième serveur (`@pro-whatsapp-on`, les deux allumés), où le lien d'essai de la
// recette (ticket 044) n'est pas affiché sur C3 :
// `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027x --project=chromium-phone
// --project=chromium-desktop --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp
// --project=chromium-phone-codes-paused --project=chromium-desktop-codes-paused`.
const capturesDir = process.env.CAPTURES_DIR;
const phase = process.env.CAPTURES_PHASE === "avant" ? "avant" : "apres";

type Locale = "fr" | "ar";
type Device = "telephone" | "ordinateur";

const DAY_MS = 24 * 60 * 60 * 1000;
const PRIVACY_PATHS = { fr: "/confidentialite", ar: "/ar/confidentialite" } as const;
const LABELS = {
  fr: { name: "Votre nom", phone: "Votre numéro WhatsApp", submit: "Réserver", offer: "Créer mon compte" },
  ar: { name: "اسمكم", phone: "رقم واتساب الخاص بكم", submit: "حجز", offer: "إنشاء حسابي" },
} as const;
const PROFESSIONALS = {
  fr: { displayName: "Nadia Tazi", profession: "Coach en prise de parole", client: "Salma" },
  ar: { displayName: "كريم العلوي", profession: "مدرب رياضي", client: "سلمى" },
} as const;

const deviceOf = (projectName: string): Device =>
  projectName.includes("phone") ? "telephone" : "ordinateur";

async function shoot(page: Page, name: string) {
  // La souris, restée au clic précédent, ne doit pas montrer un bouton survolé.
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

function newPhone(): string {
  return `+212 6 12 ${[0, 0, 0].map(() => String(randomInt(10, 99))).join(" ")}`;
}

function newProfessional(theme: ProfessionalTheme, locale: Locale): string {
  const slug = `cap-${randomUUID().slice(0, 8)}`;
  const { displayName, profession } = PROFESSIONALS[locale];
  createBookableProfessional({
    slug,
    displayName,
    profession,
    theme,
    ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      weekday,
      start: "09:00",
      end: "17:00",
      mode: "VIDEO" as const,
    })),
  });
  return slug;
}

async function useLocale(page: Page, baseURL: string | undefined, locale: Locale) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

async function book(page: Page, slug: string, phone: string, locale: Locale) {
  const day = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
  await page.goto(`/${slug}/reserver?creneau=${day}T12:00Z`);
  await page.getByLabel(LABELS[locale].name, { exact: true }).fill(PROFESSIONALS[locale].client);
  await page.getByLabel(LABELS[locale].phone, { exact: true }).fill(phone);
  await page.getByRole("button", { name: LABELS[locale].submit, exact: true }).click();
  await expect(page).toHaveURL(`/${slug}/merci`, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page, browserName }) => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.skip(browserName !== "chromium", "captures avec Chromium seulement");
  await useOwnClientIp(page);
});

test.describe("captures du ticket 027-x, interrupteurs éteints", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : « Confidentialité »`, async ({ page }, testInfo) => {
      await page.goto(PRIVACY_PATHS[locale]);
      await expect(page.locator("h2#cookies")).toBeVisible();
      await shoot(page, `confidentialite-${locale}-${deviceOf(testInfo.project.name)}-eteint-${phase}`);
    });
  }
});

test.describe("captures du ticket 027-x, codes du professionnel seuls @pro-codes-paused", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : « Confidentialité »`, async ({ page }, testInfo) => {
      await page.goto(PRIVACY_PATHS[locale]);
      await expect(page.locator("h2#cookies")).toBeVisible();
      await shoot(page, `confidentialite-${locale}-${deviceOf(testInfo.project.name)}-pro-seul`);
    });
  }
});

test.describe("captures du ticket 027-x, interrupteurs allumés @pro-whatsapp-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : « Confidentialité » et suppression de compte`, async ({ page }, testInfo) => {
      const device = deviceOf(testInfo.project.name);
      await page.goto(PRIVACY_PATHS[locale]);
      await expect(page.locator("h2#cookies")).toBeVisible();
      await shoot(page, `confidentialite-${locale}-${device}-allume`);
      await page.goto(locale === "fr" ? "/suppression-compte" : "/ar/suppression-compte");
      await shoot(page, `suppression-compte-${locale}-${device}-allume`);
    });
  }

  // Les six captures de C3 : trois thèmes, chacun dans les deux langues, sur les deux appareils.
  const C3 = [
    { theme: "CLAY", name: "argile", locale: "fr", device: "telephone" },
    { theme: "CLAY", name: "argile", locale: "ar", device: "ordinateur" },
    { theme: "NIGHT_SAFFRON", name: "nuit-safran", locale: "ar", device: "telephone" },
    { theme: "NIGHT_SAFFRON", name: "nuit-safran", locale: "fr", device: "ordinateur" },
    { theme: "INK", name: "encre", locale: "fr", device: "telephone" },
    { theme: "INK", name: "encre", locale: "ar", device: "ordinateur" },
  ] as const;
  for (const { theme, name, locale, device } of C3) {
    test(`C3 ${name}, ${locale}, ${device}, puis C6 prérempli`, async ({ page, baseURL }, testInfo) => {
      test.skip(deviceOf(testInfo.project.name) !== device, "une fois par appareil");
      await useLocale(page, baseURL, locale);
      await book(page, newProfessional(theme, locale), newPhone(), locale);
      await shoot(page, `c3-${name}-${locale}-${device}`);
      if (theme === "INK") return;
      await page.getByRole("button", { name: LABELS[locale].offer, exact: true }).click();
      await expect(page.locator("#c6-phone")).toHaveValue(/^\+212 6 12 \d\d/, { timeout: 15_000 });
      if (theme === "CLAY") await shoot(page, `c6-prerempli-${locale}-${device}`);
    });
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`C3 ${locale}, 320 px, puis police à 200 %`, async ({ page, baseURL }, testInfo) => {
      test.skip(deviceOf(testInfo.project.name) !== "telephone", "téléphone seulement");
      await page.setViewportSize({ width: 320, height: 640 });
      await useLocale(page, baseURL, locale);
      await book(page, newProfessional("CLAY", locale), newPhone(), locale);
      await shoot(page, `c3-argile-${locale}-320px`);
      await enlargeText(page);
      await shoot(page, `c3-argile-${locale}-320px-200pc`);
    });
  }

  for (const { theme, name } of [
    { theme: "CLAY", name: "argile" },
    { theme: "NIGHT_SAFFRON", name: "nuit-safran" },
    { theme: "INK", name: "encre" },
  ] as const) {
    for (const locale of ["fr", "ar"] as const) {
      test(`C4 ${name}, ${locale}, 320 px, puis police à 200 %`, async ({ page }, testInfo) => {
        test.skip(deviceOf(testInfo.project.name) !== "telephone", "téléphone seulement");
        await page.setViewportSize({ width: 320, height: 640 });
        const slug = newProfessional(theme, locale);
        const startsAt = new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + 2 * DAY_MS + DAY_MS / 2);
        await page.goto(`/rdv/${createManagedAppointment({ slug, startsAt, locale })}`);
        await expect(page.locator("[data-hydrated]")).toBeAttached();
        await shoot(page, `c4-${name}-${locale}-320px`);
        await enlargeText(page);
        await shoot(page, `c4-${name}-${locale}-320px-200pc`);
      });
    }
  }

  test("C3, client connecté : même numéro, autre numéro", async ({ page, baseURL }, testInfo) => {
    const device = deviceOf(testInfo.project.name);
    const locale: Locale = device === "telephone" ? "fr" : "ar";
    const phone = newPhone();
    await signInAsClient(page, phone.replaceAll(" ", ""));
    await useLocale(page, baseURL, locale);
    await book(page, newProfessional("INK", locale), phone, locale);
    await shoot(page, `c3-connecte-meme-numero-${locale}-${device}`);
    await book(page, newProfessional("INK", locale), newPhone(), locale);
    await shoot(page, `c3-connecte-autre-numero-${locale}-${device}`);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : pied de C1, bas de C4`, async ({ page, baseURL }, testInfo) => {
      const device = deviceOf(testInfo.project.name);
      await useLocale(page, baseURL, locale);
      const slug = newProfessional("CLAY", locale);
      await page.goto(`/${slug}`);
      await expect(page.locator('footer a[href="/mes-rendez-vous"]')).toBeVisible();
      await shoot(page, `c1-pied-${locale}-${device}`);
      const startsAt = new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + 2 * DAY_MS + DAY_MS / 2);
      await page.goto(`/rdv/${createManagedAppointment({ slug, startsAt, locale })}`);
      await expect(page.locator("[data-hydrated]")).toBeAttached();
      await shoot(page, `c4-bas-${locale}-${device}`);
    });
  }
});
