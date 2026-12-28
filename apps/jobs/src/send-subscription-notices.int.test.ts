import { type DbClient, createDbClient, markSubscriptionNotice, reserveSubscriptionNotice } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
  testExtensionData,
  testPaymentData,
} from "@rdv/db/testing";
import {
  type EmailMessage,
  type EmailSendErrorKind,
  type EmailSender,
  EmailSendError,
  FakeEmailSender,
  FakeWhatsAppClient,
} from "@rdv/integrations";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { runScheduledPass } from "./scheduled-pass";
import { sendDueReminders } from "./send-due-reminders";
import { MAX_SUBSCRIPTION_NOTICES_DURATION_MS, sendSubscriptionNotices } from "./send-subscription-notices";

// Ticket 059-h : e-mails d'abonnement liés aux dates, de la base au faux service d'e-mail. Base jetable et migrée,
// horloge simulée. Compte d'exemple : inscrit le 5 janvier 2027, échéance de l'essai le 4 février.
const ENVIRONMENT = {
  SUBSCRIPTION_STARTS_ON: "2026-12-01",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "12300",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "123400",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "45650",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "456700",
  SUBSCRIPTION_INSTRUCTIONS_FR: "[consignes fr]",
  SUBSCRIPTION_INSTRUCTIONS_AR: "[consignes ar]",
  CONTACT_EMAIL: "contact@example.invalid",
  SITE_URL: "https://site.example.invalid/",
};
const at = (isoDate: string, time = "09:00") => new Date(`${isoDate}T${time}:00Z`);
const plusMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

let databaseUrl: string;
let db: DbClient;
let otherConnection: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  otherConnection = createDbClient(databaseUrl);
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  await otherConnection?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

beforeEach(async () => {
  await db.subscriptionEntry.deleteMany();
  await db.user.deleteMany();
  await db.rateLimitCounter.deleteMany();
});

/** Professionnel à l'adresse prouvée, inscrit le 5 janvier 2027 sauf indication contraire. */
async function createPro({
  createdAt = at("2027-01-05"),
  locale = "fr",
  isEmailVerified = true,
}: { createdAt?: Date; locale?: "fr" | "ar"; isEmailVerified?: boolean } = {}) {
  const { id, userId } = await createTestProfessional(db, { displayName: "Nom Secret" });
  await db.professional.update({ where: { id }, data: { createdAt, locale } });
  const { email } = await db.user.update({ where: { id: userId }, data: { emailVerified: isEmailVerified } });
  return { id, userId, email };
}

const readNotices = (professionalId: string) =>
  db.subscriptionNotice.findMany({ where: { professionalId }, orderBy: { lastAttemptAt: "asc" } });

/** Service d'e-mail en panne, avec une cause au choix ; compte les appels. */
class FailingEmailSender implements EmailSender {
  calls = 0;
  constructor(private readonly kind: EmailSendErrorKind = "UNAVAILABLE") {}
  async send(): Promise<void> {
    this.calls += 1;
    throw new EmailSendError(this.kind, "panne simulée");
  }
}

/** Faux service qui exécute `onSend` avant chaque envoi. */
class HookedEmailSender implements EmailSender {
  readonly sentTo: string[] = [];
  constructor(private readonly onSend: (message: EmailMessage) => Promise<void> | void) {}
  async send(message: EmailMessage): Promise<void> {
    await this.onSend(message);
    this.sentTo.push(message.to);
  }
}

function pass(
  now: Date | (() => Date),
  sender: EmailSender,
  options: { maxPerDay?: number; database?: DbClient; environment?: Record<string, string> } = {},
) {
  const logs: string[] = [];
  const { database = db, environment = ENVIRONMENT, maxPerDay } = options;
  const run = sendSubscriptionNotices({
    db: database,
    clock: typeof now === "function" ? now : () => now,
    log: (line) => logs.push(line),
    environment,
    sender,
    ...(maxPerDay === undefined ? {} : { maxPerDay }),
  });
  return { run, logs };
}

const quiet = () => new FakeEmailSender({ log: () => {} });
const INCOMPLETE = "E-mails d'abonnement incomplets.";

describe("e-mails selon la date", () => {
  it("de l'inscription à la suspension, trois passages par jour : quatre e-mails, à 9 h", async () => {
    const pro = await createPro();
    const sender = quiet();
    const sent: string[] = [];
    for (let day = at("2027-01-05", "00:00"); day <= at("2027-02-20"); day = plusMinutes(day, 24 * 60)) {
      for (const minutes of [8 * 60 + 55, 9 * 60, 15 * 60]) {
        const now = plusMinutes(day, minutes);
        const before = sender.sentMessages.length;
        await pass(now, sender).run;
        for (const message of sender.sentMessages.slice(before)) {
          sent.push(`${now.toISOString().slice(0, 16)} ${message.subject}`);
        }
      }
    }
    expect(sent).toEqual([
      "2027-01-28T09:00 Votre essai gratuit prend fin le 4 février 2027",
      "2027-02-03T09:00 Votre essai gratuit prend fin le 4 février 2027",
      "2027-02-05T09:00 Vos clients peuvent réserver jusqu'au 11 février 2027",
      "2027-02-12T09:00 Les nouvelles réservations sont arrêtées",
    ]);
    expect((await readNotices(pro.id)).map(({ kind, eventKey, status }) => [kind, eventKey, status])).toEqual(
      [
        ["REMINDER_7", "2027-02-04", "SENT"],
        ["REMINDER_1", "2027-02-04", "SENT"],
        ["GRACE", "2027-02-04", "SENT"],
        ["SUSPENDED_UNPAID", "2027-02-04", "SENT"],
      ],
    );
  });

  it("langue du professionnel, quatre prix, consignes et contact des réglages", async () => {
    const french = await createPro();
    const arabic = await createPro({ locale: "ar" });
    const sender = quiet();
    await pass(at("2027-01-28"), sender).run;
    const text = sender.lastMessageTo(french.email)?.text;
    for (const part of [
      "123\u00A0DH pour un mois, ou 1\u00A0234\u00A0DH pour un an",
      "456,50\u00A0DH pour un mois, ou 4\u00A0567\u00A0DH pour un an",
      "[consignes fr]",
      "contact@example.invalid",
      "\nAvant de payer, lisez les conditions de l'abonnement\u00A0: https://site.example.invalid/conditions\n",
    ]) {
      expect(text).toContain(part);
    }
    const arabicMessage = sender.lastMessageTo(arabic.email);
    expect(arabicMessage?.locale).toBe("ar");
    expect(arabicMessage?.text).toContain("[consignes ar]");
    expect(arabicMessage?.text).toContain("1\u00A0234\u00A0درهم");
    expect(arabicMessage?.text).toContain(
      "\nقبل الأداء، اطلعوا على شروط الاشتراك: https://site.example.invalid/ar/conditions\n",
    );
  });

  it("abonnement déjà payé : la relance parle d'abonnement, plus d'essai", async () => {
    const pro = await createPro();
    await db.subscriptionEntry.create({
      data: testPaymentData(pro.id, {
        receivedOn: at("2027-01-20", "00:00"),
        recordedAt: at("2027-01-20"),
      }),
    });
    const sender = quiet();
    await pass(at("2027-02-25"), sender).run;
    expect(sender.lastMessageTo(pro.email)?.subject).toBe("Votre abonnement prend fin le 4 mars 2027");
    await pass(at("2027-03-05"), sender).run;
    expect(sender.lastMessageTo(pro.email)?.text).toContain(
      "Votre abonnement à Rendo a pris fin le 4 mars 2027.",
    );
  });

  it("jour de l'ouverture : « abonnement ouvert » aux anciens comptes seulement, une fois", async () => {
    const environment = { ...ENVIRONMENT, SUBSCRIPTION_STARTS_ON: "2027-03-01" };
    const older = await createPro();
    await createPro({ createdAt: at("2027-03-01", "00:00") });
    const sender = quiet();
    for (const day of ["2027-02-28", "2027-03-01", "2027-03-02"]) {
      await pass(at(day), sender, { environment }).run;
    }
    expect(sender.sentMessages.map(({ to, subject }) => [to, subject])).toEqual([
      [older.email, "Rendo\u00A0: votre essai gratuit jusqu'au 31 mars 2027"],
    ]);
  });

  it("rien, et aucune lecture de la base, avant 9 h ou tant que l'abonnement n'est pas ouvert", async () => {
    const noDatabase = {} as DbClient;
    const sender = quiet();
    expect(await pass(at("2027-01-28", "08:59"), sender, { database: noDatabase }).run).toBeNull();
    const closed = pass(at("2027-01-28"), sender, { database: noDatabase, environment: {} });
    expect(await closed.run).toBeNull();
    expect(closed.logs).toEqual([]);
  });

  it("rien pour un compte suspendu à la main ou en suppression ; réactivé, l'e-mail du jour", async () => {
    const suspended = await createPro();
    const deleting = await createPro();
    await db.subscriptionSuspension.create({
      data: { professionalId: suspended.id, reason: "Motif secret" },
    });
    await db.professional.update({
      where: { id: deleting.id },
      data: { deletionRequestedAt: at("2027-01-27") },
    });
    const sender = quiet();
    await pass(at("2027-01-28"), sender).run;
    expect(sender.sentMessages).toEqual([]);
    await db.subscriptionSuspension.updateMany({ data: { liftedAt: at("2027-02-08", "08:00") } });
    await pass(at("2027-02-08"), sender).run;
    expect(sender.sentMessages.map(({ to }) => to)).toEqual([suspended.email]);
    expect(await readNotices(suspended.id)).toMatchObject([{ kind: "GRACE" }]);
  });

  it("tâche arrêtée 10 jours : un seul e-mail à la reprise", async () => {
    const pro = await createPro();
    const sender = quiet();
    await pass(at("2027-02-07"), sender).run;
    await pass(at("2027-02-07", "09:05"), sender).run;
    expect(await readNotices(pro.id)).toMatchObject([{ kind: "GRACE", status: "SENT" }]);
    expect(sender.sentMessages).toHaveLength(1);
  });

  it("prolongation après une relance : nouvelle relance avant la nouvelle échéance", async () => {
    const pro = await createPro();
    const sender = quiet();
    await pass(at("2027-01-28"), sender).run;
    await db.subscriptionEntry.create({ data: testExtensionData(pro.id, { recordedAt: at("2027-01-30") }) });
    for (const day of ["2027-02-03", "2027-02-06", "2027-02-07"]) await pass(at(day), sender).run;
    expect((await readNotices(pro.id)).map(({ kind, eventKey }) => [kind, eventKey])).toEqual([
      ["REMINDER_7", "2027-02-04"],
      ["REMINDER_7", "2027-02-14"],
    ]);
  });

  it("neuf comptes suivis chaque jour pendant deux mois : exactement les jours du besoin", async () => {
    // Ouverture le 1er janvier 2027 : l'essai d'un ancien compte finit le 31 janvier. Jours attendus écrits à la main.
    const environment = { ...ENVIRONMENT, SUBSCRIPTION_STARTS_ON: "2027-01-01" };
    const old = { createdAt: at("2026-11-10") };
    const pay =
      (receivedOn: string, months: 1 | 12 = 1) =>
      (professionalId: string, now: Date) =>
        db.subscriptionEntry.create({
          data: testPaymentData(professionalId, {
            months,
            receivedOn: at(receivedOn, "00:00"),
            recordedAt: now,
          }),
        });
    type Action = (professionalId: string, now: Date) => Promise<unknown>;
    const cases: {
      name: string;
      account: { createdAt: Date };
      actions: Record<string, Action>;
      expected: string[];
    }[] = [
      {
        name: "ancien compte, jamais payé",
        account: old,
        actions: {},
        expected: [
          "01-01 09:00 OPENED",
          "01-24 09:00 REMINDER_7",
          "01-30 09:00 REMINDER_1",
          "02-01 09:00 GRACE",
          "02-08 09:00 SUSPENDED_UNPAID",
        ],
      },
      {
        name: "nouveau compte, jamais payé",
        account: { createdAt: at("2027-01-05", "23:59") },
        actions: {},
        expected: [
          "01-28 09:00 REMINDER_7",
          "02-03 09:00 REMINDER_1",
          "02-05 09:00 GRACE",
          "02-12 09:00 SUSPENDED_UNPAID",
        ],
      },
      {
        name: "payé pendant l'essai, échéance le dernier jour de février",
        account: old,
        actions: { "2027-01-20T14:00": pay("2027-01-20") },
        expected: [
          "01-01 09:00 OPENED",
          "02-21 09:00 REMINDER_7",
          "02-27 09:00 REMINDER_1",
          "03-01 09:00 GRACE",
        ],
      },
      {
        name: "paiement noté le matin de la relance",
        account: old,
        actions: { "2027-01-30T08:58": pay("2027-01-29") },
        expected: [
          "01-01 09:00 OPENED",
          "01-24 09:00 REMINDER_7",
          "02-21 09:00 REMINDER_7",
          "02-27 09:00 REMINDER_1",
          "03-01 09:00 GRACE",
        ],
      },
      {
        name: "payé après la suspension : la période repart de ce jour",
        account: old,
        actions: { "2027-02-10T14:00": pay("2027-02-10") },
        expected: [
          "01-01 09:00 OPENED",
          "01-24 09:00 REMINDER_7",
          "01-30 09:00 REMINDER_1",
          "02-01 09:00 GRACE",
          "02-08 09:00 SUSPENDED_UNPAID",
          "03-03 09:00 REMINDER_7",
        ],
      },
      {
        name: "payé pour un an",
        account: old,
        actions: { "2027-01-10T10:00": pay("2027-01-10", 12) },
        expected: ["01-01 09:00 OPENED"],
      },
      {
        name: "prolongé de cinq jours après la relance",
        account: old,
        actions: {
          "2027-01-26T10:00": (professionalId, now) =>
            db.subscriptionEntry.create({
              data: testExtensionData(professionalId, { days: 5, recordedAt: now }),
            }),
        },
        expected: [
          "01-01 09:00 OPENED",
          "01-24 09:00 REMINDER_7",
          "01-29 09:00 REMINDER_7",
          "02-04 09:00 REMINDER_1",
          "02-06 09:00 GRACE",
          "02-13 09:00 SUSPENDED_UNPAID",
        ],
      },
      {
        name: "suspendu à la main, puis réactivé pendant la grâce",
        account: old,
        actions: {
          "2027-01-20T10:00": (professionalId, now) =>
            db.subscriptionSuspension.create({ data: { professionalId, suspendedAt: now, reason: "Motif" } }),
          "2027-02-03T14:00": (professionalId, now) =>
            db.subscriptionSuspension.updateMany({ where: { professionalId }, data: { liftedAt: now } }),
        },
        expected: ["01-01 09:00 OPENED", "02-03 15:00 GRACE", "02-08 09:00 SUSPENDED_UNPAID"],
      },
      {
        name: "suppression demandée",
        account: old,
        actions: {
          "2027-01-25T10:00": (id, now) =>
            db.professional.update({ where: { id }, data: { deletionRequestedAt: now } }),
        },
        expected: ["01-01 09:00 OPENED", "01-24 09:00 REMINDER_7"],
      },
    ];
    const accounts: { id: string; pending: [Date, Action][] }[] = [];
    for (const { account, actions } of cases) {
      const pending = Object.entries(actions).map(([time, act]): [Date, Action] => [
        new Date(`${time}:00Z`),
        act,
      ]);
      accounts.push({ id: (await createPro(account)).id, pending });
    }

    const sender = quiet();
    for (let day = at("2027-01-01", "00:00"); day <= at("2027-03-05"); day = plusMinutes(day, 24 * 60)) {
      for (const minutes of [0, 8 * 60 + 55, 9 * 60, 9 * 60 + 5, 15 * 60, 23 * 60 + 55]) {
        const now = plusMinutes(day, minutes);
        for (const { id, pending } of accounts) {
          while (pending[0] && pending[0][0] <= now) {
            const [actedAt, act] = pending.shift()!;
            await act(id, actedAt);
          }
        }
        await pass(now, sender, { environment }).run;
      }
    }

    const followed: Record<string, string[]> = {};
    for (const [index, { name }] of cases.entries()) {
      const notices = await readNotices(accounts[index]!.id);
      followed[name] = notices.map(
        ({ kind, lastAttemptAt }) => `${lastAttemptAt!.toISOString().slice(5, 16).replace("T", " ")} ${kind}`,
      );
    }
    expect(followed).toEqual(Object.fromEntries(cases.map(({ name, expected }) => [name, expected])));
    expect(sender.sentMessages).toHaveLength(cases.flatMap(({ expected }) => expected).length);
  }, 60_000);
});

describe("une seule fois, état relu", () => {
  it("deux passages en même temps : un seul e-mail par professionnel", async () => {
    for (let index = 0; index < 5; index += 1) await createPro();
    const sender = quiet();
    const now = at("2027-01-28");
    await Promise.all([pass(now, sender).run, pass(now, sender, { database: otherConnection }).run]);
    expect(sender.sentMessages).toHaveLength(5);
    expect(new Set(sender.sentMessages.map(({ to }) => to)).size).toBe(5);
  });

  it("paiement, suspension ou suppression entre la liste et l'envoi : l'e-mail est annulé", async () => {
    const pros = [await createPro(), await createPro(), await createPro(), await createPro()];
    const sender = new HookedEmailSender(async (message) => {
      const [paid, suspended, deleted] = pros.filter(({ email }) => email !== message.to);
      await db.subscriptionEntry.create({
        data: testPaymentData(paid!.id, {
          receivedOn: at("2027-01-28", "00:00"),
          recordedAt: at("2027-01-28"),
        }),
      });
      await db.subscriptionSuspension.create({ data: { professionalId: suspended!.id, reason: "Motif" } });
      await db.user.delete({ where: { id: deleted!.userId } });
    });
    const { run } = pass(at("2027-01-28"), sender);
    expect(await run).toEqual({ sent: 1, failed: 0, withoutProvenAddress: 0, noLongerDue: 3, postponed: 0 });
    expect(await db.subscriptionNotice.count()).toBe(1);
  });

  it("chaque réservation porte l'heure de son envoi, pas celle du début du passage", async () => {
    await createPro();
    await createPro();
    let now = at("2027-01-28");
    const sender = new HookedEmailSender(() => {
      now = plusMinutes(now, 1);
    });
    await pass(() => now, sender).run;
    const rows = await db.subscriptionNotice.findMany({ orderBy: { lastAttemptAt: "asc" } });
    expect(rows.map(({ lastAttemptAt }) => lastAttemptAt)).toEqual([
      at("2027-01-28", "09:00"),
      at("2027-01-28", "09:01"),
    ]);
  });

  it("envoi interrompu : repris deux heures après avec la même clé, sans second e-mail", async () => {
    const pro = await createPro();
    const sender = quiet();
    await pass(at("2027-01-28"), sender).run;
    await db.subscriptionNotice.updateMany({ data: { status: "PLANNED", sentAt: null } });
    await pass(at("2027-01-28", "10:55"), sender).run;
    expect(await readNotices(pro.id)).toMatchObject([{ status: "PLANNED", attempts: 1 }]);
    await pass(at("2027-01-28", "11:00"), sender).run;
    expect(await readNotices(pro.id)).toMatchObject([{ status: "SENT", attempts: 2 }]);
    expect(sender.sentMessages).toHaveLength(1);
  });
});

describe("pannes et limites", () => {
  it("panne d'une heure, un passage toutes les 5 minutes : un seul essai perdu par compte, tous reçoivent", async () => {
    const pros = [await createPro(), await createPro(), await createPro()];
    const down = new FailingEmailSender();
    const up = quiet();
    for (let minutes = 0; minutes <= 180; minutes += 5) {
      const { run } = pass(plusMinutes(at("2027-01-28"), minutes), minutes < 60 ? down : up);
      await run.catch((error: Error) => expect(error.message).toBe(INCOMPLETE));
      // Un seul appel par passage en panne : le premier échec arrête tout, les autres comptes gardent leurs essais.
      expect(down.calls).toBe(Math.min(minutes / 5 + 1, 3));
    }
    expect(up.sentMessages).toHaveLength(3);
    for (const { id } of pros) {
      expect(await readNotices(id)).toMatchObject([{ status: "SENT", attempts: 2 }]);
    }
  });

  it("panne de toute la journée : deux essais, puis le troisième le lendemain à 9 h", async () => {
    const pro = await createPro();
    const down = new FailingEmailSender();
    for (let minutes = 0; minutes < 15 * 60; minutes += 5) {
      await pass(plusMinutes(at("2027-02-03"), minutes), down).run.catch(() => {});
    }
    expect(down.calls).toBe(2);
    await pass(at("2027-02-04", "08:55"), quiet()).run;
    expect(await readNotices(pro.id)).toMatchObject([{ status: "FAILED", attempts: 2 }]);
    await pass(at("2027-02-04"), quiet()).run;
    expect(await readNotices(pro.id)).toMatchObject([{ kind: "REMINDER_1", status: "SENT", attempts: 3 }]);
  });

  it("quota du jour épuisé : plus aucun essai entamé ce jour-là, le reste part le lendemain", async () => {
    for (let index = 0; index < 3; index += 1) await createPro();
    const exhausted = new FailingEmailSender("QUOTA");
    await expect(pass(at("2027-01-28"), exhausted).run).rejects.toThrow(INCOMPLETE);
    for (const time of ["09:05", "11:00", "23:55"]) {
      const { run, logs } = pass(at("2027-01-28", time), exhausted);
      await run;
      expect(logs).toContain(
        "E-mails d'abonnement : arrêt, quota du service d'e-mail épuisé, reprise demain.",
      );
    }
    expect(exhausted.calls).toBe(1);
    expect(await db.subscriptionNotice.count()).toBe(1);
    const sender = quiet();
    await pass(at("2027-01-29"), sender).run;
    expect(sender.sentMessages).toHaveLength(3);
  });

  it("adresse refusée : les autres e-mails partent, le passage finit en erreur", async () => {
    const refused = await createPro();
    await createPro();
    await createPro();
    const sender = new HookedEmailSender(({ to }) => {
      if (to === refused.email) throw new EmailSendError("REJECTED", "refus simulé");
    });
    const { run, logs } = pass(at("2027-01-28"), sender);
    await expect(run).rejects.toThrow(INCOMPLETE);
    expect(sender.sentTo).toHaveLength(2);
    expect(logs.at(-1)).toBe(
      "E-mails d'abonnement : 2 envoyé(s), 1 en échec, 0 sans adresse prouvée, 0 plus à envoyer, 0 reporté(s).",
    );
  });

  it("tout est refusé (clé retirée, par exemple) : arrêt au troisième échec d'affilée", async () => {
    for (let index = 0; index < 5; index += 1) await createPro();
    const sender = new FailingEmailSender("REJECTED");
    await expect(pass(at("2027-01-28"), sender).run).rejects.toThrow(INCOMPLETE);
    expect(sender.calls).toBe(3);
    expect(await db.subscriptionNotice.count()).toBe(3);
  });

  it("plafond du jour : le plus pressé d'abord, le reste le lendemain", async () => {
    const early = await createPro({ createdAt: at("2027-01-06") });
    const urgent = await createPro({ createdAt: at("2026-12-31") });
    const grace = await createPro({ createdAt: at("2026-12-25") });
    const sender = quiet();
    const first = pass(at("2027-01-29"), sender, { maxPerDay: 2 });
    expect(await first.run).toMatchObject({ sent: 2, postponed: 1 });
    expect(sender.sentMessages.map(({ to }) => to)).toEqual([urgent.email, grace.email]);
    expect(await pass(at("2027-01-29", "15:00"), sender, { maxPerDay: 2 }).run).toMatchObject({ sent: 0 });
    await pass(at("2027-01-30"), sender, { maxPerDay: 2 }).run;
    expect(sender.sentMessages.map(({ to }) => to)).toEqual([urgent.email, grace.email, early.email]);
  });

  it("le plafond compte aussi les e-mails partis du site, jamais les échecs", async () => {
    const pro = await createPro();
    const now = at("2027-01-28");
    const reserve = async (eventKey: string, status: "SENT" | "FAILED") => {
      const claim = await reserveSubscriptionNotice(
        db,
        { professionalId: pro.id, kind: "PAYMENT_RECEIVED", eventKey },
        now,
      );
      if (claim.isReserved) await markSubscriptionNotice(db, claim, status, now);
    };
    await reserve("a", "FAILED");
    await reserve("b", "SENT");
    expect(await pass(now, quiet(), { maxPerDay: 1 }).run).toMatchObject({ sent: 0, postponed: 1 });
    expect(await pass(now, quiet(), { maxPerDay: 2 }).run).toMatchObject({ sent: 1, postponed: 0 });
  });

  it("adresse pas prouvée : rien de réservé ; prouvée ensuite, l'e-mail part", async () => {
    const pro = await createPro({ isEmailVerified: false });
    const sender = quiet();
    expect(await pass(at("2027-01-28"), sender).run).toMatchObject({ sent: 0, withoutProvenAddress: 1 });
    expect(await readNotices(pro.id)).toEqual([]);
    await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
    expect(await pass(at("2027-01-28", "09:05"), sender).run).toMatchObject({ sent: 1 });
  });

  it("service lent : plus aucun envoi ne commence après deux minutes, le passage suivant reprend", async () => {
    for (let index = 0; index < 6; index += 1) await createPro();
    let now = at("2027-01-28");
    const sender = new HookedEmailSender(() => {
      now = new Date(now.getTime() + MAX_SUBSCRIPTION_NOTICES_DURATION_MS / 4);
    });
    expect(await pass(() => now, sender).run).toMatchObject({ sent: 4, postponed: 2 });
    expect(await pass(() => now, sender).run).toMatchObject({ sent: 2, postponed: 0 });
  });

  it("minuit passe pendant le passage : rien ne part avant 9 h", async () => {
    await createPro();
    await createPro();
    let now = at("2027-01-28", "23:59");
    const sender = new HookedEmailSender(() => {
      now = plusMinutes(now, 1);
    });
    expect(await pass(() => now, sender).run).toMatchObject({ sent: 1, postponed: 1 });
  });
});

describe("réglages et journal", () => {
  it.each([
    ["faux service", { SEARCH_INDEXING: "1" }, "EMAIL_MODE"],
    ["mode inconnu", { EMAIL_MODE: "VALEUR-secrète" }, "EMAIL_MODE"],
    [
      "clé absente",
      { SEARCH_INDEXING: "1", EMAIL_MODE: "real", EMAIL_FROM: "VALEUR-secrète" },
      "RESEND_API_KEY",
    ],
    ["contact illisible", { CONTACT_EMAIL: "VALEUR-secrète" }, "CONTACT_EMAIL"],
    ["adresse du site absente", { SITE_URL: "" }, "SITE_URL"],
    ["adresse du site illisible", { SITE_URL: "VALEUR-secrète" }, "SITE_URL"],
    ["adresse du site d'un autre protocole", { SITE_URL: "ftp://VALEUR-secrète.invalid" }, "SITE_URL"],
  ])("%s : échec visible, réglage nommé sans sa valeur, rien de noté", async (_, extra, setting) => {
    await createPro();
    const logs: string[] = [];
    const run = sendSubscriptionNotices({
      db,
      clock: () => at("2027-01-28"),
      log: (line) => logs.push(line),
      environment: { ...ENVIRONMENT, ...extra },
    });
    await expect(run).rejects.toThrow(setting);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain(setting);
    expect(logs[0]).not.toContain("VALEUR");
    expect(await db.subscriptionNotice.count()).toBe(0);
  });

  it("ni nom, ni adresse entière, ni prix, ni consigne, ni identifiant au journal", async () => {
    // Plus pressé, donc envoyé avant la panne qui arrête le passage.
    const sentPro = await createPro({ createdAt: at("2026-12-30") });
    const failedPro = await createPro();
    const logs: string[] = [];
    const fake = new FakeEmailSender({ log: (line) => logs.push(line) });
    const sender = new HookedEmailSender(async (message) => {
      if (message.to === failedPro.email) throw new Error(`refus pour ${message.to}`);
      await fake.send(message);
    });
    const { run, logs: passLogs } = pass(at("2027-01-28"), sender);
    await expect(run).rejects.toThrow(INCOMPLETE);
    const journal = [...logs, ...passLogs].join("\n");
    expect(fake.sentMessages).toHaveLength(1);
    for (const secret of [
      "Nom Secret",
      sentPro.email,
      failedPro.email,
      sentPro.id,
      failedPro.id,
      "DH",
      "[consignes",
      "contact@",
    ]) {
      expect(journal).not.toContain(secret);
    }
  });

  it("e-mails en panne : les rappels WhatsApp du passage ne changent pas", async () => {
    await createPro();
    const logs: string[] = [];
    const order: string[] = [];
    const run = runScheduledPass(
      {
        db,
        whatsApp: new FakeWhatsAppClient({ log: () => {} }),
        clock: () => at("2027-01-28"),
        log: (line) => logs.push(line),
      },
      {
        sendReminders: async () => {
          order.push("rappels");
          return { sent: 1, skipped: 0, retryLater: 0, failed: 0, interrupted: 0 };
        },
        eraseAccounts: async () => 0,
        purge: () => Promise.reject(new Error("hors de l'heure")),
        sendSubscriptionNotices: (deps) => {
          order.push("e-mails");
          return sendSubscriptionNotices({
            ...deps,
            environment: ENVIRONMENT,
            sender: new FailingEmailSender(),
          });
        },
      },
    );
    await expect(run).rejects.toThrow("Passage incomplet : e-mails d'abonnement.");
    expect(order).toEqual(["rappels", "e-mails"]);
    expect(logs.at(-1)).toBe("Échec des e-mails d'abonnement : Error.");
  });

  it("un vrai rappel dû part à chaque passage, que le service d'e-mail soit en panne ou lève n'importe quoi", async () => {
    const pro = await createPro();
    await createPro();
    const client = await db.client.create({
      data: { professionalId: pro.id, displayName: "Client", phoneE164: "+212612345678" },
    });
    let now = at("2027-01-28");
    const whatsApp = new FakeWhatsAppClient({ log: () => {} });
    const brokenSenders: EmailSender[] = [
      new FailingEmailSender(),
      new HookedEmailSender(() => {
        throw new TypeError("défaut inattendu");
      }),
    ];
    for (const [index, sender] of brokenSenders.entries()) {
      const startsAt = plusMinutes(now, 60);
      const appointment = await db.appointment.create({
        data: { ...testAppointmentData(pro.id, client.id, startsAt), mode: "IN_PERSON" },
      });
      await db.reminder.create({
        data: {
          appointmentId: appointment.id,
          kind: "HOUR_BEFORE",
          dueAt: now,
          locale: "fr",
          templateName: "rappel_sur_place",
        },
      });
      const run = runScheduledPass(
        { db, whatsApp, clock: () => now, log: () => {} },
        {
          sendReminders: sendDueReminders,
          eraseAccounts: async () => 0,
          purge: () => Promise.reject(new Error("hors de l'heure")),
          sendSubscriptionNotices: (deps) =>
            sendSubscriptionNotices({ ...deps, environment: ENVIRONMENT, sender }),
        },
      );
      await expect(run).rejects.toThrow("Passage incomplet : e-mails d'abonnement.");
      expect(whatsApp.sentMessages).toHaveLength(index + 1);
      expect(await db.reminder.findFirst({ where: { appointmentId: appointment.id } })).toMatchObject({
        status: "SENT",
      });
      now = plusMinutes(now, 120);
    }
  });
});
