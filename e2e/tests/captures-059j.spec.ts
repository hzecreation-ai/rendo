import { expect, type Page } from "@playwright/test";
import { allOn, type Locale, signInReadyProfessional, test } from "./helpers/all-on";
import { type ProfessionalTheme, runSql } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import {
  addPayment,
  makeSubscriptionReadable,
  makeSubscriptionUnreadable,
  markInstructionsSent,
  payWithoutVideo,
  setAccountAge,
  suspendProfessional,
} from "./helpers/subscription";
import { enlargeText } from "./support/page-checks";

// Ticket 059-j (CA9) : captures pour la validation du porteur, trois thèmes, français et arabe, téléphone et ordinateur.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git), le site construit, depuis `e2e/` :
// `CAPTURES_DIR=… pnpm exec playwright test captures-059j`.
const capturesDir = process.env.CAPTURES_DIR;

const PAGE = "/pro/reglages/abonnement";
const NAMES = { fr: "Nadia Tazi", ar: "نادية التازي" } as const;

/** Remplace l'adresse fabriquée par les tests, trop longue pour être représentative. */
function setEmail(slug: string, email: string) {
  runSql(
    `UPDATE "User" SET "email" = '${email}' WHERE "id" = (SELECT "userId" FROM "Professional" WHERE "slug" = '${slug}');`,
  );
}

test.describe("captures du ticket 059-j", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ timeout: 120_000 });
  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  async function capture(page: Page, path: string, file: string, isLarge = false) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (isLarge) await enlargeText(page);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${capturesDir}/${file}.png`, fullPage: true });
  }

  for (const { theme, name, locale, device, project } of [
    { theme: "CLAY", name: "argile", locale: "fr", device: "telephone", project: "chromium-phone" },
    {
      theme: "NIGHT_SAFFRON",
      name: "nuit-safran",
      locale: "ar",
      device: "telephone",
      project: "chromium-phone",
    },
    { theme: "INK", name: "encre", locale: "fr", device: "telephone", project: "chromium-phone" },
    { theme: "CLAY", name: "argile", locale: "ar", device: "ordinateur", project: "chromium-desktop" },
    {
      theme: "NIGHT_SAFFRON",
      name: "nuit-safran",
      locale: "fr",
      device: "ordinateur",
      project: "chromium-desktop",
    },
    { theme: "INK", name: "encre", locale: "ar", device: "ordinateur", project: "chromium-desktop" },
  ] as const satisfies readonly {
    theme: ProfessionalTheme;
    name: string;
    locale: Locale;
    device: string;
    project: string;
  }[]) {
    test(`${name}-${locale}-${device}`, allOn(project), async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAMES[locale], theme });
      setEmail(slug, `nadia.tazi.${name}.${locale}.${device}@example.com`);
      const file = (view: string) => `${view}-${name}-${locale}-${device}`;

      setAccountAge(slug, 5);
      await capture(page, PAGE, file("01-essai"));
      markInstructionsSent(slug, setAccountAge(slug, 25));
      await capture(page, PAGE, file("02-essai-consignes-parties"));
      await capture(page, "/pro?view=day", file("10-bandeau-essai-jour"));
      setAccountAge(slug, 33);
      await capture(page, PAGE, file("03-paiement-attendu"));
      await capture(page, "/pro?view=week", file("11-bandeau-paiement-attendu-semaine"));
      setAccountAge(slug, 40);
      await capture(page, PAGE, file("04-arrete-impaye"));
      await capture(page, "/pro?view=month", file("12-bandeau-arrete-mois"));
      await capture(page, "/pro/lien", file("20-votre-lien-ferme"));
      makeSubscriptionUnreadable(slug);
      await capture(page, PAGE, file("08-erreur-de-lecture"));
      makeSubscriptionReadable(slug);
      setAccountAge(slug, 10);
      addPayment(slug, { plan: "WITHOUT_VIDEO", months: 12, daysAgo: 1 });
      await capture(page, PAGE, file("05-actif-visio-puis-sans"));
      runSql(
        `DELETE FROM "SubscriptionEntry" WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
      );
      payWithoutVideo(slug);
      await capture(page, PAGE, file("06-actif-sans-visio"));
      await capture(page, "/pro/reglages", file("30-reglages"));
      suspendProfessional(slug);
      await capture(page, PAGE, file("07-suspendu-a-la-main"));
    });
  }

  // Second passage (corrections du 2026-12-28) : agenda vide et « Votre lien » sans plage, densité 2, navigateur dans la
  // langue de l'écran.
  for (const locale of ["fr", "ar"] as const) {
    test.describe(`corrections, ${locale}`, () => {
      test.use({ deviceScaleFactor: 2, locale: locale === "ar" ? "ar-MA" : "fr-FR" });
      for (const [theme, name] of [
        ["CLAY", "argile"],
        ["NIGHT_SAFFRON", "nuit-safran"],
        ["INK", "encre"],
      ] as const) {
        test(
          `agenda vide arrêté et lien sans plage, ${name}, ${locale}`,
          allOn("chromium-phone", "chromium-desktop"),
          async ({ page, baseURL, isMobile }) => {
            const { slug } = await signInReadyProfessional(page, {
              baseURL,
              locale,
              name: NAMES[locale],
              theme,
            });
            const suffix = `${name}-${locale}-${isMobile ? "telephone" : "ordinateur"}`;
            setAccountAge(slug, 40);
            await capture(page, "/pro?view=month", `12-bandeau-arrete-mois-${suffix}`);
            setAccountAge(slug, 5);
            runSql(
              `DELETE FROM "WeeklyAvailability" WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
            );
            await capture(page, "/pro/lien", `21-votre-lien-sans-plage-${suffix}`);
          },
        );
      }
    });
  }

  for (const locale of ["fr", "ar"] as const) {
    test(
      `police à 200 % et adresse très longue, ${locale}`,
      allOn("chromium-phone"),
      async ({ page, baseURL }) => {
        const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAMES[locale] });
        setEmail(
          slug,
          `nadia.tazi.cabinet-de-traduction-juridique-et-assermentee-${locale}@sous-domaine-tres-long.example.com`,
        );
        setAccountAge(slug, 5);
        await capture(page, PAGE, `40-adresse-longue-${locale}-telephone`);
        await capture(page, PAGE, `41-adresse-longue-200-${locale}-telephone`, true);
        setAccountAge(slug, 33);
        await capture(page, "/pro", `42-bandeau-200-${locale}-telephone`, true);
        setAccountAge(slug, 40);
        await capture(page, "/pro/lien", `43-votre-lien-200-${locale}-telephone`, true);
      },
    );
  }
});
