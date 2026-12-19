import { createHmac } from "node:crypto";
import { runSql } from "./database";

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
