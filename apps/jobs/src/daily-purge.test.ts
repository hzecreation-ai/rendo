import type { DbClient } from "@rdv/db";
import { describe, expect, it } from "vitest";
import { runDailyPurge } from "./daily-purge";

// Ticket 021-b, CA4 et CA5 : la purge efface les liens expirés à l'heure donnée et ne journalise que leur nombre.
// Ticket 021-c : elle efface aussi les compteurs de limitation de débit dont la fenêtre est finie.
describe("purge quotidienne", () => {
  it("efface les liens et les compteurs expirés, et journalise seulement leur nombre", async () => {
    const calls: unknown[] = [];
    const db = {
      accessLink: {
        deleteMany: async (args: unknown) => {
          calls.push({ accessLink: args });
          return { count: 3 };
        },
      },
      rateLimitCounter: {
        deleteMany: async (args: unknown) => {
          calls.push({ rateLimitCounter: args });
          return { count: 5 };
        },
      },
    } as unknown as DbClient;
    const now = new Date("2027-01-12T03:00:00Z");
    const logs: string[] = [];

    const result = await runDailyPurge({ db, now, log: (message) => logs.push(message) });

    expect(result).toEqual({ deletedAccessLinks: 3, deletedRateLimitCounters: 5 });
    expect(calls).toEqual([
      { accessLink: { where: { expiresAt: { lte: now } } } },
      { rateLimitCounter: { where: { expiresAt: { lte: now } } } },
    ]);
    expect(logs).toEqual([
      "Purge quotidienne : 3 lien(s) personnel(s) expiré(s) effacé(s).",
      "Purge quotidienne : 5 compteur(s) de limitation de débit effacé(s).",
    ]);
  });

  it("rien à purger : zéro partout", async () => {
    const db = {
      accessLink: { deleteMany: async () => ({ count: 0 }) },
      rateLimitCounter: { deleteMany: async () => ({ count: 0 }) },
    } as unknown as DbClient;
    const logs: string[] = [];
    expect(await runDailyPurge({ db, now: new Date(), log: (m) => logs.push(m) })).toEqual({
      deletedAccessLinks: 0,
      deletedRateLimitCounters: 0,
    });
    expect(logs).toHaveLength(2);
  });
});
