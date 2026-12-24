import { createHmac } from "node:crypto";
import { readJson, runSql } from "./database";

// Ticket 040-a, CA7 bis : plafond général des codes WhatsApp rempli sur le quatrième serveur des tests
// (`playwright.config.ts`, tests `@pro-codes-paused`), qui a sa propre clé d'empreinte : aucun autre serveur ne voit ce
// compteur. Même clé que `rateLimitKey` de l'application (nom de la règle, empreinte HMAC-SHA-256 du sujet « all »),
// même fenêtre de 24 h alignée sur l'époque Unix.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Pose le compteur du plafond général du quatrième serveur bien au-delà de son plafond (1). */
export function fillCodesCap(): void {
  const secret = process.env.E2E_CODES_PAUSED_SECRET;
  if (!secret) throw new Error("E2E_CODES_PAUSED_SECRET n'est pas posée (voir playwright.config.ts).");
  const key = `wa-code-daily-cap:${createHmac("sha256", secret).update("all").digest("base64url")}`;
  const windowStart = new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS);
  // Fenêtres voisines comprises : le test ne dépend pas de l'heure à laquelle il tourne.
  for (const start of [windowStart, new Date(windowStart.getTime() + DAY_MS)]) {
    const expiresAt = new Date(start.getTime() + DAY_MS);
    runSql(
      `INSERT INTO "RateLimitCounter" ("key", "windowStart", "count", "expiresAt") ` +
        `VALUES ('${key}', '${start.toISOString()}', 1000, '${expiresAt.toISOString()}') ` +
        `ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = 1000;`,
    );
  }
}

const QUARTER_MS = 15 * 60 * 1000;

/**
 * BUG-046 : la limite « 5 codes par quart d'heure » se compte par quart d'heure d'horloge. Un test qui passe un quart
 * d'heure au milieu de ses envois repart à zéro, et l'envoi qu'il croit de trop est accepté. Cette aide rend le total
 * des envois comptés pour cette adresse, tous quarts d'heure confondus, et le reporte sur le quart d'heure en cours et
 * le suivant : l'envoi d'après est jugé comme si le quart d'heure n'avait pas changé. Même clé que `rateLimitKey` de
 * l'application, avec la clé d'empreinte du premier serveur.
 */
export function holdEmailCodeCount(email: string): number {
  const secret = process.env.E2E_AUTH_SECRET;
  if (!secret) throw new Error("E2E_AUTH_SECRET n'est pas posée (voir playwright.config.ts).");
  const key = `pro-login-send-email:${createHmac("sha256", secret).update(email).digest("base64url")}`;
  const total = readJson<number>(
    `SELECT coalesce(sum("count"), 0)::int FROM "RateLimitCounter" WHERE "key" = '${key}'`,
  );
  const windowStart = Math.floor(Date.now() / QUARTER_MS) * QUARTER_MS;
  for (const start of [windowStart, windowStart + QUARTER_MS]) {
    runSql(
      `INSERT INTO "RateLimitCounter" ("key", "windowStart", "count", "expiresAt") VALUES ('${key}', ` +
        `'${new Date(start).toISOString()}', ${total}, '${new Date(start + QUARTER_MS).toISOString()}') ` +
        `ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = ${total};`,
    );
  }
  return total;
}
