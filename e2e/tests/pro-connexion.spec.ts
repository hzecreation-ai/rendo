import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { holdEmailCodeCount } from "./helpers/codes-cap";
import { addAppointments, appointmentIdOf, createProfessionalProfile, readJson } from "./helpers/database";
import {
  LOGIN_PATH,
  blockingAxeViolations,
  horizontalOverflow,
  readLastEmail,
  readLoginCode,
  requestCode,
  signIn,
  uniqueEmail,
  useOwnClientIp,
} from "./helpers/pro-login";
import { enlargeFont, messageLayout, narrowProblems } from "./support/message-layout";
import { punctuationAfterLatin } from "./support/text-direction";

// Ticket 008 : écran P1, connexion et inscription du professionnel par code e-mail (fr et ar).
// Le code est lu dans le dépôt du faux service d'e-mail (aucun e-mail ne part).

test.beforeEach(async ({ page }) => {
  await useOwnClientIp(page);
});

test.describe("P1 en français", () => {
  test("première connexion : adresse, code, puis « Votre profil » ; P1 renvoie ensuite dans l'espace", async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto(LOGIN_PATH);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1, name: "Votre espace professionnel" })).toBeVisible();
    await expect(page.getByText("Première visite ou retour\u00A0: le chemin est le même.")).toBeVisible();
    // Ticket 013 : clés Google (factices) posées, le bouton Google est là (ses tests : `connexion-google.spec.ts`) ;
    // aucune mention des thèmes.
    await expect(page.getByRole("button", { name: "Continuer avec Google" })).toHaveCount(1);
    await expect(page.locator("body")).not.toContainText(/thème|Argile/i);
    // Ticket 059-o, CA4 : abonnement pas réglé, aucune mention de l'essai.
    await expect(page.locator("body")).not.toContainText(/abonnement|gratuit/i);

    const email = uniqueEmail();
    await requestCode(page, email);
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    await expect(page.getByText(`Nous avons envoyé un code à 6 chiffres à ${email}.`)).toBeVisible();
    const codeField = page.getByLabel("Code à 6 chiffres");
    await expect(codeField).toBeFocused();
    await expect(codeField).toHaveAttribute("autocomplete", "one-time-code");
    await expect(codeField).toHaveAttribute("inputmode", "numeric");

    await codeField.fill(await readLoginCode(email));
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await expect(page.getByRole("heading", { level: 1, name: "Votre profil" })).toBeVisible();

    // Cookie de session : inaccessible au JavaScript de la page, envoyé seulement depuis notre site.
    const sessionCookie = (await context.cookies()).find((cookie) => cookie.name.endsWith("session_token"));
    expect(sessionCookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });

    // Déjà connecté : P1 envoie directement dans l'espace, sans rien redemander.
    await page.goto(LOGIN_PATH);
    await expect(page).toHaveURL(/\/pro\/profil$/);
    expect(errors).toEqual([]);
  });

  test("connexion suivante, profil rempli : directement l'agenda", async ({ page }) => {
    const email = await signIn(page);
    // Profil complet créé en base (P2 a ses propres tests, `votre-profil.spec.ts`).
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    const firstCode = await readLoginCode(email);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await requestCode(page, email);
    await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email, firstCode));
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro$/);
    await expect(page.getByRole("heading", { level: 1, name: "Votre agenda" })).toBeVisible();
  });

  test("déconnexion : retour à P1, et l'espace n'est plus accessible", async ({ page }) => {
    await signIn(page);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await page.goto("/pro/profil");
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
  });

  test("sans session, avec l'adresse exacte d'une fiche ou d'un rendez-vous : P1, sans aucune donnée (ticket 029-d)", async ({
    page,
    context,
  }) => {
    const email = await signIn(page);
    createProfessionalProfile(email, "CLAY", `e2e-${randomUUID()}`);
    addAppointments(email, [{ name: "Client secret", startsAt: new Date(Date.now() + 26 * 3_600_000) }]);
    const appointmentId = appointmentIdOf(email, "Client secret");
    const clientId = readJson<string>(`SELECT "clientId" FROM "Appointment" WHERE "id" = '${appointmentId}'`);
    // Avec la session, la fiche s'ouvre : l'adresse est la bonne.
    await page.goto(`/pro/clients/${clientId}`);
    await expect(page.getByRole("heading", { level: 1, name: "Client secret" })).toBeVisible();

    await context.clearCookies();
    for (const path of [
      "/pro",
      "/pro/clients",
      `/pro/clients/${clientId}`,
      `/pro/rendez-vous/${appointmentId}`,
      "/pro/reglages/notifications",
    ]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(new RegExp(LOGIN_PATH));
      // Sans suivre la redirection : la réponse elle-même ne contient rien non plus.
      const raw = await page.request.get(path, { maxRedirects: 0 });
      expect(await raw.text(), path).not.toContain("Client secret");
    }
  });

  test("au clavier seul, de l'arrivée sur P1 jusqu'à P2", async ({ page }) => {
    await page.goto(LOGIN_PATH);
    const emailField = page.getByLabel("Votre adresse e-mail");
    for (let i = 0; i < 6 && !(await emailField.evaluate((el) => el === document.activeElement)); i += 1) {
      await page.keyboard.press("Tab");
    }
    await expect(emailField).toBeFocused();
    const email = uniqueEmail();
    await page.keyboard.type(email);
    await page.keyboard.press("Enter");
    const codeField = page.getByLabel("Code à 6 chiffres");
    await expect(codeField).toBeFocused();
    await page.keyboard.type(await readLoginCode(email));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("adresse vide puis incomplète : message sous le champ, focus dans le champ, texte gardé", async ({
    page,
  }) => {
    await page.goto(LOGIN_PATH);
    const emailField = page.getByLabel("Votre adresse e-mail");
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    await expect(page.getByText("Saisissez votre adresse e-mail.")).toBeVisible();
    await expect(emailField).toHaveAttribute("aria-invalid", "true");
    await expect(emailField).toBeFocused();

    await emailField.fill("nadia@example");
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    await expect(page.getByText("Cette adresse e-mail semble incomplète. Vérifiez-la.")).toBeVisible();
    await expect(page.getByLabel("Votre adresse e-mail")).toHaveValue("nadia@example");
  });

  test("code faux : message sous le champ, code gardé ; au 3ᵉ, « trop d'essais » et nouveau code", async ({
    page,
  }) => {
    const email = uniqueEmail();
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    const firstCode = await readLoginCode(email);
    const wrongCode = firstCode === "000000" ? "111111" : "000000";

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      await page.getByLabel("Code à 6 chiffres").fill(wrongCode);
      await page.getByRole("button", { name: "Continuer" }).click();
      await expect(page.getByText("Ce code ne correspond pas. Vérifiez-le, puis réessayez.")).toBeVisible();
      await expect(page.getByLabel("Code à 6 chiffres")).toHaveValue(wrongCode);
      await expect(page.getByLabel("Code à 6 chiffres")).toHaveAttribute("aria-invalid", "true");
    }
    await page.getByLabel("Code à 6 chiffres").fill(wrongCode);
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(
      "Trop d'essais avec ce code. Demandez-en un nouveau.",
    );
    await expect(page.getByLabel("Code à 6 chiffres")).toHaveCount(0);

    await page.getByRole("button", { name: "Recevoir un nouveau code" }).click();
    await expect(page.locator("main").getByRole("status")).toHaveText(
      "Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu.",
    );
    await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email, firstCode));
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });

  test("le code saisi avec une espace ou un tiret est gardé en 6 chiffres", async ({ page }) => {
    await page.goto(LOGIN_PATH);
    await requestCode(page, uniqueEmail());
    const codeField = page.getByLabel("Code à 6 chiffres");
    await codeField.fill("482 915");
    await expect(codeField).toHaveValue("482915");
    await codeField.fill("482-915");
    await expect(codeField).toHaveValue("482915");
  });

  test("changer d'adresse : retour à l'étape 1 avec l'adresse à corriger", async ({ page }) => {
    const email = uniqueEmail();
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    await page.getByRole("button", { name: "Changer d'adresse e-mail" }).click();
    await expect(page.getByLabel("Votre adresse e-mail")).toHaveValue(email);
  });

  test("trop de codes demandés pour la même adresse : encadré d'erreur, adresse gardée", async ({ page }) => {
    const email = uniqueEmail();
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    let previous = await readLoginCode(email);
    // 5 envois permis par quart d'heure : le premier, puis 4 nouveaux codes ; le 6ᵉ est refusé.
    for (let i = 0; i < 4; i += 1) {
      await page.getByRole("button", { name: "Recevoir un nouveau code" }).click();
      previous = await readLoginCode(email, previous);
    }
    // BUG-046 : même résultat si un quart d'heure d'horloge a passé pendant ces envois.
    expect(holdEmailCodeCount(email)).toBe(5);
    await page.getByRole("button", { name: "Recevoir un nouveau code" }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(
      "Trop de codes demandés. Réessayez un peu plus tard.",
    );
    await expect(page.getByText(email)).toBeVisible();
  });

  // Ticket 040-b (décision de l'architecte du 2026-12-19, point 3) : P1 lit le jeu commun `authCode.*` de 027-a,
  // même interrupteur éteint ; ces deux textes ont changé.
  test("code vide : « Saisissez les 6 chiffres reçus. » sous le champ (jeu commun authCode)", async ({
    page,
  }) => {
    await page.goto(LOGIN_PATH);
    await requestCode(page, uniqueEmail());
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.getByText("Saisissez les 6 chiffres reçus.")).toBeVisible();
  });

  test("pendant l'envoi, le bouton dit « Envoi du code… » et un second appui n'envoie rien", async ({
    page,
  }) => {
    let postCount = 0;
    await page.route(`**${LOGIN_PATH}`, async (route) => {
      if (route.request().method() === "POST") {
        postCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      await route.continue();
    });
    await page.goto(LOGIN_PATH);
    await page.getByLabel("Votre adresse e-mail").fill(uniqueEmail());
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    const busyButton = page.getByRole("button", { name: "Envoi du code…" });
    await expect(busyButton).toHaveAttribute("aria-busy", "true");
    await busyButton.click({ force: true });
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    expect(postCount).toBe(1);
  });

  // BUG-011 : réseau coupé pendant l'envoi alors que le navigateur se croit en ligne (réseau mobile faible).
  test("BUG-011 : coupure pendant l'envoi (en ligne) : « le code n'a pas pu être envoyé », adresse gardée", async ({
    page,
    context,
  }) => {
    await page.goto(LOGIN_PATH);
    // Page prise en main : le message « hors ligne » n'apparaît qu'avec les scripts.
    const offline = page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.");
    await context.setOffline(true);
    await expect(offline).toBeVisible();
    await context.setOffline(false);
    await expect(offline).toHaveCount(0);
    await page.route("**/*", (route) =>
      route.request().method() === "POST" ? route.abort("internetdisconnected") : route.continue(),
    );
    const email = uniqueEmail();
    await page.getByLabel("Votre adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Le code n'a pas pu être envoyé. Réessayez dans un instant." }),
    ).toBeVisible();
    await expect(page.getByLabel("Votre adresse e-mail")).toHaveValue(email);
    await page.unroute("**/*");
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
  });

  test("hors ligne : message, qui disparaît au retour du réseau, texte saisi gardé", async ({
    page,
    context,
  }) => {
    await page.goto(LOGIN_PATH);
    await page.getByLabel("Votre adresse e-mail").fill("nadia@example.com");
    const offline = page.getByText("Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.");
    await context.setOffline(true);
    await expect(offline).toBeVisible();
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    await expect(page.getByLabel("Votre adresse e-mail")).toHaveValue("nadia@example.com");
    await context.setOffline(false);
    await expect(offline).toHaveCount(0);
  });

  test("adresse très longue : rappelée en entier à l'étape 2, sans défilement de côté", async ({ page }) => {
    const email = `${"tres-longue-adresse-".repeat(8)}${uniqueEmail()}`;
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    await expect(page.getByText(email)).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
  });

  test("à 320 px avec la police à 200 % : rien ne déborde, « Continuer » reste atteignable", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(LOGIN_PATH);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
    await requestCode(page, uniqueEmail());
    // Ticket 013 : à l'étape 1, « Continuer » (sans `exact`) trouvait aussi « Continuer avec Google », retiré du DOM
    // à l'arrivée de l'étape 2 (« Element is not attached to the DOM » en WebKit). On attend l'étape 2 stable (champ
    // du code focalisé) et on vise le bouton exact.
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    await expect(page.getByLabel("Code à 6 chiffres")).toBeFocused();
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const submit = page.getByRole("button", { name: "Continuer", exact: true });
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);
  });

  // BUG-020 : le code tapé ne tenait pas dans son champ (il défilait, début coupé). Contre-épreuve : avec l'ancien
  // style (1,5 em et 0,3 em sans borne), il échoue sur les 4 projets.
  test("BUG-020 : à 320 px avec la police à 200 %, les 6 chiffres du code tiennent dans leur champ", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(LOGIN_PATH);
    await requestCode(page, uniqueEmail());
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const code = page.getByLabel("Code à 6 chiffres");
    await code.fill("888888");
    const overflow = await code.evaluate((input) => input.scrollWidth - input.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("aucune violation d'accessibilité critique ou sérieuse (étapes 1 et 2)", async ({ page }) => {
    await page.goto(LOGIN_PATH);
    expect(await blockingAxeViolations(page)).toEqual([]);
    await page.getByRole("button", { name: "Recevoir un code par e-mail" }).click();
    await expect(page.getByText("Saisissez votre adresse e-mail.")).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
    await requestCode(page, uniqueEmail());
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
});

test.describe("P1 en arabe (de droite à gauche)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(LOGIN_PATH);
    await page.getByRole("link", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("parcours complet en arabe, adresse et code de gauche à droite", async ({ page }) => {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
    await expect(page.getByRole("heading", { level: 1, name: "فضاؤكم المهني" })).toBeVisible();
    await expect(page.getByLabel("بريدكم الإلكتروني")).toHaveAttribute("dir", "ltr");

    const email = uniqueEmail();
    await requestCode(page, email, "تلقي رمز عبر البريد الإلكتروني");
    await expect(page.getByRole("heading", { level: 1, name: "أدخلوا الرمز" })).toBeVisible();
    const codeField = page.getByLabel("الرمز المكوّن من 6 أرقام");
    await expect(codeField).toHaveAttribute("dir", "ltr");
    await expect(page.locator("bdi[dir=ltr]", { hasText: email })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1);

    await codeField.fill(await readLoginCode(email));
    await page.getByRole("button", { name: "متابعة" }).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await expect(page.getByRole("heading", { level: 1, name: "ملفكم الشخصي" })).toBeVisible();
  });

  test("e-mail du code : les deux-points suivent « Rendo », le code finit la ligne (BUG-048)", async ({
    page,
  }) => {
    const email = uniqueEmail();
    await requestCode(page, email, "تلقي رمز عبر البريد الإلكتروني");
    const code = await readLoginCode(email);
    const { text } = readLastEmail(email);
    // Même balisage que `buildEmailHtml` (`@rdv/integrations`) ; ce texte n'a rien à échapper.
    await page.setContent(`<div dir="rtl" lang="ar">${text.replaceAll("\n", "<br>")}</div>`);
    const marks = await punctuationAfterLatin(page.locator("div"));
    const colon = marks.filter((mark) => mark.text.includes("Rendo"));
    expect(colon).toHaveLength(1);
    expect(colon[0]).toMatchObject({ isAfterWord: true, isOnSameLine: true });
    // De droite à gauche : le nom, puis le code.
    const positions = await page.locator("div").evaluate((element, searched) => {
      const leftOf = (word: string) => {
        const node = [...element.childNodes].find((child) => child.textContent!.includes(word))!;
        const range = document.createRange();
        const start = node.textContent!.indexOf(word);
        range.setStart(node, start);
        range.setEnd(node, start + word.length);
        return range.getBoundingClientRect().left;
      };
      return { name: leftOf("Rendo"), code: leftOf(searched) };
    }, code);
    expect(positions.code).toBeLessThan(positions.name);
  });

  test("message d'erreur en arabe, au vouvoiement", async ({ page }) => {
    await page.getByRole("button", { name: "تلقي رمز عبر البريد الإلكتروني" }).click();
    await expect(page.getByText("أدخلوا بريدكم الإلكتروني.")).toBeVisible();
  });

  // Ticket 040-b (décision de l'architecte du 2026-12-19, point 3) : textes communs `authCode.*` en arabe.
  test("code vide, puis trop de codes demandés : textes du jeu commun authCode", async ({ page }) => {
    const email = uniqueEmail();
    await requestCode(page, email, "تلقي رمز عبر البريد الإلكتروني");
    await expect(page.getByRole("heading", { level: 1, name: "أدخلوا الرمز" })).toBeVisible();
    await page.getByRole("button", { name: "متابعة" }).click();
    await expect(page.getByText("أدخلوا الأرقام الستة التي وصلتكم.")).toBeVisible();

    let previous = await readLoginCode(email);
    for (let i = 0; i < 4; i += 1) {
      await page.getByRole("button", { name: "تلقي رمز جديد" }).click();
      previous = await readLoginCode(email, previous);
    }
    expect(holdEmailCodeCount(email)).toBe(5);
    await page.getByRole("button", { name: "تلقي رمز جديد" }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(
      "طلبتم رموزًا كثيرة. أعيدوا المحاولة لاحقًا.",
    );
  });

  test("aucune violation d'accessibilité critique ou sérieuse (étapes 1 et 2)", async ({ page }) => {
    expect(await blockingAxeViolations(page)).toEqual([]);
    await requestCode(page, uniqueEmail(), "تلقي رمز عبر البريد الإلكتروني");
    await expect(page.getByRole("heading", { level: 1, name: "أدخلوا الرمز" })).toBeVisible();
    expect(await blockingAxeViolations(page)).toEqual([]);
  });
});

test.describe("pages du professionnel sans session", () => {
  for (const path of ["/pro", "/pro/profil", "/pro/creneaux"]) {
    test(`${path} renvoie vers P1`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${LOGIN_PATH}$`));
      await expect(page.getByRole("heading", { level: 1, name: "Votre espace professionnel" })).toBeVisible();
    });
  }

  test("première connexion sans profil : l'agenda renvoie vers « Votre profil »", async ({ page }) => {
    await signIn(page);
    await page.goto("/pro");
    await expect(page).toHaveURL(/\/pro\/profil$/);
  });
});

// Identité du produit (ADR 007, décision 19.2 ; ticket 032-a) : P1 ne prend jamais un thème de professionnel ;
// l'espace du professionnel prend le thème A « Argile » (thème par défaut).
test.describe("identité du produit sur P1", () => {
  const EXPECTED_FONTS = { fr: ["Fraunces"], ar: ["Noto Naskh Arabic"] } as const;

  for (const locale of ["fr", "ar"] as const) {
    test(`P1 en ${locale} : identité du produit, une seule famille de police, sous 100 Ko`, async ({
      page,
      baseURL,
    }) => {
      const fontBytes: Array<Promise<{ url: string; bytes: number }>> = [];
      page.on("response", (response) => {
        if (response.request().resourceType() !== "font") return;
        fontBytes.push(
          response
            .request()
            .sizes()
            .then((sizes) => ({ url: response.url(), bytes: sizes.responseBodySize })),
        );
      });
      await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(LOGIN_PATH)}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "brand");
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f6f1e9");
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState("networkidle");

      const families = await page.evaluate(() =>
        [...document.fonts]
          .filter((face) => face.status === "loaded")
          .map((face) => face.family.replace(/^["']|["']$/g, ""))
          .filter((family) => !family.endsWith(" Fallback")),
      );
      expect([...new Set(families)].sort()).toEqual([...EXPECTED_FONTS[locale]]);
      const responses = await Promise.all(fontBytes);
      for (const { url } of responses) expect(new URL(url).origin).toBe(new URL(baseURL!).origin);
      expect(responses.reduce((sum, { bytes }) => sum + bytes, 0)).toBeLessThanOrEqual(100 * 1024);
    });
  }

  test("l'espace du professionnel prend le thème A « Argile »", async ({ page }) => {
    await signIn(page);
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "clay");
  });
});

// Revue + QA du 15/12/2026 : cas qui manquaient (sans JavaScript, collage réel, routes de Better Auth fermées,
// titres coupables sans mot coupé à l'écran normal, focus après « Changer d'adresse e-mail »).
test.describe("P1 sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("le parcours complet marche (adresse, code faux, bon code, « Votre profil »)", async ({ page }) => {
    const email = uniqueEmail();
    await page.goto(LOGIN_PATH);
    await requestCode(page, email);
    await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
    const code = await readLoginCode(email);

    await page.getByLabel("Code à 6 chiffres").fill(code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.getByText("Ce code ne correspond pas. Vérifiez-le, puis réessayez.")).toBeVisible();

    await page.getByLabel("Code à 6 chiffres").fill(code);
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page).toHaveURL(/\/pro\/profil$/);
    await expect(page.getByRole("heading", { level: 1, name: "Votre profil" })).toBeVisible();
  });
});

test.describe("P1, compléments de la revue + QA", () => {
  test("code collé en chiffres arabes avec une espace : gardé en 6 chiffres occidentaux", async ({
    page,
  }) => {
    await page.goto(LOGIN_PATH);
    await requestCode(page, uniqueEmail());
    const codeField = page.getByLabel("Code à 6 chiffres");
    await expect(codeField).toBeFocused();
    // Vrai événement « coller » (et non `fill`, qui passe par la saisie) : c'est le gestionnaire du collage
    // qui doit nettoyer le texte.
    await codeField.evaluate((input, text) => {
      const data = new DataTransfer();
      data.setData("text/plain", text);
      input.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    }, "٤٨٢ ٩١٥");
    await expect(codeField).toHaveValue("482915");
  });

  test("aucune route de Better Auth n'est ouverte (`/api/auth/…`)", async ({ request }) => {
    for (const path of [
      "/api/auth/get-session",
      "/api/auth/ok",
      "/api/auth/email-otp/send-verification-otp",
      "/api/auth/sign-in/email-otp",
    ]) {
      const get = await request.get(path, { maxRedirects: 0 });
      expect(get.status(), `GET ${path}`).toBe(404);
      const post = await request.post(path, {
        data: { email: "nadia@example.com", otp: "000000", type: "sign-in" },
        maxRedirects: 0,
      });
      expect(post.status(), `POST ${path}`).toBe(404);
    }
  });

  for (const locale of ["fr", "ar"] as const) {
    test(`à 320 px, police normale, en ${locale} : aucun mot des titres n'est coupé`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(LOGIN_PATH)}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await page.evaluate(() => document.fonts.ready);
      expect(await brokenWordsInHeading(page)).toEqual([]);
      await requestCode(
        page,
        uniqueEmail(),
        locale === "fr" ? "Recevoir un code par e-mail" : "تلقي رمز عبر البريد الإلكتروني",
      );
      await expect(page.getByLabel(/Code à 6 chiffres|الرمز المكوّن من 6 أرقام/)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await brokenWordsInHeading(page)).toEqual([]);
    });
  }
});

/** Mots du titre principal affichés sur plus d'une ligne (coupés par `hyphens` ou `overflow-wrap`). */
async function brokenWordsInHeading(page: Page): Promise<string[]> {
  return page.locator("h1").evaluate((heading) => {
    const broken: string[] = [];
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const match of (node.textContent ?? "").matchAll(/\S+/gu)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const lineTops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
        if (lineTops.size > 1) broken.push(match[0]);
      }
    }
    return broken;
  });
}

// BUG-021 (règle du designer du 19/12/2026) : P1 affiche ses encadrés dans un bloc aux marges plafonnées en px ; à 320
// px avec la police à 200 %, l'encadré « hors ligne » garde chaque mot sur une seule ligne, icône au-dessus.
test.describe("BUG-021 : encadré « hors ligne » de P1 sur petit écran", () => {
  const OFFLINE = {
    fr: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
    ar: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
  } as const;

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale}, 320 px à 200 % : aucun mot coupé, marges de 20 px`, async ({
      page,
      context,
      baseURL,
    }) => {
      if (locale === "ar") await context.addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(LOGIN_PATH);
      await enlargeFont(page);
      const box = page.locator("main").getByRole("status").filter({ hasText: OFFLINE[locale] });
      await context.setOffline(true);
      await expect(box).toBeVisible();
      const layout = await messageLayout(box);
      expect(narrowProblems(layout)).toEqual([]);
      expect(Math.round(layout.marginStart)).toBe(20);
      await context.setOffline(false);
    });
  }
});
