import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import {
  allOn,
  appointmentIdAt,
  type Locale,
  openAgendaDay,
  startingWith,
  test,
  textOf,
  useLocale,
} from "./helpers/all-on";
import { addClientWithAppointments, type ClientAppointmentSpec, runSql } from "./helpers/database";
import { LOGIN_PATH, readLoginCode, requestCode, useOwnClientIp } from "./helpers/pro-login";

// Ticket 026-b : les six captures de la fiche Play Store, en français et en arabe, 1 080 × 1 920 px, thème « Argile ».
// Commande : `pnpm --filter @rdv/e2e play-store:captures` (mode d'emploi : `docs/play-store/visuels/LISEZMOI.md`).
// Sans `CAPTURES_DIR`, rien ne tourne. Cinquième serveur (réglé comme la future production), avec l'horloge arrêtée
// par `scripts/fixed-clock.cjs` : la commande la pose, un lancement direct de cette spec est refusé.
//
// Données : le jeu de démonstration, rechargé dans la base des tests, puis complété ici (semaine, clients et
// rendez-vous). Personnes du jeu de démonstration, plus « Mehdi Sebti », nom fictif choisi par le PO (recette, R1) ; leur
// nom est écrit en arabe sur les captures arabes.
const capturesDir = process.env.CAPTURES_DIR;
const clock = process.env.PLAY_STORE_CLOCK;

const DAY_MS = 86_400_000;
/** Adresse prévue du produit (décision 28), à la place de l'adresse locale du site des tests. */
const PRODUCT_ORIGIN = "https://rendo.ma";

const PROFESSIONALS = {
  fr: { email: "demo-a@example.com", slug: "salma-idrissi" },
  ar: { email: "demo-c@example.com", slug: "yasmine-tazi" },
} as const;

const CLIENTS = {
  fr: {
    hind: "Hind Berrada",
    ilyas: "Ilyas Chraibi",
    lea: "Léa Martin",
    mehdi: "Mehdi Sebti",
    fatima: "Fatima-Zahra Bennani",
    nour: "Nour Haddad",
    yasmine: "Yasmine Tazi",
  },
  ar: {
    hind: "هند برادة",
    ilyas: "إلياس الشرايبي",
    lea: "عبد الرحمن الصقلي",
    mehdi: "مهدي السبتي",
    fatima: "فاطمة الزهراء بناني",
    nour: "نور حداد",
    yasmine: "سلمى الإدريسي",
  },
} as const;
type ClientKey = keyof (typeof CLIENTS)["fr"];

type Mode = "VIDEO" | "IN_PERSON";
type Upcoming = [dayOffset: number, hour: number, mode: Mode, isToConfirm?: boolean];
interface Visits {
  /** Rendez-vous à partir du mardi des captures (jour 0) : jour, heure, mode, encore à confirmer. */
  upcoming: [Upcoming, ...Upcoming[]];
  /** Rendez-vous de chaque semaine, à la même heure que le premier ci-dessus. */
  pastWeeks: number;
}

const VISITS: Record<ClientKey, Visits> = {
  hind: {
    upcoming: [
      [0, 9, "IN_PERSON"],
      [7, 9, "IN_PERSON"],
    ],
    pastWeeks: 9,
  },
  ilyas: {
    upcoming: [
      [0, 10, "VIDEO"],
      [7, 10, "VIDEO"],
    ],
    pastWeeks: 7,
  },
  lea: { upcoming: [[0, 11, "IN_PERSON", true]], pastWeeks: 2 },
  mehdi: { upcoming: [[0, 14, "IN_PERSON"]], pastWeeks: 5 },
  fatima: {
    upcoming: [
      [0, 15, "IN_PERSON"],
      [7, 15, "IN_PERSON"],
    ],
    pastWeeks: 11,
  },
  nour: {
    upcoming: [
      [0, 17, "VIDEO", true],
      [3, 10, "VIDEO", true],
    ],
    pastWeeks: 3,
  },
  yasmine: {
    upcoming: [
      [2, 9, "VIDEO"],
      [2, 15, "IN_PERSON"],
    ],
    pastWeeks: 6,
  },
};

/** Semaine de travail : visio le matin, sur place l'après-midi ; le mardi, les deux alternent (écran 1). */
const WEEK: [weekday: number, start: string, end: string, mode: Mode][] = [
  ...[1, 3, 4, 5].flatMap((weekday): typeof WEEK => [
    [weekday, "09:00", "12:00", "VIDEO"],
    [weekday, "14:00", "18:00", "IN_PERSON"],
  ]),
  [2, "09:00", "10:00", "IN_PERSON"],
  [2, "10:00", "11:00", "VIDEO"],
  [2, "11:00", "12:00", "IN_PERSON"],
  [2, "14:00", "17:00", "IN_PERSON"],
  [2, "17:00", "18:00", "VIDEO"],
];

test.use({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 });

/** Recharge le jeu de démonstration dans la base du cinquième serveur, avec la commande du projet. */
function reloadDemoData() {
  const databaseUrl = process.env.E2E_ALL_ON_DATABASE_URL;
  if (!databaseUrl) throw new Error("E2E_ALL_ON_DATABASE_URL n'est pas posée (voir playwright.config.ts).");
  execFileSync(process.execPath, [path.join(import.meta.dirname, "../../packages/db/scripts/seed.mjs")], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });
  // Heure arrêtée : les compteurs de limitation des lancements précédents n'expireraient jamais.
  runSql(`DELETE FROM "RateLimitCounter";`);
}

/** Thème « Argile », lien tiré du nom, semaine de travail et rendez-vous, dans la base des tests seulement. */
function completeDemoData(locale: Locale, now: Date) {
  const { email, slug } = PROFESSIONALS[locale];
  const professional = `(SELECT p."id" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}')`;
  const ranges = WEEK.map(
    ([weekday, start, end, mode]) =>
      `(gen_random_uuid(), ${professional}, ${weekday}, '${start}', '${end}', '${mode}')`,
  );
  runSql(
    `UPDATE "Professional" SET "theme" = 'CLAY', "slug" = '${slug}' WHERE "id" = ${professional}; ` +
      // Numéro prouvé : sinon, comme en production, la connexion s'arrête sur la preuve du numéro (P2).
      `UPDATE "User" SET "phoneNumber" = p."declaredPhoneE164", "phoneNumberVerified" = true ` +
      `FROM "Professional" p WHERE p."userId" = "User"."id" AND p."id" = ${professional}; ` +
      `DELETE FROM "Client" WHERE "professionalId" = ${professional}; ` +
      `DELETE FROM "WeeklyAvailability" WHERE "professionalId" = ${professional}; ` +
      `INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal", "mode") ` +
      `VALUES ${ranges.join(", ")};`,
  );
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  for (const [index, key] of (Object.keys(VISITS) as ClientKey[]).entries()) {
    const { upcoming, pastWeeks } = VISITS[key];
    const [[firstDay, firstHour, firstMode]] = upcoming;
    const at = (day: number, hour: number) => new Date(today + day * DAY_MS + hour * 3_600_000);
    const appointments: ClientAppointmentSpec[] = [
      ...upcoming.map(([day, hour, mode, isToConfirm]) => ({
        startsAt: at(day, hour),
        mode,
        status: isToConfirm ? ("BOOKED" as const) : ("CONFIRMED" as const),
      })),
      ...Array.from({ length: pastWeeks }, (_, week) => ({
        startsAt: at(firstDay - 7 * (week + 1), firstHour),
        mode: firstMode,
        status: "CONFIRMED" as const,
      })),
    ];
    // Numéros fictifs, dans la même série que le jeu de démonstration ; aucun écran capturé ne les montre.
    const phone = `+2126000009${String(index).padStart(2, "0")}`;
    addClientWithAppointments(email, { name: CLIENTS[locale][key], phone }, appointments);
  }
  // Réservés la veille au plus tard : aucun « Nouveau », quelle que soit la date réelle du lancement.
  runSql(
    `UPDATE "Appointment" SET "createdAt" = LEAST("startsAt", '${now.toISOString()}') - interval '2 days' ` +
      `WHERE "professionalId" = ${professional};`,
  );
}

/** Vraie connexion par code e-mail du professionnel de démonstration. L'aide des tests suit l'écran en français. */
async function signInDemoProfessional(page: Page, baseURL: string | undefined, locale: Locale) {
  const { email } = PROFESSIONALS[locale];
  // Le code d'un lancement précédent ne doit pas être lu à la place du nouveau.
  rmSync(path.join(process.env.E2E_OUTBOX_DIR!, `${encodeURIComponent(email)}.json`), { force: true });
  await useLocale(page.context(), baseURL, "fr");
  await page.goto(LOGIN_PATH);
  await requestCode(page, email);
  await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
  await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email));
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/pro$/);
  await useLocale(page.context(), baseURL, locale);
}

/**
 * Montre l'adresse prévue du produit : le serveur des tests ne peut pas porter `SITE_URL=https://rendo.ma` (garde de
 * production). Les réponses reçues par la page sont celles que ce réglage donnerait ; le produit n'est pas modifié.
 */
async function showProductAddress(page: Page, baseURL: string) {
  await page.route("**/pro/lien", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll(baseURL, PRODUCT_ORIGIN) });
  });
}

/** Micro muet à la place du bip simulé de Chromium : l'indicateur de niveau ne bouge plus d'une image à l'autre. */
async function useSilentMicrophone(page: Page) {
  await page.addInitScript(() => {
    const media = navigator.mediaDevices;
    const original = media.getUserMedia.bind(media);
    media.getUserMedia = async (constraints?: MediaStreamConstraints) => {
      const stream = await original(constraints);
      const silence = new AudioContext().createMediaStreamDestination().stream.getAudioTracks();
      return new MediaStream([...stream.getVideoTracks(), ...(constraints?.audio ? silence : [])]);
    };
  });
}

/** Fait défiler l'écran pour que cet élément soit en haut, avec un peu d'air au-dessus. */
async function scrollToTop(target: Locator) {
  await target.evaluate((element) => {
    window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - 20, behavior: "instant" });
  });
}

async function shoot(page: Page, locale: Locale, name: string) {
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  expect(await page.innerText("body")).not.toMatch(/localhost|127\.0\.0\.1/);
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path.join(capturesDir!, locale, `${name}.png`), animations: "disabled" });
}

test.describe("captures de la fiche Play Store", allOn("chromium-phone"), () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");
  test.describe.configure({ mode: "serial", timeout: 120_000 });

  test.beforeAll(() => {
    if (!clock) throw new Error("Horloge non arrêtée : lancer `pnpm --filter @rdv/e2e play-store:captures`.");
    reloadDemoData();
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`six écrans, ${locale}`, async ({ page, baseURL }) => {
      const now = new Date(clock!);
      const today = now.toISOString().slice(0, 10);
      const t = textOf(locale);
      const { slug } = PROFESSIONALS[locale];
      completeDemoData(locale, now);
      await page.clock.setFixedTime(now);
      await useOwnClientIp(page);
      await signInDemoProfessional(page, baseURL, locale);

      await openAgendaDay(page, today);
      await expect(page.locator("[data-appointment-id]").first()).toBeVisible();
      await shoot(page, locale, "1-agenda");

      // Le jeudi : des heures libres en visio le matin, sur place l'après-midi.
      const thursday = new Date(now.getTime() + 2 * DAY_MS).toISOString().slice(0, 10);
      await page.goto(`/${slug}?jour=${thursday}`);
      await expect(page.locator(`main a[href^="/${slug}/reserver?creneau="]`).first()).toBeVisible();
      await shoot(page, locale, "2-reservation");

      await showProductAddress(page, baseURL!);
      await page.goto("/pro/lien");
      await expect(page.locator("#pro-link-url")).toHaveText(`rendo.ma/${slug}`);
      await shoot(page, locale, "3-lien");

      await page.goto("/pro/reglages/creneaux");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // La semaine, à partir du lundi : une plage en visio, une plage sur place.
      await scrollToTop(page.locator("#slots-week-title"));
      await shoot(page, locale, "4-creneaux");

      await page.goto("/pro/clients");
      await expect(page.locator("#p7-list")).toBeVisible();
      // La liste plutôt que les totaux : l'écran commence à la recherche.
      await scrollToTop(page.locator('label[for="p7-search"]'));
      await shoot(page, locale, "5-clients");

      // Le rendez-vous de 10 h : la visio est ouverte depuis 9 h 45.
      const next = appointmentIdAt(slug, today, "10:00");
      await useSilentMicrophone(page);
      await page.goto(`/pro/rendez-vous/${next}/visio`);
      await expect(page.getByRole("button", { name: t("video", "prejoin.enter") })).toBeEnabled({
        timeout: 15_000,
      });
      await page.getByRole("button", { name: startingWith(t("video", "room.camera.on")) }).click();
      await expect(page.locator("video")).toHaveCount(0);
      await expect(page.getByText(t("video", "prejoin.notRecorded"))).toBeVisible();
      await shoot(page, locale, "6-visio");
    });
  }
});
