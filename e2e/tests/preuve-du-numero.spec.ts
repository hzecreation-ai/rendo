import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import {
  readWhatsAppCode,
  waitForCodeStep,
  waitForHydratedField,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { fillCodesCap } from "./helpers/codes-cap";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { blockingAxeViolations, horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";
import { enlargeFont, messageLayout, narrowProblems, normalProblems } from "./support/message-layout";
import { phoneFieldProblemsAtAllSizes } from "./support/page-checks";

// Ticket 040-a : le numéro du professionnel est prouvé par un code WhatsApp sur P2 (interrupteur
// `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : troisième serveur, tests `@pro-whatsapp-on` ; plafond général atteint :
// quatrième serveur, tests `@pro-codes-paused`). Faux WhatsApp : les codes sont lus dans son dossier, aucun réseau.

/** Numéro au format international → forme tapée « 06 12 34 56 78 ». */
function typed(e164: string): string {
  return `0${e164.slice(4)}`.replace(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5");
}

/** Numéro rappelé au second temps (« +212 6 12 34 56 78 »). */
function grouped(e164: string): string {
  return `+212 ${e164.slice(4, 5)} ${e164.slice(5).replace(/(\d{2})(?=\d)/g, "$1 ")}`;
}

const TEXTS = {
  fr: {
    name: "Votre nom",
    phone: "Votre numéro WhatsApp",
    continue: "Continuer",
    codeTitle: "Confirmez votre numéro",
    code: "Code à 6 chiffres",
    changePhone: "Changer de numéro",
    hint: "Il sert à vous connecter. Vos clients ne le voient pas. Nous y enverrons un code sur WhatsApp.",
    taken: "Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre.",
    paused:
      "L'envoi des codes WhatsApp est suspendu pour le moment. Continuez\u00A0: nous vous demanderons ce code plus tard.",
  },
  ar: {
    name: "اسمكم",
    phone: "رقمكم على واتساب",
    continue: "متابعة",
    codeTitle: "أكّدوا رقمكم",
    code: "الرمز المكوّن من 6 أرقام",
    changePhone: "تغيير الرقم",
    hint: "يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. سنرسل إليه رمزًا على واتساب.",
    taken: "هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر.",
    paused: "إرسال رموز واتساب متوقف حاليًا. تابعوا، وسنطلب منكم هذا الرمز لاحقًا.",
  },
} as const;

type Locale = keyof typeof TEXTS;

async function useLocale(page: Page, locale: Locale, baseURL: string | undefined) {
  if (locale === "ar") await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
}

/** Premier temps de P2 : nom et numéro, puis « Continuer ». */
async function fillFirstStep(page: Page, locale: Locale, phone: string) {
  const texts = TEXTS[locale];
  await page.getByLabel(texts.name, { exact: true }).fill("Nadia Tazi");
  await page.getByLabel(texts.phone).fill(phone);
  await page.getByRole("button", { name: texts.continue }).click();
}

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("P2, preuve du numéro @pro-whatsapp-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : code reçu sur WhatsApp, saisi sur le même écran, puis « Vos créneaux »`, async ({
      page,
      baseURL,
    }) => {
      const texts = TEXTS[locale];
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const email = await signIn(page);
      await useLocale(page, locale, baseURL);
      await page.reload();
      await expect(page.getByText(texts.hint)).toBeVisible();

      const phone = uniqueMobile();
      // Valeur extrême : collé avec « +212 » et le 0, espaces et tirets.
      const phoneField = page.getByLabel(texts.phone);
      await expect(async () => {
        await phoneField.fill(`+212 0${phone.slice(4, 6)}-${phone.slice(6)}`);
        await phoneField.blur();
        // Par paires à la sortie du champ ; repris tant que les scripts de la page rechargée ne sont pas prêts.
        await expect(phoneField).toHaveValue(typed(phone).slice(1), { timeout: 500 });
      }).toPass({ timeout: 15_000 });
      expect(await blockingAxeViolations(page)).toEqual([]);
      // Ticket 040-y : c'est ce numéro groupé qui part au serveur.
      await page.getByLabel(texts.name, { exact: true }).fill("Nadia Tazi");
      await page.getByRole("button", { name: texts.continue }).click();

      const title = page.getByRole("heading", { level: 1, name: texts.codeTitle });
      await expect(title).toBeFocused();
      await expect(page.locator("#pro-profile-sent-to bdi")).toHaveText(grouped(phone));
      await expect(page.locator("#pro-profile-sent-to bdi")).toHaveAttribute("dir", "ltr");
      // Toujours « Étape 1 sur 2 » (même écran).
      await expect(page.locator("header ol li")).toHaveCount(2);
      // Nom enregistré dès le premier « Continuer », numéro pas encore écrit.
      expect(
        readJson<{ displayName: string; declaredPhoneE164: string | null }[]>(
          `SELECT json_agg(json_build_object('displayName', p."displayName", 'declaredPhoneE164', p."declaredPhoneE164")) ` +
            `FROM "Professional" p JOIN "User" u ON u."id" = p."userId" WHERE u."email" = '${email}'`,
        ),
      ).toEqual([{ displayName: "Nadia Tazi", declaredPhoneE164: null }]);

      const code = page.getByLabel(texts.code);
      await expect(code).toHaveAttribute("dir", "ltr");
      await expect(code).toHaveAttribute("autocomplete", "one-time-code");
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(await horizontalOverflow(page)).toBe(0);

      await code.fill(await readWhatsAppCode(phone));
      await page.getByRole("button", { name: texts.continue }).click();
      await expect(page).toHaveURL(/\/pro\/creneaux$/);
      expect(
        readJson<string>(
          `SELECT "phoneNumber" FROM "User" WHERE "email" = '${email}' AND "phoneNumberVerified"`,
        ),
      ).toBe(phone);
      expect(errors).toEqual([]);
    });
  }

  // BUG-033 : « Nuit et safran » paraît avoir les chiffres les plus larges.
  for (const locale of ["fr", "ar"] as const) {
    for (const theme of ["CLAY", "NIGHT_SAFFRON"] as const) {
      test(`BUG-033 : ${locale}, ${theme}, le numéro se lit en entier, police normale et à 200 %`, async ({
        page,
        baseURL,
      }) => {
        const email = await signIn(page);
        createProfessionalProfile(email, theme, `e2e-${randomUUID()}`, null);
        await useLocale(page, locale, baseURL);
        await page.goto("/pro/profil");
        const field = page.getByLabel(TEXTS[locale].phone);
        await waitForHydratedField(field);
        expect(await phoneFieldProblemsAtAllSizes(page, field, { hasPrefix: true })).toEqual([]);
        await expect(field).toHaveAccessibleDescription(TEXTS[locale].hint);
      });
    }
  }

  test("numéro prouvé par un autre compte : message sous le champ, aucun code envoyé", async ({ page }) => {
    const phone = uniqueMobile();
    runSql(
      `INSERT INTO "User" ("id", "name", "email", "emailVerified", "phoneNumber", "phoneNumberVerified", "createdAt", "updatedAt") ` +
        `VALUES (gen_random_uuid(), '', 'autre-${phone.slice(1)}@example.com', true, '${phone}', true, now(), now());`,
    );
    await signIn(page);
    await fillFirstStep(page, "fr", typed(phone));
    await expect(page.getByText(TEXTS.fr.taken)).toBeVisible();
    await expect(page.getByLabel(TEXTS.fr.phone)).toBeFocused();
    expect(whatsAppMessagesTo(phone)).toEqual([]);
  });

  test("« Changer de numéro » : retour au premier temps, numéro gardé et sélectionné", async ({ page }) => {
    const phone = uniqueMobile();
    await signIn(page);
    await fillFirstStep(page, "fr", typed(phone));
    await page.getByRole("button", { name: TEXTS.fr.changePhone }).click();
    const field = page.getByLabel(TEXTS.fr.phone);
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(typed(phone).slice(1));
    await expect(page.getByLabel(TEXTS.fr.name, { exact: true })).toHaveValue("Nadia Tazi");
  });

  test("numéro sans WhatsApp : encadré d'erreur, jamais un code technique", async ({ page }) => {
    const phone = uniqueMobile();
    const directory = process.env.E2E_WHATSAPP_OUTBOX_DIR ?? "";
    mkdirSync(directory, { recursive: true });
    writeFileSync(path.join(directory, `${phone.replace(/[^0-9]/g, "")}.fail`), "NOT_ON_WHATSAPP");
    await signIn(page);
    await fillFirstStep(page, "fr", typed(phone));
    await expect(page.locator("main [role=alert]")).toContainText(
      "Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou indiquez-en un autre.",
    );
  });

  test("compte qui n'avait qu'un numéro déclaré (Encre) : renvoyé une fois sur P2, puis la page demandée", async ({
    page,
  }) => {
    const email = await signIn(page);
    const phone = uniqueMobile();
    createProfessionalProfile(email, "INK", `e2e-${phone.slice(1)}`, phone);

    await page.goto("/pro/clients");
    await expect(page).toHaveURL(/\/pro\/profil\?retour=%2Fpro%2Fclients$/);
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "ink");
    await expect(
      page.getByText("Confirmez votre numéro WhatsApp avec un code. Cela ne se fait qu'une fois."),
    ).toBeVisible();
    await expect(page.locator("header ol")).toHaveCount(0);
    await expect(page.getByLabel(TEXTS.fr.phone)).toHaveValue(typed(phone).slice(1));
    expect(await blockingAxeViolations(page)).toEqual([]);

    await page.getByRole("button", { name: TEXTS.fr.continue }).click();
    await waitForCodeStep(page, TEXTS.fr.codeTitle);
    await page.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(phone));
    await page.getByRole("button", { name: TEXTS.fr.continue }).click();
    await expect(page).toHaveURL(/\/pro\/clients$/);

    // Numéro prouvé : P2 rouvert depuis P3 le montre en lecture seule, sans champ (CA6).
    await page.goto("/pro/profil?depuis=creneaux");
    await expect(page.getByLabel(TEXTS.fr.phone)).toHaveCount(0);
    await expect(page.getByText(grouped(phone))).toBeVisible();
    await expect(page.getByText("Vérifié", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Pour en changer\u00A0: Réglages, puis «\u00A0Connexion par WhatsApp\u00A0»."),
    ).toBeVisible();
  });
});

test.describe("P2, codes suspendus par le plafond général @pro-codes-paused", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : numéro déclaré, aucun code, « Continuer » vers « Vos créneaux »`, async ({
      page,
      baseURL,
    }) => {
      const texts = TEXTS[locale];
      fillCodesCap();
      await signIn(page);
      await useLocale(page, locale, baseURL);
      await page.reload();
      const phone = uniqueMobile();
      await fillFirstStep(page, locale, typed(phone));

      const notice = page.getByRole("status").filter({ hasText: texts.paused });
      await expect(notice).toBeFocused();
      expect(whatsAppMessagesTo(phone)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      await page.getByRole("link", { name: texts.continue }).click();
      await expect(page).toHaveURL(/\/pro\/creneaux$/);
    });
  }
});

// BUG-021 (règle du designer du 19/12/2026) : encadré « codes suspendus » de P2. À 320 px avec la police à 200 %,
// aucun mot coupé (marges plafonnées en px, icône au-dessus) ; avec la police normale, disposition inchangée.
test.describe("BUG-021 : encadré « codes suspendus » de P2 sur petit écran @pro-codes-paused", () => {
  for (const locale of ["fr", "ar"] as const) {
    for (const [width, isLarge] of [
      [320, true],
      [360, false],
    ] as const) {
      test(`${locale}, ${width} px, police ${isLarge ? "à 200 %" : "normale"}`, async ({ page, baseURL }) => {
        fillCodesCap();
        await page.setViewportSize({ width, height: 740 });
        await signIn(page);
        await useLocale(page, locale, baseURL);
        await page.reload();
        if (isLarge) await enlargeFont(page);
        await fillFirstStep(page, locale, typed(uniqueMobile()));
        const notice = page.getByRole("status").filter({ hasText: TEXTS[locale].paused });
        await expect(notice).toBeFocused();
        const layout = await messageLayout(notice);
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

// Revue + QA du 19/12/2026 : garde-fous de l'adresse de retour (CA5), second temps sans JavaScript, double appui.
test.describe("P2, garde-fous de la preuve du numéro (revue + QA) @pro-whatsapp-on", () => {
  test("en-tête interne envoyé par le navigateur : remplacé par le relais, l'adresse réelle est gardée", async ({
    page,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-qa-${uniqueMobile().slice(1)}`);
    for (const forged of ["/pro/reglages", "//evil.example/x", "https://evil.example/x"]) {
      const response = await page.request.get("/pro/clients", {
        headers: {
          "x-rdv-pro-request-path": forged,
          "x-middleware-request-x-rdv-pro-request-path": forged,
          "x-middleware-override-headers": "x-rdv-pro-request-path",
        },
        maxRedirects: 0,
      });
      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe("/pro/profil?retour=%2Fpro%2Fclients");
    }
  });

  test("adresse de retour hors de l'espace (requête ou champ caché modifié) : jamais suivie", async ({
    page,
    baseURL,
  }) => {
    const email = await signIn(page);
    const phone = uniqueMobile();
    createProfessionalProfile(email, "CLAY", `e2e-qa-${phone.slice(1)}`, phone);
    // Mise en route finie : sans adresse de retour acceptée, l'agenda (sinon P3, BUG-058).
    addWeeklyAvailability(email);
    for (const evil of [
      "https://evil.example/x",
      "//evil.example/x",
      "/pro/..//evil.example",
      "/\\evil.example",
    ]) {
      await page.goto(`/pro/profil?retour=${encodeURIComponent(evil)}`);
      await expect(page.locator("input[name=retour]")).toHaveCount(0);
    }
    await page.goto("/pro/clients");
    await expect(page).toHaveURL(/\/pro\/profil\?retour=%2Fpro%2Fclients$/);
    await page.getByRole("button", { name: TEXTS.fr.continue }).click();
    await waitForCodeStep(page, TEXTS.fr.codeTitle);
    await page.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(phone));
    // Champ caché modifié dans le navigateur avant le bon code : l'action le refuse, retour à l'agenda.
    await page.locator("input[name=retour]").evaluate((input: HTMLInputElement) => {
      input.value = "//evil.example/x";
    });
    await page.getByRole("button", { name: TEXTS.fr.continue }).click();
    await expect(page).toHaveURL(new RegExp(`^${baseURL}/pro$`));
  });

  test("sans JavaScript : premier temps, code, puis « Vos créneaux »", async ({ page, browser, baseURL }) => {
    const email = await signIn(page);
    const storageState = await page.context().storageState();
    const context = await browser.newContext({ storageState, javaScriptEnabled: false, baseURL });
    try {
      const noScript = await context.newPage();
      await useOwnClientIp(noScript);
      await noScript.goto("/pro/profil");
      const phone = uniqueMobile();
      await fillFirstStep(noScript, "fr", typed(phone));
      await expect(noScript.getByRole("heading", { level: 1, name: TEXTS.fr.codeTitle })).toBeVisible();
      await noScript.getByLabel(TEXTS.fr.code).fill(await readWhatsAppCode(phone));
      await noScript.getByRole("button", { name: TEXTS.fr.continue }).click();
      await expect(noScript).toHaveURL(/\/pro\/creneaux$/);
      expect(
        readJson<string>(
          `SELECT "phoneNumber" FROM "User" WHERE "email" = '${email}' AND "phoneNumberVerified"`,
        ),
      ).toBe(phone);
    } finally {
      await context.close();
    }
  });

  test("« Continuer » appuyé deux fois sur réseau lent : un seul code envoyé", async ({ page }) => {
    await signIn(page);
    await page.route("**/pro/profil**", async (route) => {
      if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    const phone = uniqueMobile();
    await page.getByLabel(TEXTS.fr.name, { exact: true }).fill("Nadia Tazi");
    await page.getByLabel(TEXTS.fr.phone).fill(typed(phone));
    await page.getByRole("button", { name: TEXTS.fr.continue }).dblclick();
    await expect(page.getByRole("heading", { level: 1, name: TEXTS.fr.codeTitle })).toBeVisible();
    await page.waitForTimeout(2000);
    expect(whatsAppMessagesTo(phone)).toHaveLength(1);
  });
});
