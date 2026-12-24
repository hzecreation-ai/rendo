import { execFile } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import {
  type Browser,
  type BrowserContext,
  devices,
  expect,
  type Page,
  test as base,
} from "@playwright/test";
import { postWhatsAppWebhook, waitForHydratedField, whatsAppMessagesTo } from "./client-login";
import {
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
  runSql,
  type TestRange,
  uniqueMobile,
} from "./database";
import { signIn, useOwnClientIp } from "./pro-login";
import { closedNetworkEnvironment } from "../support/closed-network";

// Ticket 029-a : aides des parcours complets (`parcours-*.spec.ts`), sur le cinquième serveur des tests, réglé comme la
// future production (tous les interrupteurs allumés, `playwright.config.ts`). Répartition : `docs/tests.md`, 7.75.

export type Locale = "fr" | "ar";
type AllOnProject = "chromium-phone" | "chromium-desktop" | "webkit-phone" | "webkit-desktop";

/** Marque un parcours pour un ou plusieurs projets « …-all-on » ; il ne tourne nulle part ailleurs. */
export function allOn(...projects: [AllOnProject, ...AllOnProject[]]): { tag: `@${string}`[] } {
  return { tag: projects.map((project) => `@all-on:${project}` as const) };
}

/**
 * `test` des parcours : dirige les aides de la base (`helpers/database.ts`) vers la base du cinquième serveur. Un
 * processus de test ne sert qu'un projet : les autres tests gardent la base commune.
 */
export const test = base.extend<object, { allOnDatabase: void }>({
  allOnDatabase: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      process.env.E2E_RESOLVED_DATABASE_URL = requiredEnv("E2E_ALL_ON_DATABASE_URL");
      await use();
    },
    { scope: "worker", auto: true },
  ],
});

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} n'est pas posée (voir playwright.config.ts).`);
  return value;
}

// --- Textes ---------------------------------------------------------------------------------------------------------

/**
 * Texte de l'interface, lu dans les fichiers de traduction : un parcours suit le même chemin en français et en arabe.
 * Les textes exacts sont vérifiés par les specs de chaque écran, pas ici. `values` remplace les `{variables}` simples.
 */
export function textOf(locale: Locale) {
  return (file: string, key: string, values: Record<string, string> = {}): string => {
    const messagePath = path.join(
      import.meta.dirname,
      `../../../packages/i18n/src/messages/${locale}/${file}.json`,
    );
    let node: unknown = JSON.parse(readFileSync(messagePath, "utf8"));
    for (const part of key.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
    if (typeof node !== "string") throw new Error(`Texte ${locale}/${file}:${key} introuvable.`);
    return node.replace(/\{(\w+)\}/g, (all, name: string) => values[name] ?? all);
  };
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Nom accessible qui commence par ce texte (ligne de réglage : libellé puis valeur). */
export const startingWith = (text: string) => new RegExp(`^${escapeRegExp(text)}`);

// --- Deux personnes -------------------------------------------------------------------------------------------------

/**
 * L'autre personne du parcours, dans son propre navigateur, au format opposé (téléphone ↔ ordinateur) : d'habitude le
 * client est sur son téléphone et le professionnel sur son ordinateur, mais l'inverse arrive aussi.
 */
export async function openOtherPerson(
  browser: Browser,
  options: { baseURL: string | undefined; isMobile: boolean; locale: Locale },
): Promise<{ page: Page; context: BrowserContext }> {
  const isWebKit = browser.browserType().name() === "webkit";
  const name = options.isMobile
    ? isWebKit
      ? "Desktop Safari"
      : "Desktop Chrome"
    : isWebKit
      ? "iPhone 15"
      : "Pixel 7";
  const { userAgent, viewport, deviceScaleFactor, isMobile, hasTouch } = devices[name]!;
  const context = await browser.newContext({
    baseURL: options.baseURL,
    userAgent,
    viewport,
    deviceScaleFactor,
    isMobile,
    hasTouch,
  });
  await useLocale(context, options.baseURL, options.locale);
  const page = await context.newPage();
  await useOwnClientIp(page);
  return { page, context };
}

export async function useLocale(context: BrowserContext, baseURL: string | undefined, locale: Locale) {
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL! }]);
}

// --- Le professionnel ------------------------------------------------------------------------------------------------

export interface Professional {
  email: string;
  slug: string;
  name: string;
}

/** Chaque jour : matin en visio, après-midi sur place. */
export const EVERY_DAY: TestRange[] = [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, start: "09:00", end: "12:00", mode: "VIDEO" as const },
  { weekday, start: "14:00", end: "17:00", mode: "IN_PERSON" as const },
]);

/**
 * Professionnel connecté et prêt (vraie connexion par code, puis profil, numéro prouvé et plages écrits en base) : la
 * mise en route par les écrans est faite une fois, par le parcours des points 1 à 3.
 */
export async function signInReadyProfessional(
  page: Page,
  options: { baseURL: string | undefined; locale: Locale; name: string; theme?: ProfessionalTheme },
): Promise<Professional> {
  const { baseURL, locale, name, theme = "CLAY" } = options;
  const slug = `parcours-${randomUUID()}`;
  const phone = uniqueMobile();
  // `signIn` suit l'écran de connexion en français ; la langue du parcours est posée après.
  await useLocale(page.context(), baseURL, "fr");
  const email = await signIn(page);
  createProfessionalProfile(email, theme, slug, phone, locale);
  const rows = EVERY_DAY.map(
    (range) =>
      `(gen_random_uuid(), (SELECT "id" FROM "Professional" WHERE "slug" = '${slug}'), ${range.weekday}, ` +
      `'${range.start}', '${range.end}', '${range.mode}')`,
  );
  runSql(
    `UPDATE "Professional" SET "displayName" = '${name}' WHERE "slug" = '${slug}'; ` +
      `UPDATE "User" SET "phoneNumber" = '${phone}', "phoneNumberVerified" = true WHERE "email" = '${email}'; ` +
      `INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal", "mode") ` +
      `VALUES ${rows.join(", ")};`,
  );
  await useLocale(page.context(), baseURL, locale);
  return { email, slug, name };
}

/** Ligne d'un rendez-vous, dans l'agenda comme dans « Mes rendez-vous ». */
export const appointmentRow = (page: Page, id: string) => page.locator(`[data-appointment-id="${id}"]`);

/** Agenda du professionnel, au jour de ce rendez-vous, en « Jour ». */
export async function openAgendaDay(page: Page, isoDay: string) {
  await page.goto(`/pro?date=${isoDay}&view=day`);
  // Fin de la prise en main par React (même repère que `agenda-jour.spec.ts`).
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--pro-tab-bar-height")))
    .not.toBe("");
}

/** Mise à jour tout de suite (comme un retour sur l'onglet), sans recharger ni attendre la minuterie de 30 s. */
export async function refreshAgenda(page: Page) {
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
}

// --- Le client ------------------------------------------------------------------------------------------------------

/** Numéro marocain fictif, au format enregistré. */
export function newClientPhone(): string {
  return `+2126${randomInt(10_000_000, 99_999_999)}`;
}

/** Jour (Maroc = UTC) dans `offset` jours ; avec `isWeekday`, le premier jour ouvré à partir de là. */
export function dayIn(offset: number, options: { isWeekday?: boolean } = {}): string {
  const day = new Date(Date.now() + offset * 86_400_000);
  while (options.isWeekday && (day.getUTCDay() === 0 || day.getUTCDay() === 6)) {
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return day.toISOString().slice(0, 10);
}

/** Lien d'une heure libre sur la page du professionnel (C1). */
export const slotLink = (page: Page, slug: string, day: string, time: string) =>
  page.locator(`main a[href="/${slug}/reserver?creneau=${day}T${time}Z"]`);

/** Le client choisit une heure sur la page du professionnel (C1), puis remplit ses coordonnées (C2), sans envoyer. */
export async function fillBooking(
  page: Page,
  options: { slug: string; day: string; time: string; name: string; phone: string; locale: Locale },
) {
  const t = textOf(options.locale);
  await page.goto(`/${options.slug}?jour=${options.day}`);
  await slotLink(page, options.slug, options.day, options.time).click();
  await expect(page).toHaveURL(/\/reserver\?creneau=/);
  const nameField = page.getByLabel(t("booking", "details.nameLabel"), { exact: true });
  await waitForHydratedField(nameField);
  await nameField.fill(options.name);
  await page.getByLabel(t("booking", "details.phoneLabel"), { exact: true }).fill(options.phone);
}

/** Réservation complète, sans compte : C1, C2, puis C3. Rend l'identifiant du rendez-vous. */
export async function book(page: Page, options: Parameters<typeof fillBooking>[1]): Promise<string> {
  const t = textOf(options.locale);
  await fillBooking(page, options);
  await page.getByRole("button", { name: t("booking", "details.submit"), exact: true }).click();
  await expect(page).toHaveURL(`/${options.slug}/merci`, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: t("booking", "done.title") })).toBeVisible();
  return appointmentIdAt(options.slug, options.day, options.time);
}

export function appointmentIdAt(slug: string, day: string, time: string): string {
  const id = readJson<string | null>(
    `SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
      `WHERE p."slug" = '${slug}' AND a."startsAt" = '${day}T${time}:00Z'::timestamptz AND a."status" <> 'CANCELLED'`,
  );
  if (!id) throw new Error(`Aucun rendez-vous le ${day} à ${time}.`);
  return id;
}

// --- Le temps et la tâche planifiée ----------------------------------------------------------------------------------

/**
 * Laisse « passer le temps » pour ce rendez-vous seulement : recule d'autant toutes ses dates (début, fin, messages,
 * réponses, liens). `until` : l'heure d'un rappel est passée d'une minute, ou le début est dans `startsInMin` minutes
 * (négatif : déjà passé). La tâche planifiée tourne donc à l'heure réelle, et les autres parcours ne sont pas touchés.
 */
export function letTimePass(
  appointmentId: string,
  until: { reminder: "DAY_BEFORE" | "HOUR_BEFORE" } | { startsInMin: number },
): void {
  const reference =
    "reminder" in until
      ? `(SELECT "dueAt" FROM "Reminder" WHERE "appointmentId" = '${appointmentId}' AND "kind" = '${until.reminder}')`
      : `(SELECT "startsAt" FROM "Appointment" WHERE "id" = '${appointmentId}')`;
  const target = Math.floor(Date.now() / 60_000) + ("reminder" in until ? -1 : until.startsInMin);
  const from = Date.parse(readJson<string>(reference));
  const delta = `interval '${target * 60_000 - from} milliseconds'`;
  const id = `'${appointmentId}'`;
  runSql(
    `UPDATE "Appointment" SET "startsAt" = "startsAt" + ${delta}, "endsAt" = "endsAt" + ${delta}, ` +
      `"createdAt" = "createdAt" + ${delta}, "confirmedAt" = "confirmedAt" + ${delta} WHERE "id" = ${id}; ` +
      `UPDATE "Reminder" SET "dueAt" = "dueAt" + ${delta}, "sentAt" = "sentAt" + ${delta} WHERE "appointmentId" = ${id}; ` +
      `UPDATE "AccessLink" SET "expiresAt" = "expiresAt" + ${delta} WHERE "appointmentId" = ${id};`,
  );
}

/** Un passage de la vraie tâche planifiée (messages dus, puis effacement des comptes supprimés). */
export async function runScheduledPass(): Promise<void> {
  await promisify(execFile)(process.execPath, [path.join(import.meta.dirname, "scheduled-pass.mjs")], {
    env: {
      ...process.env,
      ...closedNetworkEnvironment,
      DATABASE_URL: requiredEnv("E2E_ALL_ON_DATABASE_URL"),
      BETTER_AUTH_SECRET: requiredEnv("E2E_AUTH_SECRET"),
      FAKE_WHATSAPP_OUTBOX_DIR: requiredEnv("E2E_WHATSAPP_OUTBOX_DIR"),
      VIDEO_VISIBLE: "true",
      SEARCH_INDEXING: "",
    },
  });
}

/** Message WhatsApp lié à un rendez-vous, tel que le faux service l'a reçu de la tâche planifiée. */
export interface ReceivedMessage {
  messageId: string;
  templateName: "rappel_visio" | "rappel_sur_place" | "annulation_par_le_professionnel";
  language: Locale;
  bodyVariables: { pro_name: string; date: string; time: string; manage_token?: string };
  urlButton?: { index: number; value: string };
}

/** Rappels et annulations reçus par ce numéro, du plus ancien au plus récent (sans les codes de connexion). */
export function receivedMessages(phone: string): ReceivedMessage[] {
  return (whatsAppMessagesTo(phone) as unknown as ReceivedMessage[]).filter(
    ({ templateName }) => (templateName as string) !== "code_connexion",
  );
}

/** Lance un passage et rend le `count`-ième message reçu par ce numéro ; il n'y en a pas d'autre. */
export async function nextMessage(phone: string, count: number): Promise<ReceivedMessage> {
  await runScheduledPass();
  const messages = receivedMessages(phone);
  expect(messages.map(({ templateName }) => templateName)).toHaveLength(count);
  return messages.at(-1)!;
}

/** Le client touche « Je confirme » ou « J'annule » dans WhatsApp : Meta l'annonce au site par le webhook. */
export async function tapReminderButton(
  page: Page,
  options: { message: ReceivedMessage; phone: string; button: "confirm" | "cancel" },
) {
  const label = textOf(options.message.language)("whatsapp", `button.${options.button}`);
  await postWhatsAppWebhook(page.request, {
    messages: [
      {
        context: { from: "15550783881", id: options.message.messageId },
        from: options.phone.slice(1),
        id: `wamid.REPLY-${randomUUID()}`,
        timestamp: String(Math.floor(Date.now() / 1000)),
        type: "button",
        button: { payload: label, text: label },
      },
    ],
  });
}

/**
 * Vérifie que le message dit le jour et l'heure du rendez-vous (heure du Maroc = UTC) : tels qu'ils sont en base, ou
 * le début donné quand le rendez-vous n'y est plus.
 */
export function expectMessageMoment(message: ReceivedMessage, appointment: string | Date) {
  const startsAt =
    appointment instanceof Date
      ? appointment
      : new Date(readJson<string>(`SELECT "startsAt" FROM "Appointment" WHERE "id" = '${appointment}'`));
  const language = message.language === "ar" ? "ar-MA-u-nu-latn" : "fr";
  const month = new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" }).format(startsAt);
  expect(message.bodyVariables.date).toMatch(
    new RegExp(`(^|\\D)${startsAt.getUTCDate()}(er)?\\s${month}(\\s|$)`),
  );
  const minutes = String(startsAt.getUTCMinutes()).padStart(2, "0");
  const hours = startsAt.getUTCHours();
  expect(message.bodyVariables.time).toMatch(
    message.language === "fr"
      ? new RegExp(`^${hours}\\sh\\s${minutes} `)
      : new RegExp(`^${String(hours).padStart(2, "0")}:${minutes} `),
  );
}
