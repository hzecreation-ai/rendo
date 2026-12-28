import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createBookableProfessional,
  createProfessionalProfile,
} from "./helpers/database";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  signIn,
  useOwnClientIp,
} from "./helpers/pro-login";

// Ticket 037 : page publique « Confidentialité » (`/confidentialite`, `/ar/confidentialite`), maquette
// `confidentialite.md` (validée le 2026-12-19, décision 52) ; textes exacts du PO dans la fiche. Réglages fictifs du
// serveur des tests (`playwright.config.ts`) : contact `contact@example.invalid`, responsable « Exemple SARL », pas de
// récépissé CNDP (ligne absente).

const NBSP = "\u00A0";

const TEXT = {
  fr: {
    path: "/confidentialite",
    other: "/ar/confidentialite",
    title: "Confidentialité · Rendo",
    h1: "Confidentialité",
    updatedAt: "Mise à jour le 25 décembre 2026.",
    clientData: "Si vous prenez rendez-vous",
    proData: "Si vous êtes professionnel",
    phone: "Ce numéro sert seulement à vous connecter\u202F; vos clients ne le voient jamais.",
    h2: [
      "En bref",
      "Sur cette page",
      "Qui est responsable",
      "Les données que nous gardons",
      "Pourquoi nous les gardons",
      "Où vont vos données",
      "Combien de temps",
      "Vos droits",
      "Cookies",
    ],
    editor: "Rendo est édité par Exemple SARL, responsable de ce service.",
    contact: "Pour toute question sur vos données, écrivez à contact@example.invalid.",
    rightsContact: "Écrivez-nous à contact@example.invalid. Nous répondons dans les 10 jours.",
    cndp: "Déclaration auprès de la CNDP",
    backups: `Les copies de secours de notre hébergeur${NBSP}: effacées au bout de 7${NBSP}jours.`,
    codes: "Les codes de connexion",
    deletion: "Comment supprimer votre compte",
    back: "Retour aux réglages",
    home: "Rendo, accueil",
    language: "العربية",
    privacy: "Confidentialité",
    settingsRow: "Confidentialité Les données que Rendo garde",
    proRecipient: "Le professionnel",
  },
  ar: {
    path: "/ar/confidentialite",
    other: "/confidentialite",
    title: "الخصوصية · روندو",
    h1: "الخصوصية",
    updatedAt: "آخر تحديث: 25 دجنبر 2026.",
    clientData: "إذا كنتم تحجزون موعدًا",
    proData: "إذا كنتم مهنيين",
    phone: "يُستعمل هذا الرقم فقط لتسجيل دخولكم، ولا يراه زبائنكم أبدًا.",
    h2: [
      "باختصار",
      "في هذه الصفحة",
      "من المسؤول",
      "البيانات التي نحتفظ بها",
      "لماذا نحتفظ بها",
      "إلى أين تذهب بياناتكم",
      "إلى متى",
      "حقوقكم",
      "ملفات تعريف الارتباط",
    ],
    editor: "Rendo من إصدار Exemple SARL، المسؤول عن هذه الخدمة.",
    contact: "لأي سؤال عن بياناتكم، راسلونا على contact@example.invalid.",
    rightsContact: "راسلونا على contact@example.invalid. نجيب خلال 10 أيام.",
    cndp: "التصريح لدى اللجنة الوطنية",
    backups: "النسخ الاحتياطية لدى مستضيفنا: تُحذف بعد 7 أيام.",
    codes: "رموز الدخول",
    deletion: "كيف تحذفون حسابكم",
    back: "العودة إلى الإعدادات",
    home: "روندو، الصفحة الرئيسية",
    language: "Français",
    privacy: "الخصوصية",
    settingsRow: "الخصوصية البيانات التي يحتفظ بها Rendo",
    proRecipient: "المهني",
  },
} as const;

type Locale = keyof typeof TEXT;
const LOCALES: Locale[] = ["fr", "ar"];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Lien « Confidentialité » de l'écran ouvert : vers la page de la langue affichée. */
async function expectPrivacyLink(page: Page, locale: Locale) {
  await expect(page.getByRole("link", { name: TEXT[locale].privacy, exact: true })).toHaveAttribute(
    "href",
    TEXT[locale].path,
  );
}

for (const locale of LOCALES) {
  const text = TEXT[locale];

  test(`${locale} : page servie sans compte, identité du produit, contenu et réglages ; axe ; 320 px à 200 %`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(text.path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("text/html");
    await expect(page).toHaveTitle(text.title);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "brand");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.h1);
    await expect(page.getByText(text.updatedAt, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText([...text.h2]);
    // Ancres des sept parties (maquette, critère 2).
    for (const id of ["responsable", "donnees", "pourquoi", "destinataires", "duree", "droits", "cookies"]) {
      await expect(page.locator(`h2#${id}`)).toHaveCount(1);
    }

    // Ticket 058 : quatre données du client, sans le fuseau horaire.
    const clientData = page.getByRole("heading", { name: text.clientData }).locator("xpath=..");
    await expect(clientData.getByRole("listitem")).toHaveCount(4);
    await expect(page.locator("main")).not.toContainText(/fuseau|المنطقة الزمنية/i);

    // Ticket 059-o, CA4 : abonnement pas réglé, aucune de ses lignes.
    const itemsUnder = (heading: string) =>
      page.getByRole("heading", { name: heading, exact: true }).locator("xpath=..").getByRole("listitem");
    await expect(itemsUnder(text.proData)).toHaveCount(5);
    expect(await itemsUnder(text.proData).nth(1).textContent()).toBe(text.phone);
    await expect(itemsUnder(text.h2[4])).toHaveCount(7);
    await expect(itemsUnder(text.h2[6])).toHaveCount(6);
    await expect(page.locator("main")).not.toContainText(/abonnement|اشتراك/i);

    // Réglages du site : nom et contact fictifs ; aucun récépissé, donc aucune ligne CNDP.
    await expect(page.locator("[data-privacy-controller]")).toHaveText(text.editor);
    await expect(page.locator("main")).toContainText(text.contact);
    await expect(page.locator("[data-privacy-contact]")).toHaveText(text.rightsContact);
    const mail = page.getByRole("link", { name: "contact@example.invalid" });
    await expect(mail).toHaveCount(2);
    await expect(mail.first()).toHaveAttribute("href", "mailto:contact@example.invalid");
    await expect(page.locator("[data-privacy-cndp]")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(text.cndp);

    // Durées : copies de secours (clé commune, 7 jours) et codes de connexion.
    await expect(page.getByText(text.backups, { exact: true })).toBeVisible();
    await expect(page.locator("main")).toContainText(text.codes);

    // Liens : suppression du compte, CNDP, langue ; logo vers l'accueil de la langue.
    await expect(page.getByRole("link", { name: text.deletion })).toHaveAttribute(
      "href",
      locale === "ar" ? "/ar/suppression-compte" : "/suppression-compte",
    );
    await expect(page.getByRole("link", { name: "cndp.ma" })).toHaveAttribute("href", "https://www.cndp.ma");
    const languageLink = page.locator(`header a[hreflang="${locale === "fr" ? "ar" : "fr"}"]`);
    await expect(languageLink).toHaveAttribute("href", text.other);
    await expect(languageLink).toHaveText(text.language);
    await expect(page.getByRole("link", { name: text.home })).toHaveAttribute(
      "href",
      locale === "ar" ? "/ar" : "/",
    );
    await expect(page.getByRole("link", { name: text.back })).toHaveCount(0);

    // Adresse canonique et équivalents ; « noindex » hors production ; aucune action principale.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${text.path}$`));
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
      "href",
      /\/ar\/confidentialite$/,
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      "href",
      /\/confidentialite$/,
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator("main button")).toHaveCount(0);

    // Destinataires : le professionnel en premier (tableau sur ordinateur, cartes sur téléphone).
    const isWide = (page.viewportSize()?.width ?? 0) >= 896;
    const firstRecipient = isWide
      ? page.locator("main table tbody th").first()
      : page.locator("main dl dt").first();
    await expect(firstRecipient).toHaveText(text.proRecipient);

    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(errors).toEqual([]);

    await page.setViewportSize({ width: 320, height: 640 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
  });

  test(`${locale} : ouverte depuis les Réglages, « Retour aux réglages » à la place du logo`, async ({
    page,
  }) => {
    await page.goto(`${text.path}?depuis=reglages`);
    const back = page.getByRole("link", { name: text.back });
    await expect(back).toHaveAttribute("href", "/pro/reglages");
    await expect(page.getByRole("link", { name: text.home })).toHaveCount(0);
    // La langue garde le retour ; l'adresse canonique reste sans paramètre.
    await expect(page.locator(`header a[hreflang="${locale === "fr" ? "ar" : "fr"}"]`)).toHaveAttribute(
      "href",
      `${text.other}?depuis=reglages`,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${text.path}$`));
    // Toute autre valeur est ignorée : jamais une adresse tirée du paramètre.
    await page.goto(`${text.path}?depuis=${encodeURIComponent("https://exemple.invalid")}`);
    await expect(page.getByRole("link", { name: text.back })).toHaveCount(0);
  });
}

test("sommaire : marque la partie en cours et envoie le focus sur son titre", async ({ page }) => {
  await page.goto(TEXT.fr.path);
  const toc = page.getByRole("navigation", { name: "Sur cette page" });
  await expect(toc.getByRole("link")).toHaveCount(7);
  await expect(toc.locator('a[aria-current="true"]')).toHaveCount(1);
  await toc.getByRole("link", { name: "Vos droits" }).click();
  await expect(page.locator("h2#droits")).toBeFocused();
  await expect(page).toHaveURL(/#droits$/);
  await expect(toc.getByRole("link", { name: "Vos droits" })).toHaveAttribute("aria-current", "true");
});

test("identité du produit même pour un professionnel connecté (ADR 007)", async ({ page }) => {
  const email = await signIn(page);
  createProfessionalProfile(email, "NIGHT_SAFFRON", `e2e-${randomUUID()}`);
  await page.goto(TEXT.fr.path);
  await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "brand");
  await expect(page.locator('[data-theme="night-saffron"]')).toHaveCount(0);
});

test.describe("liens vers la page (CA3)", () => {
  for (const locale of LOCALES) {
    test(`${locale} : présentation, suppression de compte, P1, C1 et C2`, async ({ page, baseURL }) => {
      await page.goto(locale === "ar" ? "/ar" : "/");
      await expectPrivacyLink(page, locale);
      await page.goto(locale === "ar" ? "/ar/suppression-compte" : "/suppression-compte");
      await expectPrivacyLink(page, locale);

      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto(LOGIN_PATH);
      await expectPrivacyLink(page, locale);

      const slug = `e2e-037-${randomUUID()}`;
      createBookableProfessional({
        slug,
        ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          start: "09:00",
          end: "12:00",
          mode: "VIDEO" as const,
        })),
      });
      await page.goto(`/${slug}`);
      await expectPrivacyLink(page, locale);

      const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
      await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
      // C2 : le lien termine la mention, avant « Réserver ».
      const link = page.locator("main").getByRole("link", { name: TEXT[locale].privacy, exact: true });
      await expect(link).toHaveAttribute("href", TEXT[locale].path);
      const isBeforeSubmit = await link.evaluate((element) => {
        const button = document.querySelector("main button[type=submit]")!;
        return Boolean(element.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(isBeforeSubmit).toBe(true);
    });
  }

  test("C2 : retour par « précédent » depuis la page, la saisie est gardée", async ({ page }) => {
    const slug = `e2e-037-${randomUUID()}`;
    createBookableProfessional({
      slug,
      ranges: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        start: "09:00",
        end: "12:00",
        mode: "VIDEO" as const,
      })),
    });
    const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    await page.goto(`/${slug}/reserver?creneau=${day}T09:00Z`);
    await page.getByLabel("Votre nom", { exact: true }).fill("Salma Bennani");
    await page.locator("main").getByRole("link", { name: TEXT.fr.privacy, exact: true }).click();
    await expect(page).toHaveURL(/\/confidentialite$/);
    await page.goBack();
    await expect(page.getByLabel("Votre nom", { exact: true })).toHaveValue("Salma Bennani");
  });

  for (const locale of LOCALES) {
    test(`${locale} : ligne « Confidentialité » des Réglages (P9), vers la page de la langue, avec le retour`, async ({
      page,
      baseURL,
    }) => {
      const email = await signIn(page);
      createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
      addWeeklyAvailability(email);
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
      await page.goto("/pro/reglages");
      const row = page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].privacy}`) });
      await expect(row).toHaveAccessibleName(TEXT[locale].settingsRow);
      await expect(row).toHaveAttribute("href", `${TEXT[locale].path}?depuis=reglages`);
      await row.click();
      await expect(page).toHaveURL(new RegExp(`${TEXT[locale].path}\\?depuis=reglages$`));
      await page.getByRole("link", { name: TEXT[locale].back }).click();
      await expect(page).toHaveURL(/\/pro\/reglages$/);
    });
  }
});
