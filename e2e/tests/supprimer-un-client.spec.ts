import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addClientWithAppointments,
  type ClientAppointmentSpec,
  createAccessLinkFor,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
  runSql,
} from "./helpers/database";
import { captureAction } from "./helpers/action-replay";
import { blockingAxeViolations, signIn, useOwnClientIp } from "./helpers/pro-login";
import { enlargeText, layoutProblems } from "./support/page-checks";

// Ticket 035 : « Supprimer ce client » sur la fiche P8 (maquette p8-fiche-client, partie 2.2, validée le 2026-12-18,
// décision 50). Les rendez-vous à venir sont supprimés sans message ; l'encadré le dit.

const DAY_MS = 86_400_000;
const NNBSP = "\u202f";

/** Instant du jour `offset` à l'heure donnée (heure du Maroc = UTC). */
function at(offset: number, hour: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS + hour * 3_600_000);
}

/** Youssef : 4 rendez-vous, dont 2 à venir et 1 annulé. Rachid : 2 rendez-vous, aucun à venir. */
const YOUSSEF = "Youssef El Idrissi";
const RACHID = "Rachid El Amrani";
const YOUSSEF_APPOINTMENTS: ClientAppointmentSpec[] = [
  { startsAt: at(-14, 9), status: "CONFIRMED" },
  { startsAt: at(-7, 9), status: "CANCELLED", cancelledBy: "CLIENT" },
  { startsAt: at(2, 16), status: "CONFIRMED" },
  { startsAt: at(30, 16) },
];
const RACHID_APPOINTMENTS: ClientAppointmentSpec[] = [
  { startsAt: at(-10, 11) },
  { startsAt: at(-3, 11), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
];

const TEXT = {
  fr: {
    action: "Supprimer ce client",
    question: (client: string) => `Supprimer la fiche de ${client}${NNBSP}?`,
    effect4: "Sa fiche, son numéro et ses 4 rendez-vous seront effacés.",
    effect2: "Sa fiche, son numéro et ses 2 rendez-vous seront effacés.",
    upcoming2: "Ses 2 rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres.",
    noMessage: (client: string) =>
      `${client} ne recevra aucun message. Pensez à prévenir ce client vous-même.`,
    final: "Cette suppression est définitive.",
    yes: "Oui, supprimer ce client",
    no: "Non, garder ce client",
    deleteFailed: "La fiche n'a pas pu être supprimée. Vérifiez votre connexion, puis réessayez.",
    deleted: (client: string) => `La fiche de ${client} est supprimée.`,
  },
  ar: {
    action: "حذف هذا الزبون",
    question: (client: string) => `حذف بطاقة ${client}؟`,
    effect4: "ستُحذف البطاقة والرقم و4 مواعيد.",
    upcoming2: "سيُحذف الموعدان القادمان، وتصبح أوقاتهما متاحة من جديد.",
    noMessage: (client: string) => `لن تُرسل أي رسالة إلى ${client}. لا تنسوا إخبار هذا الزبون بأنفسكم.`,
    yes: "نعم، حذف هذا الزبون",
    deleted: (client: string) => `تم حذف بطاقة ${client}.`,
  },
};

/** Nouveau compte prêt, dans ce thème, avec Youssef et Rachid. */
async function prepare(
  page: Page,
  options: { theme?: ProfessionalTheme; locale?: "fr" | "ar"; baseURL?: string } = {},
): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  addClientWithAppointments(email, { name: YOUSSEF }, YOUSSEF_APPOINTMENTS);
  addClientWithAppointments(email, { name: RACHID }, RACHID_APPOINTMENTS);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  return email;
}

function clientIdOf(email: string, name: string): string {
  return readJson<string>(
    `SELECT c."id" FROM "Client" c JOIN "Professional" p ON p."id" = c."professionalId" ` +
      `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}' AND c."displayName" = '${name}'`,
  );
}

/** Nombre de fiches et de rendez-vous du professionnel encore en base. */
function storedCounts(email: string): { clients: number; appointments: number } {
  return readJson<{ clients: number; appointments: number }>(
    `SELECT json_build_object(` +
      `'clients', (SELECT count(*) FROM "Client" c WHERE c."professionalId" = p."id"), ` +
      `'appointments', (SELECT count(*) FROM "Appointment" a WHERE a."professionalId" = p."id")) ` +
      `FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
  );
}

/** Premier rendez-vous à venir (non annulé) d'une fiche. */
function upcomingAppointmentOf(clientId: string): string {
  return readJson<string>(
    `SELECT "id" FROM "Appointment" WHERE "clientId" = '${clientId}' AND "status" <> 'CANCELLED' ` +
      `AND "startsAt" > now() ORDER BY "startsAt" LIMIT 1`,
  );
}

/** Réservation arrivée pendant que l'encadré est ouvert (ticket 048) : un rendez-vous à venir de plus. */
function bookMeanwhile(clientId: string, startsAt: Date): void {
  const endsAt = new Date(startsAt.getTime() + 3_600_000);
  runSql(
    `INSERT INTO "Appointment" ("id", "professionalId", "clientId", "startsAt", "endsAt", "mode", "status", ` +
      `"clientTimeZone", "bookedName") SELECT gen_random_uuid(), c."professionalId", c."id", ` +
      `'${startsAt.toISOString()}'::timestamptz, '${endsAt.toISOString()}'::timestamptz, 'VIDEO', 'BOOKED', ` +
      `'Africa/Casablanca', c."displayName" FROM "Client" c WHERE c."id" = '${clientId}';`,
  );
}

const CHANGED = {
  fr: "Un rendez-vous vient d'être réservé. Vérifiez, puis confirmez de nouveau.",
  ar: "تم حجز موعد للتو. تحقّقوا ثم أكّدوا من جديد.",
};

const ui = {
  trigger: (page: Page, name = TEXT.fr.action) => page.getByRole("link", { name, exact: true }),
  confirm: (page: Page) => page.locator("[data-delete-confirm]"),
  yes: (page: Page, name = TEXT.fr.yes) => page.getByRole("button", { name, exact: true }),
  no: (page: Page) => page.getByRole("link", { name: TEXT.fr.no, exact: true }),
};

/** Ouvre l'encadré (une fois React prêt, pour qu'il s'ouvre sur place). */
async function openConfirm(page: Page, name = TEXT.fr.action): Promise<void> {
  await expect(ui.trigger(page, name)).toHaveAttribute("data-hydrated", "");
  await ui.trigger(page, name).click();
  await expect(ui.confirm(page)).toBeVisible();
}

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("supprimer un client depuis sa fiche (P8)", () => {
  test("fr : bouton à contour, encadré avec les vrais nombres, Échap, puis « Oui » : retour à P7 avec le message", async ({
    page,
  }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, YOUSSEF);
    // Lien personnel déjà envoyé pour un rendez-vous à venir : il doit mener à « lien expiré » ensuite (CA3).
    const token = createAccessLinkFor(upcomingAppointmentOf(id), "MANAGE");
    await page.goto(`/pro/clients/${id}`);

    // Bouton à contour framboise avec une corbeille, jamais plein ; la phrase d'aide sous lui.
    const trigger = ui.trigger(page);
    await expect(trigger).toBeVisible();
    await expect(trigger.locator("svg")).toHaveCount(1);
    await expect(page.locator("[data-delete-zone]")).toContainText("Efface sa fiche et tout son historique.");
    const triggerColors = await trigger.evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, border: style.borderTopColor, color: style.color };
    });
    expect(triggerColors.border).toBe(triggerColors.color);
    expect(triggerColors.background).not.toBe(triggerColors.color);

    // Un appui ouvre l'encadré, sans rien supprimer ; le focus est sur la question.
    await openConfirm(page);
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 6 });
    const confirm = ui.confirm(page);
    const question = page.getByRole("heading", { level: 2, name: TEXT.fr.question(YOUSSEF) });
    await expect(question).toBeFocused();
    await expect(confirm.locator("li")).toHaveText([
      TEXT.fr.effect4,
      TEXT.fr.upcoming2,
      TEXT.fr.noMessage(YOUSSEF),
    ]);
    await expect(confirm).toContainText(TEXT.fr.final);
    await expect(ui.trigger(page)).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);

    // Échap referme et rend le focus au bouton.
    await page.keyboard.press("Escape");
    await expect(confirm).toHaveCount(0);
    await expect(ui.trigger(page)).toBeFocused();

    // « Oui, supprimer ce client » : retour à P7, message annoncé et focalisé.
    await openConfirm(page);
    await ui.yes(page).click();
    // Message lu une fois : l'annonce `?supprime=1` quitte aussitôt l'adresse (revue + QA du 035).
    await expect(page).toHaveURL(/\/pro\/clients$/);
    const notice = page.getByRole("status").filter({ hasText: TEXT.fr.deleted(YOUSSEF) });
    await expect(notice).toBeVisible();
    await expect(notice).toBeFocused();
    await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(1);
    await expect(page.locator("#p7-list")).not.toContainText(YOUSSEF);
    // Nombres de P7 recalculés : il ne reste que les 2 rendez-vous de Rachid (1 passé, 1 annulé).
    await expect(page.locator("[data-period=allTime] [data-total]")).toHaveText("1");
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });

    // Recharger « Vos clients » ne remontre pas le message : le témoin est effacé après sa lecture.
    await expect
      .poll(async () => (await page.context().cookies()).some((item) => item.name === "rdv_client_deleted"))
      .toBe(false);
    await page.reload();
    await expect(page.locator("h1")).toHaveText("Vos clients");
    await expect(page.locator("[data-client-deleted]")).toHaveCount(0);

    // L'ancienne fiche est introuvable ; le lien déjà envoyé au client mène à « lien expiré ».
    const response = await page.goto(`/pro/clients/${id}`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce client est introuvable");
    await page.goto(`/rdv/${token}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce lien n'est plus valable");

    // Le message ne revient pas sans le témoin (adresse gardée, autre appareil).
    await page.context().clearCookies({ name: "rdv_client_deleted" });
    await page.goto("/pro/clients?supprime=1");
    await expect(page.locator("[data-client-deleted]")).toHaveCount(0);
  });

  test("sans rendez-vous à venir : ni ligne sur les créneaux ni sur les messages ; « Non » garde le client", async ({
    page,
  }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, RACHID);
    await page.goto(`/pro/clients/${id}`);
    await openConfirm(page);
    await expect(ui.confirm(page).locator("li")).toHaveText([TEXT.fr.effect2]);
    await expect(ui.confirm(page).locator("[data-no-message]")).toHaveCount(0);
    await ui.no(page).click();
    await expect(ui.confirm(page)).toHaveCount(0);
    await expect(ui.trigger(page)).toBeFocused();
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 6 });
  });

  test("client sans aucun rendez-vous, puis client de 200 rendez-vous : les vrais nombres", async ({
    page,
  }) => {
    const email = await prepare(page);
    addClientWithAppointments(email, { name: "Hind Berrada" }, []);
    addClientWithAppointments(
      email,
      { name: "Salma Bennani" },
      Array.from({ length: 200 }, (_, index) => ({
        startsAt: index < 3 ? at(3 + index, 7) : at(-1 - index, 7),
        status: "CONFIRMED" as const,
      })),
    );
    await page.goto(`/pro/clients/${clientIdOf(email, "Hind Berrada")}`);
    await openConfirm(page);
    await expect(ui.confirm(page).locator("li")).toHaveText(["Sa fiche et son numéro seront effacés."]);

    await page.goto(`/pro/clients/${clientIdOf(email, "Salma Bennani")}`);
    await openConfirm(page);
    await expect(ui.confirm(page).locator("li")).toHaveText([
      "Sa fiche, son numéro et ses 200 rendez-vous seront effacés.",
      "Ses 3 rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres.",
      TEXT.fr.noMessage("Salma Bennani"),
    ]);
    await ui.yes(page).click();
    await expect(
      page.getByRole("status").filter({ hasText: TEXT.fr.deleted("Salma Bennani") }),
    ).toBeVisible();
    expect(storedCounts(email)).toEqual({ clients: 3, appointments: 6 });
  });

  // BUG-011 : réseau coupé pendant l'envoi alors que le navigateur se croit en ligne (réseau mobile faible).
  test("BUG-011 : coupure pendant l'envoi (en ligne) : erreur dans l'encadré, qui reste ouvert ; puis « Oui »", async ({
    page,
  }) => {
    const email = await prepare(page);
    await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
    await openConfirm(page);
    await page.route("**/*", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    await ui.yes(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.deleteFailed })).toBeVisible();
    await expect(ui.confirm(page)).toBeVisible();
    expect(storedCounts(email).clients).toBe(2);
    await page.unroute("**/*");
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\/pro\/clients(\?supprime=1)?$/);
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
  });

  test("hors ligne : erreur dans l'encadré, qui reste ouvert ; au retour du réseau, « Oui » supprime", async ({
    page,
    context,
  }) => {
    const email = await prepare(page);
    await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
    await openConfirm(page);
    await context.setOffline(true);
    await ui.yes(page).click();
    await expect(page.getByRole("alert").filter({ hasText: TEXT.fr.deleteFailed })).toBeVisible();
    await expect(ui.confirm(page)).toBeVisible();
    expect(storedCounts(email).clients).toBe(2);
    await context.setOffline(false);
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\/pro\/clients(\?supprime=1)?$/);
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
  });

  test("sans JavaScript : ?supprimer ouvre l'encadré ; deux envois = un seul effet", async ({
    browser,
    page: signedInPage,
    baseURL,
  }) => {
    // Connexion avec JavaScript (le formulaire du code en a besoin), puis la même session sans JavaScript.
    const email = await prepare(signedInPage);
    const id = clientIdOf(email, YOUSSEF);
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      storageState: await signedInPage.context().storageState(),
    });
    try {
      const first = await context.newPage();
      const second = await context.newPage();
      await useOwnClientIp(first);
      await useOwnClientIp(second);
      await first.goto(`/pro/clients/${id}`);
      await ui.trigger(first).click();
      await expect(first).toHaveURL(new RegExp(`/pro/clients/${id}\\?supprimer$`));
      await expect(ui.confirm(first)).toBeVisible();
      await ui.no(first).click();
      await expect(first).toHaveURL(new RegExp(`/pro/clients/${id}$`));
      await expect(ui.confirm(first)).toHaveCount(0);

      // Le même encadré ouvert deux fois (double appui sur un réseau lent) : le second envoi n'efface rien de plus.
      await first.goto(`/pro/clients/${id}?supprimer`);
      await second.goto(`/pro/clients/${id}?supprimer`);
      await ui.yes(first).click();
      await expect(first).toHaveURL(/\/pro\/clients\?supprime=1$/);
      await expect(first.locator("main")).toContainText(TEXT.fr.deleted(YOUSSEF));
      expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
      await ui.yes(second).click();
      await expect(second).toHaveURL(/\/pro\/clients\?supprime=1$/);
      expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
    } finally {
      await context.close();
    }
  });

  test("un client supprimé n'existe plus dans « Vos clients », même par la recherche", async ({ page }) => {
    const email = await prepare(page);
    await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
    await openConfirm(page);
    await ui.yes(page).click();
    await expect(page).toHaveURL(/\/pro\/clients(\?supprime=1)?$/);
    await page.goto(`/pro/clients?q=${encodeURIComponent("Youssef")}`);
    await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(0);
  });

  test("envoi rejoué sans session, puis par un autre professionnel : rien n'est supprimé ; le vrai envoi passe (ticket 029-d)", async ({
    page,
    browser,
    baseURL,
  }) => {
    const email = await prepare(page);
    const path = `/pro/clients/${clientIdOf(email, YOUSSEF)}`;
    await page.goto(path);
    await openConfirm(page);
    const action = await captureAction(page, path, () => ui.yes(page).click());

    expect(await action.replayAs(null)).toContain("/pro/connexion");
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 6 });

    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    await useOwnClientIp(otherPage);
    const otherEmail = await prepare(otherPage);
    await action.replayAs(other);
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 6 });
    expect(storedCounts(otherEmail)).toEqual({ clients: 2, appointments: 6 });
    await other.close();

    await action.replayAs(page.context());
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
  });

  test("ar : textes arabes, de droite à gauche, axe ; message sur P7", async ({ page, baseURL }) => {
    const email = await prepare(page, { theme: "INK", locale: "ar", baseURL });
    await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await openConfirm(page, TEXT.ar.action);
    await expect(page.getByRole("heading", { level: 2, name: TEXT.ar.question(YOUSSEF) })).toBeFocused();
    await expect(ui.confirm(page).locator("li")).toHaveText([
      TEXT.ar.effect4,
      TEXT.ar.upcoming2,
      TEXT.ar.noMessage(YOUSSEF),
    ]);
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
    await ui.yes(page, TEXT.ar.yes).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.ar.deleted(YOUSSEF) })).toBeVisible();
  });

  test("nom en lettres arabes : le message de P7 le redonne tel quel ; témoin HttpOnly, limité à /pro/clients, hors de l'adresse", async ({
    page,
    context,
    baseURL,
  }) => {
    // Revue + QA du 035 : le nom voyage dans un témoin ; un nom non latin doit revenir intact.
    const arabicName = "يوسف الإدريسي";
    const email = await prepare(page, { locale: "ar", baseURL });
    addClientWithAppointments(email, { name: arabicName }, [{ startsAt: at(4, 10) }]);
    await page.goto(`/pro/clients/${clientIdOf(email, arabicName)}`);
    await openConfirm(page, TEXT.ar.action);
    // Effacement du témoin bloqué ici, pour en lire les réglages.
    await page.route("**/api/pro/clients/message-supprime", (route) => route.abort());
    await ui.yes(page, TEXT.ar.yes).click();
    await expect(page).toHaveURL(/\/pro\/clients(\?supprime=1)?$/);
    await expect(page.getByRole("status").filter({ hasText: TEXT.ar.deleted(arabicName) })).toBeVisible();
    expect(page.url()).not.toContain(encodeURIComponent(arabicName));

    const cookie = (await context.cookies()).find((item) => item.name === "rdv_client_deleted");
    expect(cookie).toBeDefined();
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.path).toBe("/pro/clients");
    expect(cookie?.sameSite).toBe("Lax");
    // Une minute au plus (quelques secondes de marge pour la lenteur du test).
    expect((cookie?.expires ?? 0) - Date.now() / 1000).toBeLessThanOrEqual(61);
    expect((cookie?.expires ?? 0) - Date.now() / 1000).toBeGreaterThan(0);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 % (Nuit et safran), encadré ouvert : rien de coupé`, async ({
      page,
      baseURL,
    }) => {
      const email = await prepare(page, { theme: "NIGHT_SAFFRON", locale, baseURL });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
      await enlargeText(page);
      // Lignes des rendez-vous comprises : elles étaient écartées tant que la plage horaire débordait (BUG-018).
      expect(await layoutProblems(page)).toEqual([]);
      await openConfirm(page, TEXT[locale].action);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

/** Mots coupés en deux lignes dans `selector` (un mot entier doit tenir sur une ligne). */
async function brokenWords(page: Page, selector: string): Promise<string[]> {
  return page.evaluate((selector) => {
    const broken: string[] = [];
    const root = document.querySelector(selector);
    if (!root) return ["zone absente"];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      // Un mot composé peut passer à la ligne après son trait d'union (« rendez- / vous »), comme en typographie
      // française : chaque morceau est vérifié seul, trait d'union compris.
      for (const match of text.matchAll(/[^\s-]+-?/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
        if (tops.size > 1) broken.push(match[0]);
      }
    }
    return broken;
  }, selector);
}

// Revue + QA du 035 (18/12/2026) : à 320 px et police à 200 %, l'encadré coupe des mots en deux (« Supprime / r »,
// « redeviendro / nt », bouton « Oui, sup / prim / er ce clien / t », et en arabe « حذ / ف », « الزبو / ن ») :
// critère 12 de la maquette P8 (« aucun texte coupé »). `layoutProblems` ne le voit pas (`overflow-wrap: anywhere`).
// Corrigé le 18/12/2026 (encadré moins rembourré, corbeilles masquées sous 20 em).
test.describe("supprimer un client : 320 px et police à 200 %, aucun mot coupé (ajout QA)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : question, lignes et boutons de l'encadré sans mot coupé`, async ({ page, baseURL }) => {
      const email = await prepare(page, { theme: "CLAY", locale, baseURL });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
      await enlargeText(page);
      expect(await brokenWords(page, "[data-delete-zone]")).toEqual([]);
      await openConfirm(page, TEXT[locale].action);
      expect(await brokenWords(page, "[data-delete-confirm]")).toEqual([]);
    });
  }
});

// BUG-018 (18/12/2026) : à 320 px et police à 200 %, la plage horaire des lignes de rendez-vous de P8 (« À venir » et
// historique) restait sur une ligne et sortait de la carte. Attendu : elle passe à la ligne, sans mot coupé.
test.describe("fiche d'un client : lignes de rendez-vous à 320 px et police à 200 % (BUG-018)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : la plage horaire reste dans la carte, sans mot coupé`, async ({ page, baseURL }) => {
      const email = await prepare(page, { theme: "CLAY", locale, baseURL });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
      await enlargeText(page);
      await expect(page.locator("[data-list-row]")).toHaveCount(YOUSSEF_APPOINTMENTS.length);
      // Captures avant/après pour la revue, seulement sur demande (dossier hors du dépôt Git, par ex.
      // `docs/captures/BUG-018`) : `CAPTURES_DIR=… pnpm exec playwright test supprimer-un-client -g BUG-018`.
      const capturesDir = process.env.CAPTURES_DIR;
      if (capturesDir) {
        await page.screenshot({
          path: `${capturesDir}/p8-lignes-320px-200pc-${locale}-${test.info().project.name}.png`,
          fullPage: true,
        });
      }

      // Chaque morceau de texte visible des lignes (jour, plage, étiquettes, mode) reste dans la zone de texte de sa ligne : la marge
      // intérieure de la carte ne compte pas (avant la correction, la plage arabe y empiétait de 2 px sans en sortir).
      const escaping = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("[data-list-row]")].flatMap((row) => {
          const box = row.getBoundingClientRect();
          const style = getComputedStyle(row);
          const left = box.left + parseFloat(style.paddingLeft);
          const right = box.right - parseFloat(style.paddingRight);
          const parts = [...row.querySelectorAll<HTMLElement>("[aria-hidden=true], [aria-hidden=true] bdi")];
          return parts.flatMap((part) =>
            [...part.getClientRects()]
              .filter((rect) => rect.right > right + 1 || rect.left < left - 1)
              .map(() => (part.textContent ?? "").trim()),
          );
        }),
      );
      expect(escaping).toEqual([]);
      expect(await brokenWords(page, "section[aria-labelledby=p8-upcoming] ul")).toEqual([]);
      expect(await brokenWords(page, "#p8-history")).toEqual([]);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

test.describe("supprimer un client : axe dans les trois thèmes, encadré ouvert", () => {
  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`${theme} : aucune violation critique ou sérieuse`, async ({ page }) => {
      const email = await prepare(page, { theme });
      await page.goto(`/pro/clients/${clientIdOf(email, YOUSSEF)}`);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await openConfirm(page);
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});

// Ticket 048 : le nombre de rendez-vous à venir est revérifié au moment du « Oui ». Une réservation arrivée entre
// l'affichage et l'envoi : rien n'est supprimé, l'encadré redonne les nouveaux nombres avec une ligne en tête.
test.describe("supprimer un client : nombres revérifiés au moment du « Oui » (ticket 048)", () => {
  const changedLine = (page: Page) => ui.confirm(page).locator("[data-delete-changed]");

  test("fr : réservation arrivée pendant l'encadré : rien d'effacé, nouveaux nombres et ligne annoncée ; puis « Oui » supprime", async ({
    page,
  }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, YOUSSEF);
    await page.goto(`/pro/clients/${id}`);
    await openConfirm(page);
    await expect(changedLine(page)).toHaveCount(0);
    bookMeanwhile(id, at(12, 10));

    await ui.yes(page).click();
    const alert = page.getByRole("alert").filter({ hasText: CHANGED.fr });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 7 });
    await expect(ui.confirm(page).locator("li")).toHaveText([
      "Sa fiche, son numéro et ses 5 rendez-vous seront effacés.",
      "Ses 3 rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres.",
      TEXT.fr.noMessage(YOUSSEF),
    ]);
    // La ligne est en tête de l'encadré, avant la question.
    await expect(ui.confirm(page).locator(":scope > *").first()).toHaveAttribute("data-delete-changed", "");
    await expect(page.locator("[data-count=upcoming] dd")).toHaveText("3");
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
    // L'annonce quitte l'adresse : recharger ne remontre pas la ligne.
    await expect(page).toHaveURL(new RegExp(`/pro/clients/${id}\\?supprimer$`));

    // Confirmé de nouveau, avec les nouveaux nombres : supprimé.
    await ui.yes(page).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.deleted(YOUSSEF) })).toBeVisible();
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
  });

  test("« Non » après le refus referme l'encadré ; rouvert, il n'a plus la ligne ; recharger non plus", async ({
    page,
  }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, YOUSSEF);
    await page.goto(`/pro/clients/${id}`);
    await openConfirm(page);
    bookMeanwhile(id, at(12, 10));
    await ui.yes(page).click();
    await expect(changedLine(page)).toBeVisible();

    await ui.no(page).click();
    await expect(ui.confirm(page)).toHaveCount(0);
    await expect(ui.trigger(page)).toBeFocused();
    await openConfirm(page);
    await expect(changedLine(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.question(YOUSSEF) })).toBeFocused();

    await page.goto(`/pro/clients/${id}?supprimer`);
    await expect(ui.confirm(page)).toBeVisible();
    await expect(changedLine(page)).toHaveCount(0);
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 7 });
  });

  test("un rendez-vous annulé pendant l'encadré ne bloque pas : « Oui » supprime", async ({ page }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, YOUSSEF);
    await page.goto(`/pro/clients/${id}`);
    await openConfirm(page);
    runSql(
      `UPDATE "Appointment" SET "status" = 'CANCELLED', "cancelledBy" = 'CLIENT', "cancelledAt" = now() ` +
        `WHERE "id" = '${upcomingAppointmentOf(id)}';`,
    );
    await ui.yes(page).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.fr.deleted(YOUSSEF) })).toBeVisible();
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
  });

  test("ar : ligne en arabe, nouveaux nombres, de droite à gauche, axe", async ({ page, baseURL }) => {
    const email = await prepare(page, { theme: "INK", locale: "ar", baseURL });
    const id = clientIdOf(email, YOUSSEF);
    await page.goto(`/pro/clients/${id}`);
    await openConfirm(page, TEXT.ar.action);
    bookMeanwhile(id, at(12, 10));

    await ui.yes(page, TEXT.ar.yes).click();
    const alert = page.getByRole("alert").filter({ hasText: CHANGED.ar });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(ui.confirm(page).locator("li")).toHaveText([
      "ستُحذف البطاقة والرقم و5 مواعيد.",
      "ستُحذف 3 مواعيد قادمة، وتصبح أوقاتها متاحة من جديد.",
      TEXT.ar.noMessage(YOUSSEF),
    ]);
    expect(storedCounts(email)).toEqual({ clients: 2, appointments: 7 });
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);

    await ui.yes(page, TEXT.ar.yes).click();
    await expect(page.getByRole("status").filter({ hasText: TEXT.ar.deleted(YOUSSEF) })).toBeVisible();
    expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
  });

  test("sans JavaScript : même règle, la page de confirmation se réaffiche avec les nouveaux nombres", async ({
    browser,
    page: signedInPage,
    baseURL,
  }) => {
    const email = await prepare(signedInPage);
    const id = clientIdOf(email, YOUSSEF);
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      storageState: await signedInPage.context().storageState(),
    });
    try {
      const page = await context.newPage();
      await useOwnClientIp(page);
      await page.goto(`/pro/clients/${id}?supprimer`);
      await expect(ui.confirm(page).locator("li")).toHaveText([
        TEXT.fr.effect4,
        TEXT.fr.upcoming2,
        TEXT.fr.noMessage(YOUSSEF),
      ]);
      bookMeanwhile(id, at(12, 10));

      await ui.yes(page).click();
      await expect(page).toHaveURL(new RegExp(`/pro/clients/${id}\\?supprimer&verifier=1$`));
      await expect(changedLine(page)).toHaveText(CHANGED.fr);
      await expect(ui.confirm(page).locator("li").nth(1)).toHaveText(
        "Ses 3 rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres.",
      );
      expect(storedCounts(email)).toEqual({ clients: 2, appointments: 7 });

      await ui.yes(page).click();
      await expect(page).toHaveURL(/\/pro\/clients\?supprime=1$/);
      await expect(page.locator("main")).toContainText(TEXT.fr.deleted(YOUSSEF));
      expect(storedCounts(email)).toEqual({ clients: 1, appointments: 2 });
    } finally {
      await context.close();
    }
  });
});

test.describe("supprimer un client : ligne du refus à 320 px et police à 200 % (ticket 048)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : rien ne déborde, aucun mot coupé`, async ({ page, baseURL }) => {
      const email = await prepare(page, { theme: "CLAY", locale, baseURL });
      const id = clientIdOf(email, YOUSSEF);
      await page.setViewportSize({ width: 320, height: 640 });
      // Sans JavaScript côté page : l'adresse du refus, telle que la redirection la donne.
      bookMeanwhile(id, at(12, 10));
      await page.goto(`/pro/clients/${id}?supprimer&verifier=1`);
      await enlargeText(page);
      await expect(ui.confirm(page).locator("[data-delete-changed]")).toHaveText(CHANGED[locale]);
      await page.addStyleTag({
        content:
          "section[aria-labelledby=p8-upcoming], section[aria-labelledby=p8-history-title] { display: none; }",
      });
      expect(await layoutProblems(page)).toEqual([]);
      expect(await brokenWords(page, "[data-delete-confirm]")).toEqual([]);
    });
  }
});
