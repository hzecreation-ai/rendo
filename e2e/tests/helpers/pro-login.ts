import { randomUUID } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

// Aides des tests de l'écran P1 (ticket 008).

export const LOGIN_PATH = "/pro/connexion";

/** Adresse e-mail neuve : chaque test crée son propre compte. */
export function uniqueEmail(): string {
  return `pro-${randomUUID()}@example.com`;
}

/**
 * Adresse IP propre au test (en-tête `X-Forwarded-For`, lu par la limitation de débit) : les tests lancés
 * en parallèle ne partagent pas le même compteur « par adresse IP ».
 */
export async function useOwnClientIp(page: Page): Promise<void> {
  const bytes = randomUUID().replace(/-/g, "").slice(0, 6);
  const ip = `10.${parseInt(bytes.slice(0, 2), 16)}.${parseInt(bytes.slice(2, 4), 16)}.${parseInt(bytes.slice(4, 6), 16)}`;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": ip });
}

/** Nom du fichier du dernier e-mail d'une adresse (même règle que `outboxFileName` de `@rdv/integrations`). */
function outboxFile(email: string): string {
  const directory = process.env.E2E_OUTBOX_DIR;
  if (!directory) throw new Error("E2E_OUTBOX_DIR n'est pas posée (voir playwright.config.ts).");
  return path.join(directory, `${encodeURIComponent(email.toLowerCase())}.json`);
}

/** Oublie l'e-mail d'un lancement précédent : pour une adresse fixe, son vieux code serait lu à la place du nouveau. */
export function forgetLastEmail(email: string): void {
  rmSync(outboxFile(email), { force: true });
}

/** Code reçu dans le dernier e-mail envoyé à cette adresse (différent de `previousCode` si donné). */
export async function readLoginCode(email: string, previousCode?: string): Promise<string> {
  let code = "";
  await expect
    .poll(
      () => {
        try {
          const message = JSON.parse(readFileSync(outboxFile(email), "utf8")) as { subject: string };
          code = /(\d{6})/.exec(message.subject)?.[1] ?? "";
        } catch {
          code = "";
        }
        return code !== "" && code !== previousCode;
      },
      { timeout: 10_000 },
    )
    .toBe(true);
  return code;
}

/** Dernier e-mail envoyé à cette adresse (appeler après `readLoginCode`, qui attend son arrivée). */
export function readLastEmail(email: string): { subject: string; text: string } {
  return JSON.parse(readFileSync(outboxFile(email), "utf8")) as { subject: string; text: string };
}

/** Étape 1 : saisir l'adresse et demander le code. */
export async function requestCode(page: Page, email: string, sendLabel = "Recevoir un code par e-mail") {
  await page.getByLabel(/Votre adresse e-mail|بريدكم الإلكتروني/).fill(email);
  await page.getByRole("button", { name: sendLabel }).click();
}

/** Connexion complète par code (étape 1 puis étape 2), en français. */
export async function signIn(page: Page, email = uniqueEmail()): Promise<string> {
  await page.goto(LOGIN_PATH);
  await requestCode(page, email);
  await expect(page.getByRole("heading", { level: 1, name: "Saisissez votre code" })).toBeVisible();
  await page.getByLabel("Code à 6 chiffres").fill(await readLoginCode(email));
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page).toHaveURL(/\/pro\/profil$/);
  return email;
}

// Même aide que les autres écrans (BUG-028 : une seule copie, qui attend le titre de la page avant l'analyse).
export { blockingAxeViolations } from "../support/page-checks";

/** Débordement horizontal de la page (rien ne doit obliger à faire défiler de côté). */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}
