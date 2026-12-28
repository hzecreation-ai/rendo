import { randomUUID } from "node:crypto";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import { addEntries, formatDay, recordPathOf } from "./helpers/admin-history";
import {
  ADMIN_CODE_PATH,
  ADMIN_PATH,
  closedSetupServer,
  createListedProfessional,
  ensureSecondFactor,
  ensureUser,
  listServer,
  notOpenServer,
  openSession,
  signInAsAdmin,
} from "./helpers/admin-login";
import {
  addClientWithAppointments,
  createProfessionalProfile,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { uniqueEmail } from "./helpers/pro-login";
import {
  blockingAxeViolations,
  enlargeText,
  layoutProblems,
  singleThemeOf,
  wideFontProblems,
} from "./support/page-checks";

// Ticket 059-k : administration, garde vue du navigateur et liste des professionnels (A2). Mise en place du second
// facteur et saisie des codes (A1) : `administration-code.spec.ts`. Serveurs : `playwright.config.ts`.

const NO_BREAK = "\u00A0";
const LONG_NAME = "Cabinet Exemple de traduction juridique et assermentée, Fès";

const rowOf = (page: Page, name: string) =>
  page.getByRole("list", { name: "Professionnels" }).getByRole("listitem").filter({ hasText: name });
const searchField = (page: Page) => page.getByRole("searchbox", { name: "Nom, e-mail ou numéro" });

async function openList(page: Page) {
  await page.goto(ADMIN_PATH);
  await expect(page.getByRole("heading", { level: 1, name: "Professionnels" })).toBeVisible();
  await expect(searchField(page)).toHaveAttribute("data-hydrated", "");
}

// --- Cachée à tous les autres (CA6, CA7) ----------------------------------------------------------------------------

/** Adresses de l'administration et adresse inconnue de même forme et de même longueur. */
const HIDDEN_ADDRESSES = [
  ["/admin", "/zdmqn"],
  ["/admin?a=1", "/zdmqn?a=1"],
  ["/admin/", "/zdmqn/"],
  ["/admin/verification", "/zdmqn/verificatiox"],
  ["/admin/verification?a=1", "/zdmqn/verificatiox?a=1"],
  ["/admin/journal", "/zdmqn/journax"],
  ["/admin/journal?avant=1", "/zdmqn/journax?avant=1"],
  ["/admin/professionnels", "/zdmqn/professionnelx"],
  ["/admin/professionnels/1", "/zdmqn/professionnelx/1"],
  // Pages qui existent sous le lien d'un professionnel.
  ["/admin/reserver", "/zdmqn/reserver"],
  ["/admin/reserver?a=1", "/zdmqn/reserver?a=1"],
  ["/admin/merci", "/zdmqn/merci"],
  ["/admin/reserver/x", "/zdmqn/reserver/x"],
] as const;

/**
 * Page dont les lignes de données de React sont triées : Next.js les envoie dès qu'elles sont prêtes, dans un ordre qui
 * varie d'une demande à l'autre, même pour une seule adresse.
 */
function withSortedDataRows(html: string): string {
  const pushes = /<script>self\.__next_f\.push\(\[1,(".*?")\]\)<\/script>/gs;
  const data = [...html.matchAll(pushes)].map(([, text]) => JSON.parse(text!) as string).join("");
  return [html.replace(pushes, ""), ...data.split("\n").sort()].join("\n");
}

/** Réponse entière, où seule l'adresse demandée est effacée. La date et la durée de la connexion n'en font pas partie. */
async function answerOf(
  request: APIRequestContext,
  path: string,
  { method, cookie }: { method: string; cookie: string },
) {
  const response = await request.fetch(path, {
    method,
    headers: { cookie },
    maxRedirects: 0,
    ...(method === "POST" ? { form: { code: "123456" } } : {}),
  });
  const withoutAddress = (text: string) =>
    text
      .replace(/admin|zdmqn/g, "[1]")
      .replace(/verificatio[nx]|journa[lx]|professionnel[sx]|paiemen[tx]|annule[rx]/g, "[2]")
      .replace(/prolonge[rx]|suspendr[ex]|reactive[rx]|activer-la-visi[ox]/g, "[2]");
  return {
    status: response.status(),
    headers: response
      .headersArray()
      .filter(({ name }) => !/^(date|connection|keep-alive)$/i.test(name))
      .map(({ name, value }) => `${name}: ${withoutAddress(value)}`),
    body: withSortedDataRows(withoutAddress(await response.text())),
  };
}

for (const { title, tag, secretName } of [
  { title: "sans ADMIN_EMAIL", tag: [], secretName: "E2E_AUTH_SECRET" },
  { title: "avec un administrateur", tag: ["@pro-codes-paused"], secretName: "E2E_CODES_PAUSED_SECRET" },
] as const) {
  test(
    `cachée, ${title} : réponse identique à celle d'une adresse inconnue, pour chaque personne et chaque langue`,
    { tag: [...tag] },
    async ({ request }) => {
      test.slow(); // Plusieurs centaines de demandes : près de 30 s sur un poste chargé.
      const secret = process.env[secretName]!;
      const cookieOf = (email: string) => {
        const { name, value } = openSession(email, secret);
        return `${name}=${value}; `;
      };
      const client = uniqueEmail();
      ensureUser(client, uniqueMobile());
      const professional = uniqueEmail();
      ensureUser(professional);
      createProfessionalProfile(professional, "INK", `cache-${randomUUID()}`);
      const people: Record<string, string> = {
        visiteur: "",
        client: cookieOf(client),
        professionnel: cookieOf(professional),
      };
      if (tag.length === 0) {
        // Le compte qui serait l'administrateur ailleurs.
        ensureUser(listServer().email);
        people["compte de l'administrateur"] = cookieOf(listServer().email);
      }

      // La fiche d'un professionnel qui existe, y compris la sienne.
      const record = recordPathOf(professional);
      const addresses = [
        ...HIDDEN_ADDRESSES,
        // Et ses actions (tickets 059-m et 059-n).
        ...[
          record,
          `${record}/paiement`,
          `${record}/annuler?ligne=1`,
          `${record}/prolonger`,
          `${record}/suspendre`,
          `${record}/reactiver`,
          `${record}/activer-la-visio`,
        ].map(
          (path) =>
            [
              path,
              path
                .replace("/admin/professionnels", "/zdmqn/professionnelx")
                .replace("/paiement", "/paiemenx")
                .replace("/annuler", "/annulex")
                .replace(/\/(prolonge|suspendr|reactive|activer-la-visi)[reo]$/, "/$1x"),
            ] as const,
        ),
      ];
      for (const [person, session] of Object.entries(people)) {
        for (const locale of ["fr", "ar"]) {
          for (const [hidden, unknown] of addresses) {
            for (const method of ["GET", "POST", "HEAD"]) {
              const options = { method, cookie: `${session}NEXT_LOCALE=${locale}` };
              const label = `${method} ${hidden}, ${person}, ${locale}`;
              const answer = await answerOf(request, hidden, options);
              expect(answer, label).toEqual(await answerOf(request, unknown, options));
              expect(answer.status, label).toBe(hidden.endsWith("/") ? 308 : 404);
              expect(answer.headers.join("\n"), label).not.toMatch(/set-cookie|rewrit/i);
            }
          }
        }
      }
    },
  );
}

test(
  "cachée : le professionnel voit la page « introuvable » dans sa langue, sans rien d'autre",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    ensureUser(email);
    createProfessionalProfile(email, "INK", `cache-${randomUUID()}`);
    await context.addCookies([
      { ...openSession(email, listServer().secret), url: baseURL! },
      { name: "NEXT_LOCALE", value: "ar", url: baseURL! },
    ]);
    await page.goto(ADMIN_PATH);
    await expect(page).toHaveTitle("الصفحة غير موجودة · روندو");
    await expect(page.locator("main section")).toHaveCount(1);
    await page.goto(ADMIN_CODE_PATH);
    await expect(page).toHaveTitle("Page introuvable · الصفحة غير موجودة · Rendo");
    await expect(page.locator("main section")).toHaveCount(2);
  },
);

// --- Accès (CA1, CA7) -----------------------------------------------------------------------------------------------

test(
  "code de plus de 2 heures, ou jamais saisi sur cette session : écran du code",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer(), 119);
    await openList(page);
    for (const minutesAgo of [121, null]) {
      ensureSecondFactor(listServer().email);
      await signInAsAdmin(context, baseURL, listServer(), minutesAgo);
      await page.goto(ADMIN_PATH);
      await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
      await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
      await expect(page.getByRole("navigation")).toHaveCount(0);
      // Mise en place non permise sur ce serveur : rien ne la propose.
      await expect(page.getByText("Reliez votre application")).toHaveCount(0);
    }
  },
);

test(
  "second facteur absent et mise en place non permise : la consigne, sans champ ni bouton",
  { tag: "@pro-whatsapp-on" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, closedSetupServer(), null);
    await page.goto(ADMIN_PATH);
    await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
    await expect(page).toHaveTitle("Code de vérification · Rendo");
    await expect(
      page.getByText(
        "Le second facteur n'est pas en place. Autorisez sa mise en place dans les réglages de l'hébergeur, puis rechargez cette page.",
      ),
    ).toBeVisible();
    await expect(page.locator("main").getByRole("textbox")).toHaveCount(0);
    await expect(page.locator("main").getByRole("button")).toHaveCount(0);
    expect(await wideFontProblems(page)).toEqual([]);
    expect(await blockingAxeViolations(page)).toEqual([]);
  },
);

test(
  "pages de l'administration : en français même avec l'arabe choisi, `noindex`, `private, no-store`",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    await context.addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    for (const [path, title] of [
      [ADMIN_PATH, "Professionnels · Rendo"],
      [ADMIN_CODE_PATH, "Code de vérification · Rendo"],
    ] as const) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      expect(response?.headers()["cache-control"], path).toMatch(/private/);
      expect(response?.headers()["cache-control"], path).toMatch(/no-store/);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
      await expect(page.locator("html")).toHaveAttribute("lang", "fr");
      await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
      expect(await singleThemeOf(page), path).toBe("brand");
    }
  },
);

test(
  "se déconnecter : l'administration redevient introuvable",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/pro\/connexion$/);
    // Retour en arrière : la liste n'est pas reprise de la mémoire du navigateur.
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: "Cette page est introuvable" })).toBeVisible();
    await expect(searchField(page)).toHaveCount(0);
    expect((await page.goto(ADMIN_PATH))?.status()).toBe(404);
  },
);

test(
  "accès expiré pendant l'usage : le lien de l'en-tête et la relecture mènent à l'écran du code",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);
    const cookie = (await context.cookies()).find(({ name }) => name.endsWith("session_token"))!;
    const token = decodeURIComponent(cookie.value).split(".")[0]!;
    runSql(
      `UPDATE "Session" SET "adminVerifiedAt" = now() - interval '121 minutes' WHERE "token" = '${token}';`,
    );
    await page.getByRole("navigation").getByRole("link", { name: "Professionnels" }).click();
    await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    await page.goto(ADMIN_PATH);
    await expect(page).toHaveURL(new RegExp(`${ADMIN_CODE_PATH}$`));
  },
);

// --- Liste (CA2 à CA5, CA9, CA11, CA12) ------------------------------------------------------------------------------

/** Un professionnel par état ; `mark`, dans chaque nom, les retrouve parmi ceux des autres tests. */
function createOnePerState(mark: string) {
  const person = (name: string) => ({ name: `${name} ${mark}`, email: uniqueEmail() });
  createListedProfessional({ ...person("Suppression"), createdDaysAgo: 5, isDeleting: true });
  createListedProfessional({ ...person("Main"), createdDaysAgo: 3, isSuspendedManually: true });
  createListedProfessional({ ...person("Impayé"), createdDaysAgo: 40 });
  createListedProfessional({ ...person("Actif"), createdDaysAgo: 40, hasPaid: true });
  createListedProfessional({ ...person("Essai"), createdDaysAgo: 20 });
  createListedProfessional({ ...person("Grâce"), createdDaysAgo: 33 });
}

test(
  "liste : un mot par état, échéances, ordre de US-A1, tête de liste",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    createOnePerState(mark);
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);

    await searchField(page).fill(mark);
    const rows = page.getByRole("list", { name: "Professionnels" }).getByRole("listitem");
    await expect(rows).toHaveCount(6);
    const due = (days: number) => `Échéance${NO_BREAK}: ${formatDay(days)}`;
    const texts = (await rows.allInnerTexts()).map((text) => text.split(/\n+/).filter(Boolean));
    expect(texts.slice(0, 2)).toEqual([
      [`Grâce ${mark}`, "En grâce", due(-3), `Suspension le ${formatDay(5)} à 0${NO_BREAK}h`],
      [`Essai ${mark}`, "Essai", due(10)],
    ]);
    expect(texts[2]).toEqual([`Actif ${mark}`, "Actif", expect.stringMatching(/^Échéance/), "Avec visio"]);
    // Suspendus : par échéance, tous genres mêlés.
    expect(texts.slice(3)).toEqual([
      [`Impayé ${mark}`, "Suspendu (impayé)", due(-10)],
      [`Main ${mark}`, "Suspendu à la main", due(27)],
      [`Suppression ${mark}`, "En suppression"],
    ]);
    // Jamais la couleur seule : une icône par état, différente pour deux états de même couleur.
    const icons = await rows
      .locator("svg:not(a > svg)")
      .evaluateAll((all) => all.map((icon) => icon.innerHTML));
    expect(new Set(icons).size).toBe(6);

    const main = page.locator("main");
    await expect(main).toContainText("Abonnement ouvert depuis le 1er janvier 2026.");
    await expect(main).toContainText(
      /\d+ comptes? (est suspendu|sont suspendus) pour impayé\. Si ce nombre vous surprend, vérifiez la date d'ouverture dans les réglages de l'hébergeur\./,
    );
    await expect(page.getByRole("alert").filter({ hasText: /./ })).toHaveCount(0);
    const prices = page.getByRole("region", { name: "Prix lus dans les réglages" });
    await expect(prices).toContainText(
      `Sans visio${NO_BREAK}: 1,00${NO_BREAK}DH par mois, 10,00${NO_BREAK}DH par an`,
    );
    await expect(prices).toContainText(
      `Avec visio${NO_BREAK}: 2,00${NO_BREAK}DH par mois, 20,00${NO_BREAK}DH par an`,
    );
    expect(await page.content()).not.toMatch(/Consignes fictives|تعليمات وهمية/);
  },
);

/** Un compte par situation de la formule (CA13) ; le nom dit la situation. */
function createOnePerPlan(mark: string) {
  const create = (
    name: string,
    createdDaysAgo: number,
    paid: {
      plan: "WITHOUT_VIDEO" | "WITH_VIDEO";
      daysAgo: number;
      isVoided?: boolean;
      videoDaysAgo?: number;
    } | null,
    flags: { isSuspendedManually?: boolean; isDeleting?: boolean } = {},
  ) => {
    const email = uniqueEmail();
    createListedProfessional({ name: `${name} ${mark}`, email, createdDaysAgo, ...flags });
    if (paid === null) return;
    const effect = { status: ["TRIAL", "ACTIVE"] } satisfies { status: [string, string] };
    addEntries(email, [
      {
        recordedDaysAgo: paid.daysAgo,
        effect,
        payment: { plan: paid.plan, months: 1, amountCentimes: 100, method: "CASH" },
        ...(paid.isVoided ? { voided: { daysAgo: paid.daysAgo, reason: "Erreur", effect } } : {}),
      },
      ...(paid.videoDaysAgo === undefined
        ? []
        : [{ recordedDaysAgo: paid.videoDaysAgo, effect, videoReason: "Complément" }]),
    ]);
  };
  create("Essai", 20, null);
  create("Essai payé", 20, { plan: "WITHOUT_VIDEO", daysAgo: 2 });
  create("Avec", 40, { plan: "WITH_VIDEO", daysAgo: 10 });
  create("Sans", 40, { plan: "WITHOUT_VIDEO", daysAgo: 10 });
  // Un mois sans visio, visio activée en cours de période : la formule de la dernière ligne notée ne suffit pas.
  create("Activée", 40, { plan: "WITHOUT_VIDEO", daysAgo: 10, videoDaysAgo: 3 });
  create("Annulé", 20, { plan: "WITH_VIDEO", daysAgo: 2, isVoided: true });
  create("Grâce", 64, { plan: "WITHOUT_VIDEO", daysAgo: 34 });
  create("Impayé", 90, { plan: "WITH_VIDEO", daysAgo: 60 });
  create("Main", 40, { plan: "WITHOUT_VIDEO", daysAgo: 10 }, { isSuspendedManually: true });
  create("Suppression", 40, { plan: "WITH_VIDEO", daysAgo: 10 }, { isDeleting: true });
}

test(
  "liste : la formule du jour sous l'échéance, seulement avec un paiement valable (CA13)",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    test.slow(); // Dix comptes, et la fiche de chacun.
    const mark = randomUUID().slice(0, 8);
    createOnePerPlan(mark);
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);
    await searchField(page).fill(mark);

    const due = expect.stringMatching(/^Échéance/);
    const recordPlans: { name: string; path: string; plan: string | null }[] = [];
    for (const [name, ...lines] of [
      ["Essai", "Essai", due],
      ["Essai payé", "Actif", due, "Avec visio"],
      ["Avec", "Actif", due, "Avec visio"],
      ["Sans", "Actif", due, "Sans visio"],
      ["Activée", "Actif", due, "Avec visio"],
      ["Annulé", "Essai", due],
      ["Grâce", "En grâce", due, "Sans visio", expect.stringMatching(/^Suspension le/)],
      ["Impayé", "Suspendu (impayé)", due, "Avec visio"],
      ["Main", "Suspendu à la main", due, "Sans visio"],
      ["Suppression", "En suppression"],
    ]) {
      const text = await rowOf(page, `${String(name)} ${mark}`).innerText();
      expect(text.split(/\n+/).filter(Boolean), String(name)).toEqual([`${String(name)} ${mark}`, ...lines]);
      // Lecteur d'écran : le nom du lien reprend chaque ligne, séparée de la suivante, sans rien d'autre.
      const link = rowOf(page, `${String(name)} ${mark}`).getByRole("link");
      await expect(link).toHaveAccessibleName(text.split(/\s+/).filter(Boolean).join(" "));
      recordPlans.push({
        name: String(name),
        path: (await link.getAttribute("href"))!,
        plan: /^(Avec|Sans) visio$/m.exec(text)?.[0] ?? null,
      });
    }
    expect(recordPlans).toHaveLength(10);
    // La fiche dit la même formule du jour ; elle ajoute seule le changement à venir.
    for (const { name, path, plan } of recordPlans) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: `${name} ${mark}` })).toBeVisible();
      const situation = page.locator("main").getByText(/^Formule/);
      if (plan === null) await expect(situation, name).toHaveCount(0);
      else await expect(situation, name).toHaveText(new RegExp(`^Formule\\s: ${plan}`));
    }
  },
);

test(
  "abonnement pas ouvert : ce qui manque, « Pas encore ouvert », sans échéance",
  { tag: "@views-off" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    createListedProfessional({ name: `Avant ${mark}`, email: uniqueEmail(), createdDaysAgo: 40 });
    await signInAsAdmin(context, baseURL, notOpenServer());
    await openList(page);
    const main = page.locator("main");
    await expect(main).toContainText(
      `Pour l'ouvrir, il manque${NO_BREAK}: la date d'ouverture, le prix au mois sans visio, le prix à l'année sans ` +
        "visio, le prix au mois avec visio, le prix à l'année avec visio, les consignes en français, les consignes en arabe.",
    );
    await expect(main).toContainText(
      `Avec visio${NO_BREAK}: [absent ou illisible] par mois, [absent ou illisible] par an`,
    );
    await searchField(page).fill(mark);
    expect((await rowOf(page, mark).innerText()).split(/\n+/)).toEqual([
      `Avant ${mark}`,
      "Pas encore ouvert",
    ]);
  },
);

test(
  "recherche : nom, e-mail, numéro, sans accents, rien dans l'adresse ; aucun résultat ; Échap",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const phoneE164 = uniqueMobile();
    const digits = phoneE164.slice(4);
    const email = `Recherche-${mark}@example.com`.toLowerCase();
    createListedProfessional({ name: `Youssef Chraïbi ${mark}`, email, phoneE164, createdDaysAgo: 2 });
    createListedProfessional({ name: `سلمى مثال ${mark}`, email: uniqueEmail(), createdDaysAgo: 2 });
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    const pairs = digits.slice(1).match(/../g)!.join(" ");
    for (const typed of [
      `CHRAIBI ${mark}`,
      email.toUpperCase(),
      `0${digits}`,
      `0${digits[0]!} ${pairs}`,
      `+212 ${digits[0]!} ${pairs}`,
      `+212${digits}`,
    ]) {
      await searchField(page).fill(typed);
      await expect(page.getByRole("listitem").filter({ hasText: mark }), typed).toHaveCount(1);
      await expect(rowOf(page, `Youssef Chraïbi ${mark}`), typed).toBeVisible();
    }
    await searchField(page).fill(`سلمى مثال ${mark}`);
    await expect(rowOf(page, mark)).toHaveCount(1);
    const announcement = page.locator("main").getByRole("status");
    await expect(announcement).toHaveText("1 professionnel correspond.");
    await searchField(page).fill(mark);
    await expect(announcement).toHaveText("2 professionnels correspondent.");
    await searchField(page).fill("  ");
    await expect(announcement).toHaveText("");

    await searchField(page).fill(`personne-${randomUUID()}`);
    await expect(
      page.getByRole("status").filter({ hasText: "Aucun professionnel ne correspond." }),
    ).toBeVisible();
    await expect(page.getByRole("list", { name: "Professionnels" })).toHaveCount(0);
    await searchField(page).press("Enter");
    await searchField(page).press("Escape");
    await expect(searchField(page)).toHaveValue("");
    await expect(rowOf(page, mark)).toHaveCount(2);
    expect(new URL(page.url()).search).toBe("");
    expect(requests).toEqual([]);
  },
);

test(
  "aucune donnée de client dans la réponse ; son nom ne donne aucun résultat",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const mark = randomUUID().slice(0, 8);
    const email = uniqueEmail();
    const clientPhone = uniqueMobile();
    createListedProfessional({ name: `Avec clients ${mark}`, email, createdDaysAgo: 2 });
    addClientWithAppointments(email, { name: `Cliente-${mark}`, phone: clientPhone }, [
      { startsAt: new Date(Date.now() + 86_400_000) },
    ]);
    await signInAsAdmin(context, baseURL, listServer());
    const response = await page.goto(ADMIN_PATH);
    const html = await response!.text();
    expect(html).toContain(`Avec clients ${mark}`);
    expect(html).not.toContain(`Cliente-${mark}`);
    expect(html).not.toContain(clientPhone.slice(1));
    await expect(searchField(page)).toHaveAttribute("data-hydrated", "");
    await searchField(page).fill(`Cliente-${mark}`);
    await expect(page.getByText("Aucun professionnel ne correspond.")).toBeVisible();
  },
);

test(
  "compte sans profil enregistré : absent de la liste",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    const email = uniqueEmail();
    ensureUser(email);
    await signInAsAdmin(context, baseURL, listServer());
    expect(await (await page.goto(ADMIN_PATH))!.text()).not.toContain(email);
  },
);

test(
  "hors ligne : le message, la liste reste",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL }) => {
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);
    await context.setOffline(true);
    await expect(
      page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
    ).toBeVisible();
    await expect(page.getByRole("list", { name: "Professionnels" })).toBeVisible();
    await context.setOffline(false);
  },
);

test(
  "320 px, police à 200 %, nom de 60 caractères, longue liste : rien de coupé ; axe ; clavier",
  { tag: "@pro-codes-paused" },
  async ({ page, context, baseURL, browserName }) => {
    test.slow(); // 120 comptes et beaucoup de largeurs : près de 30 s sur un poste chargé.
    const mark = randomUUID().slice(0, 8);
    createOnePerState(mark);
    createOnePerPlan(mark);
    createListedProfessional({ name: `${LONG_NAME} ${mark}`, email: uniqueEmail(), createdDaysAgo: 33 });
    // La foule des lancements précédents : sans ce ménage, la liste grossirait jusqu'à dépasser le temps du test.
    runSql(
      `DELETE FROM "User" WHERE "email" LIKE 'foule-%' AND "createdAt" < now() - interval '10 minutes';`,
    );
    runSql(
      `WITH u AS (INSERT INTO "User" ("id", "name", "email", "emailVerified", "updatedAt") ` +
        `SELECT gen_random_uuid(), 'Foule', 'foule-${mark}-' || n || '@example.com', true, now() ` +
        `FROM generate_series(1, 120) n RETURNING "id") ` +
        `INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug") ` +
        `SELECT gen_random_uuid(), "id", 'Foule ${mark}', 'Coach', 'f-' || "id" FROM u;`,
    );
    await signInAsAdmin(context, baseURL, listServer());
    await openList(page);
    expect(await blockingAxeViolations(page)).toEqual([]);

    if (browserName !== "webkit") {
      // Safari ne donne pas le focus aux liens par Tab sans réglage.
      for (const name of ["Rendo", "Professionnels", "Journal", "Se déconnecter"]) {
        await page.keyboard.press("Tab");
        expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe(name);
      }
      await page.keyboard.press("Tab");
      await expect(searchField(page)).toBeFocused();
    }
    await searchField(page).fill(`Foule ${mark}`);
    await expect(rowOf(page, mark)).toHaveCount(120);
    await searchField(page).fill(mark);
    await expect(rowOf(page, LONG_NAME)).toBeVisible();
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 740 });
      expect(await layoutProblems(page), `${width} px`).toEqual([]);
    }
    expect(await wideFontProblems(page), "police large").toEqual([]);
    await enlargeText(page);
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 740 });
      expect(await layoutProblems(page), `${width} px, police à 200 %`).toEqual([]);
    }
    expect(await blockingAxeViolations(page)).toEqual([]);
  },
);
