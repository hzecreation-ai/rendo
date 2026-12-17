import type { DbClient } from "@rdv/db";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { describe, expect, it } from "vitest";
import type { DailyPurgeResult } from "./daily-purge";
import { type ScheduledPassTasks, runScheduledPass } from "./scheduled-pass";
import type { SendDueRemindersResult } from "./send-due-reminders";

// Ticket 021-c, décision de l'architecte du 2026-12-16 : une seule tâche planifiée ; les rappels d'abord, puis la
// purge quotidienne si le passage commence pendant l'heure de 03:00 GMT ; un échec n'empêche pas l'autre partie.
const NO_REMINDERS: SendDueRemindersResult = {
  sent: 0,
  skipped: 0,
  retryLater: 0,
  failed: 0,
  interrupted: 0,
};
const PURGED: DailyPurgeResult = { deletedAccessLinks: 0, deletedRateLimitCounters: 0 };

function pass(iso: string, overrides: (calls: string[]) => Partial<ScheduledPassTasks> = () => ({})) {
  const calls: string[] = [];
  const logs: string[] = [];
  const tasks: ScheduledPassTasks = {
    sendReminders: async () => {
      calls.push("rappels");
      return NO_REMINDERS;
    },
    purge: async () => {
      calls.push("purge");
      return PURGED;
    },
    ...overrides(calls),
  };
  const run = runScheduledPass(
    {
      db: {} as DbClient,
      whatsApp: new FakeWhatsAppClient({ log: () => {} }),
      clock: () => new Date(iso),
      log: (line) => logs.push(line),
    },
    tasks,
  );
  return { run, calls, logs };
}

describe("passage de la tâche planifiée", () => {
  it.each(["2027-01-12T03:00:00Z", "2027-01-12T03:55:00Z"])("%s : rappels, puis purge", async (iso) => {
    const { run, calls } = pass(iso);
    expect(await run).toEqual({ reminders: NO_REMINDERS, purge: PURGED });
    expect(calls).toEqual(["rappels", "purge"]);
  });

  it.each(["2027-01-12T02:55:00Z", "2027-01-12T04:00:00Z", "2027-01-12T12:00:00Z"])(
    "%s : rappels seulement",
    async (iso) => {
      const { run, calls } = pass(iso);
      expect(await run).toEqual({ reminders: NO_REMINDERS, purge: null });
      expect(calls).toEqual(["rappels"]);
    },
  );

  it("échec de la purge : journalisé, les rappels sont déjà partis, passage en erreur", async () => {
    const { run, calls, logs } = pass("2027-01-12T03:05:00Z", () => ({
      purge: async () => {
        throw Object.assign(new Error("valeur secrète +212612345678"), { code: "P1001" });
      },
    }));
    await expect(run).rejects.toThrow("Passage incomplet : purge quotidienne.");
    expect(calls).toEqual(["rappels"]);
    expect(logs).toEqual(["Échec de la purge quotidienne : Error (P1001)."]);
  });

  it("échec de l'envoi des rappels : la purge passe quand même, passage en erreur", async () => {
    const { run, calls, logs } = pass("2027-01-12T03:10:00Z", (calls) => ({
      sendReminders: async () => {
        calls.push("rappels");
        throw new Error("base injoignable");
      },
    }));
    await expect(run).rejects.toThrow("Passage incomplet : envoi des rappels.");
    expect(calls).toEqual(["rappels", "purge"]);
    expect(logs).toEqual(["Échec de l'envoi des rappels : Error."]);
  });
});
