import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { signInAsClient, whatsAppMessagesTo } from "./helpers/client-login";
import {
  addAppointments,
  createBookableProfessional,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import { blockingAxeViolations, layoutProblems, singleThemeOf } from "./support/page-checks";

// Ticket 027-c : le client supprime son compte depuis « Mes rendez-vous » (C7). Ses rendez-vous restent chez chaque
// professionnel, ne sont pas annulés et leurs rappels restent prévus (décision 54) ; aucun message n'est envoyé. Le
// compte client est caché par défaut (`CLIENT_ACCOUNT_VISIBLE`) : les parcours tournent sur le deuxième serveur
// (`@client-account-on`), le premier vérifie que la page d'après reste introuvable.

const DELETED_PATH = "/compte-supprime";
const CLIENT_HOME_PATH = "/mes-rendez-vous";

const FR = {
  trigger: "Supprimer mon compte",
  question: "Supprimer votre compte\u202F?",
  effect: "Votre compte et vos moyens de connexion seront effacés.",
  kept: "Vos rendez-vous restent chez chaque professionnel. Ceux à venir ne sont pas annulés, et leurs rappels WhatsApp partiront comme prévu.",
  askPro: "Pour les faire effacer, demandez-le à chaque professionnel.",
  yes: "Oui, supprimer mon compte",
  no: "Non, garder mon compte",
  failed: "Votre compte n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez.",
  pageTitle: "Compte supprimé · Rendo",
  title: "Votre compte est supprimé",
  text: "Vos rendez-vous restent chez vos professionnels. Vous pouvez créer un nouveau compte quand vous voulez.",
};

const AR = {
  trigger: "حذف حسابي",
  question: "حذف حسابكم؟",
  yes: "نعم، حذف حسابي",
  pageTitle: "تم حذف الحساب · روندو",
  title: "تم حذف حسابكم",
  text: "تبقى مواعيدكم لدى المهنيين. يمكنكم إنشاء حساب جديد متى شئتم.",
};

async function useArabic(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
}

/** Le même numéro chez deux professionnels, chacun avec un rendez-vous à venir et ses deux rappels prévus. */
function clientBookedAtTwoProfessionals(phone: string): string[] {
  const slugs = [`e2e-027c-${randomUUID().slice(0, 8)}`, `e2e-027c-${randomUUID().slice(0, 8)}`];
  slugs.forEach((slug, index) => {
    createBookableProfessional({ slug, displayName: `Professionnel ${index + 1}`, ranges: [] });
    addAppointments(`${slug}@example.com`, [
      {
        name: "Salma Bennani",
        phone,
        startsAt: new Date(Date.UTC(2031, 2, 3 + index, 10)),
        mode: "IN_PERSON",
        reminders: [{ kind: "DAY_BEFORE" }, { kind: "HOUR_BEFORE" }],
      },
    ]);
  });
  return slugs;
}

/** Ce que la base garde des fiches de ce numéro : compte relié, statut des rendez-vous et de leurs rappels. */
function storedState(phone: string) {
  return readJson<{ users: number; linked: number; clients: number; booked: number; planned: number }>(
    `SELECT json_build_object(` +
      `'users', (SELECT count(*) FROM "User" WHERE "phoneNumber" = '${phone}'), ` +
      `'linked', (SELECT count(*) FROM "Client" WHERE "phoneE164" = '${phone}' AND "userId" IS NOT NULL), ` +
      `'clients', (SELECT count(*) FROM "Client" WHERE "phoneE164" = '${phone}'), ` +
      `'booked', (SELECT count(*) FROM "Appointment" a JOIN "Client" c ON c."id" = a."clientId" ` +
      `WHERE c."phoneE164" = '${phone}' AND a."status" = 'BOOKED'), ` +
      `'planned', (SELECT count(*) FROM "Reminder" r JOIN "Appointment" a ON a."id" = r."appointmentId" ` +
      `JOIN "Client" c ON c."id" = a."clientId" WHERE c."phoneE164" = '${phone}' AND r."status" = 'PLANNED'))`,
  );
}

test.describe("compte client caché (interrupteur éteint, CA5)", () => {
  test("/compte-supprime répond « introuvable »", async ({ page }) => {
    const response = await page.goto(DELETED_PATH);
    expect(response?.status()).toBe(404);
  });
});

test.describe("page « Votre compte est supprimé » @client-account-on", () => {
  for (const [locale, texts] of [
    ["fr", FR],
    ["ar", AR],
  ] as const) {
    test(`${locale} : identité du produit, titre qui prend le focus, aucun bouton ; axe ; 320 px à 200 %`, async ({
      page,
      baseURL,
    }) => {
      if (locale === "ar") await useArabic(page, baseURL);
      const response = await page.goto(DELETED_PATH);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(texts.pageTitle);
      expect(await singleThemeOf(page)).toBe("brand");
      const title = page.getByRole("heading", { level: 1, name: texts.title });
      await expect(title).toBeFocused();
      await expect(page.getByText(texts.text)).toBeVisible();
      await expect(page.locator("main").getByRole("button")).toHaveCount(0);
      await expect(page.locator("main").getByRole("link")).toHaveCount(0);
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

// Parcours depuis C7 (point d'entrée `DeleteClientAccountSection`, branché dans « Votre compte »).
test.describe("supprimer son compte depuis C7 @client-account-on", () => {
  test.beforeEach(async ({ page }) => {
    await useOwnClientIp(page);
  });

  test("CA1 à CA3 : confirmation en deux temps, compte effacé, rendez-vous et rappels intacts, compte neuf ensuite", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    clientBookedAtTwoProfessionals(phone);
    await signInAsClient(page, phone);
    expect(storedState(phone)).toMatchObject({ users: 1, linked: 2 });
    const messagesBefore = whatsAppMessagesTo(phone).length;

    // Jamais en un seul appui : le bouton ouvre l'encadré, la question prend le focus.
    const trigger = page.getByRole("link", { name: FR.trigger });
    await trigger.click();
    await expect(page.getByRole("heading", { name: FR.question })).toBeFocused();
    for (const line of [FR.effect, FR.kept, FR.askPro]) await expect(page.getByText(line)).toBeVisible();

    // « Non » referme et rend le focus au bouton ; Échap aussi.
    await page.getByRole("link", { name: FR.no }).click();
    await expect(page.getByRole("link", { name: FR.trigger })).toBeFocused();
    await page.getByRole("link", { name: FR.trigger }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: FR.trigger })).toBeFocused();
    expect(storedState(phone)).toMatchObject({ users: 1, linked: 2 });

    await page.getByRole("link", { name: FR.trigger }).click();
    await page.getByRole("button", { name: FR.yes }).click();
    await expect(page).toHaveURL(new RegExp(`${DELETED_PATH}$`));
    await expect(page.getByRole("heading", { level: 1, name: FR.title })).toBeFocused();
    expect(await singleThemeOf(page)).toBe("brand");

    // CA2 : compte effacé, fiches détachées, rendez-vous et rappels inchangés, aucun message envoyé.
    expect(storedState(phone)).toEqual({ users: 0, linked: 0, clients: 2, booked: 2, planned: 4 });
    expect(whatsAppMessagesTo(phone)).toHaveLength(messagesBefore);

    // CA3 : déconnecté ; un nouveau code crée un compte neuf, relié de nouveau aux deux fiches.
    await page.goto(CLIENT_HOME_PATH);
    await expect(page).toHaveURL(/\/connexion\?retour=/);
    await signInAsClient(page, phone);
    expect(storedState(phone)).toMatchObject({ users: 1, linked: 2 });
  });

  test("CA4 : un compte qui porte un espace professionnel n'a pas le bouton, et un envoi est refusé sans rien changer", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    clientBookedAtTwoProfessionals(phone);
    await signInAsClient(page, phone);
    // Contre-épreuve : compte seulement client, le bouton est là ; l'encadré est ouvert avant que le compte ne
    // reçoive un espace professionnel (envoi « forgé » depuis une page déjà affichée).
    await page.getByRole("link", { name: FR.trigger }).click();
    await expect(page.getByRole("button", { name: FR.yes })).toBeVisible();

    runSql(
      `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug") ` +
        `SELECT gen_random_uuid(), "id", 'Pro et client', '', 'e2e-027c-pro-${randomUUID().slice(0, 8)}' ` +
        `FROM "User" WHERE "phoneNumber" = '${phone}';`,
    );
    const refused = page.waitForResponse((response) => response.request().method() === "POST");
    await page.getByRole("button", { name: FR.yes }).click();
    await refused;
    await expect(page.getByRole("heading", { level: 1, name: FR.title })).toHaveCount(0);
    expect(page.url()).not.toContain(DELETED_PATH);
    expect(storedState(phone)).toMatchObject({ users: 1, linked: 2, booked: 2, planned: 4 });

    // Le bouton n'est plus proposé, ni l'encadré par `?supprimer`.
    await page.goto(CLIENT_HOME_PATH);
    await expect(page.getByRole("heading", { level: 1, name: "Vos rendez-vous" })).toBeVisible();
    await expect(page.getByRole("link", { name: FR.trigger })).toHaveCount(0);
    await page.goto(`${CLIENT_HOME_PATH}?supprimer`);
    await expect(page.getByRole("button", { name: FR.yes })).toHaveCount(0);
  });

  test("sans JavaScript : `?supprimer` ouvre l'encadré, « Oui » supprime", async ({ page, browser }) => {
    const phone = uniqueMobile();
    await signInAsClient(page, phone);
    const context = await browser.newContext({
      javaScriptEnabled: false,
      storageState: await page.context().storageState(),
    });
    try {
      const noScript = await context.newPage();
      await noScript.goto(CLIENT_HOME_PATH);
      await expect(noScript.getByRole("link", { name: FR.trigger })).toHaveAttribute(
        "href",
        `${CLIENT_HOME_PATH}?supprimer`,
      );
      await noScript.goto(`${CLIENT_HOME_PATH}?supprimer`);
      await expect(noScript.getByRole("link", { name: FR.no })).toHaveAttribute("href", CLIENT_HOME_PATH);
      await noScript.getByRole("button", { name: FR.yes }).click();
      await expect(noScript).toHaveURL(new RegExp(`${DELETED_PATH}$`));
      expect(storedState(phone).users).toBe(0);
    } finally {
      await context.close();
    }
  });

  test("hors ligne : rien ne part, l'erreur s'affiche ; une fois en ligne, « Oui » supprime", async ({
    page,
  }) => {
    const phone = uniqueMobile();
    await signInAsClient(page, phone);
    await page.getByRole("link", { name: FR.trigger }).click();
    await page.context().setOffline(true);
    await page.getByRole("button", { name: FR.yes }).click();
    await expect(page.locator("[data-client-delete-confirm]").getByRole("alert")).toHaveText(FR.failed);
    expect(storedState(phone).users).toBe(1);
    await page.context().setOffline(false);
    await page.getByRole("button", { name: FR.yes }).click();
    await expect(page).toHaveURL(new RegExp(`${DELETED_PATH}$`));
    expect(storedState(phone).users).toBe(0);
  });

  for (const [locale, texts] of [
    ["fr", FR],
    ["ar", AR],
  ] as const) {
    test(`${locale} : encadré ouvert, axe ; 320 px à 200 %, rien de coupé`, async ({ page, baseURL }) => {
      const phone = uniqueMobile();
      clientBookedAtTwoProfessionals(phone);
      await signInAsClient(page, phone);
      if (locale === "ar") await useArabic(page, baseURL);
      await page.goto(`${CLIENT_HOME_PATH}?supprimer`);
      await expect(page.getByRole("heading", { name: texts.question })).toBeVisible();
      await expect(page.getByRole("button", { name: texts.yes })).toBeVisible();
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.setViewportSize({ width: 320, height: 640 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});
