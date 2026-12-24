import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  requestWhatsAppCode,
  signInAsClient,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { uniqueMobile } from "./helpers/database";
import { interceptGoogle, interceptGoogleCounting, landOnGoogle } from "./helpers/google";
import { useOwnClientIp } from "./helpers/pro-login";
import { enlargeFont } from "./support/message-layout";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 027-g : « Continuer avec Google » sur C6 (maquette C6, partie 12, validée le 2026-12-23), avec les clés Google
// **factices** de playwright.config.ts : la page de Google est interceptée, rien ne part chez Google. Le compte client
// est caché par défaut : les parcours tournent sur le deuxième serveur (`@client-account-on`). Le retour de Google
// est simulé en ouvrant `/api/auth/callback/google?error=…&state=…` avec l'état intercepté (CA8). L'arrivée réussie sur
// C7 (compte, ligne `Account`, adresse d'arrivée) est couverte par les tests d'intégration (`google.int.test.ts`) et
// par l'essai réel (CA12). Le cas « sans clés Google » est couvert par les tests unitaires (`google.test.ts`,
// `actions.test.ts`) ; « interrupteur éteint » : C6 répond 404 sur le premier serveur (`compte-client-connexion`).

/** Textes exacts de la fiche 027-g et des jeux repris (packages/i18n/src/messages/<langue>/…). */
const TEXT = {
  fr: {
    google: "Continuer avec Google",
    or: "ou",
    googleHint:
      "Avec Google aussi, vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp.",
    cancelled: "La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code sur WhatsApp.",
    unverified:
      "Cette adresse Google n'est pas confirmée. Recevez plutôt un code sur WhatsApp ou par e-mail.",
    sendWhatsApp: "Recevoir un code sur WhatsApp",
    sendEmail: "Recevoir un code par e-mail",
    useEmail: "Recevoir plutôt un code par e-mail",
    useWhatsApp: "Recevoir plutôt un code sur WhatsApp",
    phoneLabel: "Votre numéro WhatsApp",
    emailLabel: "Votre adresse e-mail",
    codeTitle: "Saisissez votre code",
    changePhone: "Changer de numéro",
    offline: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
  },
  ar: {
    google: "المتابعة باستخدام Google",
    or: "أو",
    googleHint: "مع Google أيضًا، ستظهر مواعيدكم بعد أن تضيفوا رقمكم على واتساب.",
    cancelled: "لم يكتمل تسجيل الدخول عبر Google. أعيدوا المحاولة، أو تلقوا رمزًا على واتساب.",
    unverified: "عنوان Google هذا غير مؤكَّد. تلقوا بدلًا من ذلك رمزًا على واتساب أو عبر البريد الإلكتروني.",
    sendWhatsApp: "تلقي رمز على واتساب",
    sendEmail: "تلقي رمز عبر البريد الإلكتروني",
    useEmail: "تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك",
    useWhatsApp: "تلقي رمز على واتساب بدلًا من ذلك",
    phoneLabel: "رقمكم على واتساب",
    emailLabel: "بريدكم الإلكتروني",
    codeTitle: "أدخلوا الرمز",
    changePhone: "تغيير الرقم",
    offline: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
  },
} as const;

type Locale = keyof typeof TEXT;

async function openC6(page: Page, locale: Locale, path = CLIENT_LOGIN_PATH) {
  await useOwnClientIp(page);
  await page.goto(`/langue?vers=${locale}&retour=${encodeURIComponent(path)}`);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

/** Vrai si `first` précède `second` dans le document. */
async function isBefore(first: Locator, second: Locator): Promise<boolean> {
  return first.evaluate(
    (a, b) => Boolean(b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING),
    await second.elementHandle(),
  );
}

/** Boutons visibles de la page à fond plein (couleur du produit). */
async function filledButtonCount(page: Page): Promise<number> {
  return page.locator("main button.bg-primary:visible").count();
}

for (const locale of ["fr", "ar"] as const) {
  const text = TEXT[locale];

  test.describe(`C6 avec Google (${locale}) @client-account-on`, () => {
    test("CA1 : sous le formulaire WhatsApp et son lien e-mail, « ou », Google, l'aide ; WhatsApp seul bouton plein", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await openC6(page, locale);

      const google = page.getByRole("button", { name: text.google, exact: true });
      await expect(google).toBeVisible();
      await expect(page.getByRole("button", { name: text.google })).toHaveCount(1);
      // Logo décoratif ; l'aide est reliée au bouton.
      await expect(google.locator("svg")).toHaveAttribute("aria-hidden", "true");
      await expect(google).toHaveAccessibleDescription(text.googleHint);
      const hint = page.getByText(text.googleHint, { exact: true });
      await expect(hint).toBeVisible();

      // Ordre : bouton WhatsApp → lien e-mail → « ou » → Google → aide.
      const send = page.getByRole("button", { name: text.sendWhatsApp, exact: true });
      const toEmail = page.getByRole("button", { name: text.useEmail, exact: true });
      // Le bloc du formulaire caché (e-mail) reste dans la page : seul celui du formulaire montré compte.
      const or = page.locator("main").getByText(text.or, { exact: true }).filter({ visible: true });
      await expect(or).toBeVisible();
      expect(await isBefore(send, toEmail)).toBe(true);
      expect(await isBefore(toEmail, or)).toBe(true);
      expect(await isBefore(or, google)).toBe(true);
      expect(await isBefore(google, hint)).toBe(true);
      // Google n'est pas dans le formulaire du code (son propre formulaire).
      expect(
        await google.evaluate((button) =>
          (button as HTMLButtonElement).form?.contains(document.getElementById("c6-phone")),
        ),
      ).toBe(false);

      // Un seul bouton plein, celui de WhatsApp ; Google à l'allure de Google (fond blanc, bord gris, texte sombre).
      await expect(send).toHaveClass(/(^|\s)bg-primary(\s|$)/);
      expect(await filledButtonCount(page)).toBe(1);
      const look = await google.evaluate((button) => {
        const style = getComputedStyle(button);
        return {
          background: style.backgroundColor,
          border: style.borderTopColor,
          color: style.color,
          height: button.getBoundingClientRect().height,
        };
      });
      expect(look).toMatchObject({
        background: "rgb(255, 255, 255)",
        border: "rgb(116, 119, 117)",
        color: "rgb(31, 31, 31)",
      });
      expect(look.height).toBeGreaterThanOrEqual(48);
      // Même largeur que le bouton plein.
      const [googleBox, sendBox] = await Promise.all([google.boundingBox(), send.boundingBox()]);
      expect(Math.abs((googleBox?.width ?? 0) - (sendBox?.width ?? 0))).toBeLessThanOrEqual(1);

      expect(await layoutProblems(page)).toEqual([]);
      expect(await blockingAxeViolations(page)).toEqual([]);
      expect(errors).toEqual([]);
    });

    test("CA1 : formulaire e-mail, le bloc reste sans son aide ; retour à WhatsApp, l'aide revient", async ({
      page,
    }) => {
      await openC6(page, locale);
      await page.getByRole("button", { name: text.useEmail, exact: true }).click();
      await expect(page.getByLabel(text.emailLabel)).toBeFocused();

      const google = page.getByRole("button", { name: text.google, exact: true });
      await expect(google).toBeVisible();
      await expect(page.getByRole("button", { name: text.google })).toHaveCount(1);
      await expect(google).not.toHaveAttribute("aria-describedby");
      await expect(page.getByText(text.googleHint, { exact: true })).toBeHidden();
      // Toujours sous le formulaire e-mail et son lien vers WhatsApp.
      expect(await isBefore(page.getByRole("button", { name: text.useWhatsApp, exact: true }), google)).toBe(
        true,
      );
      expect(await filledButtonCount(page)).toBe(1);
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.getByRole("button", { name: text.useWhatsApp, exact: true }).click();
      await expect(page.getByLabel(text.phoneLabel)).toBeFocused();
      await expect(page.getByText(text.googleHint, { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: text.google, exact: true })).toHaveAccessibleDescription(
        text.googleHint,
      );
    });

    test("CA1 : pas de bloc Google sur l'écran du code ; « Changer de numéro » le ramène", async ({
      page,
    }) => {
      await openC6(page, locale);
      await requestWhatsAppCode(page, uniqueMobile(), text.sendWhatsApp);
      const title = page.getByRole("heading", { level: 1, name: text.codeTitle });
      await expect(title).toBeFocused();
      await expect(page.getByRole("button", { name: text.google })).toHaveCount(0);
      await expect(
        page.locator("main").getByText(text.or, { exact: true }).filter({ visible: true }),
      ).toHaveCount(0);

      await page.getByRole("button", { name: text.changePhone, exact: true }).click();
      await expect(page.getByLabel(text.phoneLabel)).toBeVisible();
      await expect(page.getByRole("button", { name: text.google, exact: true })).toBeVisible();
    });

    test("CA3, CA8 : le clic mène à Google ; un refus revient sur C6 avec l'encadré, WhatsApp prêt", async ({
      page,
      baseURL,
    }) => {
      const requestedGoogle = await interceptGoogle(page);
      await openC6(page, locale);
      await page.getByRole("button", { name: text.google, exact: true }).click();
      const google = await landOnGoogle(page, requestedGoogle);
      // Même client et même adresse de retour que P1 (ticket 013) ; portée nom et adresse, jamais le numéro.
      expect(google.origin + google.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
      expect(google.searchParams.get("client_id")).toBe("e2e-not-a-real-client");
      expect(google.searchParams.get("redirect_uri")).toBe(`${baseURL}/api/auth/callback/google`);
      expect(google.searchParams.get("scope")?.split(" ").sort()).toEqual(["email", "openid", "profile"]);
      const state = google.searchParams.get("state");
      expect(state).toBeTruthy();

      await page.goto(`/api/auth/callback/google?error=access_denied&state=${state}`);
      await expect(page).toHaveURL(/\/connexion\?error=access_denied$/);
      const alert = page.locator("main").getByRole("alert");
      await expect(alert).toHaveText(text.cancelled);
      await expect(page.locator("main")).not.toContainText("access_denied");
      // L'encadré est sous la phrase d'intro, au-dessus du formulaire WhatsApp, prêt à servir.
      const phone = page.getByLabel(text.phoneLabel);
      await expect(phone).toBeEditable();
      expect(await isBefore(page.getByRole("heading", { level: 1 }), alert)).toBe(true);
      expect(await isBefore(alert, phone)).toBe(true);
      await expect(page.getByRole("button", { name: text.google, exact: true })).toBeVisible();
      // Un seul encadré dans la page, même caché : pas de copie dans le formulaire e-mail (revue + QA du 23/12).
      await expect(page.locator('main [role="alert"]')).toHaveCount(1);
      await page.getByRole("button", { name: text.useEmail, exact: true }).click();
      await expect(page.getByLabel(text.emailLabel)).toBeVisible();
      await expect(page.locator('main [role="alert"]')).toHaveCount(1);
      await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
      await page.goto(`${CLIENT_LOGIN_PATH}?error=access_denied`);
      // « Google » isolé (`<bdi dir="ltr">`) dans le bouton, l'aide et l'encadré (maquette C6, partie 12.3).
      for (const zone of [
        page.getByRole("button", { name: text.google, exact: true }),
        page.locator("main").getByRole("alert"),
        page.locator("#c6-google-hint"),
      ]) {
        await expect(zone.locator('bdi[dir="ltr"]')).toHaveText("Google");
      }
      expect(await blockingAxeViolations(page)).toEqual([]);
    });

    test("CA6 : adresse non confirmée par Google : encadré dédié, jamais le code brut", async ({ page }) => {
      await openC6(page, locale, `${CLIENT_LOGIN_PATH}?error=google_email_unverified`);
      await expect(page.locator("main").getByRole("alert")).toHaveText(text.unverified);
      await expect(page.locator("main")).not.toContainText("google_email_unverified");
      await expect(page.getByLabel(text.phoneLabel)).toBeEditable();
    });

    test("320 px et police à 200 % : bloc Google et encadré entiers, sans défilement de côté", async ({
      page,
    }) => {
      await openC6(page, locale, `${CLIENT_LOGIN_PATH}?error=access_denied`);
      await page.setViewportSize({ width: 320, height: 640 });
      await enlargeFont(page);
      await expect(page.locator("main").getByRole("alert")).toHaveText(text.cancelled);
      expect(await layoutProblems(page)).toEqual([]);
      // Libellé entier, logo non déformé (carré).
      const google = page.getByRole("button", { name: text.google, exact: true });
      const fits = await google.evaluate((button) => {
        const label = button.querySelector("span");
        const logo = button.querySelector("svg")?.getBoundingClientRect();
        return {
          isLabelWhole: label ? label.scrollWidth <= label.clientWidth + 1 : false,
          isLogoSquare: logo ? Math.abs(logo.width - logo.height) < 0.5 : false,
        };
      });
      expect(fits).toEqual({ isLabelWhole: true, isLogoSquare: true });
      // Formulaire e-mail ouvert par l'adresse (une bascule laisserait l'annonce `sr-only`, comptée comme débordement).
      await page.goto(`${CLIENT_LOGIN_PATH}?moyen=email&error=access_denied`);
      await enlargeFont(page);
      await expect(page.getByLabel(text.emailLabel)).toBeVisible();
      await expect(page.getByRole("button", { name: text.google, exact: true })).toBeVisible();
      expect(await layoutProblems(page)).toEqual([]);
    });
  });
}

test.describe("C6 avec Google : cas particuliers @client-account-on", () => {
  test("CA4 : adresse de retour (`?retour=`) d'une page du client, gardée après un refus chez Google", async ({
    page,
  }) => {
    const requestedGoogle = await interceptGoogle(page);
    const returnPath = "/mes-rendez-vous/0b8f1c2e-1111-4222-8333-944455556666";
    await openC6(page, "fr", `${CLIENT_LOGIN_PATH}?retour=${encodeURIComponent(returnPath)}`);
    await page.getByRole("button", { name: TEXT.fr.google, exact: true }).click();
    const state = (await landOnGoogle(page, requestedGoogle)).searchParams.get("state");

    await page.goto(`/api/auth/callback/google?error=access_denied&state=${state}`);
    const url = new URL(page.url());
    expect(url.pathname).toBe(CLIENT_LOGIN_PATH);
    expect(url.searchParams.get("retour")).toBe(returnPath);
    await expect(page.locator("main").getByRole("alert")).toHaveText(TEXT.fr.cancelled);
  });

  test("hors ligne : l'appui sur Google n'envoie rien, l'encadré « hors ligne » est affiché, la saisie reste", async ({
    page,
    context,
  }) => {
    const requests = await interceptGoogleCounting(page);
    // Appels des actions serveur (en-tête `Next-Action`), même ceux qui échouent faute de réseau.
    const actionCalls: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && request.headers()["next-action"]) actionCalls.push(request.url());
    });
    await openC6(page, "fr");
    const phone = uniqueMobile();
    await page.getByLabel(TEXT.fr.phoneLabel).fill(phone);
    await context.setOffline(true);
    await expect(page.locator("main").getByText(TEXT.fr.offline)).toBeVisible();
    await page.getByRole("button", { name: TEXT.fr.google, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${CLIENT_LOGIN_PATH}$`));
    await expect(page.getByLabel(TEXT.fr.phoneLabel)).toHaveValue(phone);

    // Réseau revenu : un nouvel appui part tout de suite (le premier n'a rien bloqué), et c'est le seul envoi.
    await context.setOffline(false);
    await expect(page.locator("main").getByText(TEXT.fr.offline)).toHaveCount(0);
    await page.getByRole("button", { name: TEXT.fr.google, exact: true }).click();
    await landOnGoogle(page, () => requests().at(-1) ?? null);
    expect(requests()).toHaveLength(1);
    expect(actionCalls).toHaveLength(1);
    expect(whatsAppMessagesTo(phone)).toEqual([]);
  });

  test("double appui sur Google : un seul départ vers Google", async ({ page }) => {
    const requests = await interceptGoogleCounting(page);
    await openC6(page, "fr");
    await page.getByRole("button", { name: TEXT.fr.google, exact: true }).dblclick();
    await landOnGoogle(page, () => requests().at(-1) ?? null);
    expect(requests()).toHaveLength(1);
  });

  test("CA4 : un client déjà connecté qui ouvre C6 va sur C7, sans voir le bloc", async ({ page }) => {
    await useOwnClientIp(page);
    await signInAsClient(page, uniqueMobile());
    await page.goto(CLIENT_LOGIN_PATH);
    await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  });
});

test.describe("C6 avec Google, sans JavaScript @client-account-on", () => {
  test.use({ javaScriptEnabled: false });

  test("le formulaire part au serveur, qui renvoie vers la page de Google", async ({ page }) => {
    const requestedGoogle = await interceptGoogle(page);
    await useOwnClientIp(page);
    await page.goto(CLIENT_LOGIN_PATH);
    await page.getByRole("button", { name: TEXT.fr.google, exact: true }).click();
    expect((await landOnGoogle(page, requestedGoogle)).searchParams.get("client_id")).toBe(
      "e2e-not-a-real-client",
    );
  });
});

test.describe("page « Confidentialité » avec le compte client (CA10) @client-account-on", () => {
  const PRIVACY = {
    fr: {
      path: "/confidentialite",
      account:
        "Si vous créez un compte\u00a0: votre numéro WhatsApp ou votre adresse e-mail, ou les deux, pour vous connecter. Avec Google, nous ne gardons pas le nom de votre compte Google.",
      google:
        "Seulement pour qui choisit «\u00a0Continuer avec Google\u00a0», professionnel ou client\u00a0: son nom et son adresse e-mail.",
      updated: "Mise à jour le 26 décembre 2026.",
    },
    ar: {
      path: "/ar/confidentialite",
      account:
        "إذا أنشأتم حسابًا: رقم واتساب الخاص بكم أو بريدكم الإلكتروني، أو كلاهما، لتسجيل دخولكم. ومع Google، لا نحتفظ باسم حسابكم على Google.",
      google: "فقط لمن يختار «المتابعة باستخدام Google»، مهنيًا كان أو زبونًا: اسمه وبريده الإلكتروني.",
      updated: null,
    },
  } as const;

  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : Google pour le client, et la ligne du compte`, async ({ page }) => {
      const texts = PRIVACY[locale];
      await page.goto(texts.path);
      await expect(page.locator("main").getByText(texts.account, { exact: true })).toBeVisible();
      // Tableau sur ordinateur, cartes sur téléphone : une seule des deux est montrée.
      await expect(
        page.locator("main").getByText(texts.google, { exact: true }).filter({ visible: true }),
      ).toHaveCount(1);
      if (texts.updated) await expect(page.getByText(texts.updated, { exact: true })).toBeVisible();
    });
  }
});
