import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { type APIRequestContext, expect, type Locator, type Page } from "@playwright/test";

// Aides des tests de l'écran C6, connexion du client par un code WhatsApp (ticket 027-a).

export const CLIENT_LOGIN_PATH = "/connexion";

/** Fichier des messages du faux WhatsApp pour ce numéro (même règle que `whatsAppOutboxFileName`). */
function outboxFile(e164: string): string {
  const directory = process.env.E2E_WHATSAPP_OUTBOX_DIR;
  if (!directory) throw new Error("E2E_WHATSAPP_OUTBOX_DIR n'est pas posée (voir playwright.config.ts).");
  return path.join(directory, `${e164.replace(/[^0-9]/g, "")}.jsonl`);
}

/** Messages « envoyés » par le faux WhatsApp à ce numéro, du plus ancien au plus récent. */
export function whatsAppMessagesTo(
  e164: string,
): { templateName: string; bodyVariables: string[]; messageId: string }[] {
  try {
    return readFileSync(outboxFile(e164), "utf8")
      .split("\n")
      .filter(Boolean)
      .map(
        (line) => JSON.parse(line) as { templateName: string; bodyVariables: string[]; messageId: string },
      );
  } catch {
    return [];
  }
}

/** Code du dernier message `code_connexion` envoyé à ce numéro, une fois que `count` messages au moins sont partis. */
export async function readWhatsAppCode(e164: string, count = 1): Promise<string> {
  await expect.poll(() => whatsAppMessagesTo(e164).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(count);
  const last = whatsAppMessagesTo(e164).at(-1);
  expect(last?.templateName).toBe("code_connexion");
  return String(last?.bodyVariables[0] ?? "");
}

/** Premier temps de C6 : saisir le numéro (en remplaçant « +212 ») et demander le code. */
export async function requestWhatsAppCode(
  page: Page,
  phone: string,
  sendLabel = "Recevoir un code sur WhatsApp",
) {
  await page.getByLabel(/Votre numéro WhatsApp|رقمكم على واتساب/).fill(phone);
  await page.getByRole("button", { name: sendLabel, exact: true }).click();
}

/**
 * BUG-024 : attend que le second temps de l'écran du code soit stable, c'est-à-dire que son titre ait reçu le focus.
 * Le focus est posé par un effet, après l'affichage : sous charge (WebKit surtout), il arrive quelques dizaines de
 * millisecondes après le titre. Or `fill` de Playwright se fait en deux temps (focus du champ, puis frappe du texte
 * dans l'élément qui a le focus) : si le titre prend le focus entre les deux, le texte est perdu et « Continuer »
 * envoie un code vide. À appeler avant de saisir le code juste après l'envoi.
 * BUG-025 : vaut pour tout écran du code qui pose le focus sur son titre à l'arrivée au second temps, par WhatsApp
 * ou par e-mail (`WhatsAppCodeFormView`, `EmailCodeFormView`) ; `level` 2 pour les sous-écrans de C7.
 */
export async function waitForCodeStep(page: Page, title: string, level: 1 | 2 = 1) {
  await expect(page.getByRole("heading", { level, name: title })).toBeFocused();
}

/**
 * Attend que React ait pris la main sur ce champ (ticket 040-y). Nécessaire avant de vérifier qu'une sortie de champ
 * ne change **rien** : sans scripts prêts, le test passerait sans rien prouver.
 */
export async function waitForHydratedField(field: Locator) {
  await expect
    .poll(() => field.evaluate((input) => Object.keys(input).some((key) => key.startsWith("__reactProps"))))
    .toBe(true);
}

/** Connexion complète du client sur C6, en français ; rend son numéro. */
export async function signInAsClient(page: Page, phone: string): Promise<string> {
  await page.goto(CLIENT_LOGIN_PATH);
  await requestWhatsAppCode(page, phone);
  await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
  await waitForCodeStep(page, "Saisissez votre code");
  await page.getByLabel("Code à 6 chiffres").fill(await readWhatsAppCode(phone));
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  return phone;
}

/**
 * Ticket 027-f : statut de Meta pour le dernier message envoyé à ce numéro, livré au webhook comme Meta le ferait
 * (corps signé avec la clé des tests, forme des exemples officiels). `errorCode` : code d'erreur d'un échec.
 */
export async function sendWhatsAppStatus(
  request: APIRequestContext,
  e164: string,
  status: "delivered" | "read" | "failed",
  errorCode?: number,
): Promise<void> {
  const messageId = whatsAppMessagesTo(e164).at(-1)?.messageId;
  if (!messageId) throw new Error("Aucun message envoyé à ce numéro.");
  await postWhatsAppWebhook(request, {
    statuses: [
      {
        id: messageId,
        status,
        timestamp: String(Math.floor(Date.now() / 1000)),
        recipient_id: e164.replace(/[^0-9]/g, ""),
        ...(errorCode ? { errors: [{ code: errorCode, title: "Message undeliverable." }] } : {}),
      },
    ],
  });
}

/** Événement de Meta (statuts ou messages) livré au webhook, signé avec la clé des tests (forme des exemples officiels). */
export async function postWhatsAppWebhook(
  request: APIRequestContext,
  events: Record<string, unknown>,
): Promise<void> {
  const secret = process.env.E2E_WHATSAPP_APP_SECRET;
  if (!secret) throw new Error("E2E_WHATSAPP_APP_SECRET n'est pas posée (voir playwright.config.ts).");
  const body = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "102290129340398",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "15550783881", phone_number_id: "106540352242922" },
              ...events,
            },
          },
        ],
      },
    ],
  });
  const signature = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  const response = await request.post("/api/webhooks/whatsapp", {
    data: body,
    headers: { "Content-Type": "application/json", "X-Hub-Signature-256": signature },
  });
  expect(response.status()).toBe(200);
}
