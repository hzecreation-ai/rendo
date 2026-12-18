import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addClientWithAppointments,
  addManyClients,
  type ClientAppointmentSpec,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
} from "./helpers/database";
import { blockingAxeViolations, signIn, useOwnClientIp } from "./helpers/pro-login";
import { layoutProblems } from "./support/page-checks";

// Ticket 019 : écrans P7 « Vos clients » et P8 « Fiche d'un client » (maquettes p7-clients et p8-fiche-client,
// validées le 2026-12-18, décision 50). Le Maroc est à GMT toute l'année : l'heure du Maroc est l'heure UTC.

const DAY_MS = 86_400_000;
const NB = "\u00a0";

/** Minuit (UTC = Maroc) du jour `offset` à partir d'aujourd'hui. */
function dayStart(offset: number): Date {
  return new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS + offset * DAY_MS);
}

/** Instant du jour `offset` à l'heure donnée (heure du Maroc = UTC). */
function at(offset: number, hour: number): Date {
  return new Date(dayStart(offset).getTime() + hour * 3_600_000);
}

/** « jeudi 17 décembre » (année ajoutée hors de l'année en cours), comme l'écrit l'écran. */
function dayLabel(offset: number): string {
  const day = dayStart(offset);
  const parts = new Intl.DateTimeFormat("fr", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(day);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  const year = day.getUTCFullYear() === dayStart(0).getUTCFullYear() ? "" : ` ${day.getUTCFullYear()}`;
  return `${part("weekday")} ${part("day")} ${part("month")}${year}`;
}

const hm = (hour: number) => `${hour}${NB}h${NB}00`;

/** Jeu de la liste : quatre clients (dates relatives à aujourd'hui). */
const CLIENTS: { name: string; phone: string; appointments: ClientAppointmentSpec[] }[] = [
  {
    name: "Youssef El Idrissi",
    phone: "+212661987654",
    appointments: [
      { startsAt: at(-14, 9), status: "CONFIRMED" },
      { startsAt: at(-7, 9) },
      { startsAt: at(2, 16), status: "CONFIRMED" },
      { startsAt: at(30, 16) },
    ],
  },
  {
    name: "Imane Chraïbi",
    phone: "+212612345678",
    appointments: [
      { startsAt: at(1, 18) },
      { startsAt: at(-3, 10), status: "CANCELLED", cancelledBy: "CLIENT" },
    ],
  },
  {
    name: "Rachid El Amrani",
    phone: "+212622222222",
    appointments: [{ startsAt: at(-10, 11), status: "CANCELLED", cancelledBy: "PROFESSIONAL" }],
  },
  {
    name: "Yasmine Alaoui",
    phone: "+212633333333",
    appointments: [
      { startsAt: at(5, 10), name: "Adam", mode: "IN_PERSON" },
      { startsAt: at(-20, 10), status: "CONFIRMED" },
    ],
  },
];

/**
 * Jeu du ticket 047 : clients qui n'ont que des annulés, à venir ou déjà commencés. « Omar » a un annulé plus tard
 * aujourd'hui (une demi-heure après maintenant : toujours à venir, même juste avant minuit).
 */
const CANCELLED_ONLY_CLIENTS: { name: string; phone: string; appointments: ClientAppointmentSpec[] }[] = [
  {
    name: "Karim Tahiri",
    phone: "+212644444441",
    appointments: [{ startsAt: at(3, 10), status: "CANCELLED", cancelledBy: "CLIENT" }],
  },
  {
    name: "Leila Berrada",
    phone: "+212644444442",
    appointments: [
      { startsAt: at(2, 10), status: "CANCELLED", cancelledBy: "CLIENT" },
      { startsAt: at(-5, 10), status: "CANCELLED", cancelledBy: "PROFESSIONAL" },
    ],
  },
  {
    name: "Omar Benali",
    phone: "+212644444443",
    appointments: [
      { startsAt: new Date(Date.now() + 30 * 60_000), status: "CANCELLED", cancelledBy: "CLIENT" },
    ],
  },
  {
    name: "Sanaa Idrissi",
    phone: "+212644444444",
    appointments: [{ startsAt: at(-6, 9), status: "CONFIRMED" }],
  },
];

/** Nombres attendus d'une période (mois civil `month` = « AAAA-MM », ou tout). */
function expectedTotals(month: string | null): { count: number; upcoming: number; cancelled: number } {
  const all = CLIENTS.flatMap((client) => client.appointments);
  const inPeriod = all.filter((item) => month === null || item.startsAt.toISOString().slice(0, 7) === month);
  const active = inPeriod.filter((item) => item.status !== "CANCELLED");
  return {
    count: active.length,
    upcoming: active.filter((item) => item.startsAt.getTime() > Date.now()).length,
    cancelled: inPeriod.length - active.length,
  };
}

function monthOf(offsetMonths: number): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offsetMonths, 1))
    .toISOString()
    .slice(0, 7);
}

/** Nouveau compte prêt, dans ce thème, avec ou sans le jeu des quatre clients. */
async function prepare(
  page: Page,
  options: { theme?: ProfessionalTheme; withClients?: boolean; locale?: "fr" | "ar"; baseURL?: string } = {},
): Promise<string> {
  const email = await signIn(page);
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`);
  if (options.withClients !== false) {
    for (const client of CLIENTS) {
      addClientWithAppointments(email, { name: client.name, phone: client.phone }, client.appointments);
    }
  }
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  return email;
}

function clientIdOf(email: string, name: string): string {
  return readJson<string>(
    `SELECT c."id" FROM "Client" c JOIN "Professional" p ON p."id" = c."professionalId" ` +
      `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}' AND c."displayName" = '${name.replace(/'/g, "''")}'`,
  );
}

const ui = {
  rows: (page: Page) => page.locator("#p7-list [data-list-row]"),
  search: (page: Page, label = "Chercher un client") => page.getByRole("searchbox", { name: label }),
  live: (page: Page) => page.locator("main [aria-live=polite]"),
  period: (page: Page, key: string) => page.locator(`[data-period=${key}]`),
};

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("écran P7 « Vos clients »", () => {
  test("fr : menu « Clients », nombres justes, ordre, lignes, titre de l'onglet, axe", async ({
    page,
    isMobile,
  }) => {
    await prepare(page);
    await page.goto("/pro");
    // Entrée « Clients » du menu (de côté sur ordinateur, en bas sur téléphone).
    await page
      .getByRole("navigation", { name: "Menu principal" })
      .getByRole("link", { name: "Clients" })
      .first()
      .click();
    await expect(page).toHaveURL(/\/pro\/clients$/);
    await expect(page).toHaveTitle("Vos clients · Rendo");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vos clients");
    await expect(
      page.getByRole("navigation", { name: "Menu principal" }).getByRole("link", { name: "Clients" }).first(),
    ).toHaveAttribute("aria-current", "page");

    // Trois cases (CA2) : grand nombre = non annulés de la période ; « à venir » et annulés à part.
    for (const [key, month] of [
      ["thisMonth", monthOf(0)],
      ["lastMonth", monthOf(-1)],
      ["allTime", null],
    ] as const) {
      const expected = expectedTotals(month);
      await expect(ui.period(page, key).locator("[data-total]")).toHaveText(String(expected.count));
      const sr = ui.period(page, key).locator(".sr-only");
      if (expected.upcoming > 0) await expect(sr).toContainText(`dont ${expected.upcoming} à venir`);
      else await expect(sr).not.toContainText("à venir");
      if (expected.cancelled > 0) await expect(sr).toContainText(/annulés? en plus/);
    }
    await expect(ui.period(page, "allTime").locator(".sr-only")).toHaveText(
      "Depuis le début, 7 rendez-vous, dont 4 à venir, 2 annulés en plus",
    );
    if (isMobile) {
      await expect(page.locator("main")).toContainText(
        /Annulés en plus\u00a0: \d+ ce mois-ci, \d+ le mois dernier, 2 depuis le début\./,
      );
    } else {
      await expect(page.locator("main")).toContainText("Les rendez-vous annulés sont comptés à part.");
    }

    // Liste (CA1, CA5) : à venir d'abord (le plus proche), puis les autres ; nombre de clients annoncé.
    await expect(ui.live(page)).toHaveText("4 clients");
    await expect(ui.rows(page)).toHaveCount(4);
    const labels = await ui.rows(page).locator(".sr-only").allTextContents();
    expect(labels).toEqual([
      `Imane Chraïbi, 1 rendez-vous, Prochain${NB}: demain à ${hm(18)}`,
      `Youssef El Idrissi, 4 rendez-vous, Prochain${NB}: ${dayLabel(2)} à ${hm(16)}`,
      `Yasmine Alaoui, 2 rendez-vous, Prochain${NB}: ${dayLabel(5)} à ${hm(10)}`,
      `Rachid El Amrani, 1 annulé, Dernier${NB}: ${dayLabel(-10)}`,
    ]);
    // Le numéro n'est pas sur la liste, seulement sur la fiche ; aucune mention de fuseau (décision 26).
    await expect(page.locator("main")).not.toContainText("61 98 76 54");
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    // Ordre stable d'un chargement à l'autre.
    await page.reload();
    expect(await ui.rows(page).locator(".sr-only").allTextContents()).toEqual(labels);

    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);

    // Une ligne ouvre la fiche (P8).
    await ui.rows(page).nth(0).click();
    await expect(page).toHaveURL(/\/pro\/clients\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Imane Chraïbi");
  });

  test("ticket 047 : que des annulés à venir, pas de « Dernier » ; à défaut, le dernier annulé déjà commencé", async ({
    page,
  }) => {
    const email = await prepare(page, { withClients: false });
    for (const client of CANCELLED_ONLY_CLIENTS) {
      addClientWithAppointments(email, { name: client.name, phone: client.phone }, client.appointments);
    }
    await page.goto("/pro/clients");
    await expect(ui.rows(page)).toHaveCount(4);
    // Ordre inchangé (CA3) : classés avec les « autres », d'après le début de leur dernier annulé, même à venir.
    expect(await ui.rows(page).locator(".sr-only").allTextContents()).toEqual([
      "Karim Tahiri, 1 annulé",
      `Leila Berrada, 2 annulés, Dernier${NB}: ${dayLabel(-5)}`,
      "Omar Benali, 1 annulé",
      `Sanaa Idrissi, 1 rendez-vous, Dernier${NB}: ${dayLabel(-6)}`,
    ]);
    // Rien à côté de l'étiquette (CA1) : ni « Dernier » ni « aujourd'hui à … ».
    await expect(ui.rows(page).nth(0)).not.toContainText(/Dernier|aujourd/);
    await expect(ui.rows(page).nth(2)).not.toContainText(/Dernier|aujourd/);
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
  });

  test("recherche : sans accents, par chiffres du numéro, sans résultat, Échap et « Effacer la recherche »", async ({
    page,
  }) => {
    await prepare(page);
    await page.goto("/pro/clients");
    const search = ui.search(page);
    await expect(search).toHaveAttribute("type", "search");
    await search.fill("chraibi");
    await expect(ui.live(page)).toHaveText("1 résultat");
    await expect(ui.rows(page)).toHaveCount(1);
    await expect(ui.rows(page).first()).toContainText("Imane Chraïbi");
    // Les cases du haut sont cachées pendant la recherche ; le focus reste dans le champ.
    await expect(ui.period(page, "thisMonth")).toHaveCount(0);
    await expect(search).toBeFocused();
    await expect(page).toHaveURL(/\?q=chraibi$/);

    await search.press("Escape");
    await expect(ui.live(page)).toHaveText("4 clients");
    await expect(search).toHaveValue("");

    await search.fill("612345");
    await expect(ui.live(page)).toHaveText("1 résultat");
    await expect(ui.rows(page).first()).toContainText("Imane Chraïbi");

    await search.fill("Karim");
    await expect(ui.live(page)).toHaveText("Aucun résultat");
    await expect(page.locator("main")).toContainText(`Aucun client ne correspond à «${NB}Karim${NB}».`);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.getByRole("link", { name: "Effacer la recherche" }).click();
    await expect(ui.live(page)).toHaveText("4 clients");
    await expect(search).toHaveValue("");
    await expect(page).toHaveURL(/\/pro\/clients$/);
  });

  test("sans JavaScript : la recherche passe par l'adresse (?q=)", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await useOwnClientIp(page);
    // Connexion avec JavaScript dans un autre onglet du même contexte : impossible sans JS ; on reprend ses cookies.
    const jsContext = await browser.newContext({ baseURL });
    const jsPage = await jsContext.newPage();
    await useOwnClientIp(jsPage);
    await prepare(jsPage);
    await context.addCookies(await jsContext.cookies());
    await page.goto("/pro/clients");
    await ui.search(page).fill("yasmine");
    await ui.search(page).press("Enter");
    await expect(page).toHaveURL(/\/pro\/clients\?q=yasmine$/);
    await expect(ui.rows(page)).toHaveCount(1);
    await jsContext.close();
    await context.close();
  });

  test("aucun client : « Pas encore de client » et « Partager votre lien », ni cases ni recherche", async ({
    page,
  }) => {
    await prepare(page, { withClients: false });
    await page.goto("/pro/clients");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Pas encore de client");
    await expect(page.locator("main")).toContainText(
      "Vos clients apparaîtront ici dès leur première réservation.",
    );
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(ui.period(page, "thisMonth")).toHaveCount(0);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.getByRole("link", { name: "Partager votre lien" }).click();
    await expect(page).toHaveURL(/\/pro\/lien$/);
  });

  test("1 000 clients : 50 par page, « Voir plus de clients », focus sur le premier ajouté", async ({
    page,
  }) => {
    const email = await prepare(page, { withClients: false });
    addManyClients(email, 1000, at(-1, 20));
    await page.goto("/pro/clients");
    await expect(ui.live(page)).toHaveText("1000 clients");
    await expect(ui.rows(page)).toHaveCount(50);
    await expect(page.locator("main")).toContainText("50 clients affichés sur 1000");
    // Le plus récent d'abord : Client 0001 (une heure avant), puis 0002…
    await expect(ui.rows(page).first()).toContainText("Client 0001");
    await page.getByRole("link", { name: "Voir plus de clients" }).click();
    await expect(ui.rows(page)).toHaveCount(100);
    await expect(ui.rows(page).nth(50)).toBeFocused();
    await expect(ui.rows(page).nth(50)).toContainText("Client 0051");
    await expect(page.locator("main")).toContainText("100 clients affichés sur 1000");
  });

  test("ar : de droite à gauche, textes arabes, pluriels, axe", async ({ page, baseURL }) => {
    await prepare(page, { locale: "ar", baseURL });
    await page.goto("/pro/clients");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle("زبائنكم · روندو");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("زبائنكم");
    await expect(page.getByRole("heading", { level: 2, name: "مواعيدكم" })).toBeVisible();
    await expect(ui.live(page)).toHaveText("4 زبائن");
    await expect(ui.rows(page).first().locator(".sr-only")).toContainText(
      "Imane Chraïbi، موعد واحد، الموعد القادم: غدًا على الساعة 18:00",
    );
    await expect(ui.search(page, "البحث عن زبون")).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 % (Nuit et safran) : rien de coupé, noms entiers`, async ({
      page,
      baseURL,
    }) => {
      await prepare(page, { theme: "NIGHT_SAFFRON", locale, baseURL });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/pro/clients");
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(ui.rows(page)).toHaveCount(4);
      expect(await layoutProblems(page)).toEqual([]);
    });
  }
});

test.describe("écran P8 « Fiche d'un client »", () => {
  test("fr : nom de la fiche, numéro, trois nombres, à venir, historique, « Nom donné », retour de P6", async ({
    page,
    isMobile,
  }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, "Yasmine Alaoui");
    await page.goto(`/pro/clients/${id}`);
    await expect(page).toHaveTitle("Client · Yasmine Alaoui · Rendo");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Yasmine Alaoui");
    await expect(page.locator("[data-client-phone]")).toHaveText("+212 6 33 33 33 33");
    await expect(page.locator("[data-count=upcoming] dd")).toHaveText("1");
    await expect(page.locator("[data-count=past] dd")).toHaveText("1");
    await expect(page.locator("[data-count=cancelled] dd")).toHaveText("0");
    // « Nom donné : Adam » sur le rendez-vous pris sous un autre nom, rien sur l'autre (décision du 2026-12-15).
    const rows = page.locator("main [data-list-row]");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText(`Nom donné${NB}: Adam`);
    await expect(rows.nth(0).locator(".sr-only")).toHaveText(
      `${dayLabel(5).charAt(0).toUpperCase()}${dayLabel(5).slice(1)}, ${hm(10)} à ${hm(11)}, réservé, sur place, Nom donné${NB}: Adam`,
    );
    await expect(rows.nth(1).locator("[data-booked-name]")).toHaveCount(0);
    await expect(rows.nth(1)).toContainText("Passé");
    await expect(page.locator("body")).not.toContainText(/GMT|heure du Maroc|fuseau/i);
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);

    // Écran secondaire : sur téléphone, flèche retour et pas de menu du bas.
    if (isMobile) await expect(page.getByRole("navigation", { name: "Menu principal" })).toHaveCount(0);
    // Un rendez-vous ouvre P6, dont le retour ramène à la fiche.
    await rows.nth(0).click();
    await expect(page).toHaveURL(/\/pro\/rendez-vous\/[0-9a-f-]{36}\?depuis=client$/);
    await page
      .getByRole("link", { name: isMobile ? "Retour à la fiche du client" : "Fiche du client", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`/pro/clients/${id}$`));
    // Le retour de P8 mène toujours à « Vos clients ».
    await page
      .getByRole("link", { name: isMobile ? "Retour à vos clients" : "Vos clients", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/pro\/clients$/);
  });

  test("aucun rendez-vous à venir, que des annulés : « Aucun rendez-vous à venir. », annulé dans l'historique", async ({
    page,
  }) => {
    const email = await prepare(page);
    await page.goto(`/pro/clients/${clientIdOf(email, "Rachid El Amrani")}`);
    await expect(page.locator("main")).toContainText("Aucun rendez-vous à venir.");
    await expect(page.locator("[data-count=cancelled] dd")).toHaveText("1");
    await expect(page.locator("main [data-list-row]")).toHaveCount(1);
    await expect(page.locator("main [data-list-row]").first()).toContainText("Annulé par vous");
  });

  test("200 rendez-vous : 20 par 20, « Voir les rendez-vous plus anciens », focus sur le premier ajouté", async ({
    page,
  }) => {
    const email = await prepare(page, { withClients: false });
    addClientWithAppointments(
      email,
      { name: "Salma Bennani" },
      Array.from({ length: 200 }, (_, index) => ({
        startsAt: at(-1 - index, 9),
        status: "CONFIRMED" as const,
      })),
    );
    await page.goto(`/pro/clients/${clientIdOf(email, "Salma Bennani")}`);
    const rows = page.locator("#p8-history [data-list-row]");
    await expect(rows).toHaveCount(20);
    await expect(page.locator("main")).toContainText("20 rendez-vous affichés sur 200");
    await page.getByRole("link", { name: "Voir les rendez-vous plus anciens" }).click();
    await expect(rows).toHaveCount(40);
    await expect(rows.nth(20)).toBeFocused();
  });

  test("P6 ouvert depuis la fiche : l'annulation garde le retour vers la fiche, nombres mis à jour ; ?depuis trafiqué : retour à l'agenda", async ({
    page,
    isMobile,
  }) => {
    const email = await prepare(page);
    const id = clientIdOf(email, "Yasmine Alaoui");
    await page.goto(`/pro/clients/${id}`);
    await page.locator("main [data-list-row]").first().click();
    await expect(page).toHaveURL(/\?depuis=client$/);
    const appointmentUrl = page.url();
    await page.getByRole("link", { name: "Annuler le rendez-vous", exact: true }).click();
    await page.getByRole("button", { name: "Oui, annuler le rendez-vous", exact: true }).click();
    await expect(page).toHaveURL(/\?depuis=client&issue=done$/);
    const backName = isMobile ? "Retour à la fiche du client" : "Fiche du client";
    await page.getByRole("link", { name: backName, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/pro/clients/${id}$`));
    await expect(page.locator("[data-count=upcoming] dd")).toHaveText("0");
    await expect(page.locator("[data-count=cancelled] dd")).toHaveText("1");

    // Valeur inconnue ou adresse extérieure dans `depuis` : rien ne change, retour à l'agenda (pas de redirection ouverte).
    const base = appointmentUrl.replace(/\?.*$/, "");
    for (const value of ["https://exemple.invalid", "//exemple.invalid", "clients"]) {
      await page.goto(`${base}?depuis=${encodeURIComponent(value)}`);
      const back = page.getByRole("link", {
        name: isMobile ? "Retour à l'agenda" : "Votre agenda",
        exact: true,
      });
      await expect(back.first()).toHaveAttribute("href", /^\/pro(\?|$)/);
      await expect(page.locator("a[href*='exemple.invalid']")).toHaveCount(0);
    }
  });

  test("introuvable : identifiant inconnu, mal formé, ou fiche d'un autre professionnel (CA4)", async ({
    page,
    browser,
    baseURL,
  }) => {
    // Fiche d'un autre professionnel.
    const otherContext = await browser.newContext({ baseURL });
    const otherPage = await otherContext.newPage();
    await useOwnClientIp(otherPage);
    const otherEmail = await prepare(otherPage);
    const othersClient = clientIdOf(otherEmail, "Youssef El Idrissi");
    await otherContext.close();

    await prepare(page, { withClients: false });
    for (const id of [othersClient, randomUUID(), "pas-un-identifiant"]) {
      const response = await page.goto(`/pro/clients/${id}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce client est introuvable");
      await expect(page.locator("main")).not.toContainText("Youssef");
    }
    await page.getByRole("link", { name: "Retour à vos clients" }).last().click();
    await expect(page).toHaveURL(/\/pro\/clients$/);
  });

  test("ar : de droite à gauche, numéro de gauche à droite, « باسم », axe", async ({ page, baseURL }) => {
    const email = await prepare(page, { theme: "INK", locale: "ar", baseURL });
    await page.goto(`/pro/clients/${clientIdOf(email, "Yasmine Alaoui")}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("[data-client-phone]")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 2, name: "المواعيد القادمة" })).toBeVisible();
    await expect(page.locator("main [data-list-row]").first()).toContainText("باسم: Adam");
    expect(await blockingAxeViolations(page)).toEqual([]);
    expect(await layoutProblems(page)).toEqual([]);
  });
});

test.describe("écrans P7 et P8 : axe dans les trois thèmes", () => {
  for (const theme of ["CLAY", "NIGHT_SAFFRON", "INK"] as const) {
    test(`${theme} : aucune violation critique ou sérieuse`, async ({ page }) => {
      const email = await prepare(page, { theme });
      await page.goto("/pro/clients");
      await expect(ui.rows(page)).toHaveCount(4);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.goto(`/pro/clients/${clientIdOf(email, "Youssef El Idrissi")}`);
      expect(await blockingAxeViolations(page)).toEqual([]);
    });
  }
});
