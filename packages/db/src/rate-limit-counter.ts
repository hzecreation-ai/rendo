// Compteurs de la limitation de débit (ticket 008, CA6). Aucune donnée d'un professionnel ni d'un client :
// la clé est déjà une empreinte, calculée par l'appelant. Les règles et décisions sont dans `@rdv/domain`.
import type { DbClient } from "./client";

export type RateLimitCounterHit = {
  /** Nom de la règle et empreinte du sujet (jamais une adresse en clair). */
  key: string;
  /** Début de la fenêtre fixe en cours. */
  windowStart: Date;
  /** Fin de cette fenêtre : la ligne peut être effacée ensuite. */
  expiresAt: Date;
};

/**
 * Compte une action dans la fenêtre en cours et renvoie le total de la fenêtre, action comprise.
 * Une seule requête (`INSERT … ON CONFLICT … DO UPDATE`) : deux demandes simultanées ne peuvent pas
 * lire le même total.
 */
export async function incrementRateLimitCounter(db: DbClient, hit: RateLimitCounterHit): Promise<number> {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitCounter" ("key", "windowStart", "count", "expiresAt")
    VALUES (${hit.key}, ${hit.windowStart}, 1, ${hit.expiresAt})
    ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = "RateLimitCounter"."count" + 1
    RETURNING "count"`;
  const count = rows[0]?.count;
  if (typeof count !== "number") {
    throw new Error("Le compteur de limitation de débit n'a renvoyé aucun total.");
  }
  return count;
}

/**
 * Total de la fenêtre en cours, **sans rien compter** (0 si aucune action) : lecture du plafond général des codes
 * WhatsApp par la garde des pages du professionnel (ticket 040-a, CA7 bis).
 */
export async function readRateLimitCounter(
  db: DbClient,
  window: Pick<RateLimitCounterHit, "key" | "windowStart">,
): Promise<number> {
  const row = await db.rateLimitCounter.findUnique({
    where: { key_windowStart: { key: window.key, windowStart: window.windowStart } },
    select: { count: true },
  });
  return row?.count ?? 0;
}

/** Efface les compteurs dont la fenêtre est finie (pour la tâche planifiée de purge). Renvoie leur nombre. */
export async function deleteExpiredRateLimitCounters(db: DbClient, now: Date): Promise<number> {
  const { count } = await db.rateLimitCounter.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}

/** Une clé à usage unique n'a pas de fenêtre : seule sa date de fin compte. */
const SINGLE_USE_WINDOW_START = new Date(0);

/**
 * Réserve une clé à usage unique (déjà une empreinte) jusqu'à `expiresAt` : vrai la première fois, faux ensuite, sans
 * coupure à la limite de deux fenêtres (ticket 059-g). Une seule requête : de deux demandes simultanées, une seule
 * l'obtient. Une clé expirée, pas encore purgée, redevient libre.
 */
export async function claimSingleUseKey(
  db: DbClient,
  claim: { key: string; now: Date; expiresAt: Date },
): Promise<boolean> {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitCounter" ("key", "windowStart", "count", "expiresAt")
    VALUES (${claim.key}, ${SINGLE_USE_WINDOW_START}, 1, ${claim.expiresAt})
    ON CONFLICT ("key", "windowStart") DO UPDATE SET "expiresAt" = EXCLUDED."expiresAt"
    WHERE "RateLimitCounter"."expiresAt" <= ${claim.now}
    RETURNING "count"`;
  return rows.length === 1;
}
