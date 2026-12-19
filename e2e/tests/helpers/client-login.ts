import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

// Aides des tests de l'écran C6, connexion du client par un code WhatsApp (ticket 027-a).

export const CLIENT_LOGIN_PATH = "/connexion";

/** Fichier des messages du faux WhatsApp pour ce numéro (même règle que `whatsAppOutboxFileName`). */
function outboxFile(e164: string): string {
  const directory = process.env.E2E_WHATSAPP_OUTBOX_DIR;
  if (!directory) throw new Error("E2E_WHATSAPP_OUTBOX_DIR n'est pas posée (voir playwright.config.ts).");
  return path.join(directory, `${e164.replace(/[^0-9]/g, "")}.jsonl`);
}

/** Messages « envoyés » par le faux WhatsApp à ce numéro, du plus ancien au plus récent. */
export function whatsAppMessagesTo(e164: string): { templateName: string; bodyVariables: string[] }[] {
  try {
    return readFileSync(outboxFile(e164), "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { templateName: string; bodyVariables: string[] });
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
  await page.getByRole("button", { name: sendLabel }).click();
}

/** Connexion complète du client sur C6, en français ; rend son numéro. */
export async function signInAsClient(page: Page, phone: string): Promise<string> {
  await page.goto(CLIENT_LOGIN_PATH);
  await requestWhatsAppCode(page, phone);
  await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
  await page.getByLabel("Code à 6 chiffres").fill(await readWhatsAppCode(phone));
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page).toHaveURL(/\/mes-rendez-vous$/);
  return phone;
}
