import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import {
  addWeeklyAvailability,
  createProfessionalProfile,
  type ProfessionalTheme,
  readJson,
  runSql,
  uniqueMobile,
} from "./helpers/database";
import { waitForHydratedField } from "./helpers/client-login";
import { blockingAxeViolations, horizontalOverflow, signIn, useOwnClientIp } from "./helpers/pro-login";
import { holdScripts, LONGEST_PROFILE_TEXTS, wrappingFieldMetrics } from "./helpers/wrapping-field";
import { enlargeText } from "./support/page-checks";

// Ticket 009 : écran P2 « Votre profil » (nom, métier, numéro WhatsApp déclaré), fr et ar, trois thèmes.
// Le jeu de démonstration (chargé avant les tests) déclare +212600000001 à +212600000003.

const PROFILE_PATH = "/pro/profil";

/** Lettres seules : un nom unique dont on connaît le lien (`nadia-<mot>`). */
function uniqueWord(): string {
  return uniqueMobile()
    .slice("+212".length)
    .replace(/\d/g, (digit) => "abcdefghij"[Number(digit)]!);
}

/** Numéro au format international → forme tapée « 07 12 34 56 78 ». */
function typed(e164: string): string {
  return `0${e164.slice(4)}`.replace(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5");
}

const field = {
  name: (page: Page) => page.getByLabel("Votre nom", { exact: true }),
  profession: (page: Page) => page.getByLabel(/^Votre métier/),
  phone: (page: Page) => page.getByLabel("Votre numéro WhatsApp"),
};

async function useArabic(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
}

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("P2 en français", () => {
  test("parcours : trois champs, « Continuer », lien créé, numéro jamais montré aux clients", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const email = await signIn(page);

    await expect(page).toHaveTitle("Votre profil · Rendo");
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "clay");
    await expect(page.getByText("Étape 1 sur 2\u00A0: votre profil")).toBeVisible();
    // Barre de progression : 2 segments, le premier rempli (ticket 011-b).
    await expect(page.locator("header ol li")).toHaveCount(2);
    await expect(page.locator("header ol li.bg-primary")).toHaveCount(1);
    const title = page.getByRole("heading", { level: 1, name: "Votre profil" });
    await expect(title).toBeFocused();
    await expect(page.locator("body")).not.toContainText(/thème|Argile/i);

    // Nouveau compte par code e-mail : les trois champs sont vides.
    await expect(field.name(page)).toHaveValue("");
    await expect(field.profession(page)).toHaveValue("");
    const phone = field.phone(page);
    await expect(phone).toHaveValue("");
    await expect(phone).toHaveAttribute("type", "tel");
    await expect(phone).toHaveAttribute("inputmode", "tel");
    await expect(phone).toHaveAttribute("autocomplete", "tel-national");
    await expect(phone).toHaveAttribute("dir", "ltr");
    await expect(page.getByText("Il sert à vous connecter. Vos clients ne le voient pas.")).toBeVisible();

    const word = uniqueWord();
    const e164 = uniqueMobile();
    await field.name(page).fill(`Nadia ${word}`);
    await field.profession(page).fill("Coach en prise de parole");
    await phone.fill(`00212-${e164.slice(4, 5)}.${e164.slice(5)}`);
    await phone.blur();
    // Remis en groupes à la sortie du champ.
    await expect(phone).toHaveValue(typed(e164).slice(1));

    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await expect(page.getByRole("heading", { level: 1, name: "Vos créneaux" })).toBeVisible();

    // Profil complet et créneaux enregistrés : P2 renvoie à l'agenda (CA6 ; avant tout créneau : BUG-058).
    addWeeklyAvailability(email);
    await page.goto(PROFILE_PATH);
    await expect(page).toHaveURL(/\/pro$/);

    // Page du lien : nom et métier, jamais le numéro, sous aucune forme (CA6 ter).
    const response = await page.goto(`/nadia-${word}`);
    expect(response?.status()).toBe(200);
    // Depuis le ticket 014, le titre de la page est « Choisissez un créneau » : le nom est dans la carte.
    await expect(page.getByText(`Nadia ${word}`, { exact: true })).toBeVisible();
    await expect(page.getByText("Coach en prise de parole")).toBeVisible();
    const html = await page.content();
    expect(html).not.toContain(e164.slice(4));
    // Les 4 derniers chiffres seuls : sur le texte affiché et le titre, pas sur tout le HTML, où les tracés SVG du
    // nom du logo (BUG-005) contiennent des nombres à 4 chiffres qui peuvent tomber dessus par hasard.
    const visibleText = await page.evaluate(() => `${document.title}\n${document.body.innerText}`);
    expect(visibleText).not.toContain(e164.slice(-4));
    expect(errors).toEqual([]);
  });

  test("nom et numéro oubliés : deux messages, focus dans le nom, aucune requête", async ({ page }) => {
    await signIn(page);
    const posts: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST") posts.push(request.url());
    });
    await field.name(page).fill("   ");
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.getByText("Indiquez le nom que verront vos clients.")).toBeVisible();
    await expect(page.getByText("Indiquez votre numéro WhatsApp.")).toBeVisible();
    await expect(field.name(page)).toBeFocused();
    await expect(field.name(page)).toHaveAttribute("aria-invalid", "true");
    await expect(field.phone(page)).toHaveAttribute("aria-invalid", "true");
    // Erreur d'abord, aide ensuite (maquette, partie 7).
    const describedBy = (await field.phone(page).getAttribute("aria-describedby")) ?? "";
    expect(describedBy.split(" ")).toEqual(["pro-profile-phone-error", "pro-profile-phone-hint"]);
    expect(posts).toEqual([]);
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("numéro incomplet, fixe, étranger : message sous le champ, saisie gardée", async ({ page }) => {
    await signIn(page);
    await field.name(page).fill("Karim Alaoui");
    await field.profession(page).fill("Coach sportif");
    for (const [input, message] of [
      ["06 61 23", "Un numéro de mobile compte 10 chiffres, par exemple 06 12 34 56 78. Vérifiez-le."],
      ["06a1234567", "Un numéro de mobile compte 10 chiffres, par exemple 06 12 34 56 78. Vérifiez-le."],
      ["05 22 12 34 56", "Indiquez un numéro de mobile marocain, qui commence par 06 ou 07."],
      ["+33 6 12 34 56 78", "Indiquez un numéro de mobile marocain, qui commence par 06 ou 07."],
      ["09 12 34 56 78", "Indiquez un numéro de mobile marocain, qui commence par 06 ou 07."],
    ] as const) {
      await field.phone(page).fill(input);
      await page.getByRole("button", { name: "Continuer" }).click();
      await expect(page.getByText(message), input).toBeVisible();
      await expect(field.phone(page)).toBeFocused();
      await expect(field.phone(page)).toHaveValue(input);
      await expect(field.name(page)).toHaveValue("Karim Alaoui");
      await expect(field.profession(page)).toHaveValue("Coach sportif");
    }
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("sortie du champ : seul un numéro que le serveur acceptera est remis en groupes", async ({ page }) => {
    await signIn(page);
    const phone = field.phone(page);
    for (const [input, shown] of [
      ["0683123456", "6 83 12 34 56"],
      ["0912345678", "0912345678"],
      ["06 61 23", "06 61 23"],
      ["+33 6 12 34 56 78", "+33 6 12 34 56 78"],
    ] as const) {
      await phone.fill(input);
      await phone.blur();
      await expect(phone, input).toHaveValue(shown);
    }
  });

  test("numéro déjà utilisé par un autre compte : phoneTaken, rien sur l'autre compte", async ({ page }) => {
    await signIn(page);
    await field.name(page).fill("Sara Bennani");
    // Numéro déclaré par un professionnel de démonstration.
    await field.phone(page).fill("06 00 00 00 01");
    await page.getByRole("button", { name: "Continuer" }).click();
    const message = page.getByText(
      "Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre.",
    );
    await expect(message).toBeVisible();
    await expect(field.phone(page)).toBeFocused();
    await expect(field.name(page)).toHaveValue("Sara Bennani");
    await expect(page.locator("main")).not.toContainText(/Salma|demo/);
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("compte sans numéro (créé avant le ticket 009) : renvoyé sur P2, nom gardé, lien inchangé", async ({
    page,
  }) => {
    const email = await signIn(page);
    const slug = `e2e-${randomUUID()}`;
    createProfessionalProfile(email, "CLAY", slug, null);
    await page.goto("/pro");
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await expect(field.name(page)).toHaveValue("Professionnel e2e");
    await expect(field.profession(page)).toHaveValue("Coach");
    await expect(field.phone(page)).toHaveValue("");
    await field.phone(page).fill(typed(uniqueMobile()));
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    expect((await page.goto(`/${slug}`))?.status()).toBe(200);
  });

  test("au clavier seul : nom, métier, numéro, puis « Continuer » avec Entrée", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "clavier : sur ordinateur");
    await signIn(page);
    await expect(page.getByRole("heading", { level: 1, name: "Votre profil" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(field.name(page)).toBeFocused();
    await page.keyboard.type(`Nadia ${uniqueWord()}`);
    await page.keyboard.press("Tab");
    await expect(field.profession(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(field.phone(page)).toBeFocused();
    await page.keyboard.type(typed(uniqueMobile()));
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Continuer" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
  });

  test("aperçu (ordinateur) : nom et métier, jamais le numéro ; compteur près de la limite", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "l'aperçu n'existe que sur ordinateur");
    await signIn(page);
    const preview = page.getByRole("complementary", { name: "Ce que verront vos clients" });
    await expect(preview).toBeVisible();
    await expect(preview).toContainText("Votre nom");
    await field.name(page).fill("Nadia Tazi");
    await field.profession(page).fill("Coach");
    await field.phone(page).fill("06 61 23 45 67");
    await expect(preview).toContainText("NT");
    await expect(preview).toContainText("Nadia Tazi");
    await expect(preview).toContainText("Coach");
    await expect(preview).not.toContainText(/61|\+212/);
    // BUG-006 (S-039) : même règle que C1 (`initialsOf`) : article arabe « ال » sauté, chiffres jamais pris
    // (« Studio 2 » → « S » ; l'ancienne fonction de P2 donnait « S2 »). Texte exact de la pastille.
    const avatar = preview.locator("span[aria-hidden='true']");
    await expect(avatar).toHaveText("NT");
    await field.name(page).fill("Studio 2");
    await expect(avatar).toHaveText("S");
    await field.name(page).fill("نادية التازي");
    await expect(avatar).toHaveText("ن ت");
    await expect(avatar).toHaveAttribute("dir", "auto");

    const longName = "Centre de soutien scolaire Les Jardins de la Réussite Fès";
    await field.name(page).fill(longName);
    await expect(page.getByText(`${longName.length} caractères sur 60`)).toBeVisible();
    await expect(preview).toContainText(longName);
    await field.name(page).fill(`${longName}-abcdef`);
    await expect(field.name(page)).toHaveValue(`${longName}-abc`.slice(0, 60));
  });

  test("hors ligne : message, rien ne part, saisie gardée", async ({ page, context }) => {
    await signIn(page);
    await field.name(page).fill("Nadia Tazi");
    await field.phone(page).fill("06 61 23 45 67");
    await context.setOffline(true);
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(
      page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await expect(field.name(page)).toHaveValue("Nadia Tazi");
    await context.setOffline(false);
  });

  // Revue + QA du 15/12/2026, point bloquant 1.
  test("réseau lent : ce qui est tapé avant le chargement des scripts n'est pas effacé", async ({ page }) => {
    await signIn(page);
    let isDelayed = true;
    await page.route("**/_next/static/**/*.js", async (route) => {
      if (isDelayed) await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.goto(PROFILE_PATH, { waitUntil: "commit" });
    await field.name(page).fill("Nadia Tazi");
    await field.phone(page).fill("06 61 23 45 67");
    isDelayed = false;
    // Scripts chargés : React a pris la main sur le champ (il y accroche ses propriétés).
    await page.waitForFunction(
      () => {
        const input = document.getElementById("pro-profile-phone");
        return input !== null && Object.keys(input).some((key) => key.startsWith("__reactProps"));
      },
      undefined,
      { timeout: 15_000 },
    );
    await expect(field.name(page)).toHaveValue("Nadia Tazi");
    await expect(field.phone(page)).toHaveValue("06 61 23 45 67");
    // Le professionnel tapait : le focus n'est pas repris par le titre.
    await expect(field.phone(page)).toBeFocused();
    // En sortant du champ, la saisie gardée est remise en groupes (les scripts tournent).
    await field.phone(page).blur();
    await expect(field.phone(page)).toHaveValue("6 61 23 45 67");
  });

  test("BUG-056 : réseau lent, nom prérempli (compte ouvert avec Google) : le nom corrigé reste", async ({
    page,
  }) => {
    // Nom du compte tel que Google le donne ; le profil n'existe pas encore.
    const email = await signIn(page);
    runSql(`UPDATE "User" SET "name" = 'nadia.tazi' WHERE "email" = '${email}';`);
    await page.goto(PROFILE_PATH);
    await expect(field.name(page)).toHaveValue("nadia.tazi");
    const releaseScripts = await holdScripts(page);
    await page.goto(PROFILE_PATH, { waitUntil: "commit" });
    await field.name(page).fill("Nadia T");
    releaseScripts();
    await waitForHydratedField(field.name(page));
    await page.keyboard.type("azi");
    await expect(field.name(page)).toHaveValue("Nadia Tazi");
  });
});

test.describe("P2 sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("erreur renvoyée par le serveur, puis enregistrement", async ({ page }) => {
    await signIn(page);
    await field.name(page).fill("Nadia Tazi");
    await field.phone(page).fill("05 22 12 34 56");
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(
      page.getByText("Indiquez un numéro de mobile marocain, qui commence par 06 ou 07."),
    ).toBeVisible();
    await expect(field.name(page)).toHaveValue("Nadia Tazi");
    await field.phone(page).fill(typed(uniqueMobile()));
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
  });
});

test.describe("P2 en arabe", () => {
  test("parcours en arabe : textes, « +212 » à gauche, numéro de gauche à droite", async ({
    page,
    baseURL,
  }) => {
    await signIn(page);
    await useArabic(page, baseURL);
    await page.goto(PROFILE_PATH);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle("ملفكم الشخصي · Rendo");
    await expect(page.getByRole("heading", { level: 1, name: "ملفكم الشخصي" })).toBeVisible();
    await expect(page.getByText("الخطوة 1 من 2: ملفكم الشخصي")).toBeVisible();
    // Barre de progression : 2 segments, remplie de droite à gauche (ticket 011-b).
    const segments = page.locator("header ol li");
    await expect(segments).toHaveCount(2);
    await expect(page.locator("header ol li.bg-primary")).toHaveCount(1);
    await expect(segments.first()).toHaveClass(/\bbg-primary\b/);
    expect((await segments.first().boundingBox())!.x).toBeGreaterThan(
      (await segments.last().boundingBox())!.x,
    );
    await expect(page.getByText("(اختياري)")).toBeVisible();

    const phone = page.getByLabel("رقمكم على واتساب");
    const prefix = page.getByText("+212", { exact: true });
    const prefixBox = (await prefix.boundingBox())!;
    const phoneBox = (await phone.boundingBox())!;
    expect(prefixBox.x).toBeLessThan(phoneBox.x);

    await page.getByRole("button", { name: "متابعة" }).click();
    await expect(page.getByText("أدخلوا الاسم الذي سيراه زبائنكم.")).toBeVisible();
    await expect(page.getByText("أدخلوا رقمكم على واتساب.")).toBeVisible();

    await page.getByLabel("اسمكم", { exact: true }).fill("نادية التازي");
    // Chiffres arabes orientaux : acceptés et convertis (choix du PO).
    const e164 = uniqueMobile();
    const eastern = typed(e164).replace(/\d/g, (digit) => String.fromCharCode(0x0660 + Number(digit)));
    await phone.fill(eastern);
    await page.getByRole("button", { name: "متابعة" }).click();
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    await expect(page.getByRole("heading", { level: 1, name: "أوقاتكم المتاحة" })).toBeVisible();
  });
});

// BUG-003 : un numéro copié depuis WhatsApp ou les contacts d'un téléphone en arabe porte des marques invisibles.
test.describe("P2 : numéro collé avec des marques de direction invisibles (BUG-003)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : remis en groupes à la sortie du champ, puis enregistré`, async ({
      page,
      baseURL,
      browserName,
    }) => {
      test.skip(browserName !== "chromium", "une fois suffit (règles couvertes par les tests unitaires)");
      await signIn(page);
      const e164 = uniqueMobile();
      const word = uniqueWord();
      const national = typed(e164);
      let phone = field.phone(page);
      let pasted = `\u202A${national.replace(/ /g, "\u00A0")}\u202C`;
      let name = page.getByLabel("Votre nom", { exact: true });
      let submit = page.getByRole("button", { name: "Continuer" });
      if (locale === "ar") {
        await useArabic(page, baseURL);
        await page.goto(PROFILE_PATH);
        phone = page.getByLabel("رقمكم على واتساب");
        name = page.getByLabel("اسمكم", { exact: true });
        submit = page.getByRole("button", { name: "متابعة" });
        pasted = `\u2066${national.replace(/\d/g, (digit) => String.fromCharCode(0x0660 + Number(digit)))}\u2069\u200F`;
      }
      await name.fill(`Nadia ${word}`);
      await phone.fill(pasted);
      await phone.blur();
      await expect(phone).toHaveValue(national.slice(1));
      await submit.click();
      await expect(page).toHaveURL(/\/pro\/creneaux$/);
      expect(
        readJson<string>(`SELECT "declaredPhoneE164" FROM "Professional" WHERE "slug" = 'nadia-${word}'`),
      ).toBe(e164);
    });
  }
});

// Ticket 049 : même champ que P11 (`WrappingTextField`) : le nom et le métier passent à la ligne.
test.describe("P2 : nom et métier se lisent en entier (ticket 049)", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : 320 px et police à 200 %, nom de 60 et métier de 80 caractères en entier`, async ({
      page,
      baseURL,
      isMobile,
    }) => {
      test.skip(!isMobile, "petit écran : sur téléphone");
      await page.setViewportSize({ width: 320, height: 640 });
      await signIn(page);
      if (locale === "ar") {
        await useArabic(page, baseURL);
        await page.goto(PROFILE_PATH);
      }
      await page.waitForLoadState("networkidle");
      await enlargeText(page);
      const texts = LONGEST_PROFILE_TEXTS[locale];
      const name = page.locator("#pro-profile-name");
      const profession = page.locator("#pro-profile-profession");
      await name.fill(texts.name);
      await profession.fill(texts.profession);
      await expect(name).toHaveValue(texts.name);
      await expect(profession).toHaveValue(texts.profession);
      for (const field of [name, profession]) {
        await expect.poll(async () => (await wrappingFieldMetrics(field)).lines).toBeGreaterThan(1);
        const metrics = await wrappingFieldMetrics(field);
        expect(metrics.hiddenWidth).toBeLessThanOrEqual(0);
        expect(metrics.hiddenHeight).toBeLessThanOrEqual(1);
      }
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  test("taille normale : nom et métier sur une ligne, même hauteur que le numéro", async ({ page }) => {
    await signIn(page);
    await page.waitForLoadState("networkidle");
    await field.name(page).fill("Nadia Tazi");
    await field.profession(page).fill("Coach en prise de parole");
    const phoneHeight = await page
      .locator("#pro-profile-phone")
      .evaluate((element) => element.parentElement!.getBoundingClientRect().height);
    for (const locator of [field.name(page), field.profession(page)]) {
      const metrics = await wrappingFieldMetrics(locator);
      expect(metrics.lines).toBe(1);
      expect(Math.abs(metrics.height - phoneHeight)).toBeLessThanOrEqual(1);
    }
  });

  test("Entrée dans le nom envoie le formulaire, sans retour à la ligne", async ({ page }) => {
    await signIn(page);
    await page.waitForLoadState("networkidle");
    const word = uniqueWord();
    await field.phone(page).fill(typed(uniqueMobile()));
    await field.name(page).fill(`Nadia ${word}`);
    await field.name(page).press("Enter");
    await expect(page).toHaveURL(/\/pro\/creneaux$/);
    expect(readJson<string>(`SELECT "displayName" FROM "Professional" WHERE "slug" = 'nadia-${word}'`)).toBe(
      `Nadia ${word}`,
    );
  });
});

test.describe("P2 dans les trois thèmes (axe, petit écran)", () => {
  for (const [stored, set] of [
    ["CLAY", "clay"],
    ["NIGHT_SAFFRON", "night-saffron"],
    ["INK", "ink"],
  ] as Array<[ProfessionalTheme, string]>) {
    for (const locale of ["fr", "ar"] as const) {
      test(`${set}, ${locale} : aucune violation critique ou sérieuse, avec et sans erreurs`, async ({
        page,
        baseURL,
      }) => {
        const email = await signIn(page);
        createProfessionalProfile(email, stored, `e2e-${randomUUID()}`, null);
        if (locale === "ar") await useArabic(page, baseURL);
        await page.goto(PROFILE_PATH);
        await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", set);
        expect(await blockingAxeViolations(page)).toEqual([]);
        await page.getByRole("button", { name: locale === "fr" ? "Continuer" : "متابعة" }).click();
        await expect(page.locator("[aria-invalid=true]")).toHaveCount(1);
        expect(await blockingAxeViolations(page)).toEqual([]);
      });
    }
  }

  test("320 px, police à 200 %, Nuit et safran, arabe : rien ne déborde, « Continuer » atteignable", async ({
    page,
    baseURL,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "NIGHT_SAFFRON", `e2e-${randomUUID()}`, null);
    await useArabic(page, baseURL);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(PROFILE_PATH);
    await enlargeText(page);
    await page.getByLabel("رقمكم على واتساب").fill("06 00 00 00 02");
    await page.getByRole("button", { name: "متابعة" }).click();
    await expect(
      page.getByText("هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر."),
    ).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
    const button = page.getByRole("button", { name: "متابعة" });
    // Écran de 20 em de haut seulement : la barre du bas n'est pas fixée, elle ne cache rien (maquette, partie 6).
    await expect
      .poll(() => button.evaluate((element) => getComputedStyle(element.parentElement!).position))
      .toBe("static");
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeInViewport();
  });
});
