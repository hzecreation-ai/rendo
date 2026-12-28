import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { readWhatsAppCode, waitForHydratedField } from "./helpers/client-login";
import { fillCodesCap } from "./helpers/codes-cap";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { readLoginCode, signIn, useOwnClientIp } from "./helpers/pro-login";

// BUG-057 : après « Enregistrer » (ou « Continuer »), le retour du navigateur montre ce qui est enregistré, et un
// nouvel envoi ne remet pas les anciennes valeurs en base. Un test par écran prérempli qui enregistre puis redirige.

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Nouveau professionnel prêt (« Professionnel e2e », « Coach », lundi 9 h – 12 h) ; rend l'adresse du compte. */
async function signInReadyPro(page: Page, provenPhone?: string): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`, provenPhone ? null : undefined);
  addWeeklyAvailability(email);
  if (provenPhone) {
    runSql(
      `UPDATE "User" SET "phoneNumber" = '${provenPhone}', "phoneNumberVerified" = true ` +
        `WHERE "email" = '${email}';`,
    );
  }
  return email;
}

/** Nom, métier, durée et plages enregistrés pour ce compte. */
function stored(email: string): { name: string; profession: string; durationMin: number; ranges: string[] } {
  return readJson(
    `SELECT json_build_object('name', p."displayName", 'profession', p."profession", ` +
      `'durationMin', p."appointmentDurationMin", 'ranges', (SELECT json_agg(w."startLocal" || '-' || w."endLocal") ` +
      `FROM "WeeklyAvailability" w WHERE w."professionalId" = p."id")) ` +
      `FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
  );
}

/** Appui sur ce bouton une fois la page prise en main : l'envoi passe par Next.js, qui garde la page en mémoire. */
async function send(page: Page, field: Locator, button: string) {
  await waitForHydratedField(field);
  await page.getByRole("button", { name: button, exact: true }).click();
}

/** Numéro au format international → forme tapée « 0612345678 ». */
const typed = (e164: string) => `0${e164.slice(4)}`;

const nameField = (page: Page) => page.getByLabel("Votre nom", { exact: true });
const professionField = (page: Page) => page.getByLabel(/^Votre métier/);
const mondayStart = (page: Page) => page.getByLabel("Début, lundi, plage 1", { exact: true });

test("P11 « Votre compte » : le nouveau nom au retour, gardé quand seul le métier change ensuite", async ({
  page,
}) => {
  const email = await signInReadyPro(page);
  await page.goto("/pro/reglages/compte");
  await waitForHydratedField(nameField(page));
  await nameField(page).fill("Nadia Tazi");
  await send(page, nameField(page), "Enregistrer");
  await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/pro\/reglages\/compte$/);
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  await waitForHydratedField(nameField(page));
  await professionField(page).fill("Professeure de piano");
  await send(page, nameField(page), "Enregistrer");
  await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
  expect(stored(email)).toMatchObject({ name: "Nadia Tazi", profession: "Professeure de piano" });
});

for (const [screen, path, afterSave] of [
  ["Réglages", "/pro/reglages/creneaux", /\/pro\/reglages\?enregistre=creneaux$/],
  ["mise en route", "/pro/creneaux", /\/pro$/],
] as const) {
  test(`« Vos créneaux » (${screen}) : la nouvelle heure au retour, gardée quand seule la durée change ensuite`, async ({
    page,
  }) => {
    const email = await signInReadyPro(page);
    await page.goto(path);
    await waitForHydratedField(mondayStart(page));
    await mondayStart(page).selectOption("09:15");
    await send(page, mondayStart(page), "Enregistrer");
    await expect(page).toHaveURL(afterSave);

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(mondayStart(page)).toHaveValue("09:15");
    await waitForHydratedField(mondayStart(page));
    await page.getByText("30 min", { exact: true }).click();
    await send(page, mondayStart(page), "Enregistrer");
    await expect(page).toHaveURL(afterSave);
    expect(stored(email)).toMatchObject({ durationMin: 30, ranges: ["09:15-12:00"] });
  });
}

for (const [title, isPhoneProven] of [
  ["P2 rouvert depuis P3", false],
  ["P2 rouvert depuis P3, numéro prouvé @pro-whatsapp-on", true],
] as const) {
  test(`${title} : le nouveau nom au retour, gardé quand seul le métier change ensuite`, async ({ page }) => {
    const email = await signInReadyPro(page, isPhoneProven ? uniqueMobile() : undefined);
    await page.goto("/pro/profil?depuis=creneaux");
    await waitForHydratedField(nameField(page));
    await nameField(page).fill("Nadia Tazi");
    await send(page, nameField(page), "Continuer");
    await expect(page).toHaveURL(/\/pro\/creneaux$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/pro\/profil\?depuis=creneaux$/);
    await expect(nameField(page)).toHaveValue("Nadia Tazi");
    await waitForHydratedField(nameField(page));
    await professionField(page).fill("Professeure de piano");
    await send(page, nameField(page), "Continuer");
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    expect(stored(email)).toMatchObject({ name: "Nadia Tazi", profession: "Professeure de piano" });
  });
}

test("« Connexion par WhatsApp » : le nouveau numéro au retour @pro-whatsapp-on", async ({ page }) => {
  await signInReadyPro(page, uniqueMobile());
  await page.goto("/pro/reglages/whatsapp");
  const change = page.getByRole("link", { name: "Changer de numéro", exact: true });
  await expect(change).toHaveAttribute("data-hydrated", "");
  await change.click();
  const phone = uniqueMobile();
  await page.getByLabel("Votre nouveau numéro WhatsApp").fill(typed(phone));
  await page.getByRole("button", { name: "Recevoir un code sur WhatsApp" }).click();
  await page.getByLabel("Code à 6 chiffres").fill(await readWhatsAppCode(phone));
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=whatsapp$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/pro\/reglages\/whatsapp$/);
  const shown = page.locator("main dl bdi");
  await expect.poll(async () => (await shown.innerText()).replace(/\s/g, "")).toBe(phone);
});

test("langue des Réglages : le retour montre la nouvelle langue", async ({ page }) => {
  await signInReadyPro(page);
  await page.goto("/pro/reglages");
  const toArabic = page.getByRole("button", { name: "العربية (passer en arabe)" });
  await waitForHydratedField(toArabic);
  await toArabic.click();
  await expect(page).toHaveURL(/\/pro\/reglages\?langue=/);
  await page.goBack();
  await expect(page).toHaveURL(/\/pro\/reglages$/);
  await expect(page.getByRole("heading", { level: 1, name: "الإعدادات", exact: true })).toBeVisible();
});

// Revue + QA : ce que la nouvelle lecture au retour ne doit pas casser, et deux écrans déclarés sains sans mesure.

test("P11 : au retour, un second enregistrement coupé garde la saisie, puis passe", async ({ page }) => {
  const email = await signInReadyPro(page);
  await page.goto("/pro/reglages/compte");
  await waitForHydratedField(nameField(page));
  await nameField(page).fill("Nadia Tazi");
  await send(page, nameField(page), "Enregistrer");
  await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
  await expect(
    page.getByRole("status").filter({ hasText: "Vos changements sont enregistrés." }),
  ).toBeFocused();

  await page.goBack();
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  await waitForHydratedField(nameField(page));
  await page.route("**/pro/reglages/compte", (route) =>
    route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
  );
  await professionField(page).fill("Professeure de piano");
  await send(page, nameField(page), "Enregistrer");
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  await expect(professionField(page)).toHaveValue("Professeure de piano");
  expect(stored(email)).toMatchObject({ name: "Nadia Tazi", profession: "Coach" });

  await page.unroute("**/pro/reglages/compte");
  await send(page, nameField(page), "Enregistrer");
  await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=compte$/);
  expect(stored(email)).toMatchObject({ name: "Nadia Tazi", profession: "Professeure de piano" });
});

test("mise en route P2, P3, agenda : le retour rouvre P3 avec les créneaux enregistrés", async ({ page }) => {
  const email = await signIn(page);
  await waitForHydratedField(nameField(page));
  await nameField(page).fill("Nadia Tazi");
  await page.getByLabel("Votre numéro WhatsApp").fill(typed(uniqueMobile()));
  await send(page, nameField(page), "Continuer");
  await expect(page).toHaveURL(/\/pro\/creneaux$/);
  const saturday = page.getByRole("checkbox", { name: /Le samedi matin/ });
  await waitForHydratedField(saturday);
  await saturday.check();
  await send(page, saturday, "Enregistrer");
  await expect(page).toHaveURL(/\/pro$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/pro\/creneaux$/);
  const start = page.getByLabel("Début, samedi, plage 1", { exact: true });
  await expect(start).toHaveValue("09:00");
  await waitForHydratedField(start);
  await page.getByText("30 min", { exact: true }).click();
  await send(page, start, "Enregistrer");
  await expect(page).toHaveURL(/\/pro$/);
  const saved = stored(email);
  expect(saved.durationMin).toBe(30);
  expect(saved.ranges).toHaveLength(1);
});

test("P2 rouvert depuis P3, codes suspendus : le nouveau nom au retour @pro-codes-paused", async ({
  page,
}) => {
  fillCodesCap();
  const email = await signInReadyPro(page);
  await page.goto("/pro/profil?depuis=creneaux");
  await waitForHydratedField(nameField(page));
  await nameField(page).fill("Nadia Tazi");
  await send(page, nameField(page), "Continuer");
  // Enregistré sans redirection : l'écran « codes suspendus » mène à P3 par un lien ordinaire.
  await page.getByRole("link", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/pro\/creneaux$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/pro\/profil\?depuis=creneaux$/);
  await expect(nameField(page)).toHaveValue("Nadia Tazi");
  expect(stored(email).name).toBe("Nadia Tazi");
});

test("client, numéro ajouté à son compte : un nouvel envoi au retour ne le remplace pas @client-account-on", async ({
  page,
}) => {
  const email = `client-${randomUUID()}@example.com`;
  await page.goto("/connexion?moyen=email");
  await page.getByLabel("Votre adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir un code par e-mail", exact: true }).click();
  await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email));
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);

  await page.goto("/mes-rendez-vous/ajouter-numero");
  const field = page.getByLabel("Votre numéro WhatsApp");
  await waitForHydratedField(field);
  const phone = uniqueMobile();
  await field.fill(phone);
  await page.getByRole("button", { name: "Recevoir un code sur WhatsApp" }).click();
  await page.getByLabel("Code à 6 chiffres").fill(await readWhatsAppCode(phone));
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous\?fait=numero$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/mes-rendez-vous\/ajouter-numero$/);
  await waitForHydratedField(field);
  await field.fill(uniqueMobile());
  await page.getByRole("button", { name: "Recevoir un code sur WhatsApp" }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  expect(readJson(`SELECT "phoneNumber" FROM "User" WHERE "email" = '${email}'`)).toBe(phone);
});
