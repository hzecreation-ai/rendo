import type { DbClient } from "@rdv/db";
import { describe, expect, it } from "vitest";
import { runDailyPurge } from "./daily-purge";

// Ticket 021-b, CA4 et CA5 : la purge efface les liens expirés à l'heure donnée et ne journalise que leur nombre.
describe("purge quotidienne", () => {
  it("efface les liens dont l'expiration est passée et journalise seulement leur nombre", async () => {
    const calls: unknown[] = [];
    const db = {
      accessLink: {
        deleteMany: async (args: unknown) => {
          calls.push(args);
          return { count: 3 };
        },
      },
    } as unknown as DbClient;
    const now = new Date("2027-01-12T03:00:00Z");
    const logs: string[] = [];

    const result = await runDailyPurge({ db, now, log: (message) => logs.push(message) });

    expect(result).toEqual({ deletedAccessLinks: 3 });
    expect(calls).toEqual([{ where: { expiresAt: { lte: now } } }]);
    expect(logs).toEqual(["Purge quotidienne : 3 lien(s) personnel(s) expiré(s) effacé(s)."]);
  });

  it("rien à purger : zéro, une seule ligne de journal", async () => {
    const db = { accessLink: { deleteMany: async () => ({ count: 0 }) } } as unknown as DbClient;
    const logs: string[] = [];
    expect(await runDailyPurge({ db, now: new Date(), log: (m) => logs.push(m) })).toEqual({
      deletedAccessLinks: 0,
    });
    expect(logs).toHaveLength(1);
  });
});
