import { expect, type Page, test as commonTest } from "@playwright/test";
import { allOn, type Locale, signInReadyProfessional, test, useLocale } from "./helpers/all-on";
import { LOGIN_PATH, readLoginCode, requestCode, uniqueEmail, useOwnClientIp } from "./helpers/pro-login";
import { letTrialExpire, payWithoutVideo, suspendProfessional } from "./helpers/subscription";
import { blockingAxeViolations, enlargeText, layoutProblems } from "./support/page-checks";

// Ticket 059-o : connexion (P1), suppression du compte (P11) et « Confidentialité » quand l'abonnement est ouvert.
// Maquette `p12-votre-abonnement.md`. Cinquième serveur : tout est allumé ; quatrième : abonnement ouvert, compte client
// éteint. Réglages absents : `confidentialite`, `pro-connexion` et `supprimer-son-compte`, sur le premier serveur.

const NBSP = "\u00A0";

/** Textes exacts du PO : avis du 2026-12-28 (parties 3 et 6) et avis des deux formules (partie 7). */
const TEXT = {
  fr: {
    privacyPath: "/confidentialite",
    trial: "30 jours gratuits, sans carte bancaire. Ensuite, Rendo est sur abonnement.",
    intro: `Première visite ou retour${NBSP}: le chemin est le même.`,
    useWhatsApp: "Recevoir plutôt un code sur WhatsApp",
    deleteAction: "Supprimer mon compte",
    subscriptionEnds: (date: string) => `Votre abonnement, valable jusqu'au ${date}, prendra fin.`,
    updatedAt: "Mise à jour le 28 décembre 2026.",
    proTitle: "Si vous êtes professionnel",
    phone:
      "Ce numéro sert à vous connecter et à suivre votre abonnement\u202F; vos clients ne le voient jamais.",
    purposesTitle: "Pourquoi nous les gardons",
    retentionTitle: "Combien de temps",
    data: `Votre abonnement${NBSP}: ses dates, votre formule, vos paiements (date, montant, virement ou espèces). Rendo ne garde pas vos coordonnées bancaires.`,
    admin:
      "Pour suivre votre abonnement, nous utilisons un écran qui montre vos coordonnées, le nombre de vos messages et vos minutes de visio. Il ne montre ni vos clients ni vos rendez-vous.",
    purpose: "Suivre l'abonnement du professionnel et lui écrire à ce sujet.",
    resend:
      "L'adresse e-mail, pour envoyer un code de connexion et, au professionnel, les messages sur son abonnement.",
    retention: `Les paiements d'abonnement${NBSP}: après la suppression du compte, nous gardons seulement leur date, leur montant, leur durée, leur formule et leur moyen, sans votre nom.`,
    clientAccount: /^Le compte d'un client/,
  },
  ar: {
    privacyPath: "/ar/confidentialite",
    trial: "30 يومًا مجانًا، دون بطاقة بنكية. بعد ذلك، يصبح Rendo باشتراك.",
    intro: "زيارة أولى أو عودة: الطريق نفسه.",
    useWhatsApp: "تلقي رمز على واتساب بدلًا من ذلك",
    deleteAction: "حذف حسابي",
    subscriptionEnds: (date: string) => `سينتهي اشتراككم الصالح إلى غاية ${date}.`,
    updatedAt: "آخر تحديث: 28 دجنبر 2026.",
    proTitle: "إذا كنتم مهنيين",
    phone: "يُستعمل هذا الرقم لتسجيل دخولكم ولتتبع اشتراككم، ولا يراه زبائنكم أبدًا.",
    purposesTitle: "لماذا نحتفظ بها",
    retentionTitle: "إلى متى",
    data: "اشتراككم: تواريخه، وصيغته، وأداءاتكم (التاريخ والمبلغ، بتحويل بنكي أو نقدًا). لا يحتفظ Rendo ببياناتكم البنكية.",
    admin:
      "لتتبع اشتراككم، نستعمل شاشة تُظهر معلومات الاتصال بكم وعدد رسائلكم ودقائق الفيديو. ولا تُظهر زبائنكم ولا مواعيدكم.",
    purpose: "تتبع اشتراك المهني ومراسلته بشأنه.",
    resend: "البريد الإلكتروني، لإرسال رمز الدخول، وكذلك الرسائل المتعلقة بالاشتراك إلى المهني.",
    retention:
      "أداءات الاشتراك: بعد حذف الحساب، نحتفظ فقط بتاريخها ومبلغها ومدتها وصيغتها وطريقتها، دون اسمكم.",
    clientAccount: /^حساب الزبون/,
  },
} as const;

const LOCALES: Locale[] = ["fr", "ar"];

/** Mois en usage au Maroc, écrits ici pour ne pas reprendre la fonction testée. */
const MONTHS = {
  fr: "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" "),
  ar: "يناير فبراير مارس أبريل ماي يونيو يوليوز غشت شتنبر أكتوبر نونبر دجنبر".split(" "),
};

/**
 * Échéance d'un compte de `payWithoutVideo` : créé il y a 60 jours, donc un essai fini il y a 30 jours, puis un an
 * (28 février si l'essai finit un 29 février).
 */
function paidUntil(locale: Locale): string {
  const trialEnd = new Date(Date.now() - 30 * 86_400_000);
  const [year, month] = [trialEnd.getUTCFullYear() + 1, trialEnd.getUTCMonth()];
  const day = Math.min(trialEnd.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  return `${locale === "fr" && day === 1 ? "1er" : day} ${MONTHS[locale][month]} ${year}`;
}

/** Aucun prix nulle part (décision 58) : ni montant des réglages des tests, ni devise. Bornes : un identifiant de Next.js n'est pas un prix. */
const PRICE = /(?<![\w-])\d[\d\s.,]*(DH|MAD|درهم)(?![\w-])|dirham/i;

async function expectNoProblem(page: Page) {
  expect(await blockingAxeViolations(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 640 });
  await enlargeText(page);
  expect(await layoutProblems(page)).toEqual([]);
}

test.describe.configure({ timeout: 120_000 });

test.describe("connexion (P1), abonnement ouvert", () => {
  for (const locale of LOCALES) {
    test(
      `${locale} : l'essai est annoncé sous l'introduction, sans prix ni lien, dans les deux formulaires`,
      allOn("chromium-phone", "webkit-desktop"),
      async ({ page, baseURL }) => {
        const text = TEXT[locale];
        await useOwnClientIp(page);
        await useLocale(page.context(), baseURL, locale);
        await page.goto(LOGIN_PATH);
        const notice = page.locator("[data-trial-notice]:visible");
        await expect(notice).toHaveText(text.trial);
        await expect(notice.locator("a, button")).toHaveCount(0);
        await expect(notice.locator("xpath=preceding-sibling::*[1]")).toHaveText(text.intro);
        await expect(page.locator("body")).not.toContainText(PRICE);
        // Toujours un seul champ (CA1).
        await expect(page.locator("main input:not([type=hidden]):visible")).toHaveCount(1);

        // La même phrase avec le numéro WhatsApp.
        await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
        await expect(notice).toHaveText(text.trial);
        await expectNoProblem(page);
      },
    );
  }

  test(
    "première inscription : même parcours, sans étape de plus",
    allOn("chromium-desktop"),
    async ({ page }) => {
      await useOwnClientIp(page);
      await page.goto(LOGIN_PATH);
      const email = uniqueEmail();
      await requestCode(page, email);
      await expect(page.locator("#pro-login-code")).toBeVisible();
      await expect(page.locator("[data-trial-notice]:visible")).toHaveCount(0);
      await page.locator("#pro-login-code").fill(await readLoginCode(email));
      await page.getByRole("button", { name: "Continuer", exact: true }).click();
      await expect(page).toHaveURL(/\/pro\/profil$/);
    },
  );
});

test.describe("suppression du compte (P11), abonnement ouvert", () => {
  const lines = (page: Page) => page.locator("[data-delete-confirm] [data-confirm-line]");
  const subscriptionLine = (page: Page) => page.locator("[data-confirm-line=subscription]");

  for (const locale of LOCALES) {
    test(
      `${locale} : abonnement actif, son échéance est la dernière ligne avant « définitive »`,
      allOn("chromium-phone", "webkit-desktop"),
      async ({ page, baseURL }) => {
        const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: "Nadia Tazi" });
        payWithoutVideo(slug);
        await page.goto("/pro/reglages/compte?supprimer");
        await expect(lines(page).last()).toHaveText(TEXT[locale].subscriptionEnds(paidUntil(locale)));
        await expect(subscriptionLine(page)).toHaveCount(1);
        await expect(page.locator("main")).not.toContainText(PRICE);
        await expectNoProblem(page);
      },
    );
  }

  test(
    "essai, impayé, suspendu à la main sans paiement : aucune ligne ; suspendu avec du temps payé : l'échéance",
    allOn("chromium-desktop"),
    async ({ page, baseURL }) => {
      const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: "Nadia Tazi" });
      const expectNoLine = async () => {
        await page.goto("/pro/reglages/compte?supprimer");
        await expect(lines(page).last()).toHaveAttribute("data-confirm-line", "erase");
        await expect(subscriptionLine(page)).toHaveCount(0);
      };
      await expectNoLine();
      letTrialExpire(slug);
      await expectNoLine();
      suspendProfessional(slug);
      await expectNoLine();
      payWithoutVideo(slug);
      await page.goto("/pro/reglages/compte?supprimer");
      await expect(lines(page).last()).toHaveText(TEXT.fr.subscriptionEnds(paidUntil("fr")));
      await expect(subscriptionLine(page)).toHaveCount(1);
    },
  );
});

/** Lignes de l'abonnement sur « Confidentialité », à leur place ; `hasClientAccount` : ligne du compte du client. */
async function expectSubscriptionPrivacy(page: Page, locale: Locale, hasClientAccount: boolean) {
  const text = TEXT[locale];
  await page.goto(text.privacyPath);
  await expect(page.getByText(text.updatedAt, { exact: true })).toBeVisible();
  const itemsUnder = (heading: string) =>
    page.getByRole("heading", { name: heading, exact: true }).locator("xpath=..").getByRole("listitem");

  await expect(itemsUnder(text.proTitle)).toHaveCount(7);
  // Espaces comparées telles quelles : l'espace fine avant « ; » compte (`toHaveText` les confondrait).
  expect(await itemsUnder(text.proTitle).nth(1).textContent()).toBe(text.phone);
  await expect(itemsUnder(text.proTitle).nth(5)).toHaveText(text.data);
  await expect(itemsUnder(text.proTitle).nth(6)).toHaveText(text.admin);
  await expect(itemsUnder(text.purposesTitle)).toHaveCount(8);
  await expect(itemsUnder(text.purposesTitle).last()).toHaveText(text.purpose);
  await expect(itemsUnder(text.retentionTitle)).toHaveCount(hasClientAccount ? 8 : 7);
  await expect(itemsUnder(text.retentionTitle).nth(2)).toHaveText(text.retention);
  await expect(itemsUnder(text.retentionTitle).filter({ hasText: text.clientAccount })).toHaveCount(
    hasClientAccount ? 1 : 0,
  );
  await expect(page.locator("main dd:visible, main td:visible").getByText(text.resend)).toHaveCount(1);
  await expect(page.locator("main")).not.toContainText(PRICE);
}

test.describe("« Confidentialité », abonnement réglé", () => {
  for (const locale of LOCALES) {
    test(
      `${locale} : lignes de l'abonnement, compte client allumé`,
      allOn("chromium-phone", "webkit-desktop"),
      async ({ page }) => {
        await expectSubscriptionPrivacy(page, locale, true);
        await expectNoProblem(page);
      },
    );

    commonTest(
      `@pro-codes-paused ${locale} : lignes de l'abonnement, compte client éteint`,
      async ({ page }) => {
        await expectSubscriptionPrivacy(page, locale, false);
      },
    );
  }

  // Depuis le ticket 059-p (CA4), son pied porte le lien vers les conditions : `conditions-abonnement.spec.ts`.
  test(
    "page de présentation : rien sur l'abonnement hors de son pied (CA6)",
    allOn("chromium-desktop"),
    async ({ page }) => {
      for (const path of ["/", "/ar"]) {
        await page.goto(path);
        await expect(page.locator("header, main")).toHaveCount(2);
        for (const part of await page.locator("header, main").all()) {
          await expect(part).not.toContainText(/abonnement|اشتراك/i);
        }
        await expect(page.locator("footer").getByText(/abonnement|اشتراك/i)).toHaveCount(1);
      }
    },
  );
});
