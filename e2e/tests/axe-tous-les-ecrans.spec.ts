import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import {
  allOn,
  dayIn,
  EVERY_DAY,
  type Locale,
  newClientPhone,
  signInReadyProfessional,
  test,
  textOf,
  useLocale,
} from "./helpers/all-on";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  waitForCodeStep,
  waitForHydratedField,
} from "./helpers/client-login";
import {
  addClientWithAppointments,
  bookAppointment,
  createBookableProfessional,
  createClientAppointments,
  createManagedAppointment,
  type ProfessionalTheme,
  readJson,
  runSql,
  type TestManagedAppointment,
  uniqueMobile,
} from "./helpers/database";
import { LOGIN_PATH, useOwnClientIp } from "./helpers/pro-login";
import { installFakePush } from "./helpers/push";
import { blockingAxeViolations, enlargeText, singleThemeOf } from "./support/page-checks";

// Ticket 029-b : écrans et états qu'aucune autre spec ne passait au contrôle axe (inventaire et tableau complet :
// `docs/tests.md`, 7.76). Cinquième serveur, réglé comme la future production. Chaque test suit une personne dans un
// thème, une langue et un format ; la répartition évite de tout croiser. Les écrans déjà contrôlés n'y sont pas repris.

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const PRO_NAME = "Nadia Tazi";
/** Identifiant bien formé, absent de la base. */
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const DATA_THEME = { CLAY: "clay", NIGHT_SAFFRON: "night-saffron", INK: "ink" } as const;
type DataTheme = "brand" | (typeof DATA_THEME)[ProfessionalTheme];

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/**
 * Fait examiner par axe des contrastes qu'il laisse de côté sans rien signaler (BUG-036), sans toucher à ses règles :
 * - textes arabes en Plex Sans Arabic (« Encre ») et dans les polices de l'identité du produit : leurs lettres liées
 *   les font prendre pour des polices d'icônes (`isIconLigature`). Le dessin de comparaison est rendu toujours
 *   identique, donc aucun texte n'est écarté ; aucun de ces écrans ne se sert d'un canevas ;
 * - C1 sur ordinateur : la bande décorative du haut (`::before`) empêche axe de conclure pour toute la page.
 */
async function judgeAllContrasts(page: Page) {
  await page.evaluate(() => {
    CanvasRenderingContext2D.prototype.getImageData = (
      _x: number,
      _y: number,
      width: number,
      height: number,
    ) => {
      const image = new ImageData(Math.max(1, Math.floor(width)), Math.max(1, Math.floor(height)));
      image.data.fill(255);
      return image;
    };
    const style = document.createElement("style");
    style.textContent = '[class*="before:h-14"]::before { content: none !important; }';
    document.head.append(style);
  });
}

/**
 * Contrôle axe d'un état. Avant l'analyse : bon écran (titre exact de l'onglet), bon thème, bonne langue, polices
 * chargées et changements de couleur finis (un bouton pris au milieu de sa transition n'a pas son vrai contraste).
 * `expect.soft` : une violation n'empêche pas de contrôler les états suivants, chacun nommé dans le rapport.
 */
function auditor(page: Page, locale: Locale, theme: DataTheme) {
  return async (state: string, title: string) => {
    await expect(page, state).toHaveTitle(title);
    expect(await singleThemeOf(page), state).toBe(theme);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await page.evaluate(async () => {
      await document.fonts.ready;
      const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition);
      await Promise.allSettled(transitions.map((transition) => transition.finished));
    });
    await judgeAllContrasts(page);
    expect.soft(await blockingAxeViolations(page), `${state} (${theme}, ${locale})`).toEqual([]);
  };
}

/** Un code à 6 chiffres qui n'est pas le bon. */
const wrongCodeFor = (code: string) => (code === "000000" ? "111111" : "000000");

for (const { theme, locale, project } of [
  { theme: "CLAY", locale: "ar", project: "chromium-phone" },
  { theme: "NIGHT_SAFFRON", locale: "fr", project: "chromium-phone" },
  { theme: "INK", locale: "ar", project: "chromium-desktop" },
] as const) {
  test(
    `client, ${DATA_THEME[theme]}, ${locale} : états de C1, C4 et C5`,
    allOn(project),
    async ({ page, context, baseURL }) => {
      const t = textOf(locale);
      const audit = auditor(page, locale, DATA_THEME[theme]);
      await useLocale(context, baseURL, locale);

      // C1 : heure prise entre-temps, puis aucun créneau, puis créneaux illisibles.
      const c1Title = t("booking", "chooseSlot.pageTitle", { name: PRO_NAME });
      const slug = `axe-${randomUUID()}`;
      createBookableProfessional({ slug, displayName: PRO_NAME, theme, ranges: EVERY_DAY });
      const day = dayIn(3);
      bookAppointment(slug, `${day}T10:00:00Z`);
      await page.goto(`/${slug}?jour=${day}&erreur=creneau-pris`);
      await expect(page.getByText(t("booking", "error.slotTaken"))).toBeVisible();
      await audit("C1, heure prise", c1Title);

      const emptySlug = `axe-${randomUUID()}`;
      createBookableProfessional({ slug: emptySlug, displayName: PRO_NAME, theme, ranges: [] });
      await page.goto(`/${emptySlug}`);
      await expect(page.locator("main")).toContainText(t("booking", "chooseSlot.noSlot", { name: PRO_NAME }));
      await audit("C1, aucun créneau", c1Title);

      const brokenSlug = `axe-${randomUUID()}`;
      const broken = { slug: brokenSlug, displayName: PRO_NAME, theme, timeZone: "Mars/Olympus" };
      createBookableProfessional({ ...broken, ranges: EVERY_DAY });
      await page.goto(`/${brokenSlug}`);
      await expect(page.getByText(t("booking", "chooseSlot.loadFailed"))).toBeVisible();
      await audit("C1, créneaux illisibles", c1Title);

      // C4 : chaque état du rendez-vous, et l'encadré d'annulation ouvert.
      const c4Title = t("clientAppointment", "pageTitle", { name: PRO_NAME });
      const at = (offsetMin: number) =>
        new Date(Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS + offsetMin * MINUTE_MS);
      const openC4 = async (options: Omit<TestManagedAppointment, "slug">, query = "") => {
        await page.goto(`/rdv/${createManagedAppointment({ ...options, slug, locale })}${query}`);
        await expect(page.locator("[data-hydrated]").first()).toBeAttached();
      };

      await openC4({ startsAt: at(5 * 1440) });
      await page.getByRole("button", { name: t("clientAppointment", "confirm"), exact: true }).click();
      await expect(
        page.getByRole("status").filter({ hasText: t("clientAppointment", "confirmed") }),
      ).toBeVisible();
      await audit("C4, confirmé", c4Title);
      await page.getByRole("link", { name: t("clientAppointment", "cancel"), exact: true }).click();
      const cancelYes = page.getByRole("button", {
        name: t("clientAppointment", "cancelConfirm.yes"),
        exact: true,
      });
      await expect(cancelYes).toBeVisible();
      await audit("C4, encadré d'annulation ouvert", c4Title);
      await cancelYes.click();
      await expect(
        page.getByRole("status").filter({ hasText: t("clientAppointment", "cancelled", { name: PRO_NAME }) }),
      ).toBeVisible();
      await audit("C4, annulé par le client", c4Title);

      const openStatic = async (options: Omit<TestManagedAppointment, "slug">) => {
        await page.goto(`/rdv/${createManagedAppointment({ ...options, slug, locale })}`);
      };
      await openStatic({ startsAt: at(6 * 1440), status: "CANCELLED", cancelledBy: "PROFESSIONAL" });
      await expect(page.locator("main")).toContainText(
        t("clientAppointment", "cancelledByPro", { name: PRO_NAME }),
      );
      await audit("C4, annulé par le professionnel", c4Title);
      await openStatic({ startsAt: at(-20) });
      await expect(page.locator("main")).toContainText(t("clientAppointment", "started", { name: PRO_NAME }));
      await audit("C4, commencé", c4Title);
      await openStatic({ startsAt: at(-150), linkExpiresAt: at(60) });
      await expect(page.locator("main")).toContainText(t("clientAppointment", "status.past"));
      await audit("C4, passé", c4Title);

      // C5, écran d'entrée, caméra coupée (l'aperçu et les deux bascules allumées : `visio.spec.ts`).
      const video = { durationMin: 30, mode: "VIDEO", purpose: "JOIN_VIDEO" } as const;
      const videoSlug = `axe-${randomUUID()}`;
      createBookableProfessional({ slug: videoSlug, displayName: PRO_NAME, theme, ranges: [] });
      const videoToken = createManagedAppointment({ ...video, startsAt: at(5), slug: videoSlug, locale });
      await page.goto(`/visio/${videoToken}`);
      await page.getByRole("button", { name: t("video", "room.camera.on"), exact: true }).click();
      await expect(
        page.getByRole("button", { name: t("video", "room.camera.off"), exact: true }),
      ).toHaveAttribute("aria-pressed", "false");
      await audit("C5, caméra coupée", t("video", "pageTitle", { name: PRO_NAME }));

      // La tâche planifiée des parcours traite toute cette base : aucun rappel de ce test ne doit rester à envoyer.
      runSql(
        `UPDATE "Reminder" SET "status" = 'SKIPPED' WHERE "status" = 'PLANNED' AND "appointmentId" IN ` +
          `(SELECT a."id" FROM "Appointment" a JOIN "Professional" p ON p."id" = a."professionalId" ` +
          `WHERE p."slug" IN ('${slug}', '${videoSlug}'));`,
      );
    },
  );
}

for (const { theme, locale, project } of [
  { theme: "CLAY", locale: "fr", project: "chromium-desktop" },
  { theme: "NIGHT_SAFFRON", locale: "ar", project: "chromium-phone" },
  { theme: "INK", locale: "ar", project: "chromium-desktop" },
] as const) {
  test(
    `professionnel, ${DATA_THEME[theme]}, ${locale} : états de P2, P6 à P9 et P11, menu ouvert`,
    allOn(project),
    async ({ page, baseURL }) => {
      const t = textOf(locale);
      const audit = auditor(page, locale, DATA_THEME[theme]);
      // Notifications bloquées dans un thème, activées dans les autres.
      const answer = theme === "NIGHT_SAFFRON" ? "denied" : "granted";
      await installFakePush(page, { answer });
      const pro = await signInReadyProfessional(page, { baseURL, locale, name: PRO_NAME, theme });

      // P7 : vide, liste, recherche sans résultat. P8 : rien à venir. P6 et P8 introuvables.
      const p7Title = t("proClients", "pageTitle");
      await page.goto("/pro/clients");
      await expect(page.locator("main")).toContainText(t("proClients", "empty.title"));
      await audit("P7, aucun client", p7Title);
      const past = { startsAt: new Date(Date.now() - 9 * DAY_MS), status: "CONFIRMED" } as const;
      const cancelled = { startsAt: new Date(Date.now() - 2 * DAY_MS), status: "CANCELLED" } as const;
      addClientWithAppointments(pro.email, { name: "Salma Bennani" }, [past, cancelled]);
      await page.goto("/pro/clients");
      await expect(page.locator("#p7-list [data-list-row]")).toHaveCount(1);
      await audit("P7, liste", p7Title);
      await page.goto("/pro/clients?q=zzz");
      await expect(page.locator("main")).toContainText(t("proClients", "noResult", { query: "zzz" }));
      await audit("P7, recherche sans résultat", p7Title);

      const clientId = readJson<string>(
        `SELECT c."id" FROM "Client" c JOIN "Professional" p ON p."id" = c."professionalId" ` +
          `WHERE p."slug" = '${pro.slug}'`,
      );
      await page.goto(`/pro/clients/${clientId}`);
      await expect(page.locator("main")).toContainText(t("proClient", "upcoming.empty"));
      await audit("P8, rien à venir", t("proClient", "pageTitle", { client: "Salma Bennani" }));
      for (const [state, path, file] of [
        ["P8, introuvable", "/pro/clients", "proClient"],
        ["P6, introuvable", "/pro/rendez-vous", "proAppointment"],
      ] as const) {
        await page.goto(`${path}/${UNKNOWN_ID}`);
        const title = t(file, "notFound.title");
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
        await audit(state, title);
      }

      // P9 « Notifications » : à activer, puis activées ou bloquées.
      const notificationsTitle = t("proSettings", "notifications.pageTitle");
      await page.goto("/pro/reglages/notifications");
      const enable = page.getByRole("button", {
        name: t("proSettings", "notifications.enable"),
        exact: true,
      });
      await expect(enable).toBeVisible();
      await audit("P9, notifications à activer", notificationsTitle);
      await enable.click();
      const answered = answer === "denied" ? "notifications.denied.text" : "notifications.enabled";
      await expect(page.getByText(t("proSettings", answered), { exact: true })).toBeVisible();
      await audit(`P9, notifications (${answer})`, notificationsTitle);

      // P9 « Connexion par WhatsApp » : numéro actuel, refus, code, code faux.
      const whatsAppTitle = t("proSettings", "whatsAppLogin.pageTitle");
      await page.goto("/pro/reglages/whatsapp");
      await expect(page.getByText(t("proSettings", "whatsAppLogin.intro"))).toBeVisible();
      await audit("P9, numéro actuel", whatsAppTitle);
      await page.goto("/pro/reglages/whatsapp?changer");
      const newPhone = page.getByLabel(t("proSettings", "whatsAppLogin.newLabel"), { exact: true });
      await waitForHydratedField(newPhone);
      const send = page.getByRole("button", { name: t("authCode", "sendWhatsApp"), exact: true });
      await send.click();
      await expect(newPhone).toHaveAttribute("aria-invalid", "true");
      await audit("P9, nouveau numéro refusé", whatsAppTitle);
      const phone = uniqueMobile();
      await newPhone.fill(`0${phone.slice(4)}`);
      await send.click();
      await waitForCodeStep(page, t("proSettings", "whatsAppLogin.codeTitle"), 2);
      await submitWrongCode(page, locale, phone);
      await audit("P9, code faux", whatsAppTitle);

      // P11 : nom vide, puis enregistré.
      const accountTitle = t("proAccount", "pageTitle");
      await page.goto("/pro/reglages/compte");
      const name = page.getByLabel(t("proProfile", "nameLabel"), { exact: true });
      await waitForHydratedField(name);
      await name.fill("");
      const save = page.getByRole("button", { name: t("proAccount", "save"), exact: true });
      await save.click();
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await audit("P11, nom vide", accountTitle);
      await name.fill("Nadia Alaoui");
      await save.click();
      await expect(page.getByText(t("proAccount", "saved"), { exact: true })).toBeVisible();
      await audit("P9 après P11, changements enregistrés", t("proSettings", "pageTitle"));

      // Bouton « Menu » du très petit écran, liste ouverte.
      const viewport = page.viewportSize()!;
      await page.goto("/pro/lien");
      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      await page
        .locator("summary")
        .filter({ hasText: t("proNav", "menu") })
        .click();
      await expect(page.locator("details[open]").getByRole("link").first()).toBeVisible();
      await audit("menu ouvert, 320 px à 200 %", `${t("proLink", "title")} · Rendo`);
      await page.setViewportSize(viewport);

      // P2 : numéro encore à prouver, code, code faux (compte d'avant la preuve du numéro).
      const profileTitle = `${t("proProfile", "title")} · Rendo`;
      runSql(
        `UPDATE "User" SET "phoneNumber" = NULL, "phoneNumberVerified" = false WHERE "email" = '${pro.email}';`,
      );
      await page.goto("/pro/profil");
      const declared = page.getByLabel(t("proProfile", "phoneLabel"), { exact: true });
      await waitForHydratedField(declared);
      const provenPhone = uniqueMobile();
      await declared.fill(`0${provenPhone.slice(4)}`);
      await page.getByRole("button", { name: t("proProfile", "continue"), exact: true }).click();
      await waitForCodeStep(page, t("authCode", "confirmPhoneTitle"));
      await audit("P2, code demandé", profileTitle);
      await submitWrongCode(page, locale, provenPhone);
      await audit("P2, code faux", profileTitle);
    },
  );
}

/** Second temps d'un code WhatsApp : code faux envoyé, message d'erreur affiché. */
async function submitWrongCode(page: Page, locale: Locale, phone: string) {
  const t = textOf(locale);
  await page.getByLabel(t("authCode", "label")).fill(wrongCodeFor(await readWhatsAppCode(phone)));
  await page.getByRole("button", { name: t("authCode", "submit"), exact: true }).click();
  await expect(page.getByText(t("authCode", "error.wrongCode"), { exact: true })).toBeVisible();
}

for (const { locale, project } of [
  { locale: "fr", project: "chromium-phone" },
  { locale: "ar", project: "chromium-desktop" },
] as const) {
  test(
    `identité du produit, ${locale} : états de P1, C6, C7, lien expiré, compte supprimé, page d'erreur`,
    allOn(project),
    async ({ page, context, baseURL }) => {
      const t = textOf(locale);
      const audit = auditor(page, locale, "brand");
      await useLocale(context, baseURL, locale);

      // P1 par WhatsApp (l'entrée par e-mail : `pro-connexion.spec.ts`), puis C6 : refus, code, code faux.
      for (const [screen, path, title] of [
        ["P1", `${LOGIN_PATH}?moyen=whatsapp`, `${t("proLogin", "title")} · Rendo`],
        ["C6", CLIENT_LOGIN_PATH, t("clientLogin", "pageTitle")],
      ] as const) {
        await page.goto(path);
        const field = page.getByLabel(t("authCode", "phoneLabel"), { exact: true });
        await waitForHydratedField(field);
        const send = page.getByRole("button", { name: t("authCode", "sendWhatsApp"), exact: true });
        await field.fill("06 12");
        await send.click();
        await expect(field).toHaveAttribute("aria-invalid", "true");
        await audit(`${screen}, numéro refusé`, title);
        const phone = newClientPhone();
        await field.fill(screen === "P1" ? `0${phone.slice(4)}` : phone);
        await send.click();
        await waitForCodeStep(page, t("authCode", "title"));
        await audit(`${screen}, code demandé`, title);
        await submitWrongCode(page, locale, phone);
        await audit(`${screen}, code faux`, title);
        if (screen === "P1") continue;

        // C7 : vide, puis un rendez-vous ouvert en « Argile » (les deux autres thèmes : `mes-rendez-vous.spec.ts`).
        await page.getByLabel(t("authCode", "label")).fill(await readWhatsAppCode(phone));
        await page.getByRole("button", { name: t("authCode", "submit"), exact: true }).click();
        await expect(page).toHaveURL(/\/mes-rendez-vous$/, { timeout: 15_000 });
        await expect(page.locator("main")).toContainText(t("clientAppointments", "empty"));
        await audit("C7, aucun rendez-vous", t("clientAppointments", "pageTitle"));
        const slug = `axe-${randomUUID()}`;
        createBookableProfessional({ slug, displayName: PRO_NAME, theme: "CLAY", ranges: EVERY_DAY });
        const startsAt = new Date(`${dayIn(4)}T10:00:00Z`);
        const [id] = createClientAppointments([{ slug, phoneE164: phone, startsAt }]);
        // Rattachement au compte, fait d'habitude par la réservation elle-même.
        runSql(
          `UPDATE "Client" SET "userId" = (SELECT "id" FROM "User" WHERE "phoneNumber" = '${phone}') ` +
            `WHERE "phoneE164" = '${phone}';`,
        );
        await page.goto(`/mes-rendez-vous/${id}`);
        await expect(
          page.getByRole("link", { name: t("clientAppointments", "backLabel"), exact: true }),
        ).toBeVisible();
        await auditor(
          page,
          locale,
          "clay",
        )("C4 depuis C7", t("clientAppointment", "pageTitle", { name: PRO_NAME }));
      }

      await page.goto("/rdv/AAAAAAAAAAAAAAAAAAAAAA");
      await expect(page.getByRole("heading")).toHaveText([t("clientAppointment", "linkExpired.title")]);
      await audit("lien expiré", t("clientAppointment", "linkExpired.pageTitle"));

      await page.goto("/pro/compte-supprime?messages=1");
      await expect(page.locator("[data-clients-notified]")).toBeVisible();
      await audit("compte de professionnel supprimé", t("accountDeleted", "pageTitle"));

      // Erreur imprévue : fuseau inconnu enregistré (donnée abîmée), que C2 ne rattrape pas.
      const slug = `axe-${randomUUID()}`;
      const broken = { slug, displayName: PRO_NAME, timeZone: "Mars/Olympus" };
      createBookableProfessional({ ...broken, ranges: EVERY_DAY });
      await page.goto(`/${slug}/reserver?creneau=${dayIn(3)}T10:00Z`);
      await expect(page.locator("[data-error-page]")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t("errorPage", "title"));
      await audit("page d'erreur", t("errorPage", "metaTitle"));
    },
  );
}

// BUG-036 : un contraste illisible (gris clair sur fond clair) doit être signalé par l'aide commune. Désactivés : elle ne
// le voit pas aujourd'hui. À réactiver avec la correction, qui rendra `judgeAllContrasts` inutile ici.
for (const { name, locale, project, path } of [
  {
    name: "texte arabe, identité du produit",
    locale: "ar",
    project: "chromium-phone",
    path: () => "/pro/compte-supprime",
  },
  { name: "texte arabe, « Encre »", locale: "ar", project: "chromium-phone", path: () => emptyPage("INK") },
  { name: "C1 sur ordinateur", locale: "fr", project: "chromium-desktop", path: () => emptyPage("CLAY") },
] as const) {
  test.fixme(
    `BUG-036 : contraste abîmé vu par le contrôle commun, ${name}`,
    allOn(project),
    async ({ page, context, baseURL }) => {
      await useLocale(context, baseURL, locale);
      await page.goto(path());
      await page.addStyleTag({ content: "main p { color: #ddd !important; }" });
      expect((await blockingAxeViolations(page)).join()).toContain("color-contrast");
    },
  );
}

/** Page publique sans créneau (C1), dans ce thème ; nom en lettres arabes, pour un texte sans aucune lettre latine. */
function emptyPage(theme: ProfessionalTheme): string {
  const slug = `axe-${randomUUID()}`;
  createBookableProfessional({ slug, displayName: "نادية التازي", profession: "أستاذة", theme, ranges: [] });
  return `/${slug}`;
}
