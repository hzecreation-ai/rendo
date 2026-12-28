import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { type DbClient, createDbClient } from "./client";
import {
  INTERRUPTED_NOTICE_AFTER_MIN,
  INTERRUPTED_NOTICE_RETRY_WITHIN_MIN,
  type SubscriptionNoticeKey,
  countSubscriptionNoticesSince,
  findSubscriptionNoticeRecipientForJob,
  hasSentPaymentInstructions,
  listSubscriptionFactsForJob,
  listSubscriptionNoticesForJob,
  markSubscriptionNotice,
  reserveSubscriptionNotice,
} from "./subscription-notices";
import { createTestProfessional, suspendTestProfessional, testPaymentData } from "./testing";

// Ticket 059-d, CA5 : réservation d'un e-mail d'abonnement, une seule fois, dans une vraie base (jetable, migrée).
const db = createDbClient(inject("migratedDatabaseUrl"));
const otherConnection = createDbClient(inject("migratedDatabaseUrl"));

const NOW = new Date("2027-01-28T09:00:00Z");
const after = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

let professionalId: string;
/** Un e-mail à part pour chaque test. */
const newKey = (): SubscriptionNoticeKey => ({ professionalId, kind: "REMINDER_7", eventKey: randomUUID() });
const read = (noticeId: string) => db.subscriptionNotice.findUniqueOrThrow({ where: { id: noticeId } });

async function reserve(key: SubscriptionNoticeKey, at = NOW, maxAttempts?: 1 | 2 | 3) {
  const reservation = await reserveSubscriptionNotice(db, key, at, maxAttempts ? { maxAttempts } : {});
  if (!reservation.isReserved) throw new Error(`Réservation refusée : ${reservation.reason}`);
  return reservation;
}

beforeAll(async () => {
  professionalId = (await createTestProfessional(db)).id;
});

afterAll(async () => {
  await db.$disconnect();
  await otherConnection.$disconnect();
});

describe("réservation", () => {
  it("première fois : essai compté et daté avant l'envoi", async () => {
    const { noticeId, attempt } = await reserve(newKey());
    expect(attempt).toBe(1);
    expect(await read(noticeId)).toMatchObject({
      status: "PLANNED",
      attempts: 1,
      lastAttemptAt: NOW,
      sentAt: null,
    });
  });

  it("dix appels simultanés, e-mail nouveau puis en échec : un seul obtient l'envoi à chaque fois", async () => {
    const key = newKey();
    const race = (at: Date) =>
      Promise.all(
        Array.from({ length: 10 }, (_, index) =>
          reserveSubscriptionNotice(index % 2 === 0 ? db : otherConnection, key, at),
        ),
      );
    for (const attempt of [1, 2, 3]) {
      const results = await race(after(attempt));
      const reserved = results.filter((result) => result.isReserved);
      expect(reserved).toEqual([{ isReserved: true, noticeId: expect.any(String), attempt }]);
      expect(results.filter((result) => !result.isReserved)).toEqual(
        Array(9).fill({ isReserved: false, reason: "IN_PROGRESS" }),
      );
      await markSubscriptionNotice(db, reserved[0]!, "FAILED", after(attempt));
    }
    expect(await db.subscriptionNotice.count({ where: key })).toBe(1);
  });

  it("un autre genre, un autre événement ou un autre professionnel : un e-mail à part", async () => {
    const key = newKey();
    const other = await createTestProfessional(db);
    const ids = await Promise.all(
      [
        key,
        { ...key, kind: "REMINDER_1" as const },
        { ...key, eventKey: randomUUID() },
        { ...key, professionalId: other.id },
      ].map(async (each) => (await reserve(each)).noticeId),
    );
    expect(new Set(ids).size).toBe(4);
  });

  it("déjà envoyé : jamais réservé de nouveau, même longtemps après", async () => {
    const key = newKey();
    await markSubscriptionNotice(db, await reserve(key), "SENT", NOW);
    for (const at of [NOW, after(60 * 24 * 30)]) {
      expect(await reserveSubscriptionNotice(db, key, at)).toEqual({
        isReserved: false,
        reason: "ALREADY_SENT",
      });
    }
  });
});

describe("reprise", () => {
  it("après un échec : même identifiant, trois essais au plus, y compris le lendemain", async () => {
    const key = newKey();
    const first = await reserve(key);
    await markSubscriptionNotice(db, first, "FAILED", NOW);
    expect(await read(first.noticeId)).toMatchObject({ status: "FAILED", attempts: 1, sentAt: null });
    for (const attempt of [2, 3]) {
      const next = await reserve(key, after(attempt * 24 * 60));
      expect(next).toEqual({ isReserved: true, noticeId: first.noticeId, attempt });
      expect(await read(first.noticeId)).toMatchObject({
        status: "PLANNED",
        lastAttemptAt: after(attempt * 24 * 60),
      });
      await markSubscriptionNotice(db, next, "FAILED", NOW);
    }
    expect(await reserveSubscriptionNotice(db, key, after(4 * 24 * 60))).toEqual({
      isReserved: false,
      reason: "ATTEMPTS_EXHAUSTED",
    });
  });

  it("un seul essai permis (site) : ni un échec ni un envoi interrompu ne se reprennent", async () => {
    const failed = newKey();
    await markSubscriptionNotice(db, await reserve(failed, NOW, 1), "FAILED", NOW);
    expect(await reserveSubscriptionNotice(db, failed, after(1), { maxAttempts: 1 })).toEqual({
      isReserved: false,
      reason: "ATTEMPTS_EXHAUSTED",
    });
    const interrupted = newKey();
    await reserve(interrupted, NOW, 1);
    expect(await reserveSubscriptionNotice(db, interrupted, after(30), { maxAttempts: 1 })).toEqual({
      isReserved: false,
      reason: "OUTCOME_UNKNOWN",
    });
  });

  it("envoi interrompu : en cours, puis repris avec le même identifiant, puis laissé quand la clé pourrait être oubliée", async () => {
    const key = newKey();
    const first = await reserve(key);
    expect(await reserveSubscriptionNotice(db, key, after(INTERRUPTED_NOTICE_AFTER_MIN - 1))).toEqual({
      isReserved: false,
      reason: "IN_PROGRESS",
    });
    const tooLate = after(INTERRUPTED_NOTICE_RETRY_WITHIN_MIN + 1);
    expect(await reserveSubscriptionNotice(db, key, tooLate)).toEqual({
      isReserved: false,
      reason: "OUTCOME_UNKNOWN",
    });
    // Un refus n'écrit rien : la ligne garde la date de l'essai interrompu.
    expect(await read(first.noticeId)).toMatchObject({
      status: "PLANNED",
      attempts: 1,
      lastAttemptAt: NOW,
    });

    const second = await reserve(key, after(INTERRUPTED_NOTICE_RETRY_WITHIN_MIN));
    expect(second).toEqual({ isReserved: true, noticeId: first.noticeId, attempt: 2 });
    const lastRetry = after(2 * INTERRUPTED_NOTICE_RETRY_WITHIN_MIN);
    expect((await reserve(key, lastRetry)).attempt).toBe(3);
    // Du premier au dernier essai possible : moins que les 24 heures de la clé chez Resend.
    expect(lastRetry.getTime() - NOW.getTime()).toBeLessThan(24 * 60 * 60_000);
    expect(await reserveSubscriptionNotice(db, key, after(3 * INTERRUPTED_NOTICE_RETRY_WITHIN_MIN))).toEqual({
      isReserved: false,
      reason: "OUTCOME_UNKNOWN",
    });
  });
});

describe("résultat", () => {
  it("envoyé : date posée, gardée si le résultat est noté deux fois", async () => {
    const reservation = await reserve(newKey());
    await markSubscriptionNotice(db, reservation, "SENT", after(1));
    await markSubscriptionNotice(db, reservation, "SENT", after(2));
    await markSubscriptionNotice(db, reservation, "FAILED", after(3));
    expect(await read(reservation.noticeId)).toMatchObject({
      status: "SENT",
      attempts: 1,
      sentAt: after(1),
    });
  });

  it("appel dépassé par une reprise : son échec est ignoré, son succès compte", async () => {
    const key = newKey();
    const slow = await reserve(key);
    await reserve(key, after(20));
    await markSubscriptionNotice(db, slow, "FAILED", after(21));
    expect(await read(slow.noticeId)).toMatchObject({ status: "PLANNED", attempts: 2 });
    await markSubscriptionNotice(db, slow, "SENT", after(22));
    expect(await read(slow.noticeId)).toMatchObject({ status: "SENT", sentAt: after(22) });
  });
});

describe("consignes de paiement parties (ticket 059-j, CA3)", () => {
  const DUE_ON = Date.UTC(2027, 1, 4);

  async function send(kind: SubscriptionNoticeKey["kind"], eventKey: string, status?: "SENT" | "FAILED") {
    const { id } = await createTestProfessional(db);
    const reservation = await reserve({ professionalId: id, kind, eventKey });
    if (status) await markSubscriptionNotice(db, reservation, status, NOW);
    return id;
  }

  it.each(["REMINDER_7", "REMINDER_1", "GRACE", "SUSPENDED_UNPAID"] as const)(
    "%s parti pour cette échéance : oui, pour lui seul",
    async (kind) => {
      const id = await send(kind, "2027-02-04", "SENT");
      expect(await hasSentPaymentInstructions(db, id, DUE_ON)).toBe(true);
      expect(await hasSentPaymentInstructions(db, professionalId, DUE_ON)).toBe(false);
    },
  );

  it.each([
    ["raté", "REMINDER_7", "2027-02-04", "FAILED"],
    ["réservé, pas encore marqué", "REMINDER_7", "2027-02-04", undefined],
    ["parti pour une autre échéance", "REMINDER_7", "2027-03-04", "SENT"],
    ["ouverture, sans consignes", "OPENED", "2027-02-04", "SENT"],
    ["suspension à la main", "SUSPENDED_MANUALLY", "2027-02-04", "SENT"],
    ["paiement reçu", "PAYMENT_RECEIVED", "2027-02-04", "SENT"],
  ] as const)("%s : non", async (_label, kind, eventKey, status) => {
    expect(await hasSentPaymentInstructions(db, await send(kind, eventKey, status), DUE_ON)).toBe(false);
  });
});

describe("lectures de la tâche planifiée (ticket 059-h)", () => {
  it("comptes à examiner : ni en suppression, ni suspendus à la main ; une suspension levée ne compte plus", async () => {
    const [open, deleting, suspended, reactivated] = await Promise.all(
      Array.from({ length: 4 }, () => createTestProfessional(db)),
    );
    await db.subscriptionEntry.create({ data: testPaymentData(open!.id) });
    await db.professional.update({ where: { id: deleting!.id }, data: { deletionRequestedAt: NOW } });
    await suspendTestProfessional(db, suspended!.id);
    await db.subscriptionSuspension.create({
      data: { professionalId: reactivated!.id, suspendedAt: NOW, liftedAt: after(1), reason: "Motif" },
    });
    const { accounts, unreadableCount } = await listSubscriptionFactsForJob(db);
    const byId = new Map(accounts.map((account) => [account.professionalId, account.facts]));
    expect(byId.get(open!.id)).toMatchObject({ createdAt: open!.createdAt, entries: [{ kind: "PAYMENT" }] });
    expect(byId.get(reactivated!.id)?.openSuspension).toBeNull();
    expect(byId.has(deleting!.id)).toBe(false);
    expect(byId.has(suspended!.id)).toBe(false);
    expect(unreadableCount).toBe(0);
  });

  it("registre incohérent : son compte est écarté et compté, pas les autres", async () => {
    const row = (id: string, subscriptionEntries: object[]) => ({
      id,
      createdAt: NOW,
      deletionRequestedAt: null,
      subscriptionEntries,
      subscriptionSuspensions: [],
    });
    // Les contraintes de la base interdisent une telle ligne : elle ne peut venir que d'une fausse lecture.
    const broken = { kind: "PAYMENT", plan: null, months: null, receivedOn: null, days: null };
    const fakeDb = {
      professional: { findMany: async () => [row("a", [broken]), row("b", [])] },
    } as unknown as DbClient;
    const { accounts, unreadableCount } = await listSubscriptionFactsForJob(fakeDb);
    expect(accounts.map((account) => account.professionalId)).toEqual(["b"]);
    expect(unreadableCount).toBe(1);
  });

  it("e-mails déjà notés : ceux des dates, des seuls comptes demandés", async () => {
    const [first, second] = [await createTestProfessional(db), await createTestProfessional(db)];
    await reserve({ professionalId: first.id, kind: "GRACE", eventKey: "2027-02-04" });
    await reserve({ professionalId: first.id, kind: "PAYMENT_RECEIVED", eventKey: "id" });
    await reserve({ professionalId: second.id, kind: "GRACE", eventKey: "2027-02-04" });
    expect(await listSubscriptionNoticesForJob(db, [first.id])).toEqual(
      new Map([
        [
          first.id,
          [{ kind: "GRACE", eventKey: "2027-02-04", status: "PLANNED", attempts: 1, lastAttemptAt: NOW }],
        ],
      ]),
    );
    expect((await listSubscriptionNoticesForJob(db, [])).size).toBe(0);
  });

  it("destinataire : adresse du compte, preuve, langue ; compte disparu : null", async () => {
    const pro = await createTestProfessional(db);
    const { email } = await db.user.update({ where: { id: pro.userId }, data: { emailVerified: true } });
    expect(await findSubscriptionNoticeRecipientForJob(db, pro.id)).toEqual({
      email,
      isEmailVerified: true,
      locale: "fr",
      profileCreatedAt: pro.createdAt,
      notices: [],
    });
    expect(await findSubscriptionNoticeRecipientForJob(db, randomUUID())).toBeNull();
  });

  it("e-mails partis depuis minuit : envoyés et en cours, jamais les échecs ni la veille", async () => {
    const since = new Date("2040-01-02T00:00:00Z");
    const beforeMidnight = await reserve(newKey(), new Date(since.getTime() - 1));
    await markSubscriptionNotice(db, beforeMidnight, "SENT", since);
    await markSubscriptionNotice(db, await reserve(newKey(), since), "SENT", since);
    await markSubscriptionNotice(db, await reserve(newKey(), since), "FAILED", since);
    await reserve(newKey(), since);
    expect(await countSubscriptionNoticesSince(db, since)).toBe(2);
  });
});
