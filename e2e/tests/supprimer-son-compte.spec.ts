import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  type ProfessionalTheme,
  addAppointments,
  addWeeklyAvailability,
  createProfessionalProfile,
  readJson,
  runSql,
} from "./helpers/database";
import { captureAction } from "./helpers/action-replay";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  readLoginCode,
  requestCode,
  signIn,
  useOwnClientIp,
} from "./helpers/pro-login";
import { payWithoutVideo } from "./helpers/subscription";
import { enlargeText } from "./support/page-checks";

// Ticket 036 : le professionnel supprime son compte depuis P11 (maquette p11-votre-compte.md, parties 8 et 9 ;
// suppression-compte.md). Deux temps sur le même écran ; rendez-vous à venir annulés avec le message d'annulation ;
// page « en cours de suppression » ; connexion refusée pendant l'effacement ; page publique /suppression-compte en
// français et en arabe. Le second temps (effacement par la tâche planifiée) est vérifié par les tests d'intégration.

const ACCOUNT_PATH = "/pro/reglages/compte";
const NBSP = "\u00A0";
const NNBSP = "\u202F";

const TEXT = {
  fr: {
    deleteTitle: "Supprimer votre compte",
    deleteText: "Votre page, votre lien, vos clients et leur historique seront effacés.",
    deleteAction: "Supprimer mon compte",
    question: `Supprimer votre compte${NNBSP}?`,
    upcoming2: "Vos 2 rendez-vous à venir seront annulés.",
    soon: /^L'un d'eux commence dans moins d'une heure, à \d{1,2}\u00A0h\u00A0\d{2}\.$/,
    noUpcoming: "Vous n'avez aucun rendez-vous à venir.",
    message: "Le message WhatsApp d'annulation habituel sera envoyé aux clients concernés.",
    noMessage: "Pensez à prévenir vous-même les clients concernés.",
    erase0: `Dans l'heure, tout sera effacé${NBSP}: votre page, votre lien et vos créneaux.`,
    erase3: `Dans l'heure, tout sera effacé${NBSP}: votre page, votre lien, vos créneaux, vos 3 clients et leur historique.`,
    final: "Cette suppression est définitive.",
    yes: "Oui, supprimer mon compte",
    no: "Non, garder mon compte",
    deletedTitle: "Compte en cours de suppression · Rendo",
    done: "Votre demande est enregistrée.",
    deletedHeading: "Votre compte est en cours de suppression",
    deletedClients:
      "Le message d'annulation sera envoyé dans quelques minutes aux clients qui avaient un rendez-vous à venir.",
    deletedErase: "Tout sera effacé dans l'heure. Merci d'avoir utilisé Rendo.",
    home: "Aller à l'accueil",
    inProgress:
      "Ce compte est en cours de suppression. Il sera effacé dans l'heure. Vous pourrez ensuite créer un nouveau compte.",
    deleteFailed: "Votre compte n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez.",
    save: "Enregistrer",
    sendCode: "Recevoir un code par e-mail",
    validate: "Continuer",
  },
  ar: {
    deleteTitle: "حذف حسابكم",
    deleteText: "ستُحذف صفحتكم ورابطكم وزبائنكم وسجلهم.",
    deleteAction: "حذف حسابي",
    question: "حذف حسابكم؟",
    upcoming2: "سيُلغى موعداكم القادمان.",
    soon: /^أحدهما يبدأ بعد أقل من ساعة، على الساعة \d{2}:\d{2}\.$/,
    noUpcoming: "ليست لديكم أي مواعيد قادمة.",
    message: "ستُرسل رسالة الإلغاء المعتادة على واتساب إلى الزبائن المعنيين.",
    noMessage: "لا تنسوا إخبار الزبائن المعنيين بأنفسكم.",
    erase0: "خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم.",
    erase3: "خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم و3 زبائن وسجلهم.",
    final: "هذا الحذف نهائي.",
    yes: "نعم، حذف حسابي",
    no: "لا، الإبقاء على حسابي",
    deletedTitle: "الحساب قيد الحذف · روندو",
    done: "تم تسجيل طلبكم.",
    deletedHeading: "حسابكم قيد الحذف",
    deletedClients: "ستُرسل رسالة الإلغاء خلال دقائق إلى الزبائن الذين كان لديهم موعد قادم.",
    deletedErase: "سيُحذف كل شيء خلال ساعة. شكرًا لاستعمالكم روندو.",
    home: "الذهاب إلى الصفحة الرئيسية",
    inProgress: "هذا الحساب قيد الحذف. سيُحذف خلال ساعة. يمكنكم بعد ذلك إنشاء حساب جديد.",
    deleteFailed: "تعذّر حذف حسابكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة.",
    save: "حفظ",
    sendCode: "تلقي رمز عبر البريد الإلكتروني",
    validate: "متابعة",
  },
} as const;

type Locale = keyof typeof TEXT;

const THEMES: Array<[ProfessionalTheme, string]> = [
  ["CLAY", "clay"],
  ["NIGHT_SAFFRON", "night-saffron"],
  ["INK", "ink"],
];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

const MINUTE_MS = 60_000;
const inMinutes = (minutes: number) => new Date(Date.now() + minutes * MINUTE_MS);

/** Compte prêt, avec des rendez-vous préparés ; P11 ouvert (`path`) dans cette langue. */
async function openAccount(
  page: Page,
  options: {
    locale?: Locale;
    theme?: ProfessionalTheme;
    baseURL?: string;
    withAppointments?: boolean;
    path?: string;
  } = {},
): Promise<{ email: string; slug: string }> {
  const slug = `e2e-${randomUUID()}`;
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", slug);
  addWeeklyAvailability(email);
  if (options.withAppointments) {
    // Deux à venir (dont un dans 30 minutes), un déjà commencé : trois clients.
    addAppointments(email, [
      { name: "Salma Bennani", startsAt: inMinutes(30), durationMin: 30 },
      { name: "Karim Alaoui", startsAt: inMinutes(60 * 26) },
      { name: "Youssef Idrissi", startsAt: inMinutes(-20 - 60 * 3), durationMin: 30 },
    ]);
  }
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? ACCOUNT_PATH);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  return { email, slug };
}

const zone = (page: Page) => page.locator("[data-delete-account]");
const confirmBox = (page: Page) => page.locator("[data-delete-confirm]");

/** Ouvre l'encadré par le bouton (après le chargement des scripts). */
async function openConfirm(page: Page, locale: Locale = "fr") {
  await expect(zone(page).locator("[data-delete-trigger][data-hydrated]")).toBeVisible();
  await zone(page).getByRole("link", { name: TEXT[locale].deleteAction, exact: true }).click();
  await expect(confirmBox(page)).toBeVisible();
}

function professionalState(slug: string): {
  deletionRequestedAt: string | null;
  active: number;
  cancelled: number;
} {
  return readJson(
    `SELECT json_build_object('deletionRequestedAt', p."deletionRequestedAt", ` +
      `'active', (SELECT count(*) FROM "Appointment" a WHERE a."professionalId" = p."id" AND a."status" <> 'CANCELLED'), ` +
      `'cancelled', (SELECT count(*) FROM "Appointment" a WHERE a."professionalId" = p."id" AND a."status" = 'CANCELLED' AND a."cancelledBy" = 'PROFESSIONAL')) ` +
      `FROM "Professional" p WHERE p."slug" = '${slug}'`,
  );
}

function cancellationMessageCount(slug: string): number {
  return readJson(
    `SELECT count(*)::int FROM "Reminder" r JOIN "Appointment" a ON a."id" = r."appointmentId" ` +
      `JOIN "Professional" p ON p."id" = a."professionalId" ` +
      `WHERE p."slug" = '${slug}' AND r."kind" = 'CANCELLED_BY_PROFESSIONAL' AND r."status" = 'PLANNED'`,
  );
}

async function sessionCookies(context: BrowserContext) {
  return (await context.cookies()).filter((cookie) => cookie.name.endsWith("rendo.session_token"));
}

for (const locale of ["fr", "ar"] as const) {
  test.describe(`suppression du compte en ${locale === "fr" ? "français" : "arabe"}`, () => {
    test(`${locale} : zone en bas de P11, encadré qui dit l'effet, « Non » referme et rend le focus`, async ({
      page,
      baseURL,
    }) => {
      const t = TEXT[locale];
      const { slug } = await openAccount(page, { locale, baseURL, withAppointments: true });
      await expect(
        zone(page).getByRole("heading", { level: 2, name: t.deleteTitle, exact: true }),
      ).toBeVisible();
      await expect(zone(page)).toContainText(t.deleteText);
      // Contour framboise, jamais plein : variante « cancel » (fond de surface, bord et texte framboise).
      const trigger = zone(page).getByRole("link", { name: t.deleteAction, exact: true });
      await expect(trigger).toHaveAttribute("href", `${ACCOUNT_PATH}?supprimer`);

      await openConfirm(page, locale);
      const box = confirmBox(page);
      await expect(box.getByRole("heading", { level: 2, name: t.question, exact: true })).toBeFocused();
      await expect(box.locator("[data-confirm-line]")).toHaveText([
        t.upcoming2,
        t.soon,
        t.noMessage,
        t.erase3,
      ]);
      await expect(box).toContainText(t.final);
      await expect(box.getByRole("button", { name: t.yes, exact: true })).toBeVisible();
      // Rien n'est supprimé tant qu'on n'a pas dit « Oui ».
      expect(professionalState(slug).deletionRequestedAt).toBeNull();

      await box.getByRole("link", { name: t.no, exact: true }).click();
      await expect(confirmBox(page)).toHaveCount(0);
      await expect(zone(page).getByRole("link", { name: t.deleteAction, exact: true })).toBeFocused();
      expect(professionalState(slug).deletionRequestedAt).toBeNull();
    });

    test(`${locale} : « Oui » annule les rendez-vous à venir, ferme la session et ouvre la page d'après`, async ({
      page,
      baseURL,
      context,
    }) => {
      const t = TEXT[locale];
      const { email, slug } = await openAccount(page, { locale, baseURL, withAppointments: true });
      await openConfirm(page, locale);
      await confirmBox(page).getByRole("button", { name: t.yes, exact: true }).click();

      await expect(page).toHaveURL(/\/pro\/compte-supprime$/);
      await expect(page).toHaveTitle(t.deletedTitle);
      await expect(page.locator("[role=status]")).toHaveText(t.done);
      await expect(
        page.getByRole("heading", { level: 1, name: t.deletedHeading, exact: true }),
      ).toBeFocused();
      // WhatsApp pas branché sur ce serveur : pas de phrase sur les clients (S-046).
      await expect(page.locator("[data-clients-notified]")).toHaveCount(0);
      await expect(page.getByText(t.deletedErase)).toBeVisible();
      await expect(page.getByRole("link", { name: t.home, exact: true })).toHaveAttribute(
        "href",
        locale === "fr" ? "/" : "/ar",
      );
      // Identité du produit : aucun thème de professionnel.
      await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "brand");

      // Premier temps : demande posée, deux rendez-vous à venir annulés avec leur message, le commencé intact.
      const state = professionalState(slug);
      expect(state.deletionRequestedAt).not.toBeNull();
      expect(state.cancelled).toBe(2);
      expect(state.active).toBe(1);
      expect(cancellationMessageCount(slug)).toBe(2);
      expect(
        readJson<number>(
          `SELECT count(*)::int FROM "Session" s JOIN "User" u ON u."id" = s."userId" WHERE u."email" = '${email}'`,
        ),
      ).toBe(0);
      expect(await sessionCookies(context)).toEqual([]);

      // L'espace n'est plus accessible, le lien répond « introuvable ».
      await page.goto("/pro");
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
      const linkPage = await page.goto(`/${slug}`);
      expect(linkPage?.status()).toBe(404);

      // Connexion pendant l'effacement : code juste, encadré au-dessus du champ, aucune session (CA3).
      const previousCode = await readLoginCode(email);
      await page.goto(LOGIN_PATH);
      await requestCode(page, email, t.sendCode);
      await page.locator("#pro-login-code").fill(await readLoginCode(email, previousCode));
      await page.getByRole("button", { name: t.validate, exact: true }).click();
      await expect(page.locator("main").getByRole("alert")).toHaveText(t.inProgress);
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
      expect(await sessionCookies(context)).toEqual([]);
    });
  });
}

test.describe("règles de la suppression", () => {
  test("sans rendez-vous ni client : « aucun rendez-vous », pas de ligne de messages", async ({ page }) => {
    await openAccount(page);
    await openConfirm(page);
    await expect(confirmBox(page).locator("[data-confirm-line]")).toHaveText([
      TEXT.fr.noUpcoming,
      TEXT.fr.erase0,
    ]);
  });

  test("abonnement pas réglé, même avec un paiement noté : aucune ligne de plus (059-o, CA4)", async ({
    page,
  }) => {
    const { slug } = await openAccount(page);
    payWithoutVideo(slug);
    await page.reload();
    await openConfirm(page);
    await expect(confirmBox(page).locator("[data-confirm-line]")).toHaveText([
      TEXT.fr.noUpcoming,
      TEXT.fr.erase0,
    ]);
  });

  test("sans JavaScript : ?supprimer ouvre l'encadré, « Oui » supprime, « Non » revient à P11", async ({
    browser,
    baseURL,
  }) => {
    // Session ouverte avec JavaScript, puis reprise dans un contexte sans JavaScript.
    const withJs = await browser.newContext({ baseURL });
    const setupPage = await withJs.newPage();
    await useOwnClientIp(setupPage);
    const { slug } = await openAccount(setupPage, { withAppointments: true });
    const state = await withJs.storageState();
    await withJs.close();

    const noJs = await browser.newContext({ baseURL, javaScriptEnabled: false, storageState: state });
    const page = await noJs.newPage();
    await page.goto(`${ACCOUNT_PATH}?supprimer`);
    const box = confirmBox(page);
    await expect(box).toBeVisible();
    await expect(box.getByRole("link", { name: TEXT.fr.no, exact: true })).toHaveAttribute(
      "href",
      ACCOUNT_PATH,
    );
    await box.getByRole("button", { name: TEXT.fr.yes, exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/compte-supprime$/);
    expect(professionalState(slug).deletionRequestedAt).not.toBeNull();
    await noJs.close();
  });

  test("envoi rejoué sans session : aucune demande enregistrée ; le vrai envoi passe (ticket 029-d)", async ({
    page,
  }) => {
    const { slug } = await openAccount(page, { withAppointments: true });
    await openConfirm(page);
    const action = await captureAction(page, ACCOUNT_PATH, () =>
      page.getByRole("button", { name: TEXT.fr.yes, exact: true }).click(),
    );

    expect(await action.replayAs(null)).toContain("/pro/connexion");
    expect(professionalState(slug)).toEqual({ deletionRequestedAt: null, active: 3, cancelled: 0 });

    await action.replayAs(page.context());
    expect(professionalState(slug)).toMatchObject({ active: 1, cancelled: 2 });
    expect(professionalState(slug).deletionRequestedAt).not.toBeNull();
  });

  test("hors ligne : rien ne part, erreur affichée ; de retour en ligne, un seul effet", async ({
    page,
    context,
  }) => {
    const { slug } = await openAccount(page, { withAppointments: true });
    await openConfirm(page);
    await context.setOffline(true);
    await confirmBox(page).getByRole("button", { name: TEXT.fr.yes, exact: true }).click();
    await expect(confirmBox(page).getByRole("alert")).toHaveText(TEXT.fr.deleteFailed);
    expect(professionalState(slug).deletionRequestedAt).toBeNull();
    await context.setOffline(false);
    await confirmBox(page).getByRole("button", { name: TEXT.fr.yes, exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/compte-supprime$/);
    expect(professionalState(slug).cancelled).toBe(2);
    expect(cancellationMessageCount(slug)).toBe(2);
  });

  test("téléphone : la barre « Enregistrer » disparaît tant que l'encadré est ouvert", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Barre du bas : téléphone seulement.");
    await openAccount(page);
    const save = page.getByRole("button", { name: TEXT.fr.save, exact: true });
    await expect(save).toBeVisible();
    await openConfirm(page);
    await expect(save).toBeHidden();
    await confirmBox(page).getByRole("link", { name: TEXT.fr.no, exact: true }).click();
    await expect(save).toBeVisible();
  });

  test("CA5 : après l'effacement, la même adresse crée un compte neuf, sans donnée ancienne", async ({
    page,
  }) => {
    const { email, slug } = await openAccount(page, { withAppointments: true });
    await openConfirm(page);
    await confirmBox(page).getByRole("button", { name: TEXT.fr.yes, exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/compte-supprime$/);
    // Second temps, comme la tâche planifiée : le compte est effacé (cascade de la base).
    runSql(`DELETE FROM "User" WHERE "email" = '${email}';`);
    expect(readJson<number>(`SELECT count(*)::int FROM "Professional" WHERE "slug" = '${slug}'`)).toBe(0);

    const previousCode = await readLoginCode(email);
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    await page.locator("#pro-login-code").fill(await readLoginCode(email, previousCode));
    await page.getByRole("button", { name: TEXT.fr.validate, exact: true }).click();
    // Compte neuf : il commence par son profil (P2), sans rien de l'ancien.
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("@reminders-on : WhatsApp branché, « message » annoncé, puis phrase sur les clients", async ({
    page,
    baseURL,
  }) => {
    await openAccount(page, { baseURL, withAppointments: true });
    await openConfirm(page);
    await expect(confirmBox(page).locator("[data-confirm-line=message]")).toHaveText(TEXT.fr.message);
    await expect(confirmBox(page).locator("[data-confirm-line=noMessage]")).toHaveCount(0);
    await confirmBox(page).getByRole("button", { name: TEXT.fr.yes, exact: true }).click();
    await expect(page).toHaveURL(/\/pro\/compte-supprime\?messages=1$/);
    await expect(page.locator("[data-clients-notified]")).toHaveText(TEXT.fr.deletedClients);
  });
});

test.describe("accessibilité et petit écran de P11 (suppression)", () => {
  for (const [theme, dataTheme] of THEMES) {
    for (const locale of ["fr", "ar"] as const) {
      test(`${dataTheme}, ${locale} : axe sans violation bloquante, encadré fermé et ouvert`, async ({
        page,
        baseURL,
      }) => {
        await openAccount(page, { theme, locale, baseURL, withAppointments: true });
        await expect(page.locator(`[data-theme="${dataTheme}"]`).first()).toBeVisible();
        expect(await blockingAxeViolations(page)).toEqual([]);
        await openConfirm(page, locale);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 %, encadré sans défilement de côté`, async ({
      page,
      baseURL,
    }) => {
      await openAccount(page, { locale, baseURL, withAppointments: true });
      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      await openConfirm(page, locale);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("page publique « Supprimer votre compte » (CA6)", () => {
  const PUBLIC = {
    fr: {
      path: "/suppression-compte",
      other: "/ar/suppression-compte",
      title: "Supprimer votre compte · Rendo",
      h1: "Supprimer votre compte Rendo",
      h2: [
        "Depuis Rendo",
        "Ce qui se passe ensuite",
        `Vous n'avez plus accès à votre compte${NNBSP}?`,
        `Vous êtes client d'un professionnel${NNBSP}?`,
      ],
      steps: [
        "Connectez-vous à Rendo.",
        `Ouvrez «${NBSP}Réglages${NBSP}», puis «${NBSP}Votre compte${NBSP}».`,
        `Choisissez «${NBSP}Supprimer mon compte${NBSP}», puis confirmez.`,
      ],
      login: "Se connecter",
      backups: "Les copies de secours de notre hébergeur sont effacées au bout de 7 jours.",
      contact:
        "Écrivez-nous à contact@example.invalid depuis l'adresse e-mail de votre compte. Nous le supprimerons dans les 10 jours.",
      message: "Un message WhatsApp d'annulation est envoyé aux clients concernés.",
    },
    ar: {
      path: "/ar/suppression-compte",
      other: "/suppression-compte",
      title: "حذف حسابكم · روندو",
      h1: "حذف حسابكم على روندو",
      h2: [
        "من داخل روندو",
        "ماذا يحدث بعد ذلك",
        "لم يعد بإمكانكم الدخول إلى حسابكم؟",
        "أنتم زبائن لدى مهني؟",
      ],
      steps: [
        "سجّلوا الدخول إلى روندو.",
        "افتحوا «الإعدادات»، ثم «حسابكم».",
        "اختاروا «حذف حسابي»، ثم أكّدوا.",
      ],
      login: "تسجيل الدخول",
      backups: "تُحذف النسخ الاحتياطية لدى مستضيفنا بعد 7 أيام.",
      contact: "راسلونا على contact@example.invalid من البريد الإلكتروني لحسابكم. سنحذفه خلال 10 أيام.",
      message: "تُرسل رسالة إلغاء على واتساب إلى الزبائن المعنيين.",
    },
  } as const;

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : sans session, identité du produit, quatre blocs, étapes et contact ; axe ; 320 px à 200 %`, async ({
      page,
    }) => {
      const p = PUBLIC[locale];
      const response = await page.goto(p.path);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(p.title);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "brand");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText([...p.h2]);
      await expect(page.locator("main ol li")).toHaveText([...p.steps]);
      const login = page.getByRole("link", { name: p.login, exact: true });
      await expect(login).toHaveAttribute(
        "href",
        `/langue?vers=${locale}&retour=${encodeURIComponent(LOGIN_PATH)}`,
      );
      await expect(page.getByText(p.backups)).toBeVisible();
      await expect(page.locator("main")).toContainText(p.contact);
      await expect(page.getByRole("link", { name: "contact@example.invalid" })).toHaveAttribute(
        "href",
        "mailto:contact@example.invalid",
      );
      // WhatsApp pas branché sur ce serveur : la page ne promet pas de message (S-046).
      await expect(page.locator("main")).not.toContainText(p.message);
      // Lien de langue vers l'autre adresse.
      await expect(page.locator(`header a[hreflang="${locale === "fr" ? "ar" : "fr"}"]`)).toHaveAttribute(
        "href",
        p.other,
      );
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test("@reminders-on : WhatsApp branché, la ligne du message d'annulation apparaît", async ({ page }) => {
    await page.goto(PUBLIC.fr.path);
    await expect(page.locator("[data-after-message]")).toHaveText(PUBLIC.fr.message);
  });

  test("« Se connecter » mène à P1 dans la langue de la page", async ({ page }) => {
    await page.goto(PUBLIC.ar.path);
    await page.getByRole("link", { name: PUBLIC.ar.login, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });
});
