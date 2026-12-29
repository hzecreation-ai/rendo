import { expect, type Page } from "@playwright/test";
import {
  allOn,
  book,
  dayIn,
  type Locale,
  newClientPhone,
  openOtherPerson,
  signInReadyProfessional,
  test,
  textOf,
} from "./helpers/all-on";
import { readJson } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import { setWeek } from "./helpers/subscription";
import { enlargeText, layoutProblems, splitTexts, withBarInFlow } from "./support/page-checks";

// BUG-059 : à 320 px et police à 200 %, une heure ne se coupe jamais au milieu, une plage seulement après le tiret, et
// aucun mot ne dépasse. Écrans de l'espace du professionnel qui affichent des heures.

const SLOTS = "/pro/reglages/creneaux";
const NAMES = { fr: "Nadia Tazi", ar: "نادية التازي" } as const;
const CLIENTS = { fr: "Salma", ar: "سلمى" } as const;
const capturesDir = process.env.CAPTURES_DIR;

test.describe.configure({ timeout: 240_000 });
test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

async function shoot(page: Page, name: string) {
  if (capturesDir) await page.screenshot({ path: `${capturesDir}/${name}.png`, fullPage: true });
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Libellés réservés au lecteur d'écran (1 px) : ils « débordent » toujours, exprès. */
async function problemsOf(page: Page): Promise<string[]> {
  const style = await page.addStyleTag({ content: "main label.sr-only { display: none !important; }" });
  const problems = await withBarInFlow(page, (measured) => layoutProblems(measured));
  await style.evaluate((element) => (element as Element).remove());
  return [...problems, ...(await splitTexts(page))];
}

for (const [locale, project] of [
  ["fr", "chromium-phone"],
  ["ar", "chromium-phone"],
  ["fr", "webkit-phone"],
  ["ar", "webkit-phone"],
] as const satisfies readonly (readonly [Locale, string])[]) {
  test.describe(`${locale}, ${project}`, () => {
    test.use({ deviceScaleFactor: 2 });
    test(
      `${locale}, ${project} : aucune heure coupée, aucun mot coupé ni dépassant (BUG-059)`,
      allOn(project),
      async ({ page, browser, baseURL, isMobile }) => {
        const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAMES[locale] });
        const file = (view: string) => `${view}-${locale}-${project}`;
        const found: Record<string, string[]> = {};
        const check = async (path: string, view: string) => {
          await open(page, path);
          for (const width of [320, 390]) {
            await page.setViewportSize({ width, height: 640 });
            await open(page, path);
            await enlargeText(page);
            const problems = await problemsOf(page);
            if (problems.length > 0) found[`${view}, ${width} px`] = problems;
            if (width === 320) await shoot(page, file(`200-${view}`));
          }
        };
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 640 });
          await open(page, SLOTS);
          await shoot(page, file(`100-creneaux-${width}`));
          await open(page, "/pro?view=day");
          await shoot(page, file(`100-agenda-vide-${width}`));
        }

        await check(SLOTS, "creneaux");
        await check("/pro?view=day", "agenda-vide");
        setWeek(slug, []);
        await check("/pro?view=day", "agenda-sans-creneaux");
        setWeek(slug, [
          { weekday: new Date(dayIn(2)).getUTCDay(), start: "10:15", end: "12:15", mode: "VIDEO" },
        ]);

        const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
        const day = dayIn(2);
        const id = await book(other.page, {
          slug,
          day,
          time: "10:15",
          name: CLIENTS[locale],
          phone: newClientPhone(),
          locale,
        });
        await other.context.close();
        const clientId = readJson<string>(`SELECT "clientId" FROM "Appointment" WHERE "id" = '${id}'`);
        for (const view of ["day", "week", "month"]) {
          await check(`/pro?date=${day}&view=${view}`, `agenda-${view}`);
        }
        await check(`/pro?view=day`, "agenda-jour-libre");
        await check(`/pro/clients/${clientId}`, "client");
        await check(`/pro/rendez-vous/${id}`, "rendez-vous");
        await check(`/pro/rendez-vous/${id}/visio`, "visio");
        await open(page, `/pro/rendez-vous/${id}`);
        const cancel = page.getByRole("link", {
          name: textOf(locale)("proAppointment", "cancel"),
          exact: true,
        });
        await check((await cancel.getAttribute("href"))!, "annulation");
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 640 });
          await open(page, `/pro/rendez-vous/${id}?annuler`);
          await shoot(page, file(`100-annulation-${width}`));
        }

        // Boutons des autres écrans : seuls leurs mots comptent ici.
        for (const [view, path] of [
          ["clients", "/pro/clients"],
          ["recherche sans résultat", "/pro/clients?q=zzzz"],
          ["client, supprimer", `/pro/clients/${clientId}?supprimer`],
          ["client introuvable", "/pro/clients/introuvable"],
          ["rendez-vous introuvable", "/pro/rendez-vous/introuvable"],
          ["lien", "/pro/lien"],
          ["thème", "/pro/reglages/theme"],
          ["notifications", "/pro/reglages/notifications"],
          ["compte", "/pro/reglages/compte"],
          ["compte, supprimer", "/pro/reglages/compte?supprimer"],
          ["WhatsApp", "/pro/reglages/whatsapp"],
          ["abonnement", "/pro/reglages/abonnement"],
        ] as const) {
          for (const width of [320, 390]) {
            await page.setViewportSize({ width, height: 640 });
            await open(page, path);
            await enlargeText(page);
            const problems = await splitTexts(page, "main button, main a.rounded-button");
            if (problems.length > 0) found[`${view}, ${width} px`] = problems;
          }
        }
        expect(found).toEqual({});
      },
    );
  });
}

for (const locale of ["fr", "ar"] as const) {
  test(
    `${locale} : propositions, cartes de l'agenda vide, annulation et messages dans les deux autres thèmes, 320 px et police à 200 % (BUG-059)`,
    allOn("chromium-phone"),
    async ({ page, browser, baseURL, isMobile }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      for (const theme of ["NIGHT_SAFFRON", "INK"] as const) {
        await page.context().clearCookies();
        const { slug } = await signInReadyProfessional(page, { baseURL, locale, name: NAMES[locale], theme });
        for (const path of [SLOTS, "/pro", "sans créneaux"]) {
          if (path === "sans créneaux") setWeek(slug, []);
          await open(page, path.startsWith("/") ? path : "/pro");
          await enlargeText(page);
          expect(await problemsOf(page), `${theme}, ${path}`).toEqual([]);
        }
        setWeek(slug, [
          { weekday: new Date(dayIn(2)).getUTCDay(), start: "10:15", end: "12:15", mode: "VIDEO" },
        ]);
        const other = await openOtherPerson(browser, { baseURL, isMobile, locale });
        const id = await book(other.page, {
          slug,
          day: dayIn(2),
          time: "10:15",
          name: CLIENTS[locale],
          phone: newClientPhone(),
          locale,
        });
        await other.context.close();
        await open(page, `/pro/rendez-vous/${id}?annuler`);
        await enlargeText(page);
        expect(await splitTexts(page, "[data-cancel-confirm]"), `${theme}, annulation`).toEqual([]);
        await open(page, `/pro/rendez-vous/${id}`);
        await enlargeText(page);
        await expect(page.locator("[data-messages-card] [data-client-reply]")).toBeVisible();
        expect(await splitTexts(page, "[data-messages-card]"), `${theme}, messages`).toEqual([]);
      }
    },
  );
}

for (const [locale, name] of [
  ["fr", /^En semaine, en journée Du lundi au vendredi, 9\sh\s–\u2060\s+12\sh et 14\sh\s–\u2060\s+18\sh$/],
  [
    "ar",
    /^أيام الأسبوع، خلال النهار من الاثنين إلى الجمعة، \u206609:00\s–\u2060\s+12:00\u2069 و\u206614:00\s–\u2060\s+18:00\u2069$/,
  ],
] as const) {
  test(
    `${locale} : le nom lu d'une proposition garde ses mots séparés (BUG-059)`,
    allOn("chromium-phone"),
    async ({ page, baseURL }) => {
      await signInReadyProfessional(page, { baseURL, locale, name: NAMES[locale] });
      await open(page, SLOTS);
      // Nom calculé par Chrome lui-même : celui de Playwright ne voit pas les mots collés.
      const session = await page.context().newCDPSession(page);
      const firstName = async () => {
        const { nodes } = await session.send("Accessibility.getFullAXTree");
        return String(nodes.find(({ role }) => role?.value === "checkbox")?.name?.value);
      };
      expect(await firstName()).toMatch(name);
      // Carte étroite : les plages y sont isolées.
      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeText(page);
      expect(await firstName()).toMatch(name);
    },
  );
}
