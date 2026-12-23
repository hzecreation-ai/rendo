import { expect, type Page, test } from "@playwright/test";
import {
  CLIENT_LOGIN_PATH,
  readWhatsAppCode,
  requestWhatsAppCode,
  sendWhatsAppStatus,
  whatsAppMessagesTo,
} from "./helpers/client-login";
import { uniqueMobile } from "./helpers/database";
import { useOwnClientIp } from "./helpers/pro-login";
import { enlargeFont, messageLayout, narrowProblems, normalProblems } from "./support/message-layout";
import { blockingAxeViolations, layoutProblems } from "./support/page-checks";

// Ticket 027-f : numéro sans WhatsApp signalé après l'envoi du code. Meta accepte l'envoi (faux WhatsApp), puis un
// faux webhook signé apporte le statut « failed » 131026 : l'écran du code, qui demande l'état toutes les 3 s,
// affiche l'encadré 4g ; « Recevoir un nouveau code » le redit sans rien renvoyer, avec ou sans JavaScript.
// Compte client visible : deuxième serveur (`@client-account-on`).

const TEXTS = {
  fr: {
    send: "Recevoir un code sur WhatsApp",
    resend: "Recevoir un nouveau code",
    noWhatsApp: "Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail.",
    sendFailed: "Le code n'a pas pu être envoyé. Réessayez dans un instant.",
    notReceivedUseEmail: "Le code n'arrive pas\u202F? Recevez-le par e-mail",
    emailLabel: "Votre adresse e-mail",
  },
  ar: {
    send: "تلقي رمز على واتساب",
    resend: "تلقي رمز جديد",
    noWhatsApp: "يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني.",
    sendFailed: "تعذّر إرسال الرمز. أعيدوا المحاولة بعد قليل.",
    notReceivedUseEmail: "لم يصلكم الرمز؟ تلقوه عبر البريد الإلكتروني",
    emailLabel: "بريدكم الإلكتروني",
  },
} as const;

/** Encadré « hors ligne » (`common.offline`). */
const OFFLINE = {
  fr: "Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez.",
  ar: "يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة.",
} as const;

/** L'interrogation part toutes les 3 s : l'encadré doit paraître dans les 3 s qui suivent le statut, plus la marge. */
const POLL_WAIT_MS = 8_000;

async function openCodeStep(page: Page, locale: "fr" | "ar", baseURL: string | undefined) {
  await useOwnClientIp(page);
  if (locale === "ar") {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
  }
  const phone = uniqueMobile();
  await page.goto(CLIENT_LOGIN_PATH);
  await requestWhatsAppCode(page, phone, TEXTS[locale].send);
  await expect(page.locator("#c6-code")).toBeVisible();
  await readWhatsAppCode(phone);
  return phone;
}

test.describe("027-f : numéro sans WhatsApp signalé après l'envoi @client-account-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale} : échec 131026 après coup → encadré 4g ; « nouveau code » : 4g sans nouvel envoi`, async ({
      page,
      baseURL,
    }) => {
      const texts = TEXTS[locale];
      const phone = await openCodeStep(page, locale, baseURL);
      await expect(page.locator("main").getByRole("alert")).toHaveCount(0);

      await sendWhatsAppStatus(page.request, phone, "failed", 131026);
      const box = page.locator("main").getByRole("alert").filter({ hasText: texts.noWhatsApp });
      await expect(box).toBeVisible({ timeout: POLL_WAIT_MS });
      // Aucun texte technique (code d'erreur, nom de service de Meta).
      await expect(page.locator("main")).not.toContainText("131026");
      expect(await blockingAxeViolations(page)).toEqual([]);

      await page.getByRole("button", { name: texts.resend }).click();
      await expect(box).toBeVisible();
      await expect(page.locator("#c6-code")).toBeVisible();
      expect(whatsAppMessagesTo(phone)).toHaveLength(1);

      // Réserve du PO (027-d) : avec l'encadré 4g affiché après coup, le lien vers l'e-mail reste là et ouvre le
      // formulaire e-mail.
      await page.getByRole("button", { name: texts.notReceivedUseEmail }).click();
      await expect(page.getByLabel(texts.emailLabel)).toBeFocused();
    });
  }

  test("autre échec après coup (131049) : encadré « envoi impossible »", async ({ page, baseURL }) => {
    const phone = await openCodeStep(page, "fr", baseURL);
    await sendWhatsAppStatus(page.request, phone, "failed", 131049);
    await expect(
      page.locator("main").getByRole("alert").filter({ hasText: TEXTS.fr.sendFailed }),
    ).toBeVisible({
      timeout: POLL_WAIT_MS,
    });
    // « Recevoir un nouveau code » repart normalement.
    await page.getByRole("button", { name: TEXTS.fr.resend }).click();
    await expect(
      page.getByText("Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu."),
    ).toBeVisible();
    expect(await readWhatsAppCode(phone, 2)).toMatch(/^\d{6}$/);
  });

  test("code remis : aucun encadré, l'interrogation s'arrête", async ({ page, baseURL }) => {
    const statusRequests: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && request.headers()["next-action"]) statusRequests.push(request.url());
    });
    const phone = await openCodeStep(page, "fr", baseURL);
    // On ne compte que les demandes d'état, pas l'envoi du formulaire (même mécanisme d'action serveur).
    statusRequests.length = 0;
    await sendWhatsAppStatus(page.request, phone, "delivered");
    await expect.poll(() => statusRequests.length, { timeout: POLL_WAIT_MS }).toBeGreaterThan(0);
    const afterDelivered = statusRequests.length;
    await page.waitForTimeout(7_000);
    expect(statusRequests.length).toBe(afterDelivered);
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  });

  test("réseau coupé : l'interrogation s'arrête sans message d'erreur", async ({
    page,
    baseURL,
    context,
    request,
  }) => {
    const phone = await openCodeStep(page, "fr", baseURL);
    await context.setOffline(true);
    // Le statut arrive pendant la coupure (requête faite hors du navigateur coupé).
    await sendWhatsAppStatus(request, phone, "failed", 131026);
    await page.waitForTimeout(POLL_WAIT_MS);
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    await context.setOffline(false);
  });

  test("320 px, police à 200 % : l'encadré 4g ne déborde pas (fr et ar)", async ({ page, baseURL }) => {
    for (const locale of ["fr", "ar"] as const) {
      await page.context().clearCookies();
      await page.setViewportSize({ width: 320, height: 640 });
      const phone = await openCodeStep(page, locale, baseURL);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await sendWhatsAppStatus(page.request, phone, "failed", 131026);
      await expect(
        page.locator("main").getByRole("alert").filter({ hasText: TEXTS[locale].noWhatsApp }),
      ).toBeVisible({
        timeout: POLL_WAIT_MS,
      });
      expect(await layoutProblems(page), locale).toEqual([]);
    }
  });
});

// BUG-021 (règle du designer du 19/12/2026) : à 320 px avec la police à 200 %, aucun mot de l'encadré n'est coupé
// (marges plafonnées en px, icône au-dessus du texte) ; avec la police normale, la disposition ne change pas.
test.describe("BUG-021 : colonne de texte de l'encadré sur petit écran (C6) @client-account-on", () => {
  for (const locale of ["fr", "ar"] as const) {
    test(`${locale}, 320 px à 200 % : encadré 4g, aucun mot coupé, icône au-dessus`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const phone = await openCodeStep(page, locale, baseURL);
      await enlargeFont(page);
      await sendWhatsAppStatus(page.request, phone, "failed", 131026);
      const box = page.locator("main").getByRole("alert").filter({ hasText: TEXTS[locale].noWhatsApp });
      await expect(box).toBeVisible({ timeout: POLL_WAIT_MS });
      const layout = await messageLayout(box);
      expect(narrowProblems(layout)).toEqual([]);
      // Marges de l'écran plafonnées : 20 px, comme avec la police normale.
      expect(Math.round(layout.marginStart)).toBe(20);
      expect(await layoutProblems(page)).toEqual([]);
    });

    test(`${locale}, 320 px à 200 % : encadré « hors ligne », aucun mot coupé`, async ({
      page,
      baseURL,
      context,
    }) => {
      await useOwnClientIp(page);
      if (locale === "ar") {
        await context.addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL ?? "" }]);
      }
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(CLIENT_LOGIN_PATH);
      await expect(page.getByRole("button", { name: TEXTS[locale].send })).toBeVisible();
      await enlargeFont(page);
      await context.setOffline(true);
      const box = page.locator("main").getByRole("status").filter({ hasText: OFFLINE[locale] });
      await expect(box).toBeVisible();
      expect(narrowProblems(await messageLayout(box))).toEqual([]);
      await context.setOffline(false);
    });

    for (const width of [320, 360]) {
      test(`${locale}, ${width} px, police normale : encadré 4g inchangé (icône à côté, 20 / 14 / 10 px)`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height: 740 });
        const phone = await openCodeStep(page, locale, baseURL);
        await sendWhatsAppStatus(page.request, phone, "failed", 131026);
        const box = page.locator("main").getByRole("alert").filter({ hasText: TEXTS[locale].noWhatsApp });
        await expect(box).toBeVisible({ timeout: POLL_WAIT_MS });
        expect(normalProblems(await messageLayout(box), 20)).toEqual([]);
      });
    }
  }
});

test.describe("027-f, sans JavaScript @client-account-on", () => {
  test.use({ javaScriptEnabled: false });

  test("CA4 : « Recevoir un nouveau code » après un échec 131026 → encadré 4g, aucun nouvel envoi", async ({
    page,
    baseURL,
  }) => {
    const phone = await openCodeStep(page, "fr", baseURL);
    await sendWhatsAppStatus(page.request, phone, "failed", 131026);
    await page.getByRole("button", { name: TEXTS.fr.resend }).click();
    await expect(
      page.locator("main").getByRole("alert").filter({ hasText: TEXTS.fr.noWhatsApp }),
    ).toBeVisible();
    expect(whatsAppMessagesTo(phone)).toHaveLength(1);
  });
});
