import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  readWhatsAppCode,
  waitForCodeStep,
  waitForHydratedField,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { fillCodesCap } from "./helpers/codes-cap";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import {
  LOGIN_PATH,
  readLastEmail,
  readLoginCode,
  signIn,
  uniqueEmail,
  useOwnClientIp,
} from "./helpers/pro-login";

// BUG-058 : tant que la mise en route n'est pas finie (aucun créneau enregistré), le retour du navigateur depuis
// « Vos créneaux » (P3) rouvre « Votre profil » (P2) rempli et modifiable, comme le lien « Retour » de P3.

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

const TEXTS = {
  fr: {
    name: "Votre nom",
    profession: /^Votre métier/,
    phone: "Votre numéro WhatsApp",
    continue: "Continuer",
    codeTitle: "Confirmez votre numéro",
    code: "Code à 6 chiffres",
  },
  ar: {
    name: "اسمكم",
    profession: /^مهنتكم/,
    phone: "رقمكم على واتساب",
    continue: "متابعة",
    codeTitle: "أكّدوا رقمكم",
    code: "الرمز المكوّن من 6 أرقام",
  },
} as const;
type Locale = keyof typeof TEXTS;

const SAVE_FAILED = "Votre profil n'a pas pu être enregistré. Réessayez dans un instant.";
const P2 = /\/pro\/profil$/;
const P3 = /\/pro\/creneaux$/;

/** Numéro au format international → forme tapée « 0612345678 ». */
const typed = (e164: string) => `0${e164.slice(4)}`;
/** Chiffres montrés dans le champ du numéro (« 6 12 34 56 78 », sans le « +212 » écrit à côté). */
const digits = async (field: Locator) => (await field.inputValue()).replace(/\s/g, "");

const nameField = (page: Page, locale: Locale = "fr") => page.getByLabel(TEXTS[locale].name, { exact: true });
const professionField = (page: Page, locale: Locale = "fr") => page.getByLabel(TEXTS[locale].profession);
const phoneField = (page: Page, locale: Locale = "fr") => page.getByLabel(TEXTS[locale].phone);

/** Remplit P2 une fois la page prise en main ; `phone` absent : le champ du numéro n'est pas touché. */
async function fillProfile(
  page: Page,
  values: { name: string; profession: string; phone?: string },
  locale: Locale = "fr",
) {
  await waitForHydratedField(nameField(page, locale));
  await nameField(page, locale).fill(values.name);
  await professionField(page, locale).fill(values.profession);
  if (values.phone) await phoneField(page, locale).fill(typed(values.phone));
}

const pressContinue = (page: Page, locale: Locale = "fr") =>
  page.getByRole("button", { name: TEXTS[locale].continue, exact: true }).click();

/** Second temps : code reçu sur WhatsApp, puis « Continuer ». */
async function proveNumber(page: Page, phone: string) {
  await waitForCodeStep(page, TEXTS.fr.codeTitle);
  await page.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(phone));
  await pressContinue(page);
}

/** Nom mal tapé, puis corrigé, uniques : le lien attendu pour chacun est connu d'avance (ticket 060). */
function uniqueNames() {
  const word = randomUUID()
    .slice(0, 8)
    .replace(/\d/g, (digit) => "ghijklmnop"[Number(digit)]!);
  return {
    typo: `Nadia Tasi ${word}`,
    typoSlug: `nadia-tasi-${word}`,
    corrected: `Nadia Tazi ${word}`,
    correctedSlug: `nadia-tazi-${word}`,
  };
}

/** L'adresse corrigée ouvre la page publique du professionnel ; l'ancienne répond « introuvable ». */
async function expectOnlyCorrectedLinkOpens(page: Page, names: ReturnType<typeof uniqueNames>) {
  const old = await page.request.get(`/${names.typoSlug}`);
  expect(old.status()).toBe(404);
  await page.goto(`/${names.correctedSlug}`);
  await expect(page.getByText(names.corrected).first()).toBeVisible();
}

interface Stored {
  name: string;
  profession: string;
  slug: string;
  declared: string | null;
  proven: string | null;
}

function stored(email: string): Stored {
  return readJson(
    `SELECT json_build_object('name', p."displayName", 'profession', p."profession", 'slug', p."slug", ` +
      `'declared', p."declaredPhoneE164", 'proven', u."phoneNumber") ` +
      `FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
  );
}

for (const locale of ["fr", "ar"] as const) {
  test(`${locale} : première saisie, retour depuis P3 : P2 rempli, la correction est enregistrée, le lien suit le nom, puis P3`, async ({
    page,
    baseURL,
  }) => {
    const email = await signIn(page);
    if (locale === "ar") {
      await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
      await page.reload();
    }
    const phone = uniqueMobile();
    const names = uniqueNames();
    await fillProfile(page, { name: names.typo, profession: "Coach", phone }, locale);
    await pressContinue(page, locale);
    await expect(page).toHaveURL(P3);
    expect(stored(email).slug).toBe(names.typoSlug);

    await page.goBack();
    await expect(page).toHaveURL(P2);
    await expect(nameField(page, locale)).toHaveValue(names.typo);
    await expect(professionField(page, locale)).toHaveValue("Coach");
    expect(await digits(phoneField(page, locale))).toBe(phone.slice(4));
    // Toujours l'étape 1 de la mise en route.
    await expect(page.locator("header ol li")).toHaveCount(2);

    const corrected = uniqueMobile();
    await fillProfile(page, { name: names.corrected, profession: "Pianiste", phone: corrected }, locale);
    await pressContinue(page, locale);
    await expect(page).toHaveURL(P3);
    // Rien n'a encore montré le lien : il suit le nom (ticket 060, décision 63).
    expect(stored(email)).toEqual({
      name: names.corrected,
      profession: "Pianiste",
      slug: names.correctedSlug,
      declared: corrected,
      proven: null,
    });
    await expectOnlyCorrectedLinkOpens(page, names);
  });
}

test("numéro pris par un autre compte à la correction : refusé sous le champ, rien n'est changé", async ({
  page,
}) => {
  const email = await signIn(page);
  const phone = uniqueMobile();
  await fillProfile(page, { name: "Nadia Tazi", profession: "Coach", phone });
  await pressContinue(page);
  await expect(page).toHaveURL(P3);
  const taken = uniqueMobile();
  runSql(
    `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "createdAt", "updatedAt") ` +
      `VALUES (gen_random_uuid(), '', '${uniqueEmail()}', true, '${taken}', true, now(), now());`,
  );

  await page.goBack();
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  await fillProfile(page, { name: "Nadia Alami", profession: "Coach", phone: taken });
  await pressContinue(page);
  await expect(page.getByText("Ce numéro est déjà utilisé par un autre compte.")).toBeVisible();
  await expect(nameField(page)).toHaveValue("Nadia Alami");
  expect(stored(email)).toMatchObject({ name: "Nadia Tazi", declared: phone });
});

test("créneaux enregistrés : P2 renvoie à l'agenda, par son adresse comme par deux retours", async ({
  page,
}) => {
  const email = await signIn(page);
  await fillProfile(page, { name: "Nadia Tazi", profession: "Coach", phone: uniqueMobile() });
  await pressContinue(page);
  await expect(page).toHaveURL(P3);
  const saturday = page.getByRole("checkbox", { name: /Le samedi matin/ });
  await waitForHydratedField(saturday);
  await saturday.check();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page).toHaveURL(/\/pro$/);

  await page.goBack();
  await expect(page).toHaveURL(P3);
  await expect(page.getByLabel("Début, samedi, plage 1", { exact: true })).toHaveValue("09:00");
  await page.goBack();
  await expect(page).toHaveURL(/\/pro$/);
  await page.goto("/pro/profil");
  await expect(page).toHaveURL(/\/pro$/);
  expect(stored(email).name).toBe("Nadia Tazi");
});

test("page restée ouverte, mise en route finie ailleurs : l'envoi est refusé avec un message, saisie gardée", async ({
  page,
}) => {
  const email = await signIn(page);
  const phone = uniqueMobile();
  await waitForHydratedField(nameField(page));
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, phone);
  addWeeklyAvailability(email);

  await fillProfile(page, { name: "Nadia Tazi", profession: "Pianiste", phone: uniqueMobile() });
  await pressContinue(page);
  await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  await expect(professionField(page)).toHaveValue("Pianiste");
  expect(stored(email)).toMatchObject({ name: "Professionnel e2e", profession: "Coach", declared: phone });

  // Rien de différent de ce qui est enregistré : rien à perdre, l'agenda.
  await fillProfile(page, { name: "Professionnel e2e", profession: "Coach", phone });
  await pressContinue(page);
  await expect(page).toHaveURL(/\/pro$/);
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("retour depuis P3 : P2 rempli, la correction est enregistrée, le lien suit le nom", async ({
    page,
  }) => {
    const email = await signIn(page);
    const names = uniqueNames();
    await nameField(page).fill(names.typo);
    await phoneField(page).fill(typed(uniqueMobile()));
    await pressContinue(page);
    await expect(page).toHaveURL(P3);
    await page.goBack();
    await expect(page).toHaveURL(P2);
    await expect(nameField(page)).toHaveValue(names.typo);
    await nameField(page).fill(names.corrected);
    await pressContinue(page);
    await expect(page).toHaveURL(P3);
    expect(stored(email)).toMatchObject({ name: names.corrected, slug: names.correctedSlug });
    await expectOnlyCorrectedLinkOpens(page, names);
  });
});

test.describe("preuve du numéro allumée @pro-whatsapp-on", () => {
  test("numéro prouvé, retour depuis P3 : P2 rempli, numéro en lecture seule, aucun nouveau code", async ({
    page,
  }) => {
    const email = await signIn(page);
    const names = uniqueNames();
    const phone = uniqueMobile();
    await fillProfile(page, { name: names.typo, profession: "Coach", phone });
    await pressContinue(page);
    await proveNumber(page, phone);
    await expect(page).toHaveURL(P3);

    await page.goBack();
    await expect(page).toHaveURL(P2);
    await expect(nameField(page)).toHaveValue(names.typo);
    await expect(phoneField(page)).toHaveCount(0);
    await expect(page.getByText("Vérifié", { exact: true })).toBeVisible();
    await fillProfile(page, { name: names.corrected, profession: "Pianiste" });
    await pressContinue(page);
    await expect(page).toHaveURL(P3);
    expect(stored(email)).toMatchObject({
      name: names.corrected,
      slug: names.correctedSlug,
      profession: "Pianiste",
      declared: null,
      proven: phone,
    });
    expect(whatsAppMessagesTo(phone)).toHaveLength(1);
  });

  test("code pas encore saisi, page rouverte : P2 rempli, autre numéro, même parcours de preuve", async ({
    page,
  }) => {
    const email = await signIn(page);
    const names = uniqueNames();
    await fillProfile(page, { name: names.typo, profession: "Coach", phone: uniqueMobile() });
    await pressContinue(page);
    await waitForCodeStep(page, TEXTS.fr.codeTitle);
    await page.goto("/pro/profil");
    await expect(nameField(page)).toHaveValue(names.typo);
    const phone = uniqueMobile();
    await fillProfile(page, { name: names.corrected, profession: "Coach", phone });
    await pressContinue(page);
    await proveNumber(page, phone);
    await expect(page).toHaveURL(P3);
    expect(stored(email)).toMatchObject({ name: names.corrected, slug: names.correctedSlug, proven: phone });
  });

  test("compte ouvert par WhatsApp, adresse prouvée : retour, P2 rempli, aucun nouveau code", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
    await page.getByLabel(TEXTS.fr.phone).fill(typed(phone));
    await page.getByRole("button", { name: "Recevoir un code sur WhatsApp", exact: true }).click();
    await waitForCodeStep(page, "Saisissez votre code");
    await page.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(phone));
    await pressContinue(page);
    await expect(page).toHaveURL(P2);
    const email = uniqueEmail();
    await fillProfile(page, { name: "Nadia Tasi", profession: "Coach" });
    await page.getByLabel("Votre adresse e-mail").fill(email);
    await pressContinue(page);
    await waitForCodeStep(page, "Confirmez votre adresse e-mail");
    await page.getByLabel(TEXTS.fr.code).fill(await readLoginCode(email));
    await pressContinue(page);
    await expect(page).toHaveURL(P3);
    const lastEmail = readLastEmail(email);

    await page.goBack();
    await expect(page).toHaveURL(P2);
    await expect(nameField(page)).toHaveValue("Nadia Tasi");
    await expect(page.getByLabel("Votre adresse e-mail")).toHaveCount(0);
    await fillProfile(page, { name: "Nadia Tazi", profession: "Coach" });
    await pressContinue(page);
    await expect(page).toHaveURL(P3);
    expect(stored(email)).toMatchObject({ name: "Nadia Tazi", proven: phone });
    expect(readLastEmail(email)).toEqual(lastEmail);
    expect(whatsAppMessagesTo(phone)).toHaveLength(1);
  });

  for (const hasSlots of [true, false]) {
    test(`numéro à prouver une fois (?retour=), ${hasSlots ? "avec" : "sans"} créneaux : le retour rouvre la page demandée`, async ({
      page,
    }) => {
      const email = await signIn(page);
      const phone = uniqueMobile();
      createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, phone);
      if (hasSlots) addWeeklyAvailability(email);
      await page.goto("/pro/clients");
      await expect(page).toHaveURL(/\/pro\/profil\?retour=%2Fpro%2Fclients$/);
      await fillProfile(page, { name: "Nadia Tazi", profession: "Pianiste" });
      await pressContinue(page);
      await proveNumber(page, phone);
      await expect(page).toHaveURL(/\/pro\/clients$/);

      await page.goBack();
      await expect(page).toHaveURL(/\/pro\/clients$/);
      await expect(page.getByRole("heading", { level: 1, name: "Vos clients" })).toBeVisible();
      await expect(nameField(page)).toHaveCount(0);
      expect(stored(email)).toMatchObject({ name: "Nadia Tazi", profession: "Pianiste", proven: phone });
    });
  }

  test("numéro déclaré pendant la suspension, preuve demandée avant tout créneau : P3 n'est pas sautée", async ({
    page,
  }) => {
    const email = await signIn(page);
    const phone = uniqueMobile();
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, phone);
    await page.goto("/pro/profil");
    await waitForHydratedField(nameField(page));
    await pressContinue(page);
    await proveNumber(page, phone);
    await expect(page).toHaveURL(P3);
  });

  test("page restée ouverte, autre numéro prouvé ailleurs : message, puis numéro prouvé en lecture seule", async ({
    page,
  }) => {
    const email = await signIn(page);
    await waitForHydratedField(nameField(page));
    const proven = uniqueMobile();
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, null);
    runSql(
      `UPDATE "User" SET "phoneNumber" = '${proven}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
    );
    const other = uniqueMobile();
    await fillProfile(page, { name: "Nadia Tazi", profession: "Pianiste", phone: other });
    await pressContinue(page);
    await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
    await expect(nameField(page)).toHaveValue("Nadia Tazi");
    await expect(phoneField(page)).toHaveCount(0);
    await expect(page.getByText("Vérifié", { exact: true })).toBeVisible();
    expect(stored(email)).toMatchObject({ name: "Professionnel e2e", proven });
    expect(whatsAppMessagesTo(other)).toEqual([]);

    await pressContinue(page);
    await expect(page).toHaveURL(P3);
    expect(stored(email)).toMatchObject({ name: "Nadia Tazi", profession: "Pianiste", proven });
  });
});

test("codes suspendus : retour depuis P3, P2 rempli, la correction est enregistrée, puis P3 @pro-codes-paused", async ({
  page,
}) => {
  fillCodesCap();
  const email = await signIn(page);
  await fillProfile(page, { name: "Nadia Tasi", profession: "Coach", phone: uniqueMobile() });
  await pressContinue(page);
  await page.getByRole("link", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(P3);

  await page.goBack();
  await expect(page).toHaveURL(P2);
  await expect(nameField(page)).toHaveValue("Nadia Tasi");
  await expect(page.locator("header ol li")).toHaveCount(2);
  const phone = uniqueMobile();
  await fillProfile(page, { name: "Nadia Tazi", profession: "Pianiste", phone });
  await pressContinue(page);
  await page.getByRole("link", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(P3);
  expect(stored(email)).toMatchObject({
    name: "Nadia Tazi",
    profession: "Pianiste",
    declared: phone,
    proven: null,
  });
  expect(whatsAppMessagesTo(phone)).toEqual([]);
});

// Ticket 060 : le lien suit le nom jusqu'aux premiers créneaux, ou jusqu'à ce que Rendo le montre ; puis il est figé.

/** Compte neuf, « nom mal tapé » enregistré sur P2 : la page est sur P3. */
async function onboardWithTypo(page: Page) {
  const email = await signIn(page);
  const names = uniqueNames();
  await fillProfile(page, { name: names.typo, profession: "Coach", phone: uniqueMobile() });
  await pressContinue(page);
  await expect(page).toHaveURL(P3);
  return { email, names };
}

/** Corrige le nom sur P2, déjà ouvert. */
async function correctName(page: Page, name: string) {
  await waitForHydratedField(nameField(page));
  await nameField(page).fill(name);
  await pressContinue(page);
  await expect(page).toHaveURL(P3);
}

test("lien « Retour » de P3 : le lien suit le nom ; créneaux enregistrés : il est figé, même créneaux retirés", async ({
  page,
}) => {
  const { email, names } = await onboardWithTypo(page);
  const back = page.getByRole("link", { name: "Retour", exact: true });
  await back.click();
  await correctName(page, names.corrected);
  expect(stored(email)).toMatchObject({ name: names.corrected, slug: names.correctedSlug });

  const saturday = page.getByRole("checkbox", { name: /Le samedi matin/ });
  await waitForHydratedField(saturday);
  await saturday.check();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page).toHaveURL(/\/pro$/);
  await page.goto("/pro/creneaux");
  await back.click();
  await expect(page).toHaveURL(/\/pro\/profil\?depuis=creneaux$/);
  await correctName(page, names.typo);
  expect(stored(email)).toMatchObject({ name: names.typo, slug: names.correctedSlug });

  runSql(
    `DELETE FROM "WeeklyAvailability" WHERE "professionalId" = ` +
      `(SELECT "id" FROM "Professional" WHERE "slug" = '${names.correctedSlug}');`,
  );
  await page.goto("/pro/profil?depuis=creneaux");
  await correctName(page, `Salma ${names.corrected}`);
  expect(stored(email)).toMatchObject({ name: `Salma ${names.corrected}`, slug: names.correctedSlug });
});

for (const { screen, path } of [
  { screen: "P4 « Votre lien »", path: "/pro/lien" },
  { screen: "P9 « Réglages »", path: "/pro/reglages" },
  { screen: "P11 « Votre compte »", path: "/pro/reglages/compte" },
]) {
  test(`${screen} ouvert avant tout créneau, puis nom corrigé : le lien montré ne change pas et ouvre la page`, async ({
    page,
  }) => {
    const { email, names } = await onboardWithTypo(page);
    await page.goto(path);
    await expect(
      page
        .locator("main")
        .getByText(new RegExp(`/${names.typoSlug}`))
        .first(),
    ).toBeVisible();
    await page.goto("/pro/profil");
    await correctName(page, names.corrected);
    expect(stored(email)).toMatchObject({ name: names.corrected, slug: names.typoSlug });
    await page.goto(path);
    await expect(
      page
        .locator("main")
        .getByText(new RegExp(`/${names.typoSlug}`))
        .first(),
    ).toBeVisible();
    await page.goto(`/${names.typoSlug}`);
    await expect(page.getByText(names.corrected).first()).toBeVisible();
  });
}

test("P3 et agenda ouverts, liens du menu préchargés puis survolés : rien n'est figé, le lien suit le nom", async ({
  page,
}) => {
  const { email, names } = await onboardWithTypo(page);
  /** Écrans qui montrent le lien, demandés d'avance par le navigateur ; réponses reçues en entier. */
  const prefetched = new Set<string>();
  const opened: string[] = [];
  page.on("requestfinished", (request) => {
    const { pathname } = new URL(request.url());
    if (!["/pro/lien", "/pro/reglages", "/pro/reglages/compte"].includes(pathname)) return;
    if (request.headers()["next-router-prefetch"]) prefetched.add(pathname);
    else opened.push(pathname);
  });
  await page.goto("/pro");
  // Le test ne passe pas à vide : le menu a bien demandé ces écrans d'avance.
  await expect.poll(() => [...prefetched]).toEqual(expect.arrayContaining(["/pro/lien", "/pro/reglages"]));
  for (const name of ["Votre lien", "Réglages"]) {
    await page.getByRole("link", { name, exact: true }).locator("visible=true").first().hover();
  }
  await page.waitForLoadState("networkidle");
  expect(opened).toEqual([]);

  await page.goto("/pro/profil");
  await correctName(page, names.corrected);
  expect(stored(email)).toMatchObject({ name: names.corrected, slug: names.correctedSlug });
  await expectOnlyCorrectedLinkOpens(page, names);
});

// Revue + QA : pages périmées, au second temps, avec `?retour=`, et sans JavaScript.

/** Compte de cette adresse, numéro prouvé dans un autre onglet. */
function proveElsewhere(email: string, phone: string) {
  runSql(
    `UPDATE "Professional" SET "declaredPhoneE164" = NULL ` +
      `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}'); ` +
      `UPDATE "User" SET "phoneNumber" = '${phone}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
  );
}

test("deux onglets au code : le second numéro ne remplace pas celui déjà prouvé, message @pro-whatsapp-on", async ({
  page,
  context,
}) => {
  const email = await signIn(page);
  const other = await context.newPage();
  await useOwnClientIp(other);
  await other.goto("/pro/profil");
  const [first, second] = [uniqueMobile(), uniqueMobile()];
  await fillProfile(page, { name: "Nadia Tazi", profession: "Coach", phone: first });
  await pressContinue(page);
  await waitForCodeStep(page, TEXTS.fr.codeTitle);
  await fillProfile(other, { name: "Nadia Alami", profession: "Coach", phone: second });
  await pressContinue(other);
  await proveNumber(other, second);
  await expect(other).toHaveURL(P3);

  // Code juste, mais la page est périmée.
  await page.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(first));
  await pressContinue(page);
  await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
  expect(stored(email)).toMatchObject({ name: "Nadia Alami", declared: null, proven: second });
});

test("compte ouvert par WhatsApp, au code e-mail : une autre adresse prouvée ailleurs reste, message @pro-whatsapp-on", async ({
  page,
}) => {
  const phone = uniqueMobile();
  await page.goto(`${LOGIN_PATH}?moyen=whatsapp`);
  await page.getByLabel(TEXTS.fr.phone).fill(typed(phone));
  await page.getByRole("button", { name: "Recevoir un code sur WhatsApp", exact: true }).click();
  await waitForCodeStep(page, "Saisissez votre code");
  await page.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(phone));
  await pressContinue(page);
  await expect(page).toHaveURL(P2);
  const [asked, proven] = [uniqueEmail(), uniqueEmail()];
  await fillProfile(page, { name: "Nadia Tazi", profession: "Coach" });
  await page.getByLabel("Votre adresse e-mail").fill(asked);
  await pressContinue(page);
  await waitForCodeStep(page, "Confirmez votre adresse e-mail");
  runSql(`UPDATE "User" SET "email" = '${proven}', "emailVerified" = true WHERE "phoneNumber" = '${phone}';`);
  createProfessionalProfile(proven, "CLAY", `e2e-${randomUUID()}`, null);

  await page.getByLabel(TEXTS.fr.code).fill(await readLoginCode(asked));
  await pressContinue(page);
  await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  expect(stored(proven)).toMatchObject({ name: "Professionnel e2e", proven: phone });
});

test("?retour=, numéro prouvé dans un autre onglet : message, saisie gardée, rien d'écrit @pro-whatsapp-on", async ({
  page,
}) => {
  const email = await signIn(page);
  const phone = uniqueMobile();
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, phone);
  addWeeklyAvailability(email);
  await page.goto("/pro/clients");
  await waitForHydratedField(nameField(page));
  proveElsewhere(email, phone);
  await nameField(page).fill("Nadia Tazi");
  await pressContinue(page);
  await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  expect(stored(email).name).toBe("Professionnel e2e");
  expect(whatsAppMessagesTo(phone)).toEqual([]);
});

test("?retour=, autre numéro prouvé ailleurs, aucun créneau : message, puis numéro en lecture seule @pro-whatsapp-on", async ({
  page,
}) => {
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
  await page.goto("/pro/clients");
  await expect(page).toHaveURL(/\/pro\/profil\?retour=/);
  const [proven, other] = [uniqueMobile(), uniqueMobile()];
  await waitForHydratedField(nameField(page));
  proveElsewhere(email, proven);
  await fillProfile(page, { name: "Nadia Tazi", profession: "Coach", phone: other });
  await pressContinue(page);
  await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  await expect(phoneField(page)).toHaveCount(0);
  await pressContinue(page);
  await expect(page).toHaveURL(P3);
  expect(stored(email)).toMatchObject({ name: "Nadia Tazi", proven });
  expect(whatsAppMessagesTo(other)).toEqual([]);
});

test.describe("page périmée sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("autre numéro prouvé ailleurs : message, saisie gardée, rien d'écrit @pro-whatsapp-on", async ({
    page,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, null);
    const proven = uniqueMobile();
    proveElsewhere(email, proven);
    await nameField(page).fill("Nadia Tazi");
    await phoneField(page).fill(typed(uniqueMobile()));
    await pressContinue(page);
    await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
    await expect(nameField(page)).toHaveValue("Nadia Tazi");
    expect(stored(email)).toMatchObject({ name: "Professionnel e2e", proven });
  });

  test("mise en route finie ailleurs : message, saisie gardée, rien d'écrit", async ({ page }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addWeeklyAvailability(email);
    await nameField(page).fill("Nadia Tazi");
    await phoneField(page).fill(typed(uniqueMobile()));
    await pressContinue(page);
    expect(stored(email).name).toBe("Professionnel e2e");
    await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
    await expect(nameField(page)).toHaveValue("Nadia Tazi");
  });

  test("?retour=, numéro prouvé ailleurs : message, saisie gardée, rien d'écrit @pro-whatsapp-on", async ({
    page,
  }) => {
    const email = await signIn(page);
    const phone = uniqueMobile();
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, phone);
    addWeeklyAvailability(email);
    await page.goto("/pro/clients");
    await expect(page).toHaveURL(/\/pro\/profil\?retour=/);
    proveElsewhere(email, phone);
    await nameField(page).fill("Nadia Tazi");
    await pressContinue(page);
    expect(stored(email).name).toBe("Professionnel e2e");
    await expect(page.locator("main [role=alert]")).toHaveText(SAVE_FAILED);
    await expect(nameField(page)).toHaveValue("Nadia Tazi");
  });
});

test("requêtes directes sur P2 : ouverture avec l'en-tête interne redirigée, envoi sans action sans effet, rien sans session", async ({
  page,
  playwright,
  baseURL,
}) => {
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
  addWeeklyAvailability(email);
  const before = stored(email);
  const forged = { "x-rdv-pro-request-method": "POST" };
  for (const [path, target] of [
    ["/pro/profil", "/pro"],
    ["/pro/profil?retour=%2Fpro%2Fclients", "/pro/clients"],
  ] as const) {
    const opened = await page.request.get(path, { headers: forged, maxRedirects: 0 });
    expect(opened.status()).toBe(307);
    expect(opened.headers()["location"]).toBe(target);
  }
  const form = { displayName: "Nadia Tazi", phone: typed(uniqueMobile()) };
  await page.request.post("/pro/profil", { form, maxRedirects: 0 });
  expect(stored(email)).toEqual(before);

  const visitor = await playwright.request.newContext({ baseURL });
  const refused = await visitor.post("/pro/profil", { form, headers: forged, maxRedirects: 0 });
  expect(refused.status()).toBe(307);
  expect(refused.headers()["location"]).toBe(LOGIN_PATH);
  await visitor.dispose();
});
