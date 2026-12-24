import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { readWhatsAppCode, whatsAppMessagesTo } from "./helpers/client-login";
import {
  type ProfessionalTheme,
  createProfessionalProfile,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { fillCodesCap } from "./helpers/codes-cap";
import { blockingAxeViolations, horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";
import { enlargeFont, messageLayout, narrowProblems, normalProblems } from "./support/message-layout";
import { enlargeText, phoneFieldProblemsAtAllSizes } from "./support/page-checks";

// Ticket 040-c : sous-écran « Connexion par WhatsApp » des Réglages (maquette p9-connexion-whatsapp.md, décision 54) :
// numéro actuel en entier, « Changer de numéro » avec un code reçu sur le nouveau numéro, retour à P9 avec le message
// vert ; lien « Changer » de la carte « Pour vous connecter » de P11. Les tests marqués `@pro-whatsapp-on` tournent
// sur le serveur où `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé ; les autres vérifient que tout reste caché.

const SETTINGS_PATH = "/pro/reglages";
const WHATSAPP_PATH = "/pro/reglages/whatsapp";
const ACCOUNT_PATH = "/pro/reglages/compte";

const TEXT = {
  fr: {
    title: "Connexion par WhatsApp",
    pageTitle: "Connexion par WhatsApp · Rendo",
    intro: "Vous pouvez vous connecter avec un code reçu sur ce numéro. Vos clients ne le voient pas.",
    current: "Numéro actuel",
    change: "Changer de numéro",
    newLabel: "Votre nouveau numéro WhatsApp",
    keep: "Garder mon numéro",
    send: "Recevoir un code sur WhatsApp",
    codeTitle: "Confirmez votre nouveau numéro",
    codeLabel: "Code à 6 chiffres",
    submit: "Continuer",
    changed: "Votre numéro est changé. Utilisez désormais le nouveau pour vous connecter.",
    samePhone: "C'est déjà votre numéro actuel. Indiquez le nouveau.",
    phoneTaken: "Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre.",
    notMoroccanMobile: "Indiquez un numéro de mobile marocain, qui commence par 06 ou 07.",
    backLabel: "Retour aux réglages",
    loginChange: "Changer de numéro WhatsApp",
    unverified: "Pas encore vérifié",
  },
  ar: {
    title: "الدخول عبر واتساب",
    pageTitle: "الدخول عبر واتساب · روندو",
    intro: "يمكنكم الدخول برمز يصلكم على هذا الرقم. لا يراه زبائنكم.",
    current: "الرقم الحالي",
    change: "تغيير الرقم",
    newLabel: "رقمكم الجديد على واتساب",
    keep: "الإبقاء على رقمي",
    send: "تلقي رمز على واتساب",
    codeTitle: "أكّدوا رقمكم الجديد",
    codeLabel: "الرمز المكوّن من 6 أرقام",
    submit: "متابعة",
    changed: "تم تغيير رقمكم. استعملوا الرقم الجديد للدخول من الآن.",
    samePhone: "هذا هو رقمكم الحالي. أدخلوا الرقم الجديد.",
    phoneTaken: "هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر.",
    backLabel: "العودة إلى الإعدادات",
    loginChange: "تغيير رقم واتساب",
    unverified: "لم يتم التحقق منه بعد",
  },
} as const;

type Locale = keyof typeof TEXT;

test.describe.configure({ timeout: 120_000 });

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

/** « +212 6 61 23 45 67 » : le numéro tel que l'écran l'affiche. */
function grouped(e164: string): string {
  const n = e164.slice(4);
  return `+212 ${n.slice(0, 1)} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7)}`;
}

/** Numéro par paires sans le « +212 », affiché devant le champ (ticket 040-y). */
const groupedNational = (e164: string) => grouped(e164).slice("+212 ".length);

/** Saisie à la marocaine (« 06… »). */
const typed = (e164: string) => `0${e164.slice(4)}`;

/** Numéro prouvé du compte de cette adresse (comme après un code WhatsApp). */
function proveProPhone(email: string, phone: string): void {
  runSql(
    `UPDATE "User" SET "phoneNumber" = '${phone}', "phoneNumberVerified" = true WHERE "email" = '${email}';`,
  );
}

function storedPhone(email: string): string | null {
  return readJson<string | null>(`SELECT "phoneNumber" FROM "User" WHERE "email" = '${email}'`);
}

/** Numéro seulement déclaré sur P2 (`Professional.declaredPhoneE164`) du professionnel de cette adresse. */
function declaredPhone(email: string): string | null {
  return readJson<string | null>(
    `SELECT p."declaredPhoneE164" FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
  );
}

/** Codes WhatsApp comptés (`WA_AUTH`) au nom du professionnel de cette adresse (040-a, CA8 : `requesterUserId`). */
function proWaAuthCount(email: string): number {
  return readJson<number>(
    `SELECT count(*)::int FROM "UsageEvent" e JOIN "Professional" p ON p."id" = e."professionalId" ` +
      `JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}' AND e."kind" = 'WA_AUTH'`,
  );
}

/** Nouveau professionnel prêt, avec un numéro prouvé (ou seulement déclaré), dans cette langue, puis `path`. */
async function openAs(
  page: Page,
  options: {
    locale?: Locale;
    baseURL?: string;
    theme?: ProfessionalTheme;
    isProven?: boolean;
    path?: string;
  } = {},
): Promise<{ email: string; phone: string }> {
  const email = await signIn(page);
  const phone = uniqueMobile();
  const isProven = options.isProven ?? true;
  createProfessionalProfile(email, options.theme ?? "CLAY", `e2e-${randomUUID()}`, isProven ? null : phone);
  if (isProven) proveProPhone(email, phone);
  if (options.locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: options.baseURL! }]);
  }
  await page.goto(options.path ?? SETTINGS_PATH);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  return { email, phone };
}

const ui = {
  row: (page: Page, locale: Locale) =>
    page.locator("main").getByRole("link", { name: new RegExp(`^${TEXT[locale].title}`) }),
  change: (page: Page, locale: Locale) => page.getByRole("link", { name: TEXT[locale].change, exact: true }),
  newPhone: (page: Page, locale: Locale) => page.getByLabel(TEXT[locale].newLabel),
  send: (page: Page, locale: Locale) => page.getByRole("button", { name: TEXT[locale].send }),
};

/** Ouvre le deuxième temps (page hydratée : l'appui ne recharge pas la page). */
async function openChange(page: Page, locale: Locale) {
  await expect(ui.change(page, locale)).toHaveAttribute("data-hydrated", "");
  await ui.change(page, locale).click();
  await expect(ui.newPhone(page, locale)).toBeFocused();
}

/**
 * Lignes de texte de cet élément qu'on ne peut pas lire en faisant défiler la page (ticket 040-y) : sorties de
 * l'écran ou recouvertes, par exemple par la barre du bas. `center` : chaque ligne est amenée au milieu de l'écran ;
 * `end` : la page est à sa fin, et seule la dernière ligne compte (on ne peut pas défiler plus loin).
 */
async function hiddenTextLines(target: Locator, position: "center" | "end" = "center"): Promise<string[]> {
  return target.evaluate((root, position) => {
    const lines: { node: Text; index: number }[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      if (!node.data.trim() || !node.parentElement?.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()];
      rects.forEach((rect, index) => {
        if (rect.width > 1 && rect.height > 1) lines.push({ node: node!, index });
      });
    }
    if (lines.length === 0) return ["aucun texte"];
    const rectOf = ({ node, index }: { node: Text; index: number }) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects()[index]!;
    };
    const hidden: string[] = [];
    for (const line of position === "end" ? lines.slice(-1) : lines) {
      const before = rectOf(line);
      window.scrollTo({
        top:
          position === "end"
            ? document.documentElement.scrollHeight
            : window.scrollY + before.top + before.height / 2 - window.innerHeight / 2,
        behavior: "instant",
      });
      const rect = rectOf(line);
      const isInside = rect.top >= 0 && rect.bottom <= window.innerHeight;
      const isUncovered = [rect.left + 1, rect.left + rect.width / 2, rect.right - 1].every((x) =>
        [rect.top + 1, rect.bottom - 1].every((y) => {
          const hit = document.elementFromPoint(x, y);
          return hit !== null && (root.contains(hit) || hit.contains(root));
        }),
      );
      if (!isInside || !isUncovered) hidden.push(line.node.data.trim());
    }
    return hidden;
  }, position);
}

test.describe("interrupteur éteint (ticket 040-c, CA1)", () => {
  test("ni ligne dans P9, ni « Changer » dans P11 ; l'adresse du sous-écran est introuvable", async ({
    page,
  }) => {
    await openAs(page);
    await expect(page.locator("main").getByText(TEXT.fr.title)).toHaveCount(0);
    await page.goto(ACCOUNT_PATH);
    await expect(page.getByRole("link", { name: TEXT.fr.loginChange })).toHaveCount(0);
    const response = await page.goto(WHATSAPP_PATH);
    expect(response?.status()).toBe(404);
  });
});

test.describe("Connexion par WhatsApp @pro-whatsapp-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : ligne de P9, numéro en entier, changement avec un code sur le nouveau numéro`, async ({
      page,
      baseURL,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const t = TEXT[locale];
      const { email, phone } = await openAs(page, { locale, baseURL });
      // Reste d'une déclaration sur P2 à côté du numéro prouvé : effacée au bon code (`clearDeclaredPhone`).
      runSql(
        `UPDATE "Professional" SET "declaredPhoneE164" = '${phone}' ` +
          `WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = '${email}');`,
      );

      // P9 : la ligne, lue avec le numéro en entier, de gauche à droite.
      const row = ui.row(page, locale);
      await expect(row).toContainText(grouped(phone));
      await expect(row.locator("bdi")).toHaveAttribute("dir", "ltr");
      await row.click();
      await expect(page).toHaveURL(new RegExp(`${WHATSAPP_PATH}$`));
      await expect(page).toHaveTitle(t.pageTitle);
      await expect(page.getByRole("heading", { level: 1, name: t.title })).toBeVisible();
      await expect(page.getByText(t.intro)).toBeVisible();
      const current = page.locator("main dl");
      await expect(current.locator("dt")).toHaveText(t.current);
      await expect(current.locator("bdi")).toHaveText(grouped(phone));
      await expect(current).not.toContainText(t.unverified);
      expect(await blockingAxeViolations(page)).toEqual([]);

      // Deuxième temps, puis « Garder mon numéro » : le focus revient à « Changer de numéro ».
      await openChange(page, locale);
      // « +212 » fixe devant le champ, hors du champ et caché au lecteur d'écran (maquette, comme P2) ; champ vide.
      await expect(ui.newPhone(page, locale)).toHaveValue("");
      await expect(page.locator('main [aria-hidden="true"]').filter({ hasText: /^\+212$/ })).toBeVisible();
      await page.getByRole("link", { name: t.keep }).click();
      await expect(ui.change(page, locale)).toBeFocused();
      await openChange(page, locale);
      expect(await blockingAxeViolations(page)).toEqual([]);

      // Même numéro : message clair, aucun code.
      await ui.newPhone(page, locale).fill(typed(phone));
      await ui.send(page, locale).click();
      await expect(page.getByText(t.samePhone)).toBeVisible();
      await expect(ui.newPhone(page, locale)).toBeFocused();
      expect(whatsAppMessagesTo(phone)).toEqual([]);

      // Nouveau numéro : code reçu sur **lui**, puis « Continuer ».
      const newPhone = uniqueMobile();
      await ui.newPhone(page, locale).fill(typed(newPhone));
      // Ticket 040-y, CA1 : par paires à la sortie du champ ; c'est ce numéro groupé qui part au serveur.
      await ui.newPhone(page, locale).blur();
      await expect(ui.newPhone(page, locale)).toHaveValue(groupedNational(newPhone));
      expect(await blockingAxeViolations(page)).toEqual([]);
      await ui.send(page, locale).click();
      await expect(page.getByRole("heading", { level: 2, name: t.codeTitle })).toBeFocused();
      await expect(page.locator("main")).toContainText(grouped(newPhone));
      // Le code est compté au nom du professionnel (`requesterUserId`), pas comme celui d'un client.
      expect(proWaAuthCount(email)).toBe(1);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.getByLabel(t.codeLabel).fill(await readWhatsAppCode(newPhone));
      // L'ancien numéro reste celui du compte tant que le code n'est pas validé.
      expect(storedPhone(email)).toBe(phone);
      await page.getByRole("button", { name: t.submit }).click();

      // Retour à P9 : message vert qui reçoit le focus, ligne mise à jour.
      await expect(page).toHaveURL(/\/pro\/reglages\?enregistre=whatsapp$/);
      const status = page.getByRole("status").filter({ hasText: t.changed });
      await expect(status).toBeFocused();
      await expect(ui.row(page, locale)).toContainText(grouped(newPhone));
      expect(storedPhone(email)).toBe(newPhone);
      expect(declaredPhone(email)).toBeNull();
      expect(whatsAppMessagesTo(phone)).toEqual([]);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }

  test("numéro prouvé par un autre compte : refusé, aucun code ; fixe : refusé", async ({ page }) => {
    const { email, phone } = await openAs(page, { path: WHATSAPP_PATH });
    const taken = uniqueMobile();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', 'autre-${randomUUID()}@example.com', true, '${taken}', true, now(), now());`,
    );
    await openChange(page, "fr");
    await ui.newPhone(page, "fr").fill(typed(taken));
    await ui.send(page, "fr").click();
    await expect(page.getByText(TEXT.fr.phoneTaken)).toBeVisible();
    expect(whatsAppMessagesTo(taken)).toEqual([]);

    await ui.newPhone(page, "fr").fill("05 22 12 34 56");
    await ui.send(page, "fr").click();
    await expect(page.getByText(TEXT.fr.notMoroccanMobile)).toBeVisible();
    expect(storedPhone(email)).toBe(phone);
  });

  test("040-y : numéro collé regroupé, saisie incomplète ou refusée laissée telle quelle", async ({
    page,
  }) => {
    await openAs(page, { path: WHATSAPP_PATH });
    await openChange(page, "fr");
    const field = ui.newPhone(page, "fr");
    for (const [value, shown] of [
      ["+212 0612-345678", "6 12 34 56 78"],
      ["  06 12 34 56 78 ", "6 12 34 56 78"],
      ["6 12 34 56 78", "6 12 34 56 78"],
      ["06 12 34", "06 12 34"],
      ["05 22 12 34 56", "05 22 12 34 56"],
      ["+33 612345678", "+33 612345678"],
    ] as const) {
      await field.fill(value);
      await field.blur();
      await expect(field, value).toHaveValue(shown);
    }
  });

  test("040-y, revue + QA : coller au clavier, corriger au milieu (le curseur ne saute pas), envoyer par Entrée", async ({
    page,
    browserName,
  }) => {
    await openAs(page, { path: WHATSAPP_PATH });
    await openChange(page, "fr");
    const field = ui.newPhone(page, "fr");

    // Collage : rien ne bouge tant que le champ a le focus, le numéro se regroupe à la sortie.
    if (browserName === "chromium") {
      // Vrai collage : chaque Chromium des tests a son propre presse-papiers.
      await field.fill("+212 0612-345678");
      await field.press("ControlOrMeta+a");
      await field.press("ControlOrMeta+x");
      await expect(field).toHaveValue("");
      await field.press("ControlOrMeta+v");
    } else {
      // WebKit se sert du presse-papiers du poste, commun à tous les tests en cours (BUG-033) : même suite
      // d'événements sans lui, « coller » puis, si la page ne l'a pas annulé, la saisie du texte d'un coup.
      const isAccepted = await field.evaluate((input, text) => {
        const data = new DataTransfer();
        data.setData("text/plain", text);
        return input.dispatchEvent(
          new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
        );
      }, "+212 0612-345678");
      if (isAccepted) await page.keyboard.insertText("+212 0612-345678");
    }
    await expect(field).toHaveValue("+212 0612-345678");
    await field.press("Tab");
    await expect(field).toHaveValue("6 12 34 56 78");

    // Un chiffre ajouté au milieu : ni la valeur ni le curseur ne sont repris en cours de frappe.
    const newPhone = uniqueMobile();
    const national = groupedNational(newPhone);
    await field.fill(national.slice(0, 3) + national.slice(4));
    await field.evaluate((input: HTMLInputElement) => input.setSelectionRange(3, 3));
    await page.keyboard.type(national.charAt(3));
    await expect(field).toHaveValue(national);
    expect(await field.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(4);

    // Entrée sans quitter le champ, numéro tapé d'un trait : le code part au bon numéro.
    await field.fill(typed(newPhone));
    await field.press("Enter");
    await expect(page.getByRole("heading", { level: 2, name: TEXT.fr.codeTitle })).toBeFocused();
    await readWhatsAppCode(newPhone);
  });

  // Ticket 040-y, CA2 : la ligne de P9 et la carte de P11 se lisent en entier en faisant défiler, sans rester sous la
  // barre du bas (onglets de P9, « Enregistrer » de P11) ; 360 px : la barre d'onglets est affichée et fixée.
  for (const locale of ["fr", "ar"] as const) {
    for (const [width, isLarge] of [
      [320, true],
      [320, false],
      [360, true],
      [360, false],
    ] as const) {
      test(`040-y : ${locale}, ${width} px, police ${isLarge ? "à 200 %" : "normale"} : ligne de P9 et carte de P11 lisibles en entier`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height: 640 });
        const { phone } = await openAs(page, { locale, baseURL });
        if (isLarge) await enlargeText(page);
        const row = ui.row(page, locale);
        await expect(row).toContainText(grouped(phone));
        expect(await hiddenTextLines(row)).toEqual([]);
        expect(await hiddenTextLines(page.locator("main li").last(), "end")).toEqual([]);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

        await page.goto(ACCOUNT_PATH);
        const card = page.locator("section[aria-labelledby=pro-account-login-title]");
        await expect(card).toContainText(grouped(phone));
        if (isLarge) await enlargeText(page);
        expect(await hiddenTextLines(card)).toEqual([]);
        // Bas de la page : le dernier texte de l'écran n'est pas recouvert non plus.
        expect(await hiddenTextLines(page.locator("main > div").last(), "end")).toEqual([]);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      });
    }
  }

  for (const locale of ["fr", "ar"] as const) {
    test(`BUG-033 : ${locale}, le nouveau numéro se lit en entier, police normale et à 200 %`, async ({
      page,
      baseURL,
    }) => {
      await openAs(page, { locale, baseURL, theme: "INK", path: WHATSAPP_PATH });
      await openChange(page, locale);
      const field = ui.newPhone(page, locale);
      expect(await phoneFieldProblemsAtAllSizes(page, field, { hasPrefix: true })).toEqual([]);
    });
  }

  test("P11 : « Changer » mène au sous-écran, sans « Pas encore vérifié »", async ({ page }) => {
    await openAs(page, { path: ACCOUNT_PATH });
    const change = page.getByRole("link", { name: TEXT.fr.loginChange });
    await expect(change).toHaveText("Changer");
    await expect(page.getByText(TEXT.fr.unverified)).toHaveCount(0);
    await change.click();
    await expect(page).toHaveURL(new RegExp(`${WHATSAPP_PATH}$`));
    // Numéro seulement déclaré, interrupteur allumé : voir `votre-compte.spec.ts` (`@pro-codes-paused`).
  });

  test("320 px avec la police à 200 %, en arabe : rien ne déborde, à chaque temps", async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openAs(page, { locale: "ar", baseURL, path: WHATSAPP_PATH });
    const large = () => page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await large();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await openChange(page, "ar");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await ui.newPhone(page, "ar").fill(typed(uniqueMobile()));
    await ui.send(page, "ar").click();
    await expect(page.getByRole("heading", { level: 2, name: TEXT.ar.codeTitle })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

// BUG-021 (règle du designer du 19/12/2026) : encadré « codes suspendus » de P9 (plafond général atteint, quatrième
// serveur). À 320 px avec la police à 200 %, aucun mot coupé ; avec la police normale, disposition inchangée.
test.describe("BUG-021 : encadré « codes suspendus » de P9 sur petit écran @pro-codes-paused", () => {
  const CODES_PAUSED = {
    fr: "L'envoi des codes WhatsApp est suspendu pour le moment. Réessayez un peu plus tard.",
    ar: "إرسال رموز واتساب متوقف حاليًا. أعيدوا المحاولة لاحقًا.",
  } as const;

  for (const locale of ["fr", "ar"] as const) {
    for (const [width, isLarge] of [
      [320, true],
      [360, false],
    ] as const) {
      test(`${locale}, ${width} px, police ${isLarge ? "à 200 %" : "normale"}`, async ({ page, baseURL }) => {
        fillCodesCap();
        await page.setViewportSize({ width, height: 740 });
        await openAs(page, { locale, baseURL, path: WHATSAPP_PATH });
        if (isLarge) await enlargeFont(page);
        await openChange(page, locale);
        await ui.newPhone(page, locale).fill(typed(uniqueMobile()));
        await ui.send(page, locale).click();
        const box = page.locator("main").getByRole("alert").filter({ hasText: CODES_PAUSED[locale] });
        await expect(box).toBeVisible();
        const layout = await messageLayout(box);
        if (isLarge) {
          expect(narrowProblems(layout)).toEqual([]);
          expect(Math.round(layout.marginStart)).toBe(16);
          expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        } else {
          expect(normalProblems(layout, 16)).toEqual([]);
        }
      });
    }
  }
});
