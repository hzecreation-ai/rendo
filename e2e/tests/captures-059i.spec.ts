import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { allOn, dayIn, EVERY_DAY, type Locale, test, textOf, useLocale } from "./helpers/all-on";
import { createBookableProfessional, type ProfessionalTheme } from "./helpers/database";
import { suspendProfessional } from "./helpers/subscription";

// Ticket 059-i (CA8) : captures pour la validation du porteur, trois thèmes, français et arabe, téléphone et ordinateur.
// Ne tournent que si `CAPTURES_DIR` est donné (dossier hors du dépôt Git), le site construit, depuis `e2e/` :
// `CAPTURES_DIR=… pnpm exec playwright test captures-059i`.
const capturesDir = process.env.CAPTURES_DIR;

interface View {
  file: string;
  theme: ProfessionalTheme;
  locale: Locale;
  name: string;
  profession: string;
  isReturn?: boolean;
}

const PHONE_VIEWS: View[] = [
  { file: "1-argile-fr-telephone", theme: "CLAY", locale: "fr", name: "Nadia Tazi", profession: "Coach" },
  {
    file: "2-nuit-et-safran-ar-telephone",
    theme: "NIGHT_SAFFRON",
    locale: "ar",
    name: "كريم العلوي",
    profession: "مدرب رياضي",
  },
  {
    file: "3-encre-ar-telephone-erreur",
    theme: "INK",
    locale: "ar",
    name: "ياسمين برادة",
    profession: "مدربة في التوجيه",
    isReturn: true,
  },
];

const DESKTOP_VIEWS: View[] = [
  {
    file: "4-encre-fr-ordinateur",
    theme: "INK",
    locale: "fr",
    name: "Yasmine Berrada",
    profession: "Coach en orientation",
  },
  {
    file: "5-argile-ar-ordinateur",
    theme: "CLAY",
    locale: "ar",
    name: "نادية التازي",
    profession: "مدربة في الخطابة",
  },
  {
    file: "6-nuit-et-safran-fr-ordinateur-erreur",
    theme: "NIGHT_SAFFRON",
    locale: "fr",
    name: "Karim Alaoui",
    profession: "Coach sportif",
    isReturn: true,
  },
];

async function capture(page: Page, baseURL: string | undefined, view: View) {
  const { file, theme, locale, name, profession, isReturn } = view;
  const slug = `capture-${randomUUID()}`;
  createBookableProfessional({ slug, displayName: name, profession, theme, ranges: EVERY_DAY });
  suspendProfessional(slug);
  await useLocale(page.context(), baseURL, locale);
  await page.goto(isReturn ? `/${slug}?jour=${dayIn(3)}&erreur=creneau-indisponible` : `/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(textOf(locale)("booking", "closed.title"));
  if (isReturn) await expect(page.locator("main").getByRole("alert")).toBeFocused();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${capturesDir}/${file}.png`, fullPage: true });
}

test.describe("captures du ticket 059-i", () => {
  test.skip(!capturesDir, "captures seulement sur demande (CAPTURES_DIR)");

  for (const view of PHONE_VIEWS) {
    test(view.file, allOn("chromium-phone"), ({ page, baseURL }) => capture(page, baseURL, view));
  }
  for (const view of DESKTOP_VIEWS) {
    test(view.file, allOn("chromium-desktop"), ({ page, baseURL }) => capture(page, baseURL, view));
  }
});
