import type { DbClient } from "@rdv/db";
import { describe, expect, it } from "vitest";
import { runDailyPurge } from "./daily-purge";

// Ticket 021-b, CA4 et CA5 : la purge efface les liens expirés à l'heure donnée et ne journalise que leur nombre.
// Ticket 021-c : elle efface aussi les compteurs de limitation de débit dont la fenêtre est finie.
// Ticket 037 : et les codes de connexion expirés (« empreinte effacée dans les 24 heures »).
// Ticket 027-f : et l'état d'envoi des codes WhatsApp, gardé 24 heures.
// BUG-031 : et les événements de webhook reçus il y a 14 jours ou plus.
describe("purge quotidienne", () => {
  it("efface les liens, les compteurs et les codes expirés, et journalise seulement leur nombre", async () => {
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
      verification: {
        deleteMany: async (args: unknown) => {
          calls.push({ verification: args });
          return { count: 2 };
        },
      },
      authCodeMessage: {
        deleteMany: async (args: unknown) => {
          calls.push({ authCodeMessage: args });
          return { count: 4 };
        },
      },
      processedWebhook: {
        deleteMany: async (args: unknown) => {
          calls.push({ processedWebhook: args });
          return { count: 6 };
        },
      },
    } as unknown as DbClient;
    const now = new Date("2027-01-12T03:00:00Z");
    const logs: string[] = [];

    const result = await runDailyPurge({ db, now, log: (message) => logs.push(message) });

    expect(result).toEqual({
      deletedAccessLinks: 3,
      deletedRateLimitCounters: 5,
      deletedLoginCodes: 2,
      deletedAuthCodeMessages: 4,
      deletedProcessedWebhooks: 6,
    });
    expect(calls).toEqual([
      { accessLink: { where: { expiresAt: { lte: now } } } },
      { rateLimitCounter: { where: { expiresAt: { lte: now } } } },
      { verification: { where: { expiresAt: { lte: now } } } },
      { authCodeMessage: { where: { expiresAt: { lte: now } } } },
      { processedWebhook: { where: { receivedAt: { lte: new Date("2026-12-29T03:00:00Z") } } } },
    ]);
    expect(logs).toEqual([
      "Purge quotidienne : 3 lien(s) personnel(s) expiré(s) effacé(s).",
      "Purge quotidienne : 5 compteur(s) de limitation de débit effacé(s).",
      "Purge quotidienne : 2 code(s) de connexion expiré(s) effacé(s).",
      "Purge quotidienne : 4 état(s) d'envoi de code WhatsApp effacé(s).",
      "Purge quotidienne : 6 événement(s) de webhook effacé(s).",
    ]);
  });

  it("rien à purger : zéro partout", async () => {
    const db = {
      accessLink: { deleteMany: async () => ({ count: 0 }) },
      rateLimitCounter: { deleteMany: async () => ({ count: 0 }) },
      verification: { deleteMany: async () => ({ count: 0 }) },
      authCodeMessage: { deleteMany: async () => ({ count: 0 }) },
      processedWebhook: { deleteMany: async () => ({ count: 0 }) },
    } as unknown as DbClient;
    const logs: string[] = [];
    expect(await runDailyPurge({ db, now: new Date(), log: (m) => logs.push(m) })).toEqual({
      deletedAccessLinks: 0,
      deletedRateLimitCounters: 0,
      deletedLoginCodes: 0,
      deletedAuthCodeMessages: 0,
      deletedProcessedWebhooks: 0,
    });
    expect(logs).toHaveLength(5);
  });
});
