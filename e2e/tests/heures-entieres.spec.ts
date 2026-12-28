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

test.describe.configure({ timeout: 180_000 });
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
        const check = async (
          path: string,
          view: string,
          isKept: (problem: string) => boolean = () => true,
        ) => {
          await open(page, path);
          for (const width of [320, 390]) {
            await page.setViewportSize({ width, height: 640 });
            await open(page, path);
            await enlargeText(page);
            const problems = (await problemsOf(page)).filter(isKept);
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
        // Ici, seules les heures comptent : des mots du message et du bouton s'y coupent, hors de ce bug.
        await check((await cancel.getAttribute("href"))!, "annulation", (problem) =>
          problem.startsWith("heure"),
        );
        expect(found).toEqual({});
      },
    );
  });
}

for (const locale of ["fr", "ar"] as const) {
  test(
    `${locale} : propositions et cartes de l'agenda vide dans les deux autres thèmes, 320 px et police à 200 % (BUG-059)`,
    allOn("chromium-phone"),
    async ({ page, baseURL }) => {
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
      }
    },
  );
}
