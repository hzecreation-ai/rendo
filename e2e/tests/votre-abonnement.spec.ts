import { randomUUID } from "node:crypto";
import { expect, type Page, test as firstServerTest } from "@playwright/test";
import {
  allOn,
  appointmentRow,
  book,
  dayIn,
  type Locale,
  newClientPhone,
  openAgendaDay,
  openOtherPerson,
  signInReadyProfessional,
  startingWith,
  test,
  textOf,
} from "./helpers/all-on";
import { type ProfessionalTheme, readJson, runSql } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import {
  addPayment,
  letTrialExpire,
  makeSubscriptionReadable,
  makeSubscriptionUnreadable,
  markInstructionsSent,
  payWithoutVideo,
  reactivateProfessional,
  setAccountAge,
  suspendProfessional,
} from "./helpers/subscription";
import { blockingAxeViolations, enlargeText, layoutProblems, singleThemeOf } from "./support/page-checks";
import { misplacedPunctuation } from "./support/text-direction";

// Ticket 059-j : « Votre abonnement » (P12), sa ligne des Réglages, le bandeau de l'agenda et « Votre lien » quand les
// réservations sont fermées. Cinquième serveur : l'abonnement y est ouvert ; premier serveur : il ne l'est pas.

const PATH = "/pro/reglages/abonnement";
const CONTACT = "contact@example.invalid";
const NAME = "Nadia Tazi";
const TERMS = {
  fr: { path: "/conditions?depuis=abonnement", label: "Conditions de l'abonnement" },
  ar: { path: "/ar/conditions?depuis=abonnement", label: "شروط الاشتراك" },
};
const DATA_THEME = { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" } as const;

/** Textes exacts des avis du PO du 2026-12-28 (administration, parties 2 et 3 ; deux formules, partie 3). */
const TEXT = {
  fr: {
    pageTitle: "Votre abonnement · Rendo",
    title: "Votre abonnement",
    trial: "Essai gratuit",
    active: "Actif",
    grace: "Paiement attendu",
    suspended: "Réservations arrêtées",
    trialUntil: (d: string) => `Votre essai gratuit dure jusqu'au ${d}.`,
    planTrial: "La visio est comprise pendant l'essai.",
    trialNext: "Pour continuer ensuite, il faudra régler votre abonnement.",
    activeUntil: /^Votre abonnement est valable jusqu'au \d{1,2}(er)? \S+ \d{4}\.$/,
    planBasic: "Formule\u00A0: sans visio. Vos clients réservent seulement sur place.",
    addVideo: `Pour ajouter la visio, écrivez-nous à ${CONTACT}.`,
    activeNext: "Il ne se renouvelle pas tout seul.",
    trialEnded: (d: string) => `Votre essai gratuit a pris fin le ${d}.`,
    graceNext: (d: string) =>
      `Vos clients peuvent encore réserver jusqu'au ${d}. Sans paiement d'ici là, les nouvelles réservations s'arrêteront.`,
    stopped: "Vos clients ne peuvent plus prendre de nouveau rendez-vous.",
    kept: "Vos rendez-vous déjà pris et leurs rappels sont maintenus. Vous gardez votre agenda et vos clients.",
    reopen: "Les réservations reprendront dès que nous aurons noté votre paiement.",
    manual: `Pour en parler avec nous, écrivez à ${CONTACT}.`,
    howToPay: "Comment payer",
    payText: "L'abonnement se règle par virement ou en espèces, en dehors de l'appli.",
    plans: "Il existe deux formules\u00A0: sans visio et avec visio. Dites-nous votre choix en payant.",
    before: (email: string) =>
      `Vous recevrez les consignes par e-mail, à ${email}, 7 jours avant cette date.`,
    sent: (email: string) => `Les consignes sont dans l'e-mail envoyé à ${email}.`,
    contact: `Une question\u202F? Écrivez-nous à ${CONTACT}.`,
    loadFailed: "Votre abonnement n'a pas pu s'afficher. Réessayez dans un instant.",
    bannerGrace: (d: string) => `Paiement attendu\u00A0: vos clients peuvent réserver jusqu'au ${d}.`,
    bannerLink: "Voir votre abonnement",
    linkClosed: "Vos clients ne peuvent pas réserver avec ce lien pour le moment.",
  },
  ar: {
    pageTitle: "اشتراككم · روندو",
    title: "اشتراككم",
    trial: "تجربة مجانية",
    active: "مفعّل",
    grace: "في انتظار الأداء",
    suspended: "الحجوزات متوقفة",
    trialUntil: (d: string) => `تستمر تجربتكم المجانية إلى غاية ${d}.`,
    planTrial: "الفيديو مشمول خلال التجربة.",
    trialNext: "للاستمرار بعد ذلك، يجب أداء اشتراككم.",
    activeUntil: /^اشتراككم صالح إلى غاية \d{1,2} \S+ \d{4}\.$/,
    planBasic: "الصيغة: بدون فيديو. يحجز زبائنكم مواعيد حضورية فقط.",
    addVideo: `لإضافة الفيديو، راسلونا على ${CONTACT}.`,
    activeNext: "لا يتجدد تلقائيًا.",
    trialEnded: (d: string) => `انتهت تجربتكم المجانية في ${d}.`,
    graceNext: (d: string) =>
      `يمكن لزبائنكم الحجز إلى غاية ${d}. إذا لم نتوصل بالأداء قبل ذلك، ستتوقف الحجوزات الجديدة.`,
    stopped: "لم يعد بإمكان زبائنكم حجز مواعيد جديدة.",
    kept: "المواعيد المحجوزة سابقًا وتذكيراتها مستمرة. وتحتفظون بجدول مواعيدكم وزبائنكم.",
    reopen: "ستُستأنف الحجوزات بمجرد تسجيل أدائكم.",
    manual: `للتواصل معنا بهذا الشأن، راسلونا على ${CONTACT}.`,
    howToPay: "كيفية الأداء",
    payText: "يُؤدى الاشتراك بتحويل بنكي أو نقدًا، خارج التطبيق.",
    plans: "هناك صيغتان: بدون فيديو ومع الفيديو. أخبرونا باختياركم عند الأداء.",
    before: (email: string) =>
      `ستتوصلون بالتعليمات عبر البريد الإلكتروني، على ${email}، قبل 7 أيام من هذا التاريخ.`,
    sent: (email: string) => `التعليمات موجودة في الرسالة المرسلة إلى ${email}.`,
    contact: `لديكم سؤال؟ راسلونا على ${CONTACT}.`,
    loadFailed: "تعذّر عرض اشتراككم. أعيدوا المحاولة بعد قليل.",
    bannerGrace: (d: string) => `في انتظار الأداء: يمكن لزبائنكم الحجز إلى غاية ${d}.`,
    bannerLink: "عرض اشتراككم",
    linkClosed: "لا يمكن لزبائنكم الحجز بهذا الرابط حاليًا.",
  },
} as const;

/** « 4 février 2027 » ; `offset` jours après ce jour. */
function written(isoDay: string, locale: Locale, offset = 0): string {
  const date = new Date(Date.parse(isoDay) + offset * 86_400_000);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-MA-u-nu-latn" : "fr", { ...options, timeZone: "UTC" });
  const day = date.getUTCDate();
  return `${day === 1 && locale === "fr" ? "1er" : day} ${format({ month: "long" }).format(date)} ${date.getUTCFullYear()}`;
}

test.describe.configure({ timeout: 120_000 });
for (const each of [test, firstServerTest]) {
  each.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });
}

const banner = (page: Page) => page.locator("[data-subscription-banner]");
const settingsRow = (page: Page) => page.locator(`main a[href="${PATH}"]`);

/** La page, et rien d'autre : étiquette, phrases dans l'ordre, aucun lien ni bouton dans les cartes (CA1, CA2). */
async function expectPage(
  page: Page,
  locale: Locale,
  status: "trial" | "active" | "grace" | "suspended",
  situation: (string | RegExp)[],
  howToPay: string[] | null,
  /** Réglages de l'abonnement complets : lien « Conditions de l'abonnement » sous les cartes (ticket 059-p). */
  hasTermsLink = true,
) {
  const text = TEXT[locale];
  await expect(page).toHaveTitle(text.pageTitle);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
  await expect(page.locator("[data-subscription-status]")).toHaveText(text[status]);
  await expect(page.locator("main p")).toHaveText([...situation, ...(howToPay ?? [])]);
  await expect(page.locator("main h2")).toHaveText(howToPay ? [text.howToPay] : []);
  // Seuls liens possibles : le retour aux Réglages, sur ordinateur, et les conditions de l'abonnement.
  const { path: termsPath, label: termsLabel } = TERMS[locale];
  await expect(
    page.locator(`main a:not([href="/pro/reglages"], [href="${termsPath}"]), main button, main form`),
  ).toHaveCount(0);
  await expect(page.locator(`main a[href="${termsPath}"]`)).toHaveText(hasTermsLink ? [termsLabel] : []);
}

/** Agenda en Jour, Semaine et Mois : le même bandeau, sans rien cacher (CA4). */
async function expectBannerInEveryView(page: Page, locale: Locale, expected: string | null) {
  for (const view of ["day", "week", "month"]) {
    await page.goto(`/pro?view=${view}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (expected === null) {
      await expect(banner(page), view).toHaveCount(0);
      continue;
    }
    await expect(banner(page).locator("p"), view).toHaveText(expected);
    const link = banner(page).getByRole("link", { name: TEXT[locale].bannerLink, exact: true });
    await expect(link).toHaveAttribute("href", PATH);
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    // Ni alerte, ni bouton pour le fermer ; sélecteur et « Aujourd'hui » restent là.
    await expect(banner(page).locator("button")).toHaveCount(0);
    await expect(page.locator("main [role=alert]")).toHaveCount(0);
    await expect(
      page.getByText(textOf(locale)("proAgenda", "goToToday"), { exact: true }).first(),
    ).toBeVisible();
    expect(await layoutProblems(page), view).toEqual([]);
  }
}

for (const { theme, locale, project } of [
  { theme: "CLAY", locale: "fr", project: "chromium-phone" },
  { theme: "NIGHT_SAFFRON", locale: "ar", project: "chromium-phone" },
  { theme: "INK", locale: "ar", project: "webkit-phone" },
  { theme: "CLAY", locale: "ar", project: "chromium-desktop" },
  { theme: "NIGHT_SAFFRON", locale: "fr", project: "webkit-desktop" },
  { theme: "INK", locale: "fr", project: "chromium-desktop" },
] as const satisfies readonly { theme: ProfessionalTheme; locale: Locale; project: string }[]) {
  test(
    `les états, ${DATA_THEME[theme]}, ${locale} : page, ligne des Réglages et bandeau, d'un bord de date à l'autre (CA1 à CA4, CA10)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const t = textOf(locale);
      const { slug, email } = await signInReadyProfessional(page, { baseURL, locale, name: NAME, theme });
      const pay = [text.payText, text.plans];
      const check = async (label: string) => {
        expect(await singleThemeOf(page), label).toBe(DATA_THEME[theme]);
        expect(await blockingAxeViolations(page), label).toEqual([]);
        expect(await layoutProblems(page), label).toEqual([]);
        expect(await misplacedPunctuation(page), label).toEqual([]);
      };

      // Échéance − 8 jours : essai, consignes annoncées, pas de bandeau. On arrive par les Réglages.
      let dueOn = setAccountAge(slug, 22);
      await page.goto("/pro/reglages");
      await expect(settingsRow(page)).toContainText(text.title);
      await expect(settingsRow(page)).toContainText(text.trial);
      await settingsRow(page).click();
      await expect(page).toHaveURL(PATH);
      const trial = (due: string) => [text.trialUntil(written(due, locale)), text.planTrial, text.trialNext];
      await expectPage(page, locale, "trial", trial(dueOn), [...pay, text.before(email), text.contact]);
      await check("essai");
      await expectBannerInEveryView(page, locale, null);

      // Échéance − 7 : bandeau ; consignes pas parties, le contact seul ; puis parties.
      dueOn = setAccountAge(slug, 23);
      await page.goto(PATH);
      await expectPage(page, locale, "trial", trial(dueOn), [...pay, text.contact]);
      markInstructionsSent(slug, dueOn);
      await page.reload();
      await expectPage(page, locale, "trial", trial(dueOn), [...pay, text.sent(email), text.contact]);
      await expectBannerInEveryView(page, locale, text.trialUntil(written(dueOn, locale)));
      expect(await blockingAxeViolations(page)).toEqual([]);

      // Dernier jour de l'essai, puis premier et dernier jours de la grâce.
      dueOn = setAccountAge(slug, 30);
      await page.goto("/pro");
      await expect(banner(page).locator("p")).toHaveText(text.trialUntil(written(dueOn, locale)));
      for (const days of [31, 37]) {
        dueOn = setAccountAge(slug, days);
        await page.goto(PATH);
        const graceEnd = written(dueOn, locale, 7);
        const lines = [text.trialEnded(written(dueOn, locale)), text.graceNext(graceEnd)];
        await expectPage(page, locale, "grace", lines, [...pay, text.contact]);
        await page.goto("/pro");
        await expect(banner(page).locator("p")).toHaveText(text.bannerGrace(graceEnd));
      }
      await check("bandeau de la grâce");
      await page.goto(PATH);
      await check("grâce");

      // Le lendemain : arrêté.
      setAccountAge(slug, 38);
      await page.goto(PATH);
      await expectPage(
        page,
        locale,
        "suspended",
        [text.stopped, text.kept, text.reopen],
        [...pay, text.contact],
      );
      await check("suspendu, impayé");
      await expectBannerInEveryView(page, locale, text.stopped);

      // Un an payé, sans visio : actif, sans bandeau.
      payWithoutVideo(slug);
      await page.goto(PATH);
      await expectPage(
        page,
        locale,
        "active",
        [text.activeUntil, text.planBasic, text.addVideo, text.activeNext],
        [...pay, text.before(email), text.contact],
      );
      await check("actif");
      await expectBannerInEveryView(page, locale, null);

      // Suspendu à la main, pourtant payé : ni date, ni « Comment payer ».
      suspendProfessional(slug);
      await page.reload();
      await page.goto(PATH);
      await expectPage(page, locale, "suspended", [text.stopped, text.kept, text.manual], null);
      await check("suspendu à la main");
      await page.goto("/pro/reglages");
      await expect(settingsRow(page)).toContainText(text.suspended);
      await expectBannerInEveryView(page, locale, text.stopped);
      // Le lien du bandeau ouvre la page.
      await banner(page).getByRole("link").click();
      await expect(page).toHaveURL(PATH);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t("proSubscription", "title"));
    },
  );
}

test(
  "payé pendant l'essai : la formule vient des jours restants d'essai, puis du paiement (CA10)",
  allOn("chromium-phone"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    const trialEnd = setAccountAge(slug, 10);
    addPayment(slug, { plan: "WITHOUT_VIDEO", months: 1, daysAgo: 2 });
    await page.goto(PATH);
    await expect(page.locator("[data-subscription-status]")).toHaveText("Actif");
    await expect(page.locator("main p").nth(1)).toHaveText(
      `Formule\u00A0: avec visio jusqu'au ${written(trialEnd, "fr")}, puis sans visio.`,
    );
    addPayment(slug, { plan: "WITH_VIDEO", months: 1, daysAgo: 1 });
    // Essai fini : le mois sans visio court, le mois avec visio suit.
    setAccountAge(slug, 40);
    await page.reload();
    await expect(page.locator("main p").nth(1)).toHaveText(
      /^Formule\u00A0: sans visio jusqu'au \d{1,2}(er)? \S+ \d{4}, puis avec visio\.$/,
    );
    await expect(page.locator("main")).not.toContainText("Pour ajouter la visio");
  },
);

/** `count` mois après `isoDay`, le même jour du mois ou le dernier (besoin 10.3, règle 3). */
function monthsAfter(isoDay: string, count: number): string {
  const [year, month, day] = isoDay.split("-").map(Number) as [number, number, number];
  const lastDay = new Date(Date.UTC(year, month - 1 + count + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + count, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

/** Phrases de la formule, de la grâce après un paiement et des consignes parties, absentes de `TEXT`. */
const PLAN_TEXT = {
  fr: {
    activeUntil: (d: string) => `Votre abonnement est valable jusqu'au ${d}.`,
    video: "Formule\u00A0: avec visio.",
    basicThenVideo: (d: string) => `Formule\u00A0: sans visio jusqu'au ${d}, puis avec visio.`,
    ended: (d: string) => `Votre abonnement a pris fin le ${d}.`,
  },
  ar: {
    activeUntil: (d: string) => `اشتراككم صالح إلى غاية ${d}.`,
    video: "الصيغة: مع الفيديو.",
    basicThenVideo: (d: string) => `الصيغة: بدون فيديو إلى غاية ${d}، ثم مع الفيديو.`,
    ended: (d: string) => `انتهى اشتراككم في ${d}.`,
  },
} as const;

for (const { theme, locale, project } of [
  { theme: "INK", locale: "fr", project: "chromium-phone" },
  { theme: "CLAY", locale: "ar", project: "chromium-phone" },
  { theme: "CLAY", locale: "fr", project: "chromium-desktop" },
  { theme: "NIGHT_SAFFRON", locale: "ar", project: "webkit-desktop" },
] as const satisfies readonly { theme: ProfessionalTheme; locale: Locale; project: string }[]) {
  test(
    `${DATA_THEME[theme]}, ${locale} : avec visio, sans visio puis avec, grâce après un abonnement, consignes parties en grâce et suspendu (CA1, CA3, CA10)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const plan = PLAN_TEXT[locale];
      const { slug, email } = await signInReadyProfessional(page, { baseURL, locale, name: NAME, theme });
      const pay = [text.payText, text.plans];
      const sent = [...pay, text.sent(email), text.contact];
      const clearPayments = () =>
        runSql(
          `DELETE FROM "SubscriptionEntry" WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
        );
      const look = async (
        name: string,
        status: "active" | "grace" | "suspended",
        situation: string[],
        howToPay: string[],
      ) => {
        await page.goto(PATH);
        await expectPage(page, locale, status, situation, howToPay);
        expect(await layoutProblems(page), name).toEqual([]);
        expect(await misplacedPunctuation(page), name).toEqual([]);
        expect(await blockingAxeViolations(page), name).toEqual([]);
        // Captures sur demande, dossier hors du dépôt.
        if (process.env.CAPTURES_DIR) {
          await page.screenshot({
            path: `${process.env.CAPTURES_DIR}/${name}-${DATA_THEME[theme]}-${locale}-${project}.png`,
            fullPage: true,
          });
        }
      };

      // Essai fini il y a 10 jours ; un mois avec visio payé pendant l'essai.
      const trialEnd = setAccountAge(slug, 40);
      let paidUntil = monthsAfter(trialEnd, 1);
      addPayment(slug, { plan: "WITH_VIDEO", months: 1, daysAgo: 30 });
      const active = (due: string, line: string) => [
        plan.activeUntil(written(due, locale)),
        line,
        text.activeNext,
      ];
      await look("50-actif-avec-visio", "active", active(paidUntil, plan.video), [
        ...pay,
        text.before(email),
        text.contact,
      ]);

      // Un mois sans visio en cours, puis un an avec visio déjà payé.
      clearPayments();
      addPayment(slug, { plan: "WITHOUT_VIDEO", months: 1, daysAgo: 30 });
      addPayment(slug, { plan: "WITH_VIDEO", months: 12, daysAgo: 1 });
      await look(
        "51-actif-sans-visio-puis-avec",
        "active",
        active(monthsAfter(trialEnd, 13), plan.basicThenVideo(written(paidUntil, locale))),
        [...pay, text.before(email), text.contact],
      );

      // Grâce après un mois payé, avec puis sans visio, consignes parties pour cette échéance.
      paidUntil = monthsAfter(setAccountAge(slug, 65), 1);
      markInstructionsSent(slug, paidUntil);
      for (const [name, chosen, line] of [
        ["52-grace-apres-avec-visio", "WITH_VIDEO", plan.video],
        ["53-grace-apres-sans-visio", "WITHOUT_VIDEO", text.planBasic],
      ] as const) {
        clearPayments();
        addPayment(slug, { plan: chosen, months: 1, daysAgo: 40 });
        await look(
          name,
          "grace",
          [plan.ended(written(paidUntil, locale)), line, text.graceNext(written(paidUntil, locale, 7))],
          sent,
        );
      }

      // Suspendu après l'essai, consignes parties.
      clearPayments();
      markInstructionsSent(slug, setAccountAge(slug, 45));
      await look("54-suspendu-consignes-parties", "suspended", [text.stopped, text.kept, text.reopen], sent);
    },
  );
}

/** Ce que le serveur ne doit jamais envoyer (CA2) : réglages fictifs du serveur, montants, motif, champs internes. */
const FORBIDDEN =
  /Consignes fictives|تعليمات وهمية|(?<![\w-])MAD(?![\w-])|dirham|درهم|SUBSCRIPTION_|PRICE|amountCentimes|priceCentimes|SubscriptionEntry|submissionKey|adminNote/i;

/** Un montant en toutes lettres. Bornes : un identifiant aléatoire de Next.js (« 34dHk3AM… ») n'est pas un prix. */
const WRITTEN_PRICE = /(?<![\w-])\d[\d\s.,]*(DH|MAD|€)(?![\w-])/i;

test(
  "ni prix, ni consignes, ni motif dans les réponses du serveur, page, agenda et Réglages (CA2)",
  allOn("chromium-desktop"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    const reason = `Motif${randomUUID()}`;
    for (const prepare of [
      () => setAccountAge(slug, 25),
      () => setAccountAge(slug, 33),
      () => payWithoutVideo(slug),
      () => suspendProfessional(slug, reason),
    ]) {
      prepare();
      for (const path of [PATH, "/pro", "/pro/reglages", "/pro/lien"]) {
        for (const headers of [{}, { RSC: "1" }] as Record<string, string>[]) {
          const response = await page.request.get(path, { headers });
          expect(response.status(), path).toBe(200);
          const body = await response.text();
          expect(body.match(FORBIDDEN)?.[0], path).toBeUndefined();
          expect(body, path).not.toContain(reason);
          expect(body.match(WRITTEN_PRICE)?.[0], path).toBeUndefined();
          if (path === PATH) expect(body).not.toMatch(/lien de paiement/i);
        }
      }
    }
    // Les scripts de la page ne portent pas non plus les noms des réglages.
    await page.goto(PATH);
    const scripts = await page
      .locator("script[src]")
      .evaluateAll((all) => all.map((script) => (script as HTMLScriptElement).src));
    expect(scripts.length).toBeGreaterThan(0);
    for (const src of scripts) {
      const body = await (await page.request.get(src)).text();
      expect(
        body.match(/SUBSCRIPTION_|priceCentimes|amountCentimes|Consignes fictives/)?.[0],
        src,
      ).toBeUndefined();
    }
  },
);

test(
  "la page ne montre que le compte de la session, et demande d'être connecté",
  allOn("chromium-phone"),
  async ({ page, browser, baseURL, isMobile }) => {
    const first = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    suspendProfessional(first.slug);
    const other = await openOtherPerson(browser, { baseURL, isMobile, locale: "fr" });
    await other.page.goto(PATH);
    await expect(other.page).toHaveURL(/\/pro\/connexion/);
    await signInReadyProfessional(other.page, { baseURL, locale: "fr", name: "Karim Alaoui" });
    await other.page.goto(PATH);
    await expect(other.page.locator("[data-subscription-status]")).toHaveText("Essai gratuit");
    await other.context.close();
  },
);

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-desktop"],
] as const) {
  test(
    `${locale} : « Votre lien » dit quand les clients ne peuvent plus réserver (CA5)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      const closed = page.locator("main").getByText(text.linkClosed, { exact: true });
      const copy = page.getByRole("button", { name: t("proLink", "copy"), exact: true });
      const expectNotice = async (isShown: boolean) => {
        await page.goto("/pro/lien");
        await expect(copy).toBeVisible();
        await expect(closed).toHaveCount(isShown ? 1 : 0);
      };
      await expectNotice(false);
      letTrialExpire(slug);
      await expectNotice(true);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
      // Payé sans visio, avec des plages sur place : le lien sert encore ; en visio seulement, plus du tout.
      payWithoutVideo(slug);
      await expectNotice(false);
      runSql(
        `DELETE FROM "WeeklyAvailability" WHERE "mode" = 'IN_PERSON' AND "professionalId" = ` +
          `(SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
      );
      await expectNotice(true);
      addPayment(slug, { plan: "WITH_VIDEO", months: 12, daysAgo: 0 });
      suspendProfessional(slug);
      await expectNotice(true);
      reactivateProfessional(slug);
    },
  );
}

/** Retire des plages de ce professionnel : toutes, ou celles d'un mode. */
function removeSlots(slug: string, mode?: "VIDEO" | "IN_PERSON") {
  runSql(
    `DELETE FROM "WeeklyAvailability" WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}')` +
      `${mode ? ` AND "mode" = '${mode}'` : ""};`,
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-desktop"],
] as const) {
  test(
    `${locale} : « Votre lien », un seul avertissement : arrêt d'abord, puis aucune plage, quelle que soit la formule (CA5)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      const closed = page.locator("main").getByText(TEXT[locale].linkClosed, { exact: true });
      const noSlots = page.locator("main").getByText(t("proLink", "noSlots"), { exact: true });
      const addSlots = page.getByRole("link", { name: t("proLink", "addSlots"), exact: true });
      const expectOnly = async (label: string, expected: "bookingsClosed" | "noSlots") => {
        await page.goto("/pro/lien");
        await expect(page.getByRole("button", { name: t("proLink", "copy"), exact: true })).toBeVisible();
        await expect(closed, label).toHaveCount(expected === "bookingsClosed" ? 1 : 0);
        await expect(noSlots, label).toHaveCount(expected === "noSlots" ? 1 : 0);
        await expect(addSlots, label).toHaveCount(expected === "noSlots" ? 1 : 0);
      };

      // Impayé puis suspendu à la main : le même avertissement, avec ou sans plage.
      letTrialExpire(slug);
      await expectOnly("impayé, avec plages", "bookingsClosed");
      removeSlots(slug);
      await expectOnly("impayé, sans plage", "bookingsClosed");
      setAccountAge(slug, 5);
      suspendProfessional(slug);
      await expectOnly("suspendu à la main, sans plage", "bookingsClosed");
      reactivateProfessional(slug);

      // Réservations ouvertes, aucune plage : les indiquer, en essai, en grâce, sans visio et avec visio.
      await expectOnly("essai", "noSlots");
      setAccountAge(slug, 33);
      await expectOnly("grâce", "noSlots");
      payWithoutVideo(slug);
      await expectOnly("sans visio", "noSlots");
      expect(await blockingAxeViolations(page)).toEqual([]);
      runSql(
        `UPDATE "SubscriptionEntry" SET "plan" = 'WITH_VIDEO' WHERE "professionalId" = ` +
          `(SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
      );
      await expectOnly("avec visio", "noSlots");
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-phone"],
  ["fr", "chromium-desktop"],
] as const) {
  test(
    `${locale}, ${project} : agenda vide : l'invitation à envoyer le lien disparaît seulement quand il ne sert à personne`,
    allOn(project),
    async ({ page, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      const hint = page.getByText(t("proAgenda", "linkHint"), { exact: true });
      const link = page.getByRole("link", { name: t("proAgenda", "openLink"), exact: true });
      const filled = page.locator("main a.bg-primary, main button.bg-primary");
      const expectInvitation = async (label: string, isInvited: boolean) => {
        for (const view of ["day", "week", "month"]) {
          await page.goto(`/pro?view=${view}`);
          await expect(
            page.getByRole("heading", { level: 3, name: t("proAgenda", "empty"), exact: true }),
          ).toBeVisible();
          await expect(hint, `${label}, ${view}`).toHaveCount(isInvited ? 1 : 0);
          await expect(link).toHaveCount(1);
          await expect(filled, `${label}, ${view}`).toHaveCount(isInvited ? 1 : 0);
        }
      };

      await expectInvitation("essai", true);
      setAccountAge(slug, 25);
      await expectInvitation("échéance proche", true);
      setAccountAge(slug, 33);
      await expectInvitation("grâce", true);
      setAccountAge(slug, 40);
      await expectInvitation("impayé", false);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
      if (isMobile) {
        // Un seul espace entre le bandeau et le sélecteur : pas de ligne vide pour le bouton du lien.
        const box = (await banner(page).boundingBox())!;
        const selector = (await page
          .getByRole("link", { name: t("proAgenda", "view.day"), exact: true })
          .boundingBox())!;
        expect(selector.y - (box.y + box.height)).toBeLessThan(20);
      }
      setAccountAge(slug, 5);
      suspendProfessional(slug);
      await expectInvitation("suspendu à la main", false);

      // Sans plage, la carte « Vous n'avez pas encore de créneaux » ne change pas, même suspendu.
      removeSlots(slug);
      await page.goto("/pro");
      await expect(page.getByText(t("proAgenda", "noSlots.text"), { exact: true })).toBeVisible();
      await expect(filled).toHaveText(t("proAgenda", "noSlots.action"));
      await expect(link).toHaveCount(1);
      reactivateProfessional(slug);
    },
  );
}

test(
  "agenda vide, sans visio et des plages en visio seulement : pas d'invitation non plus",
  allOn("chromium-phone"),
  async ({ page, baseURL }) => {
    const { slug } = await signInReadyProfessional(page, { baseURL, locale: "fr", name: NAME });
    const hint = page.getByText(textOf("fr")("proAgenda", "linkHint"), { exact: true });
    payWithoutVideo(slug);
    await page.goto("/pro");
    await expect(hint).toBeVisible();
    removeSlots(slug, "IN_PERSON");
    await page.reload();
    await expect(page.getByRole("heading", { level: 3 })).toBeVisible();
    await expect(hint).toHaveCount(0);
  },
);

for (const locale of ["fr", "ar"] as const) {
  firstServerTest(
    `${locale} : abonnement pas ouvert : rien nulle part ; suspendu à la main : page et bandeau, sans date (CA6)`,
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      letTrialExpire(slug);
      expect((await page.goto(PATH))?.status()).toBe(404);
      await expect(page).not.toHaveTitle(text.pageTitle);
      await expect(page.getByText(text.title, { exact: true })).toHaveCount(0);
      await page.goto("/pro/reglages");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(settingsRow(page)).toHaveCount(0);
      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(banner(page)).toHaveCount(0);
      await page.goto("/pro/lien");
      await expect(page.getByText(text.linkClosed)).toHaveCount(0);

      suspendProfessional(slug);
      expect((await page.goto(PATH))?.status()).toBe(200);
      await expectPage(page, locale, "suspended", [text.stopped, text.kept, text.manual], null, false);
      await expect(page.locator("main")).not.toContainText(/20\d\d/);
      await page.goto("/pro/reglages");
      await expect(settingsRow(page)).toContainText(text.suspended);
      await page.goto("/pro");
      await expect(banner(page).locator("p")).toHaveText(text.stopped);
      await page.goto("/pro/lien");
      await expect(page.getByText(text.linkClosed, { exact: true })).toBeVisible();

      reactivateProfessional(slug);
      expect((await page.goto(PATH))?.status()).toBe(404);
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-desktop"],
  ["ar", "chromium-phone"],
] as const) {
  test(
    `${locale} : compte suspendu : agenda, clients, visio, annulation, réglages et suppression du compte fonctionnent (CA7)`,
    allOn(project),
    async ({ page: pro, browser, baseURL, isMobile }) => {
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(pro, { baseURL, locale, name: NAME });
      const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
      const day = dayIn(3);
      const id = await book(other.page, {
        slug,
        day,
        time: "09:00",
        name: "Salma Bennani",
        phone: newClientPhone(),
        locale,
      });
      suspendProfessional(slug);

      // Agenda, puis visio (ouverte avant l'heure) : le professionnel entre dans la salle.
      const start = new Date(Math.floor(Date.now() / 60_000) * 60_000 + 5 * 60_000);
      runSql(
        `UPDATE "Appointment" SET "startsAt" = '${start.toISOString()}', ` +
          `"endsAt" = '${new Date(start.getTime() + 3_600_000).toISOString()}' WHERE "id" = '${id}';`,
      );
      await openAgendaDay(pro, start.toISOString().slice(0, 10));
      await expect(banner(pro)).toBeVisible();
      await appointmentRow(pro, id).click();
      await pro.getByRole("link", { name: t("proAppointment", "joinVideo"), exact: true }).click();
      await pro.getByRole("button", { name: t("video", "prejoin.enter"), exact: true }).click();
      await expect(pro.getByRole("group", { name: t("video", "room.controls") })).toBeVisible({
        timeout: 20_000,
      });

      // Annulation d'un rendez-vous à venir.
      runSql(
        `UPDATE "Appointment" SET "startsAt" = '${day}T09:00:00Z', "endsAt" = '${day}T10:00:00Z' WHERE "id" = '${id}';`,
      );
      await openAgendaDay(pro, day);
      await appointmentRow(pro, id).click();
      const cancel = pro.getByRole("link", { name: t("proAppointment", "cancel"), exact: true });
      await expect(cancel).toHaveAttribute("data-hydrated", "");
      await cancel.click();
      await pro.getByRole("button", { name: t("proAppointment", "cancelConfirm.yes"), exact: true }).click();
      await expect
        .poll(() => readJson<string>(`SELECT "status" FROM "Appointment" WHERE "id" = '${id}'`))
        .toBe("CANCELLED");

      // Clients et leur fiche.
      await pro.goto("/pro/clients");
      await pro.locator("#p7-list [data-list-row]").click();
      await expect(pro.getByRole("heading", { level: 1 })).toContainText("Salma Bennani");

      // Réglages : le compte se corrige, puis se supprime.
      await pro.goto("/pro/reglages");
      await pro.getByRole("link", { name: startingWith(t("proSettings", "account.label")) }).click();
      await expect(pro).toHaveURL("/pro/reglages/compte");
      const zone = pro.locator("[data-delete-account]");
      await pro.waitForLoadState("networkidle");
      await pro.getByLabel(t("proProfile", "nameLabel"), { exact: true }).fill("Nadia Tazzi");
      await pro.getByRole("button", { name: t("proAccount", "save"), exact: true }).click();
      await expect(pro.locator("main [role=status]")).toHaveText(t("proAccount", "saved"));
      await pro.goto("/pro/reglages/compte");
      await expect(zone.locator("[data-delete-trigger][data-hydrated]")).toBeVisible();
      await zone.getByRole("link", { name: t("proAccount", "delete.action"), exact: true }).click();
      await pro
        .locator("[data-delete-confirm]")
        .getByRole("button", { name: t("proAccount", "deleteConfirm.yes"), exact: true })
        .click();
      await expect(pro).toHaveURL(/\/pro\/compte-supprime/);
      await other.context.close();
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "webkit-desktop"],
] as const) {
  test(
    `${locale} : abonnement illisible : la page le dit et se recharge, le reste s'affiche sans lui (CA8)`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const t = textOf(locale);
      const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      setAccountAge(slug, 25);
      makeSubscriptionUnreadable(slug);
      await page.goto(PATH);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await expect(page.locator("main").getByRole("alert")).toHaveText(text.loadFailed);
      await expect(page.locator("[data-subscription-status]")).toHaveCount(0);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
      await page.waitForLoadState("networkidle");
      await page.context().setOffline(true);
      await expect(page.locator("main").getByText(t("common", "offline"), { exact: true })).toBeVisible();
      await page.context().setOffline(false);

      await page.goto("/pro");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t("proAgenda", "title"));
      await expect(page.getByText(t("proAgenda", "loadFailed"))).toHaveCount(0);
      await expect(banner(page)).toHaveCount(0);
      await page.goto("/pro/lien");
      await expect(page.getByRole("button", { name: t("proLink", "copy"), exact: true })).toBeVisible();
      await page.goto("/pro/reglages");
      await expect(settingsRow(page)).toHaveAccessibleName(text.title);

      // Rétabli : « Réessayer » suffit.
      await page.goto(PATH);
      makeSubscriptionReadable(slug);
      await page.getByRole("button", { name: t("common", "retry"), exact: true }).click();
      await expect(page.locator("[data-subscription-status]")).toHaveText(text.trial);
    },
  );
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-phone"],
  ["fr", "webkit-desktop"],
] as const) {
  test(
    `${locale}, ${project} : adresse e-mail très longue, 320 px, 200 % et clavier : rien n'est coupé`,
    allOn(project),
    async ({ page, baseURL }) => {
      const text = TEXT[locale];
      const { slug, email } = await signInReadyProfessional(page, { baseURL, locale, name: NAME });
      const longEmail = `${randomUUID().replaceAll("-", "")}.cabinet-de-traduction@sous-domaine-tres-long.example.com`;
      runSql(`UPDATE "User" SET "email" = '${longEmail}' WHERE "email" = '${email}';`);
      setAccountAge(slug, 5);
      await page.goto(PATH);
      await expect(page.locator("main p", { hasText: longEmail })).toHaveText(text.before(longEmail));
      await expect(page.locator("main bdi").first()).toHaveAttribute("dir", "ltr");
      expect(await layoutProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      expect(await layoutProblems(page)).toEqual([]);
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
      expect(await misplacedPunctuation(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);

      // Bandeau à 200 %, puis au clavier seul jusqu'à la page.
      setAccountAge(slug, 33);
      for (const view of ["day", "week", "month"]) {
        await page.goto(`/pro?view=${view}`);
        await enlargeText(page);
        await expect(banner(page)).toBeVisible();
        expect(await layoutProblems(page), view).toEqual([]);
      }
      await page.goto("/pro/lien");
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/pro");
      const link = banner(page).getByRole("link");
      await link.focus();
      await expect(link).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(PATH);
    },
  );
}
