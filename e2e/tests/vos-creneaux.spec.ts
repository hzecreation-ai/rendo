import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  runSql,
} from "./helpers/database";
import { blockingAxeViolations, horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";
import { enlargeText } from "./support/page-checks";

// Ticket 010 : écran P3 « Vos créneaux » (durée, propositions, semaine, visio ou sur place), fr et ar, trois thèmes.

const SLOTS_PATH = "/pro/creneaux";
/** Écran ouvert après P3 à la première mise en route : l'agenda (ticket 011-b, décision 38). */
const AFTER_SLOTS = /\/pro$/;
const DAYS_FR = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const DAYS_AR = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** Nouveau compte avec un profil complet (P2 fait), puis P3. */
async function openSlots(
  page: Page,
  options: { theme?: ProfessionalTheme; locale?: "fr" | "ar"; baseURL?: string } = {},
): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(SLOTS_PATH);
  await expect(page.locator("h1")).toBeFocused();
  return email;
}

/** Encadré des erreurs de l'écran (et non la zone d'annonce des changements de page de Next.js). */
const summaryBox = (page: Page) => page.locator("main [role=alert]");

const ui = {
  save: (page: Page) => page.getByRole("button", { name: "Enregistrer" }),
  preset: (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`) }),
  start: (page: Page, day: string, n = 1) => page.getByLabel(`Début, ${day}, plage ${n}`, { exact: true }),
  end: (page: Page, day: string, n = 1) => page.getByLabel(`Fin, ${day}, plage ${n}`, { exact: true }),
  add: (page: Page, day: string) =>
    page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { level: 3, name: day }) })
      .getByRole("button", {
        name: "Ajouter une plage",
      }),
  day: (page: Page, day: string) =>
    page
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { level: 3, name: day, exact: true }) }),
};

test.describe("P3 en français", () => {
  test("arrivée : 60 min, rien de coché, les 7 jours du lundi au dimanche, aucune mention de fuseau", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await openSlots(page);
    await expect(page).toHaveTitle("Vos créneaux · Rendo");
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "clay");
    await expect(page.getByText("Étape 2 sur 2\u00A0: vos créneaux")).toBeVisible();
    // Barre de progression : 2 segments, tous deux remplis (ticket 011-b).
    await expect(page.locator("header ol li")).toHaveCount(2);
    await expect(page.locator("header ol li.bg-primary")).toHaveCount(2);
    await expect(page.getByRole("radio", { name: "60 min" })).toBeChecked();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
    for (const name of ["En semaine, en journée", "En semaine, le soir", "Le samedi matin"]) {
      await expect(ui.preset(page, name)).not.toBeChecked();
    }
    await expect(page.getByText("Du lundi au vendredi, 9 h –\u2060 12 h et 14 h –\u2060 18 h")).toBeVisible();
    await expect(page.getByText("Du lundi au vendredi, 18 h –\u2060 21 h")).toBeVisible();
    await expect(page.getByText("9 h –\u2060 13 h", { exact: true })).toBeVisible();
    // Jours : titres de niveau 3, lundi d'abord, avec une majuscule à l'écran.
    const days = page.getByRole("heading", { level: 3 });
    await expect(days).toHaveText(DAYS_FR.map((day) => day.toLowerCase()));
    expect(
      await days.first().evaluate((element) => getComputedStyle(element, "::first-letter").textTransform),
    ).toBe("uppercase");
    await expect(page.getByText("Aucune plage", { exact: true })).toHaveCount(7);
    await expect(page.locator("main")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    expect(errors).toEqual([]);
  });

  test("chemin le plus court : cocher une proposition, puis « Enregistrer » ; rien n'est perdu au retour", async ({
    page,
  }) => {
    await openSlots(page);
    await ui.preset(page, "En semaine, en journée").check();
    for (const day of DAYS_FR.slice(0, 5).map((name) => name.toLowerCase())) {
      await expect(ui.start(page, day, 1)).toHaveValue("09:00");
      await expect(ui.end(page, day, 1)).toHaveValue("12:00");
      await expect(ui.start(page, day, 2)).toHaveValue("14:00");
      await expect(ui.end(page, day, 2)).toHaveValue("18:00");
    }
    await expect(page.getByRole("radio", { name: "Visio" })).toHaveCount(10);
    for (const radio of await page.getByRole("radio", { name: "Visio" }).all())
      await expect(radio).toBeChecked();
    await expect(ui.day(page, "samedi")).toContainText("Aucune plage");

    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);

    // Retour sur P3 : la semaine enregistrée revient, la case est cochée.
    await page.goto(SLOTS_PATH);
    await expect(ui.preset(page, "En semaine, en journée")).toBeChecked();
    await expect(ui.start(page, "vendredi", 2)).toHaveValue("14:00");
    await expect(page.getByRole("radio", { name: "Visio" })).toHaveCount(10);
  });

  test("décocher retire les plages de la proposition ; changer une heure décoche la case", async ({
    page,
  }) => {
    await openSlots(page);
    const daytime = ui.preset(page, "En semaine, en journée");
    await daytime.check();
    await daytime.uncheck();
    await expect(page.getByText("Aucune plage", { exact: true })).toHaveCount(7);

    await daytime.check();
    await ui.end(page, "mardi", 1).selectOption("11:00");
    await expect(daytime).not.toBeChecked();
    await expect(ui.start(page, "mardi", 1)).toHaveValue("09:00");
    // Recocher n'ajoute pas ce qui chevaucherait la plage changée (message), et la case reste cochée.
    await daytime.check();
    await expect(
      page.getByText("Certaines plages n'ont pas été ajoutées\u00A0: elles chevauchaient les vôtres."),
    ).toBeVisible();
    await expect(daytime).toBeChecked();
    await expect(ui.day(page, "mardi").getByRole("group")).toHaveCount(2);
    await expect(ui.day(page, "lundi").getByRole("group")).toHaveCount(2);
    // Décocher retire les plages inchangées de la proposition, jamais la plage changée.
    await daytime.uncheck();
    await expect(ui.day(page, "lundi")).toContainText("Aucune plage");
    await expect(ui.day(page, "mardi").getByRole("group")).toHaveCount(1);
    await expect(ui.start(page, "mardi", 1)).toHaveValue("09:00");
    await expect(ui.end(page, "mardi", 1)).toHaveValue("11:00");
  });

  test("garde : un compte sans profil complet est renvoyé sur P2", async ({ page }) => {
    await signIn(page);
    await page.goto(SLOTS_PATH);
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("propositions cumulées ; une plage déjà là est gardée (message), la case reste cochée", async ({
    page,
  }) => {
    await openSlots(page);
    await ui.add(page, "mardi").click();
    await expect(ui.start(page, "mardi")).toBeFocused();
    await ui.start(page, "mardi").selectOption("10:00");
    await ui.end(page, "mardi").selectOption("11:00");
    const daytime = ui.preset(page, "En semaine, en journée");
    await daytime.check();
    await expect(
      page.getByText("Certaines plages n'ont pas été ajoutées\u00A0: elles chevauchaient les vôtres."),
    ).toBeVisible();
    await expect(daytime).toBeChecked();
    await expect(ui.start(page, "mardi", 1)).toHaveValue("10:00");
    await expect(ui.start(page, "mardi", 2)).toHaveValue("14:00");
    await ui.preset(page, "En semaine, le soir").check();
    await ui.preset(page, "Le samedi matin").check();
    await expect(ui.start(page, "lundi", 3)).toHaveValue("18:00");
    await expect(ui.start(page, "samedi", 1)).toHaveValue("09:00");
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
  });

  test("visio ou sur place : un geste par plage, « Tout sur place » annoncé, modes mêlés gardés", async ({
    page,
  }) => {
    await openSlots(page);
    await ui.preset(page, "Le samedi matin").check();
    await ui.add(page, "samedi").click();
    const morning = page.getByRole("group", { name: /^Visio ou sur place, samedi, 9\sh\s–\u2060\s13\sh$/ });
    const afternoon = page.getByRole("group", {
      name: /^Visio ou sur place, samedi, 13\sh\s–\u2060\s16\sh$/,
    });
    await expect(afternoon.getByRole("radio", { name: "Visio" })).toBeChecked();
    await morning.getByRole("radio", { name: "Sur place" }).check();
    await expect(morning.getByRole("radio", { name: "Sur place" })).toBeChecked();
    await expect(afternoon.getByRole("radio", { name: "Visio" })).toBeChecked();

    await page.getByRole("button", { name: "Tout sur place" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Toutes les plages sont sur place." }),
    ).toBeAttached();
    await expect(afternoon.getByRole("radio", { name: "Sur place" })).toBeChecked();
    await page.getByRole("button", { name: "Tout en visio" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Toutes les plages sont en visio." }),
    ).toBeAttached();
    await morning.getByRole("radio", { name: "Sur place" }).check();

    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    await expect(morning.getByRole("radio", { name: "Sur place" })).toBeChecked();
    await expect(afternoon.getByRole("radio", { name: "Visio" })).toBeChecked();
    // Changer le mode d'une plage ne décoche pas la case de sa proposition.
    await expect(ui.preset(page, "Le samedi matin")).toBeChecked();
  });

  test("« Enregistrer » sans plage : encadré noRange, focus dessus, rien n'est envoyé", async ({ page }) => {
    await openSlots(page);
    const posts: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST") posts.push(request.url());
    });
    await ui.save(page).click();
    const alert = page
      .getByRole("alert")
      .filter({ hasText: "Ajoutez au moins une plage, ou cochez une proposition." });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    expect(posts).toEqual([]);
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
  });

  test("contrôles : fin avant début, chevauchement ; plages qui se touchent acceptées", async ({ page }) => {
    await openSlots(page);
    // Lundi : 9 h – 12 h puis 12 h – 15 h (se touchent), puis 14 h – 16 h (chevauche).
    await ui.add(page, "lundi").click();
    await ui.add(page, "lundi").click();
    await expect(ui.start(page, "lundi", 2)).toHaveValue("12:00");
    await expect(ui.end(page, "lundi", 2)).toHaveValue("15:00");
    await ui.add(page, "lundi").click();
    await ui.start(page, "lundi", 3).selectOption("14:00");
    await ui.end(page, "lundi", 3).selectOption("16:00");
    // Mardi : fin avant début. (Heure vide ou hors quart d'heure : impossibles depuis les listes, décision 37.)
    await ui.add(page, "mardi").click();
    await ui.start(page, "mardi").selectOption("14:00");
    await ui.end(page, "mardi").selectOption("12:00");

    await ui.save(page).click();
    const summary = summaryBox(page).filter({ hasText: "Vérifiez vos créneaux\u00A0:" });
    await expect(summary).toBeFocused();
    await expect(summary.getByRole("link")).toHaveText([
      "Le lundi\u00A0: deux plages se chevauchent.",
      "Le mardi\u00A0: une heure de fin est à corriger.",
    ]);
    await expect(
      page.getByText("Cette plage chevauche celle de 12 h –\u2060 15 h. Changez l'une des deux."),
    ).toBeVisible();
    await expect(page.getByText("L'heure de fin doit être après l'heure de début.")).toBeVisible();
    await expect(ui.start(page, "lundi", 3)).toHaveAttribute("aria-invalid", "true");
    await expect(ui.start(page, "lundi", 2)).not.toHaveAttribute("aria-invalid", "true");

    // Le lien de l'encadré mène à la plage fautive.
    await summary.getByRole("link", { name: "Le mardi\u00A0: une heure de fin est à corriger." }).click();
    await expect(ui.start(page, "mardi")).toBeFocused();

    // Corrigé : tout passe (les plages qui se touchent sont acceptées).
    await ui.start(page, "lundi", 3).selectOption("15:00");
    await ui.end(page, "mardi").selectOption("18:00");
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
  });

  test("minuit : de 0 h à 24 h vaut la journée entière, gardée telle quelle", async ({ page }) => {
    await openSlots(page);
    await ui.add(page, "dimanche").click();
    await ui.start(page, "dimanche").selectOption("00:00");
    // Dernier choix de la liste des fins : « 24 h » (minuit) ; la liste des débuts s'arrête à 23 h 45.
    await expect(ui.end(page, "dimanche").locator("option").last()).toHaveText("24 h");
    await expect(ui.start(page, "dimanche").locator("option").last()).toHaveText("23 h 45");
    await ui.end(page, "dimanche").selectOption("24:00");
    await expect(
      page.getByRole("button", { name: /^Retirer la plage du dimanche, 0\sh\s–\u2060\s24\sh$/ }),
    ).toBeVisible();
    // « Ajouter une plage » après une plage qui finit à minuit : 9 h – 12 h (chevauchement signalé ensuite).
    await ui.add(page, "dimanche").click();
    await expect(ui.start(page, "dimanche", 2)).toHaveValue("09:00");
    await page.getByRole("button", { name: /^Retirer la plage du dimanche, 9\sh\s–\u2060\s12\sh$/ }).click();
    await expect(ui.add(page, "dimanche")).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "Plage retirée." })).toBeAttached();
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    await expect(ui.start(page, "dimanche")).toHaveValue("00:00");
    await expect(ui.end(page, "dimanche")).toHaveValue("24:00");
  });

  test("plage plus courte qu'un rendez-vous : avertissement non bloquant, durée gardée", async ({ page }) => {
    await openSlots(page);
    await ui.add(page, "vendredi").click();
    await ui.end(page, "vendredi").selectOption("10:00");
    await page.getByRole("radio", { name: "120 min" }).check();
    const warning = page.getByText(
      "Cette plage est plus courte qu'un rendez-vous de 120 min\u00A0: aucun client ne pourra la réserver.",
    );
    await expect(warning).toBeVisible();
    await page.getByRole("radio", { name: "60 min" }).check();
    await expect(warning).toBeHidden();
    await page.getByRole("radio", { name: "90 min" }).check();
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    await expect(page.getByRole("radio", { name: "90 min" })).toBeChecked();
  });

  // BUG-011 : réseau coupé pendant l'envoi alors que le navigateur se croit en ligne (réseau mobile faible).
  test("BUG-011 : coupure pendant l'envoi (en ligne) : encadré d'échec, tout est gardé ; puis « Enregistrer »", async ({
    page,
    context,
  }) => {
    await openSlots(page);
    await ui.preset(page, "Le samedi matin").check();
    // Page prise en main : le message « hors ligne » n'apparaît qu'avec les scripts.
    const offline = page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.");
    await context.setOffline(true);
    await expect(offline).toBeVisible();
    await context.setOffline(false);
    await expect(offline).toHaveCount(0);
    await page.route("**/*", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    await ui.save(page).click();
    await expect(
      page.getByText("Vos créneaux n'ont pas pu être enregistrés. Réessayez dans un instant."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await expect(ui.start(page, "samedi")).toHaveValue("09:00");
    await page.unroute("**/*");
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
  });

  test("hors ligne : message, rien ne part, tout est gardé", async ({ page, context }) => {
    await openSlots(page);
    await ui.preset(page, "Le samedi matin").check();
    await context.setOffline(true);
    await ui.save(page).click();
    await expect(
      page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await expect(ui.start(page, "samedi")).toHaveValue("09:00");
    await context.setOffline(false);
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
  });

  test("« Retour » : P2 avec le profil rempli, puis « Continuer » revient sur P3", async ({ page }) => {
    const email = await openSlots(page);
    await page.getByRole("link", { name: "Retour" }).click();
    await expect(page).toHaveURL(/\/pro\/profil\?depuis=creneaux$/);
    await expect(page.getByLabel("Votre nom", { exact: true })).toHaveValue("Professionnel e2e");
    await expect(page.getByLabel("Votre numéro WhatsApp")).not.toHaveValue("");
    await page.getByLabel("Votre nom", { exact: true }).fill("Professionnel corrigé");
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    // Une fois des créneaux enregistrés, un profil complet ne rouvre pas P2 (avant : BUG-058, `retour-mise-en-route`).
    addWeeklyAvailability(email);
    await page.goto("/pro/profil");
    await expect(page).toHaveURL(/\/pro$/);
  });

  test("au clavier seul : durée, case, mode, ajout, enregistrement", async ({ page, isMobile }) => {
    test.skip(isMobile, "clavier : sur ordinateur");
    await openSlots(page);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("radio", { name: "60 min" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "90 min" })).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(ui.preset(page, "En semaine, en journée")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(ui.preset(page, "En semaine, en journée")).toBeChecked();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Tout en visio" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Tout sur place" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ui.start(page, "lundi", 1)).toBeFocused();
    // Liste d'heures : taper « 14 » va à « 14 h ».
    await page.keyboard.type("14");
    await expect(ui.start(page, "lundi", 1)).toHaveValue("14:00");
    // La recherche par lettres de la liste repart de zéro après une courte pause.
    await page.waitForTimeout(1200);
    await page.keyboard.type("9");
    await expect(ui.start(page, "lundi", 1)).toHaveValue("09:00");
    await page.keyboard.press("Tab");
    await expect(ui.end(page, "lundi", 1)).toBeFocused();
    await page.keyboard.press("Tab");
    // Sur ordinateur : le mode avant la corbeille (ordre de l'écran).
    await expect(
      page.getByRole("group", { name: /lundi, 9\sh/ }).getByRole("radio", { name: "Visio" }),
    ).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("group", { name: /lundi, 9\sh/ }).getByRole("radio", { name: "Sur place" }),
    ).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /^Retirer la plage du lundi, 9\sh/ })).toBeFocused();
    await ui.add(page, "dimanche").focus();
    await page.keyboard.press("Enter");
    await expect(ui.start(page, "dimanche")).toBeFocused();
    await ui.save(page).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(AFTER_SLOTS);
  });

  test("réseau lent : une case cochée avant le chargement des scripts remplit la semaine", async ({
    page,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    let isDelayed = true;
    await page.route("**/_next/static/**/*.js", async (route) => {
      if (isDelayed) await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.goto(SLOTS_PATH, { waitUntil: "commit" });
    await page.getByRole("radio", { name: "30 min" }).check();
    await ui.preset(page, "Le samedi matin").check();
    isDelayed = false;
    await expect(ui.start(page, "samedi")).toHaveValue("09:00", { timeout: 15_000 });
    await expect(page.getByRole("radio", { name: "30 min" })).toBeChecked();
    await expect(ui.preset(page, "Le samedi matin")).toBeChecked();
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    await expect(page.getByRole("radio", { name: "30 min" })).toBeChecked();
  });
});

test.describe("P3 : listes d'heures (décision 37)", () => {
  // Navigateur en anglais des États-Unis : un champ d'heure du système y montrait « AM/PM ».
  test.use({ locale: "en-US" });

  test("96 choix par liste, jamais « AM/PM », fin « 00:00 » absente", async ({ page }) => {
    await openSlots(page);
    await ui.preset(page, "Le samedi matin").check();
    const start = ui.start(page, "samedi");
    const end = ui.end(page, "samedi");
    await expect(start.locator("option")).toHaveCount(96);
    await expect(end.locator("option")).toHaveCount(96);
    await expect(start.locator("option").first()).toHaveText("0 h");
    await expect(end.locator("option").first()).toHaveText("0 h 15");
    await expect(end.locator("option[value='00:00']")).toHaveCount(0);
    await expect(start.locator("option[value='24:00']")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/\b(AM|PM)\b/);
  });

  test("ancienne donnée hors liste : montrée en premier choix, refusée, puis corrigée", async ({ page }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    runSql(
      `INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal", "mode") ` +
        `SELECT gen_random_uuid(), p."id", 1, '09:07', '12:00', 'VIDEO' FROM "Professional" p ` +
        `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}';`,
    );
    await page.goto(SLOTS_PATH);
    const start = ui.start(page, "lundi");
    await expect(start).toHaveValue("09:07");
    await expect(start.locator("option").first()).toHaveText("9 h 07");
    await expect(start.locator("option")).toHaveCount(97);
    await ui.save(page).click();
    await expect(
      summaryBox(page).getByRole("link", { name: "Le lundi\u00A0: une heure n'est pas au quart d'heure." }),
    ).toBeVisible();
    await start.selectOption("09:15");
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    await expect(ui.start(page, "lundi")).toHaveValue("09:15");
    await expect(ui.start(page, "lundi").locator("option")).toHaveCount(96);
  });
});

test.describe("P3 sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("sans plage : erreur renvoyée ; case cochée : appliquée par le serveur et enregistrée", async ({
    page,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    await page.goto(SLOTS_PATH);
    await ui.save(page).click();
    await expect(page.getByText("Ajoutez au moins une plage, ou cochez une proposition.")).toBeVisible();
    await ui.preset(page, "En semaine, le soir").check();
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    await expect(ui.preset(page, "En semaine, le soir")).toBeChecked();
    await expect(ui.start(page, "jeudi")).toHaveValue("18:00");
  });

  test("le serveur refait les contrôles : heure hors quart d'heure refusée, rien n'est enregistré", async ({
    page,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    await page.goto(SLOTS_PATH);
    await ui.preset(page, "Le samedi matin").check();
    await page.getByRole("radio", { name: "30 min" }).check();
    await ui.save(page).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
    await page.goto(SLOTS_PATH);
    // Navigateur contourné : une heure hors liste est glissée dans la liste.
    await ui.end(page, "samedi").evaluate((select: HTMLSelectElement) => {
      select.add(new Option("13:07", "13:07", true, true));
    });
    await page.getByRole("radio", { name: "45 min" }).check();
    await ui.save(page).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await expect(
      page.getByRole("link", { name: "Le samedi\u00A0: une heure n'est pas au quart d'heure." }),
    ).toBeVisible();
    await expect(
      page.getByText("Choisissez une heure au quart d'heure près, par exemple 9 h 15 ou 9 h 30."),
    ).toBeVisible();
    // La saisie refusée est gardée à l'écran ; la semaine enregistrée, elle, n'a pas changé.
    await expect(ui.end(page, "samedi")).toHaveValue("13:07");
    await page.goto(SLOTS_PATH);
    await expect(ui.end(page, "samedi")).toHaveValue("13:00");
    await expect(page.getByRole("radio", { name: "30 min" })).toBeChecked();
  });
});

test.describe("P3 en arabe", () => {
  test("textes, jours du lundi au dimanche, heures de gauche à droite, enregistrement", async ({
    page,
    baseURL,
  }) => {
    await openSlots(page, { locale: "ar", baseURL });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle("أوقاتكم المتاحة · Rendo");
    await expect(page.getByRole("heading", { level: 1, name: "أوقاتكم المتاحة" })).toBeVisible();
    await expect(page.getByText("الخطوة 2 من 2: أوقاتكم المتاحة")).toBeVisible();
    // Barre de progression : 2 segments, tous deux remplis (ticket 011-b, ajout QA).
    await expect(page.locator("header ol li")).toHaveCount(2);
    await expect(page.locator("header ol li.bg-primary")).toHaveCount(2);
    await expect(page.getByRole("heading", { level: 3 })).toHaveText(DAYS_AR);
    await expect(page.getByRole("radio", { name: "60 دقيقة" })).toBeChecked();
    await expect(page.getByText("من الاثنين إلى الجمعة، ⁦09:00 –⁠ 12:00⁩ و⁦14:00 –⁠ 18:00⁩")).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/GMT|المغرب/);

    await page.getByRole("checkbox", { name: /^صباح السبت/ }).check();
    const start = page.getByLabel("البداية، السبت، الفترة 1", { exact: true });
    const end = page.getByLabel("النهاية، السبت، الفترة 1", { exact: true });
    await expect(start).toHaveValue("09:00");
    // Début à gauche, aussi en arabe.
    expect((await start.boundingBox())!.x).toBeLessThan((await end.boundingBox())!.x);
    await expect(page.getByRole("group", { name: "فيديو أو حضوريًا، السبت، ⁦09:00 –⁠ 13:00⁩" })).toBeVisible();
    await page.getByRole("button", { name: "الكل حضوريًا" }).click();
    await expect(page.getByRole("radio", { name: "حضوريًا" })).toBeChecked();

    await page.getByRole("button", { name: "حفظ" }).click();
    await expect(page).toHaveURL(AFTER_SLOTS);
  });

  test("erreurs en arabe : encadré et messages", async ({ page, baseURL }) => {
    await openSlots(page, { locale: "ar", baseURL });
    await page.getByRole("button", { name: "حفظ" }).click();
    await expect(summaryBox(page)).toHaveText("أضيفوا فترة واحدة على الأقل، أو اختاروا اقتراحًا.");
    await page.getByRole("button", { name: "إضافة فترة" }).first().click();
    await page.getByLabel("النهاية، الاثنين، الفترة 1", { exact: true }).selectOption("08:00");
    await page.getByRole("button", { name: "حفظ" }).click();
    await expect(
      page.getByRole("link", { name: "يوم الاثنين: يجب تصحيح ساعة نهاية إحدى الفترات." }),
    ).toBeVisible();
    await expect(page.getByText("يجب أن تكون ساعة النهاية بعد ساعة البداية.")).toBeVisible();
  });
});

test.describe("P3 dans les trois thèmes (axe, petit écran)", () => {
  for (const [stored, set] of [
    ["CLAY", "clay"],
    ["NIGHT_SAFFRON", "night-saffron"],
    ["INK", "ink"],
  ] as Array<[ProfessionalTheme, string]>) {
    for (const locale of ["fr", "ar"] as const) {
      test(`${set}, ${locale} : axe sans violation bloquante, semaine remplie et erreurs`, async ({
        page,
        baseURL,
      }) => {
        await openSlots(page, { theme: stored, locale, baseURL });
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", set);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await page.getByRole("checkbox").first().check();
        await page.getByRole("checkbox").last().check();
        await page
          .getByRole("radio", { name: locale === "fr" ? "Sur place" : "حضوريًا" })
          .first()
          .check();
        await page
          .getByRole("button", { name: locale === "fr" ? "Ajouter une plage" : "إضافة فترة" })
          .last()
          .click();
        await page
          .getByLabel(locale === "fr" ? "Fin, dimanche, plage 1" : "النهاية، الأحد، الفترة 1")
          .selectOption("08:00");
        await page.getByRole("button", { name: locale === "fr" ? "Enregistrer" : "حفظ" }).click();
        await expect(summaryBox(page)).toBeFocused();
        expect(await blockingAxeViolations(page)).toEqual([]);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      });
    }
  }

  // Recette PO du 15/12/2026 : une plage se coupait après le tiret (« 9 h – » puis « 12 h »).
  test("détail des propositions : une plage ne se coupe pas en fin de ligne (fr et ar, ordinateur, téléphone, 320 px)", async ({
    page,
    baseURL,
  }) => {
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await openSlots(page, { locale, baseURL });
      // À 320 px avec un texte à 200 %, une plage ne tient plus sur la ligne de la carte : elle se coupe alors
      // plutôt que de déborder (test « rien ne déborde » ci-dessous).
      const sizes = [
        { width: page.viewportSize()!.width, fontSize: "100%" },
        { width: 320, fontSize: "100%" },
        { width: 320, fontSize: "125%" },
      ];
      for (const { width, fontSize } of sizes) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate((size) => (document.documentElement.style.fontSize = size), fontSize);
        const result = await page.evaluate(() => {
          // Plages écrites par le code : « 9 h – 12 h », « 14 h 30 – 18 h », « 09:00 – 12:00 ».
          const pattern =
            /\d{1,2}(?::\d\d|\u00a0h(?:\u00a0\d\d)?)\u00a0–\u2060\u00a0\d{1,2}(?::\d\d|\u00a0h(?:\u00a0\d\d)?)/g;
          const broken: string[] = [];
          let count = 0;
          // Chaque plage est dans son propre élément, avec sa seule coupure permise (`<wbr>`, BUG-059).
          for (const allowedBreak of document.querySelectorAll("main label wbr")) {
            const element = allowedBreak.parentElement!;
            const [written] = (element.textContent ?? "").match(pattern) ?? [];
            if (!written) continue;
            count += 1;
            const range = document.createRange();
            range.selectNodeContents(element);
            const tops = new Set(
              [...range.getClientRects()]
                .filter(({ width }) => width > 0)
                .map((rect) => Math.round(rect.top)),
            );
            if (tops.size > 1) broken.push(written);
          }
          return { count, broken };
        });
        // Quatre plages dans les détails : 9–12, 14–18, 18–21, 9–13.
        expect(result.count, `${locale} ${width} px ${fontSize}`).toBe(4);
        expect(result.broken, `${locale} ${width} px ${fontSize}`).toEqual([]);
      }
    }
  });

  test("320 px et texte à 200 % (Nuit et safran, la police la plus large) : rien ne déborde", async ({
    page,
    baseURL,
  }) => {
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await page.setViewportSize({ width: 320, height: 640 });
      await openSlots(page, { theme: "NIGHT_SAFFRON", locale, baseURL });
      await enlargeText(page);
      await page.getByRole("checkbox").first().check();
      await page
        .getByRole("button", { name: locale === "fr" ? "Ajouter une plage" : "إضافة فترة" })
        .last()
        .click();
      expect(await horizontalOverflow(page), locale).toBeLessThanOrEqual(0);
      const save = page.getByRole("button", { name: locale === "fr" ? "Enregistrer" : "حفظ" });
      await save.scrollIntoViewIfNeeded();
      await expect(save).toBeInViewport();
    }
  });

  // BUG-007 : à 320 px et 200 %, le mot le plus long d'un lien de l'encadré (« chevauchent. ») élargissait la
  // colonne au-delà du cadre ; la page ne défilait pas de côté (`scrollWidth` = 320), mais la fin des mots était
  // rognée par le bord. On mesure donc chaque ligne du texte (`Range.getClientRects()`), pas seulement la page.
  for (const [stored, set] of [
    ["CLAY", "clay"],
    ["NIGHT_SAFFRON", "night-saffron"],
    ["INK", "ink"],
  ] as Array<[ProfessionalTheme, string]>) {
    test(`encadré des erreurs à 320 px et 200 %, ${set} : tout le texte reste dans le cadre (fr et ar)`, async ({
      page,
      baseURL,
    }) => {
      // Deux connexions (fr puis ar) dans le même test : plus long que la moyenne sur WebKit.
      test.slow();
      for (const locale of ["fr", "ar"] as const) {
        const fr = locale === "fr";
        const day = fr ? "mercredi" : "الأربعاء";
        await page.context().clearCookies();
        await page.setViewportSize({ width: 320, height: 640 });
        await openSlots(page, { theme: stored, locale, baseURL });
        await enlargeText(page);
        // Mercredi : deux plages qui se chevauchent ; dimanche : une fin avant le début.
        const add = (weekday: string) =>
          page
            .getByRole("listitem")
            .filter({ has: page.getByRole("heading", { level: 3, name: weekday }) })
            .getByRole("button", { name: fr ? "Ajouter une plage" : "إضافة فترة" });
        await add(day).click();
        await add(day).click();
        await page
          .getByLabel(fr ? `Début, ${day}, plage 2` : `البداية، ${day}، الفترة 2`, { exact: true })
          .selectOption("10:00");
        await add(fr ? "dimanche" : "الأحد").click();
        await page
          .getByLabel(fr ? "Fin, dimanche, plage 1" : "النهاية، الأحد، الفترة 1", { exact: true })
          .selectOption("08:00");
        await page.getByRole("button", { name: fr ? "Enregistrer" : "حفظ" }).click();
        await expect(summaryBox(page)).toBeFocused();
        await expect(summaryBox(page).getByRole("link")).toHaveCount(2);

        // Mesure avec la police du thème chargée (sa largeur fait le défaut).
        await page.evaluate(() => document.fonts.ready);
        const outside = await summaryBox(page).evaluate((box) => {
          const style = getComputedStyle(box);
          const frame = box.getBoundingClientRect();
          // Intérieur du cadre : sans la bordure ni la marge intérieure (le texte ne touche pas le bord).
          const left = frame.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
          const right = frame.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
          const found: string[] = [];
          const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
              if (rect.width === 0) continue;
              if (rect.left < left - 0.5 || rect.right > right + 0.5) {
                found.push(
                  `« ${node.textContent} » : ${Math.round(rect.left)}–${Math.round(rect.right)} hors de ${Math.round(left)}–${Math.round(right)}`,
                );
              }
            }
          }
          return found;
        });
        expect(outside, `${set}, ${locale}`).toEqual([]);
        expect(await horizontalOverflow(page), `${set}, ${locale}`).toBeLessThanOrEqual(0);
      }
    });
  }
});
