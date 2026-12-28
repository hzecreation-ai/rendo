import type { DbClient } from "@rdv/db";
import { FakeWhatsAppClient } from "@rdv/integrations";
import { describe, expect, it } from "vitest";
import type { DailyPurgeResult } from "./daily-purge";
import { type ScheduledPassTasks, runScheduledPass } from "./scheduled-pass";
import type { SendDueRemindersResult } from "./send-due-reminders";

// Ticket 021-c, décision de l'architecte du 2026-12-16 : une seule tâche planifiée ; les rappels d'abord, puis
// l'effacement des comptes supprimés (ticket 036), puis la purge quotidienne si le passage commence pendant l'heure
// de 03:00 GMT ; un échec n'empêche pas les autres parties.
const NO_REMINDERS: SendDueRemindersResult = {
  sent: 0,
  skipped: 0,
  retryLater: 0,
  failed: 0,
  interrupted: 0,
};
const PURGED: DailyPurgeResult = {
  deletedAccessLinks: 0,
  deletedRateLimitCounters: 0,
  deletedLoginCodes: 0,
  deletedAuthCodeMessages: 0,
  deletedProcessedWebhooks: 0,
};

function pass(iso: string, overrides: (calls: string[]) => Partial<ScheduledPassTasks> = () => ({})) {
  const calls: string[] = [];
  const logs: string[] = [];
  const tasks: ScheduledPassTasks = {
    sendReminders: async () => {
      calls.push("rappels");
      return NO_REMINDERS;
    },
    eraseAccounts: async () => {
      calls.push("effacement");
      return 0;
    },
    purge: async () => {
      calls.push("purge");
      return PURGED;
    },
    sendSubscriptionNotices: async () => {
      calls.push("e-mails");
      return null;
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
    expect(await run).toEqual({
      reminders: NO_REMINDERS,
      erasedAccounts: 0,
      purge: PURGED,
      subscriptionNotices: null,
    });
    expect(calls).toEqual(["rappels", "effacement", "purge", "e-mails"]);
  });

  it.each(["2027-01-12T02:55:00Z", "2027-01-12T04:00:00Z", "2027-01-12T12:00:00Z"])(
    "%s : rappels seulement",
    async (iso) => {
      const { run, calls } = pass(iso);
      expect(await run).toEqual({
        reminders: NO_REMINDERS,
        erasedAccounts: 0,
        purge: null,
        subscriptionNotices: null,
      });
      expect(calls).toEqual(["rappels", "effacement", "e-mails"]);
    },
  );

  it("échec de la purge : journalisé, les rappels sont déjà partis, passage en erreur", async () => {
    const { run, calls, logs } = pass("2027-01-12T03:05:00Z", () => ({
      purge: async () => {
        throw Object.assign(new Error("valeur secrète +212612345678"), { code: "P1001" });
      },
    }));
    await expect(run).rejects.toThrow("Passage incomplet : purge quotidienne.");
    expect(calls).toEqual(["rappels", "effacement", "e-mails"]);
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
    expect(calls).toEqual(["rappels", "effacement", "purge", "e-mails"]);
    expect(logs).toEqual(["Échec de l'envoi des rappels : Error."]);
  });

  it("échec de l'effacement des comptes : journalisé sans donnée, la purge passe quand même", async () => {
    const { run, calls, logs } = pass("2027-01-12T03:15:00Z", (calls) => ({
      eraseAccounts: async () => {
        calls.push("effacement");
        throw Object.assign(new Error("adresse pro@example.com"), { code: "P1001" });
      },
    }));
    await expect(run).rejects.toThrow("Passage incomplet : effacement des comptes supprimés.");
    expect(calls).toEqual(["rappels", "effacement", "purge", "e-mails"]);
    expect(logs).toEqual(["Échec de l'effacement des comptes supprimés : Error (P1001)."]);
  });

  it("échec des e-mails d'abonnement : en dernier, journalisé sans donnée, passage en erreur", async () => {
    const { run, calls, logs } = pass("2027-01-12T09:00:00Z", (calls) => ({
      sendSubscriptionNotices: async () => {
        calls.push("e-mails");
        throw Object.assign(new Error("adresse pro@example.com"), { code: "P1001" });
      },
    }));
    await expect(run).rejects.toThrow("Passage incomplet : e-mails d'abonnement.");
    expect(calls).toEqual(["rappels", "effacement", "e-mails"]);
    expect(logs).toEqual(["Échec des e-mails d'abonnement : Error (P1001)."]);
  });

  it("échec des rappels : les e-mails d'abonnement passent quand même", async () => {
    const { run, calls } = pass("2027-01-12T09:00:00Z", (calls) => ({
      sendReminders: async () => {
        calls.push("rappels");
        throw new Error("base injoignable");
      },
    }));
    await expect(run).rejects.toThrow("Passage incomplet : envoi des rappels.");
    expect(calls).toEqual(["rappels", "effacement", "e-mails"]);
  });
});
