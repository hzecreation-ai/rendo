import { randomInt, randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  signInAsClient,
  waitForCodeStep,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import {
  createBookableProfessional,
  createManagedAppointment,
  type ProfessionalTheme,
  readJson,
  runSql,
} from "./helpers/database";
import { readLoginCode, useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, enlargeText, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 027-x : proposition de compte sur C3 (maquette `c3-proposition-compte.md`), numéro prérempli sur C6, liens
// « Mes rendez-vous » de C1 et C4, page `/suppression-compte`, page « Confidentialité » selon les deux interrupteurs.
// Premier serveur : tout reste caché. Deuxième serveur (`@client-account-on`) : compte client visible. Faux WhatsApp.

const TEXT = {
  fr: {
    nameLabel: "Votre nom",
    phoneLabel: "Votre numéro WhatsApp",
    submit: "Réserver",
    pageTitle: (name: string) => `Rendez-vous réservé · ${name}`,
    doneTitle: "Votre rendez-vous est réservé",
    finish: "Terminé",
    offerTitle: "Retrouvez tous vos rendez-vous",
    offerHint: "Facultatif\u00a0: créez votre compte avec un code reçu sur WhatsApp, sans mot de passe.",
    offerButton: "Créer mon compte",
    inAccount: "Ce rendez-vous est aussi dans votre compte.",
    allAppointments: "Voir tous mes rendez-vous",
    otherNumber:
      "Ce rendez-vous n'apparaîtra pas dans votre compte\u00a0: il a été pris avec un autre numéro.",
    footerLink: "Mes rendez-vous",
    privacy: "Confidentialité",
  },
  ar: {
    nameLabel: "اسمكم",
    phoneLabel: "رقم واتساب الخاص بكم",
    submit: "حجز",
    pageTitle: (name: string) => `تم الحجز · ${name}`,
    doneTitle: "تم حجز موعدكم",
    finish: "إنهاء",
    offerTitle: "اطّلعوا على جميع مواعيدكم",
    offerHint: "اختياري: أنشئوا حسابكم برمز يصلكم على واتساب، دون كلمة مرور.",
    offerButton: "إنشاء حسابي",
    inAccount: "هذا الموعد موجود أيضًا في حسابكم.",
    allAppointments: "عرض جميع مواعيدي",
    otherNumber: "لن يظهر هذا الموعد في حسابكم، لأنه حُجز برقم آخر.",
    footerLink: "مواعيدي",
    privacy: "الخصوصية",
  },
} as const;

type Locale = keyof typeof TEXT;
const LOCALES: Locale[] = ["fr", "ar"];

const DAY_MS = 24 * 60 * 60 * 1000;
const PRO_NAME = "Nadia Tazi";
const PREFILL_COOKIE = "rdv_login_prefill";
const AFTER_SUBMIT = { timeout: 15_000 };
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  start: "09:00",
  end: "17:00",
  mode: "VIDEO" as const,
}));

test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

/** Numéro marocain neuf : tel qu'on le lit à l'écran, et au format enregistré. */
function newPhone(): { typed: string; e164: string } {
  const digits = String(randomInt(10_000_000, 99_999_999));
  const typed = `+212 6 ${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  return { typed, e164: typed.replaceAll(" ", "") };
}

function newProfessional(theme: ProfessionalTheme = "CLAY"): string {
  const slug = `e2e-027x-${randomUUID().slice(0, 8)}`;
  createBookableProfessional({ slug, displayName: PRO_NAME, theme, ranges: EVERY_DAY });
  return slug;
}

/** Réserve dans trois jours à midi par C2, puis attend C3. */
async function book(page: Page, slug: string, typedPhone: string, locale: Locale = "fr") {
  const day = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
  await page.goto(`/${slug}/reserver?creneau=${day}T12:00Z`);
  await page.getByLabel(TEXT[locale].nameLabel, { exact: true }).fill("Salma");
  await page.getByLabel(TEXT[locale].phoneLabel, { exact: true }).fill(typedPhone);
  await page.getByRole("button", { name: TEXT[locale].submit, exact: true }).click();
  await expect(page).toHaveURL(`/${slug}/merci`, AFTER_SUBMIT);
  await expect(page.getByRole("heading", { level: 1, name: TEXT[locale].doneTitle })).toBeVisible();
}

const offerOf = (page: Page, locale: Locale = "fr") =>
  page.getByRole("region", { name: TEXT[locale].offerTitle });
const phoneField = (page: Page) => page.locator("#c6-phone");

/** L'encadré est-il affiché au-dessus de « Terminé » ? */
async function isOfferAboveFinish(page: Page, locale: Locale): Promise<boolean> {
  const offer = await offerOf(page, locale).boundingBox();
  const finish = await page.getByRole("link", { name: TEXT[locale].finish, exact: true }).boundingBox();
  expect(offer && finish).toBeTruthy();
  const isAbove = offer!.y + offer!.height <= finish!.y;
  expect(isAbove || finish!.y + finish!.height <= offer!.y, "encadré et bouton superposés").toBe(true);
  return isAbove;
}

/**
 * L'encadré est écrit deux fois dans la page : une seule version doit exister pour le lecteur d'écran et le clavier,
 * et aucun identifiant ne doit être en double.
 */
async function expectSingleOffer(page: Page, locale: Locale) {
  const text = TEXT[locale];
  await expect(page.getByRole("heading", { name: text.offerTitle, exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: text.offerButton, exact: true })).toHaveCount(1);
  const { focusable, duplicateIds } = await page.evaluate((label) => {
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    const buttons = [...document.querySelectorAll("button")].filter(
      (button) => button.textContent?.trim() === label,
    );
    return {
      // Un élément sous `display: none` refuse le focus.
      focusable: buttons.filter((button) => {
        button.focus();
        const hasFocus = document.activeElement === button;
        button.blur();
        return hasFocus;
      }).length,
      duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index),
    };
  }, text.offerButton);
  expect(focusable).toBe(1);
  expect(duplicateIds).toEqual([]);
}

/** C4 : le lien reste visible et cliquable en bas de page, au-dessus de la barre d'actions. */
async function expectLinkClearOfBar(page: Page, locale: Locale) {
  const link = page.getByRole("link", { name: TEXT[locale].allAppointments, exact: true });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const result = await link.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const bar = document.querySelector("[data-hydrated]")!.getBoundingClientRect();
    const isAboveBar = box.bottom <= bar.top + 1;
    element.scrollIntoView({ block: "center" });
    const center = element.getBoundingClientRect();
    const hit = document.elementFromPoint(center.x + center.width / 2, center.y + center.height / 2);
    return { isAboveBar, isReachable: element.contains(hit) };
  });
  expect(result).toEqual({ isAboveBar: true, isReachable: true });
}

test.describe("interrupteur éteint (CA1)", () => {
  test("C3, C1 et C4 sans rien du compte client ; /connexion introuvable", async ({ page }) => {
    const slug = newProfessional();
    await book(page, slug, newPhone().typed);
    await expect(page.getByRole("link", { name: TEXT.fr.finish, exact: true })).toBeVisible();
    // Contenu servi, éléments cachés compris (« mes-rendez-vous » sans « / » : liste des routes que Next y écrit).
    const html = await (await page.request.get(`/${slug}/merci`)).text();
    expect(html).toContain(TEXT.fr.finish);
    expect(html).not.toContain(TEXT.fr.offerTitle);
    expect(html).not.toContain("/mes-rendez-vous");

    const c1 = await (await page.request.get(`/${slug}`)).text();
    expect(c1).toContain("/confidentialite");
    expect(c1).not.toContain("/mes-rendez-vous");

    const token = createManagedAppointment({ slug, startsAt: new Date(Date.now() + 2 * DAY_MS) });
    const c4 = await (await page.request.get(`/rdv/${token}`)).text();
    expect(c4).toContain("Je confirme");
    expect(c4).not.toContain("/mes-rendez-vous");

    expect((await page.goto(CLIENT_LOGIN_PATH))?.status()).toBe(404);
  });

  test("/suppression-compte sans le compte client", async ({ page }) => {
    await page.goto("/suppression-compte");
    await expect(page.locator("#clients")).toBeVisible();
    await expect(page.getByText("Vous avez un compte client", { exact: false })).toHaveCount(0);
  });
});

test.describe("C3 sans session : proposition de compte (CA2, CA10) @client-account-on", () => {
  const CASES = [
    { theme: "CLAY", name: "clay" },
    { theme: "NIGHT_SAFFRON", name: "night-saffron" },
    { theme: "INK", name: "ink" },
  ] as const;

  for (const locale of LOCALES) {
    for (const { theme, name } of CASES) {
      test(`${locale}, ${name} : encadré à contour, « Terminé » seul bouton plein ; 320 px ; 200 % ; axe`, async ({
        page,
        context,
        baseURL,
      }) => {
        await useLocale(context, baseURL, locale);
        await book(page, newProfessional(theme), newPhone().typed, locale);
        expect(await singleThemeOf(page)).toBe(name);
        const offer = offerOf(page, locale);
        await expect(offer).toHaveCount(1);
        await expect(offer.getByRole("heading", { level: 2 })).toHaveText(TEXT[locale].offerTitle);
        await expect(offer.getByText(TEXT[locale].offerHint, { exact: true })).toBeVisible();
        const button = offer.getByRole("button", { name: TEXT[locale].offerButton, exact: true });
        const backgroundOf = (element: Element) => getComputedStyle(element).backgroundColor;
        const finish = page.getByRole("link", { name: TEXT[locale].finish, exact: true });
        expect(await button.evaluate(backgroundOf)).toBe(await offer.evaluate(backgroundOf));
        expect(await finish.evaluate(backgroundOf)).not.toBe(await offer.evaluate(backgroundOf));

        // Place : au-dessus de « Terminé » sur téléphone, en dessous sur ordinateur ; clavier dans le même ordre.
        const isPhone = (page.viewportSize()?.width ?? 0) < 896;
        expect(await isOfferAboveFinish(page, locale)).toBe(isPhone);
        const isButtonFirst = await button.evaluate(
          (element, finishElement) =>
            Boolean(
              element.compareDocumentPosition(finishElement as Node) & Node.DOCUMENT_POSITION_FOLLOWING,
            ),
          await finish.elementHandle(),
        );
        expect(isButtonFirst).toBe(isPhone);
        await expectSingleOffer(page, locale);
        expect(await layoutProblems(page)).toEqual([]);
        await expect(page).toHaveTitle(TEXT[locale].pageTitle(PRO_NAME));
        expect(await blockingAxeViolations(page)).toEqual([]);

        await page.setViewportSize({ width: 320, height: 640 });
        expect(await isOfferAboveFinish(page, locale)).toBe(true);
        await expectSingleOffer(page, locale);
        expect(await layoutProblems(page)).toEqual([]);

        // Police à 200 % : après « Terminé », barre non fixée.
        await enlargeText(page);
        expect(await isOfferAboveFinish(page, locale)).toBe(false);
        await expectSingleOffer(page, locale);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }
});

test.describe("de C3 à C7 (CA3 à CA5) @client-account-on", () => {
  test("numéro prérempli, aucun message avant l'appui, code, C7 avec le rendez-vous, témoin effacé", async ({
    page,
    context,
  }) => {
    const phone = newPhone();
    await book(page, newProfessional(), phone.typed);
    await offerOf(page).getByRole("button", { name: TEXT.fr.offerButton }).click();
    await expect(page).toHaveURL(/\/connexion\?retour=%2Fmes-rendez-vous$/, AFTER_SUBMIT);
    await expect(phoneField(page)).toHaveValue(phone.typed);

    const cookie = (await context.cookies()).find(({ name }) => name === PREFILL_COOKIE);
    expect(cookie).toMatchObject({ path: "/connexion", httpOnly: true, sameSite: "Lax" });
    expect(cookie!.expires * 1000 - Date.now()).toBeLessThanOrEqual(10 * 60 * 1000);
    expect(cookie!.value).toMatch(/^[0-9a-f-]{36}\.\d+\.[\w-]{43}$/);
    expect(whatsAppMessagesTo(phone.e164)).toEqual([]);

    await expect(page).toHaveTitle(/Rendo/);
    expect(await blockingAxeViolations(page)).toEqual([]);

    // Rechargement : le numéro est toujours là, et toujours rien d'envoyé.
    await page.reload();
    await expect(phoneField(page)).toHaveValue(phone.typed);
    expect(whatsAppMessagesTo(phone.e164)).toEqual([]);

    await page.getByRole("button", { name: "Recevoir un code sur WhatsApp", exact: true }).click();
    await waitForCodeStep(page, "Saisissez votre code");
    expect(whatsAppMessagesTo(phone.e164)).toHaveLength(1);
    await page.getByLabel("Code à 6 chiffres").fill(await readWhatsAppCode(phone.e164));
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/, AFTER_SUBMIT);
    await expect(page.getByRole("region", { name: "À venir" }).getByRole("listitem")).toHaveCount(1);
    await expect(page.locator("main")).toContainText(PRO_NAME);
    expect((await context.cookies()).map(({ name }) => name)).not.toContain(PREFILL_COOKIE);
  });

  test("connexion par e-mail depuis C6 prérempli : témoin effacé aussi", async ({ page, context }) => {
    await book(page, newProfessional(), newPhone().typed);
    await offerOf(page).getByRole("button", { name: TEXT.fr.offerButton }).click();
    await page.getByRole("button", { name: "Recevoir plutôt un code par e-mail", exact: true }).click();
    await expect(page.locator("#c6-email")).toBeFocused();
    const email = `client-${randomUUID()}@example.com`;
    await page.locator("#c6-email").fill(email);
    await page.getByRole("button", { name: "Recevoir un code par e-mail", exact: true }).click();
    await waitForCodeStep(page, "Saisissez votre code");
    await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email));
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/, AFTER_SUBMIT);
    expect((await context.cookies()).map(({ name }) => name)).not.toContain(PREFILL_COOKIE);
  });

  test("témoin de réservation disparu entre-temps : C6 sans préremplissage", async ({ page, context }) => {
    await book(page, newProfessional(), newPhone().typed);
    await context.clearCookies({ name: "rdv_booking" });
    await offerOf(page).getByRole("button", { name: TEXT.fr.offerButton }).click();
    await expect(page).toHaveURL(/\/connexion\?retour=/, AFTER_SUBMIT);
    await expect(phoneField(page)).toHaveValue(/^\+212\s?$/);
    expect((await context.cookies()).map(({ name }) => name)).not.toContain(PREFILL_COOKIE);
  });

  test("rendez-vous annulé après « Créer mon compte », ou témoin faux : champ comme d'habitude", async ({
    page,
    context,
    baseURL,
  }) => {
    const slug = newProfessional();
    const phone = newPhone();
    await book(page, slug, phone.typed);
    await offerOf(page).getByRole("button", { name: TEXT.fr.offerButton }).click();
    await expect(phoneField(page)).toHaveValue(phone.typed, AFTER_SUBMIT);
    runSql(
      `UPDATE "Appointment" SET "status" = 'CANCELLED', "cancelledAt" = now(), "cancelledBy" = 'CLIENT' ` +
        `WHERE "professionalId" = (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}');`,
    );
    await page.reload();
    await expect(phoneField(page)).toHaveValue(/^\+212\s?$/);

    const appointmentId = readJson<string>(
      `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" WHERE p."slug" = '${slug}'`,
    );
    await context.addCookies([
      {
        name: PREFILL_COOKIE,
        value: `${appointmentId}.${Date.now() + 60_000}.${"A".repeat(43)}`,
        url: `${baseURL}/connexion`,
      },
    ]);
    expect((await page.goto(CLIENT_LOGIN_PATH))?.status()).toBe(200);
    await expect(phoneField(page)).toHaveValue(/^\+212\s?$/);
  });
});

test.describe("« Créer mon compte » sans JavaScript (CA3) @client-account-on", () => {
  test("le formulaire ouvre C6 prérempli", async ({ browser, baseURL }) => {
    const slug = newProfessional();
    const phone = newPhone();
    const withScripts = await browser.newContext({ baseURL });
    const page = await withScripts.newPage();
    await useOwnClientIp(page);
    await book(page, slug, phone.typed);
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      storageState: await withScripts.storageState(),
    });
    const plain = await context.newPage();
    await plain.goto(`/${slug}/merci`);
    await offerOf(plain).getByRole("button", { name: TEXT.fr.offerButton }).click();
    await expect(plain).toHaveURL(/\/connexion\?retour=%2Fmes-rendez-vous$/, AFTER_SUBMIT);
    await expect(phoneField(plain)).toHaveValue(phone.typed);
    expect(whatsAppMessagesTo(phone.e164)).toEqual([]);
    await context.close();
    await withScripts.close();
  });
});

test.describe("C3, client connecté (CA6) @client-account-on", () => {
  for (const locale of LOCALES) {
    test(`${locale} : même numéro, une ligne et le lien ; autre numéro, une ligne seule`, async ({
      page,
      context,
      baseURL,
    }) => {
      const phone = newPhone();
      await signInAsClient(page, phone.e164);
      await useLocale(context, baseURL, locale);
      const text = TEXT[locale];

      await book(page, newProfessional("INK"), phone.typed, locale);
      await expect(page.getByText(text.inAccount, { exact: true })).toBeVisible();
      await expect(offerOf(page, locale)).toHaveCount(0);
      await expect(page.getByText(text.otherNumber, { exact: true })).toHaveCount(0);
      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      const link = page.getByRole("link", { name: text.allAppointments, exact: true });
      await expect(link).toHaveAttribute("href", "/mes-rendez-vous");

      const other = newPhone();
      await book(page, newProfessional("INK"), other.typed, locale);
      const line = page.getByText(text.otherNumber, { exact: true });
      await expect(line).toBeVisible();
      await expect(line).not.toContainText("+212");
      await expect(offerOf(page, locale)).toHaveCount(0);
      await expect(link).toHaveCount(0);
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }

  test("compte sans numéro prouvé (entré par e-mail) : ni encadré ni ligne", async ({ page }) => {
    const email = `client-${randomUUID()}@example.com`;
    await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email`);
    await page.getByLabel("Votre adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir un code par e-mail", exact: true }).click();
    await waitForCodeStep(page, "Saisissez votre code");
    await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email));
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
    await expect(page).toHaveURL(/\/mes-rendez-vous$/, AFTER_SUBMIT);

    await book(page, newProfessional(), newPhone().typed);
    await expect(offerOf(page)).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.inAccount, { exact: true })).toHaveCount(0);
    await expect(page.getByText(TEXT.fr.otherNumber, { exact: true })).toHaveCount(0);
    await expect(page.locator('main a[href="/mes-rendez-vous"]')).toHaveCount(0);
  });
});

test.describe("liens « Mes rendez-vous » de C1 et C4 (CA7) @client-account-on", () => {
  for (const locale of LOCALES) {
    test(`${locale} : pied de C1, bas de C4, vers C6 sans session`, async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, locale);
      const text = TEXT[locale];
      const slug = newProfessional();
      await page.goto(`/${slug}`);
      const footer = page.locator("footer");
      const footerLink = footer.getByRole("link", { name: text.footerLink, exact: true });
      await expect(footerLink).toHaveAttribute("href", "/mes-rendez-vous");
      await expect(footer.getByRole("link", { name: text.privacy, exact: true })).toBeVisible();
      // À côté de « Confidentialité », sur la même ligne.
      const [mine, privacy] = await Promise.all([
        footerLink.boundingBox(),
        footer.getByRole("link", { name: text.privacy, exact: true }).boundingBox(),
      ]);
      expect(Math.abs(mine!.y - privacy!.y)).toBeLessThan(2);
      expect(await blockingAxeViolations(page)).toEqual([]);

      const token = createManagedAppointment({
        slug,
        startsAt: new Date(Date.now() + 2 * DAY_MS),
        locale,
      });
      await page.goto(`/rdv/${token}`);
      const bottomLink = page.getByRole("link", { name: text.allAppointments, exact: true });
      await expect(bottomLink).toHaveAttribute("href", "/mes-rendez-vous");
      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      expect(await layoutProblems(page)).toEqual([]);
      await bottomLink.click();
      await expect(page).toHaveURL(/\/connexion\?retour=%2Fmes-rendez-vous$/, AFTER_SUBMIT);
    });
  }

  for (const locale of LOCALES) {
    for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
      test(`C4 ${locale}, ${theme} : lien dégagé de la barre à 320 px puis à 200 %, axe`, async ({
        page,
      }) => {
        const token = createManagedAppointment({
          slug: newProfessional(theme),
          startsAt: new Date(Date.now() + 2 * DAY_MS),
          locale,
        });
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(`/rdv/${token}`);
        await expect(page.locator("[data-hydrated]")).toBeAttached();
        await expectLinkClearOfBar(page, locale);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await enlargeText(page);
        await expectLinkClearOfBar(page, locale);
        expect(await layoutProblems(page)).toEqual([]);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  test("C4 ouvert depuis C7 : le lien de retour en haut, pas de second lien en bas", async ({ page }) => {
    const phone = newPhone();
    await book(page, newProfessional(), phone.typed);
    await signInAsClient(page, phone.e164);
    await page.getByRole("region", { name: "À venir" }).getByRole("link").first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Votre rendez-vous" })).toBeVisible();
    await expect(page.locator('a[href="/mes-rendez-vous"]')).toHaveCount(1);
    await expect(page.getByRole("link", { name: TEXT.fr.allAppointments, exact: true })).toHaveCount(0);
  });
});

test.describe("/suppression-compte avec le compte client (CA8) @client-account-on", () => {
  test("fr, ar : libellés exacts des écrans, axe", async ({ page }) => {
    await page.goto("/suppression-compte");
    await expect(
      page.getByText(
        "Vous avez un compte client\u202f? Connectez-vous, ouvrez «\u00a0Mes rendez-vous\u00a0», puis choisissez «\u00a0Supprimer mon compte\u00a0» en bas de la page.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(page.getByText("Votre compte et vos moyens de connexion", { exact: false })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.goto("/ar/suppression-compte");
    await expect(
      page.getByText(
        "لديكم حساب زبون؟ سجّلوا الدخول، وافتحوا «مواعيدي»، ثم اختاروا «حذف حسابي» أسفل الصفحة.",
        { exact: true },
      ),
    ).toBeVisible();
  });
});

// Page « Confidentialité » : une combinaison des deux interrupteurs par serveur des tests (CA8, CA9, CA12). Le
// quatrième serveur a aussi l'abonnement réglé (ticket 059-o) : date et ligne de Resend changent avec lui.
const COMBINATIONS = [
  { tag: "", name: "les deux éteints", hasClient: false, hasCodes: false, hasSubscription: false },
  {
    tag: " @client-account-on",
    name: "compte client seul",
    hasClient: true,
    hasCodes: true,
    hasSubscription: false,
  },
  {
    tag: " @pro-codes-paused",
    name: "codes du professionnel seuls",
    hasClient: false,
    hasCodes: true,
    hasSubscription: true,
  },
  {
    tag: " @pro-whatsapp-on",
    name: "les deux allumés",
    hasClient: true,
    hasCodes: true,
    hasSubscription: false,
  },
] as const;

for (const { tag, name, hasClient, hasCodes, hasSubscription } of COMBINATIONS) {
  test(`« Confidentialité » : ${name}${tag}`, async ({ page }) => {
    await page.goto("/confidentialite");
    const main = page.locator("main");
    /** Ligne affichée une fois (le tableau et les cartes disent la même chose, un seul est montré). */
    const expectShown = async (text: string, isShown: boolean) =>
      expect(main.getByText(text, { exact: true }).filter({ visible: true }), text).toHaveCount(
        isShown ? 1 : 0,
      );

    // Toujours affichés.
    await expectShown(`Mise à jour le ${hasSubscription ? "28" : "25"} décembre 2026.`, true);
    await expectShown(
      "L'image et le son de la visio, seulement pendant qu'elle a lieu, et sa durée. LiveKit garde aussi des données techniques sur la connexion et sa qualité, sans image ni son. Il les garde en principe 60 jours au plus, et s'en sert aussi pour améliorer et protéger son propre service.",
      true,
    );
    await expectShown(
      "Le nom que vous donnez, votre numéro WhatsApp et la langue dans laquelle vous réservez.",
      true,
    );
    await expectShown("Votre langue, vos créneaux, la durée de vos rendez-vous et votre thème.", true);
    await expectShown(
      "Le nom affiché, l'adresse e-mail et le numéro sont nécessaires\u00a0: sans eux, pas de compte professionnel.",
      true,
    );

    await expectShown(
      "Si vous écrivez au numéro WhatsApp de Rendo\u00a0: l'heure de votre message, jamais son texte. Elle est effacée dans les 15 jours.",
      true,
    );

    // Codes WhatsApp : l'un des deux interrupteurs.
    const meta =
      "Le numéro, la langue, le nom du professionnel, le jour, l'heure et le lien du rendez-vous, pour les rappels et les messages d'annulation";
    await expectShown(`${meta}. Meta les garde 30 jours au plus.`, !hasCodes);
    await expectShown(
      `${meta}\u202f; le numéro, la langue et le code, pour les codes de connexion. Meta les garde 30 jours au plus.`,
      hasCodes,
    );
    await expectShown(
      "Les codes de connexion\u00a0: valables 5 minutes, puis effacés dans les 24 heures.",
      !hasCodes,
    );
    await expectShown(
      "Les codes de connexion\u00a0: valables 5 minutes, puis effacés dans les 24 heures. La trace de leur envoi, sans votre numéro\u00a0: effacée dans les 15 jours. Ensuite, nous gardons seulement le compte des codes envoyés et leur date, sans votre numéro.",
      hasCodes,
    );

    // Compte client : son seul interrupteur.
    for (const text of [
      "Votre compte regroupe les rendez-vous pris avec votre numéro chez tous vos professionnels. Chaque professionnel ne voit que les siens.",
      "Le compte d'un client\u00a0: jusqu'à ce qu'il le supprime, depuis «\u00a0Mes rendez-vous\u00a0». Il est alors effacé aussitôt\u202f; les rendez-vous restent chez chaque professionnel.",
      "Si vous avez un compte, vous pouvez le supprimer vous-même dans «\u00a0Mes rendez-vous\u00a0».",
      "Votre réservation, gardée 10 minutes au plus pour remplir votre numéro quand vous créez votre compte.",
    ]) {
      await expectShown(text, hasClient);
    }
    await expectShown(
      "L'adresse e-mail du professionnel, pour lui envoyer un code de connexion.",
      !hasClient && !hasSubscription,
    );
    await expectShown(
      "L'adresse e-mail du professionnel, ou du client qui en a donné une, pour lui envoyer un code de connexion.",
      hasClient && !hasSubscription,
    );
    await expectShown(
      "L'adresse e-mail, pour envoyer un code de connexion et, au professionnel, les messages sur son abonnement.",
      hasSubscription,
    );
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
}
