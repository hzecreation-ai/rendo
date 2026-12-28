import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test as commonTest } from "@playwright/test";
import { allOn, type Locale, signInReadyProfessional, test, useLocale } from "./helpers/all-on";
import { letTrialExpire, makeSubscriptionReadable, makeSubscriptionUnreadable } from "./helpers/subscription";
import {
  blockingAxeViolations,
  enlargeText,
  expectSecurityHeaders,
  layoutProblems,
  wideFontProblems,
} from "./support/page-checks";
import { misplacedPunctuation, orphanPunctuation } from "./support/text-direction";

// Ticket 059-p : page publique « Conditions de l'abonnement » (`/conditions`, `/ar/conditions`), ses liens et la ligne
// de `/suppression-compte`. Premier serveur : abonnement pas réglé, rien n'existe. Quatrième (`@pro-codes-paused`) et
// cinquième : abonnement réglé. Tous les textes sont comparés à l'avis du PO dans `terms-texts.test.ts`.

const NBSP = "\u00A0";
const CONTACT = "contact@example.invalid";

const TEXT = {
  fr: {
    path: "/conditions",
    other: "/ar/conditions",
    home: "/",
    deletionPath: "/suppression-compte",
    privacyPath: "/confidentialite",
    pageTitle: "Conditions de l'abonnement · Rendo",
    title: "Conditions de l'abonnement",
    updatedAt: /^Mise à jour le \d{1,2}(er)? \S+ \d{4}\.$/,
    h2: [
      "En bref",
      "Qui vend l'abonnement",
      "L'essai gratuit",
      "Les formules et le paiement",
      "À la fin de votre période",
      "Changer de formule",
      "Arrêter, et remboursement",
      "Supprimer votre compte",
      "Si les prix ou ces conditions changent",
    ],
    summary: [
      `30${NBSP}jours gratuits, sans carte bancaire.`,
      "L'abonnement ne se renouvelle pas tout seul.",
      "Sans paiement, seules les nouvelles réservations s'arrêtent.",
    ],
    seller: "L'abonnement à Rendo est vendu par Exemple SARL.",
    contact: `Pour toute question, écrivez à ${CONTACT}.`,
    booked:
      "Les visios déjà réservées sont maintenues. C'est le jour où votre client réserve qui compte, pas le jour du rendez-vous.",
    deletion: "Comment supprimer votre compte",
    back: "Retour à votre abonnement",
    homeLabel: "Rendo, accueil",
    footer: ["Confidentialité", "Accueil"],
    notFoundTitle: "Page introuvable · Rendo",
    notFound: "Cette page est introuvable",
    payments:
      "Si vous avez payé un abonnement, nous gardons seulement la date, le montant, la durée, la formule et le moyen de chaque paiement, sans votre nom.",
    erase: /^Dans l'heure, tout est effacé/,
    backups: /^Les copies de secours/,
  },
  ar: {
    path: "/ar/conditions",
    other: "/conditions",
    home: "/ar",
    deletionPath: "/ar/suppression-compte",
    privacyPath: "/ar/confidentialite",
    pageTitle: "شروط الاشتراك · روندو",
    title: "شروط الاشتراك",
    updatedAt: /\d{1,2} \S+ \d{4}\.$/,
    h2: [
      "باختصار",
      "من يبيع الاشتراك",
      "التجربة المجانية",
      "الصيغ والأداء",
      "عند نهاية فترتكم",
      "تغيير الصيغة",
      "التوقف واسترداد المبالغ",
      "حذف حسابكم",
      "إذا تغيرت الأثمان أو هذه الشروط",
    ],
    summary: [
      "30 يومًا مجانًا، دون بطاقة بنكية.",
      "لا يتجدد الاشتراك تلقائيًا.",
      "دون أداء، تتوقف الحجوزات الجديدة فقط.",
    ],
    seller: "الاشتراك في Rendo يبيعه Exemple SARL.",
    contact: `لأي سؤال، راسلونا على ${CONTACT}.`,
    booked:
      "تبقى مواعيد الفيديو المحجوزة سابقًا قائمة. المعتبر هو اليوم الذي يحجز فيه زبونكم، وليس يوم الموعد.",
    deletion: "كيف تحذفون حسابكم",
    back: "العودة إلى اشتراككم",
    homeLabel: "روندو، الصفحة الرئيسية",
    footer: ["الخصوصية", "الصفحة الرئيسية"],
    notFoundTitle: "الصفحة غير موجودة · روندو",
    notFound: "هذه الصفحة غير موجودة",
    payments: "إذا سبق لكم أداء اشتراك، نحتفظ فقط بتاريخ كل أداء ومبلغه ومدته وصيغته وطريقته، دون اسمكم.",
    erase: /^خلال ساعة/,
    backups: /^تُحذف النسخ الاحتياطية/,
  },
} as const;

const LOCALES: Locale[] = ["fr", "ar"];

/** Balises `title`, `meta` et `link` d'une page préparée par `next build`, sans l'adresse des images d'aperçu. */
function preparedHeadTags(file: string): string[] {
  const html = readFileSync(path.join(import.meta.dirname, "../../apps/web/.next/server/app", file), "utf8");
  const tags = html.match(/<title>[^<]*<\/title>|<(?:meta|link)\b[^>]*>/g) ?? [];
  return tags.map((tag) => tag.replace(/https?:[^"]*\/opengraph-image[^"]*/, "[image d'aperçu]")).sort();
}

commonTest.describe.configure({ timeout: 120_000 });

/** Lien au pied de la page de présentation, juste après « Confidentialité ». */
const landingTermsLink = (page: Page, locale: Locale) =>
  page.locator(`footer a[href="${TEXT[locale].privacyPath}"] + a[href="${TEXT[locale].path}"]`);

for (const locale of LOCALES) {
  const text = TEXT[locale];

  commonTest.describe(`${locale} : abonnement réglé @pro-codes-paused`, () => {
    commonTest("page publique : langue, textes, vendeur, liens, aucun prix ; axe", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const response = await page.goto(text.path);
      expect(response?.status()).toBe(200);
      expectSecurityHeaders(response!.headers());
      await expect(page).toHaveTitle(text.pageTitle);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "brand");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await expect(page.getByText(text.updatedAt)).toBeVisible();
      await expect(page.getByRole("heading", { level: 2 })).toHaveText([...text.h2]);
      await expect(page.locator('section[aria-labelledby="en-bref"] li')).toHaveText([...text.summary]);
      await expect(page.locator('section[aria-labelledby="formules"] li')).toHaveCount(2);
      await expect(page.locator('section[aria-labelledby="changer"] p').last()).toHaveText(text.booked);

      // Vendeur et contact : réglages fictifs des tests ; l'adresse est du texte, jamais un lien.
      await expect(page.locator('section[aria-labelledby="vendeur"] p')).toHaveText([
        text.seller,
        text.contact,
      ]);
      await expect(page.locator("bdi[dir=ltr]", { hasText: CONTACT })).toHaveCount(1);
      await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);

      // CA2 et CA4 : aucun prix, aucune consigne, aucun bouton ; seul lien du corps : supprimer son compte.
      await expect(page.locator("main")).not.toContainText(
        /\d\s*(DH|MAD|درهم)|Consignes fictives|تعليمات وهمية/,
      );
      await expect(page.locator("main button, main form, main input")).toHaveCount(0);
      const deletion = page.locator("main a");
      await expect(deletion).toHaveText([text.deletion]);
      await expect(deletion).toHaveAttribute("href", text.deletionPath);
      expect((await deletion.boundingBox())!.height).toBeGreaterThanOrEqual(48);

      await expect(page.locator("footer a")).toHaveText([...text.footer]);
      await expect(page.locator("footer a").first()).toHaveAttribute("href", text.privacyPath);
      await expect(page.locator("footer a").last()).toHaveAttribute("href", text.home);
      await expect(page.getByRole("link", { name: text.homeLabel })).toHaveAttribute("href", text.home);
      await expect(page.locator("header a[hreflang]")).toHaveAttribute("href", text.other);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${text.path}$`),
      );
      await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
        "href",
        /\/ar\/conditions$/,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      if (locale === "ar") {
        expect(await misplacedPunctuation(page)).toEqual([]);
        expect(await orphanPunctuation(page)).toEqual([]);
      }
      expect(errors).toEqual([]);
    });

    commonTest("320 px, texte à 200 %, police large ; lien d'évitement au clavier", async ({ page }) => {
      await page.goto(text.path);
      expect(await wideFontProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      // Taille normale : aucun mot de « En bref » n'est coupé, même à 320 px.
      const summaryLine = page.locator('section[aria-labelledby="en-bref"] li span').first();
      await expect(summaryLine).toHaveCSS("hyphens", "manual");
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
      expect(await orphanPunctuation(page)).toEqual([]);
      // Encadré « En bref » : un mot trop large se coupe avec un trait d'union (recette PO).
      await expect(summaryLine).toHaveCSS("hyphens", "auto");
      expect(await blockingAxeViolations(page)).toEqual([]);
      const skipLink = page.locator('a[href="#contenu"]');
      await skipLink.focus();
      await expect(skipLink).toBeInViewport();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#contenu$/);
    });

    commonTest("ouverte depuis « Votre abonnement » : retour fixe, gardé par la langue", async ({ page }) => {
      await page.goto(`${text.path}?depuis=abonnement`);
      await expect(page.getByRole("link", { name: text.back })).toHaveAttribute(
        "href",
        "/pro/reglages/abonnement",
      );
      await expect(page.getByRole("link", { name: text.homeLabel })).toHaveCount(0);
      await expect(page.locator("header a[hreflang]")).toHaveAttribute(
        "href",
        `${text.other}?depuis=abonnement`,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${text.path}$`),
      );
      for (const value of ["reglages", encodeURIComponent("https://exemple.invalid")]) {
        await page.goto(`${text.path}?depuis=${value}`);
        await expect(page.getByRole("link", { name: text.back })).toHaveCount(0);
      }
    });

    commonTest(
      "pied de la page de présentation : le lien, page toujours servie d'avance",
      async ({ page }) => {
        const response = await page.goto(text.home);
        expect(response?.headers()["x-nextjs-cache"]).toBe("HIT");
        expect(new URL(page.url()).pathname).toBe(text.home);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          "href",
          locale === "ar" ? /\/ar$/ : /^https?:\/\/[^/]+\/?$/,
        );
        const link = landingTermsLink(page, locale);
        await expect(link).toHaveText(text.title);
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await link.click();
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
        // La variante n'a pas d'adresse à elle.
        await page.goto(locale === "ar" ? "/ar/conditions/presentation" : "/conditions/presentation");
        expect(new URL(page.url()).pathname).toBe(text.home);
        await page.setViewportSize({ width: 320, height: 640 });
        await enlargeText(page);
        expect(await layoutProblems(page)).toEqual([]);
      },
    );

    // Revue + QA : la variante est une autre page pour Next.js ; elle doit garder l'aperçu du lien (ticket 033, CA6).
    commonTest(
      "page de présentation : l'image d'aperçu du lien partagé est gardée",
      async ({ page, baseURL }) => {
        await page.goto(text.home);
        await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
        const image = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
        // Sans cookie ni redirection, comme le robot d'une messagerie.
        await page.context().clearCookies();
        const response = await page.request.get(new URL(image.pathname + image.search, baseURL).toString(), {
          maxRedirects: 0,
        });
        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toBe("image/png");
        await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
          "content",
          "summary_large_image",
        );
        // Toutes les balises (titre, description, aperçu, texte et dimensions de l'image…) sont celles de la page.
        const prefix = locale === "ar" ? "ar/" : "";
        const original = preparedHeadTags(locale === "ar" ? "ar.html" : "index.html");
        expect(original.filter((tag) => tag.includes("[image d'aperçu]"))).toHaveLength(2);
        expect(preparedHeadTags(`${prefix}conditions/presentation.html`)).toEqual(original);
      },
    );

    commonTest(
      "/suppression-compte : paiements gardés, entre l'effacement et les copies (CA6)",
      async ({ page }) => {
        await page.goto(text.deletionPath);
        const line = page.locator("[data-after-payments]");
        await expect(line).toHaveText(text.payments);
        await expect(line.locator("xpath=preceding-sibling::li[1]")).toHaveText(text.erase);
        await expect(line.locator("xpath=following-sibling::li[1]")).toHaveText(text.backups);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
      },
    );
  });

  commonTest(
    `${locale} : abonnement pas réglé : introuvable, aucun lien, rien de changé (CA3, CA6)`,
    async ({ page }) => {
      for (const path of [text.path, `${text.path}?depuis=abonnement`]) {
        expect((await page.goto(path))?.status()).toBe(404);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.notFound);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page).toHaveTitle(text.notFoundTitle);
        await expect(page.locator("[data-theme]")).toHaveCount(1);
        await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
        await expect(page.getByText(text.title, { exact: true })).toHaveCount(0);
      }
      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      for (const path of [text.home, text.deletionPath, text.privacyPath]) {
        expect((await page.goto(path))?.status()).toBe(200);
        await expect(page.locator('a[href*="conditions"]'), path).toHaveCount(0);
      }
      await page.goto(text.deletionPath);
      await expect(page.locator("[data-after-payments]")).toHaveCount(0);
      await page.goto(locale === "ar" ? "/ar/conditions/presentation" : "/conditions/presentation");
      expect(new URL(page.url()).pathname).toBe(text.home);
    },
  );

  test(
    `${locale} : bas de « Votre abonnement » : le lien, l'aller et le retour, même en panne`,
    allOn(locale === "fr" ? "chromium-phone" : "webkit-phone", "chromium-desktop"),
    async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: "Nadia Tazi" });
      await useLocale(page.context(), baseURL, locale);
      const link = page.locator(`main a[href="${text.path}?depuis=abonnement"]`);
      const openSubscription = async () => {
        await page.goto("/pro/reglages/abonnement");
        await expect(link).toHaveText(text.title);
        // Dernier élément de la page, hors des cartes.
        await expect(page.locator("main > :last-child")).toHaveAttribute("href", /conditions/);
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
      };
      await openSubscription();
      await link.click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await page.getByRole("link", { name: text.back }).click();
      await expect(page).toHaveURL(/\/pro\/reglages\/abonnement$/);
      letTrialExpire(slug);
      await openSubscription();
      makeSubscriptionUnreadable(slug);
      try {
        await openSubscription();
      } finally {
        makeSubscriptionReadable(slug);
      }
      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
    },
  );
}
