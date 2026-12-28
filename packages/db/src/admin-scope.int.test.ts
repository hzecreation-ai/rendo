import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { grantAdminAccess, recordAdminCodeRefused } from "./admin-access";
import {
  type AdminActionContext,
  type AdminJournalAction,
  type AdminJournalPage,
  type NewPayment,
  forAdmin,
} from "./admin-scope";
import { createDbClient } from "./client";
import { AdminActionRefusedError, BookingClosedError } from "./errors";
import { PrismaClient } from "./generated/prisma/client";
import { BOOKING_LOCK_NAMESPACE, forProfessional } from "./professional-scope";
import { getProfessionalSubscription } from "./subscription-facts";
import {
  SUBSCRIPTION_NOT_OPEN,
  SUBSCRIPTION_OPEN,
  createTestProfessional,
  forAdminUpToDate,
  readShownPaymentEffect,
  readShownReactivationEffect,
  readShownSuspensionEffect,
  readShownVoidEffect,
  testAppointmentData,
  testPaymentData,
} from "./testing";

// Ticket 059-f : lecture et écritures de l'administration, sans aucune donnée de client.
const db = createDbClient(inject("migratedDatabaseUrl"));
// Chaque écriture part d'un écran à jour ; la situation changée entre-temps a ses propres tests (059-m, CA9).
const admin = forAdminUpToDate(db);
const actorUserId = randomUUID();

afterAll(async () => {
  await db.$disconnect();
});

const at = (instant: string): Date => new Date(instant.includes("T") ? instant : `${instant}T12:00:00Z`);
const day = (date: string): number => Date.parse(`${date}T00:00:00Z`);
const on = (instant: string, opening = SUBSCRIPTION_OPEN): AdminActionContext => ({
  actorUserId,
  opening,
  now: at(instant),
});

/** Profil enregistré le 5 janvier 2027 : essai jusqu'au 4 février, grâce jusqu'au 11, suspendu le 12 à 0 h. */
async function createPro(createdOn = "2027-01-05", displayName = "Professionnel test"): Promise<string> {
  const { id } = await createTestProfessional(db, { displayName });
  await db.professional.update({ where: { id }, data: { createdAt: at(createdOn) } });
  return id;
}

type TestPayment = Omit<NewPayment, "shownEffect">;
function payment(overrides: Partial<TestPayment> = {}): TestPayment {
  return {
    submissionKey: randomUUID(),
    plan: "WITH_VIDEO",
    months: 1,
    amountCentimes: 12_345,
    method: "CASH",
    receivedOn: day("2027-01-20"),
    note: null,
    ...overrides,
  };
}
const extension = (days = 10) => ({ submissionKey: randomUUID(), days, reason: "Geste" });
const activation = () => ({ submissionKey: randomUUID(), reason: "Complément réglé" });

const countWritten = async (professionalId: string) => ({
  entries: await db.subscriptionEntry.count({ where: { professionalId } }),
  voided: await db.subscriptionEntry.count({ where: { professionalId, voidedAt: { not: null } } }),
  openSuspensions: await db.subscriptionSuspension.count({ where: { professionalId, liftedAt: null } }),
  suspensions: await db.subscriptionSuspension.count({ where: { professionalId } }),
  actions: await db.adminAction.count({ where: { professionalId } }),
});

/** Attend le refus nommé, et vérifie que rien n'a été écrit. */
async function expectRefused(
  professionalId: string,
  run: () => Promise<unknown>,
  refusal: string,
  field: string | null = null,
): Promise<void> {
  const before = await countWritten(professionalId);
  const error = await run().then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(AdminActionRefusedError);
  expect(error).toMatchObject({ refusal, field });
  expect(await countWritten(professionalId)).toEqual(before);
}

const suspend = (id: string, instant: string, opening = SUBSCRIPTION_OPEN) =>
  admin.suspend(on(instant, opening), id, { reason: "Litige" });

describe("listProfessionals (CA1, CA9)", () => {
  it("ordre de US-A1, coordonnées, état, échéance et formule du jour", async () => {
    const now = "2027-02-10";
    const deleting = await createPro("2027-02-01", "En suppression");
    await db.professional.update({ where: { id: deleting }, data: { deletionRequestedAt: at(now) } });
    const unpaid = await createPro("2026-12-05", "Impayé");
    const manual = await createPro("2027-02-05", "À la main");
    await suspend(manual, now);
    const trialB = await createPro("2027-02-03", "Essai B");
    const trialA = await createPro("2027-02-03", "Essai a");
    const active = await createPro("2027-01-05", "Actif");
    await admin.recordPayment(on("2027-01-20"), active, payment({ plan: "WITHOUT_VIDEO" }));
    const paidInTrial = await createPro("2027-02-01", "Payé pendant l'essai");
    await admin.recordPayment(on(now), paidInTrial, payment({ plan: "WITHOUT_VIDEO", receivedOn: day(now) }));
    const grace = await createPro("2027-01-05", "En grâce");

    const ids = [grace, active, trialA, trialB, paidInTrial, unpaid, manual, deleting];
    const rows = (await admin.listProfessionals({ opening: SUBSCRIPTION_OPEN, now: at(now) })).filter((row) =>
      ids.includes(row.id),
    );
    expect(rows.map(({ id, status, shownPlan }) => [id, status.state, status.dueOn, shownPlan])).toEqual([
      [grace, "GRACE", day("2027-02-04"), null],
      [active, "ACTIVE", day("2027-03-04"), "WITHOUT_VIDEO"],
      [trialA, "TRIAL", day("2027-03-05"), null],
      [trialB, "TRIAL", day("2027-03-05"), null],
      // `plan` est vide pendant l'essai : la visio y est comprise, puis elle ferme.
      [paidInTrial, "ACTIVE", day("2027-04-03"), "WITH_VIDEO"],
      [unpaid, "SUSPENDED_UNPAID", day("2027-01-04"), null],
      [manual, "SUSPENDED_MANUALLY", day("2027-03-07"), null],
      [deleting, "DELETING", day("2027-03-03"), null],
    ]);
    expect(rows.find(({ id }) => id === paidInTrial)?.status).toMatchObject({
      plan: null,
      nextVideoChange: { startsOn: day("2027-03-04"), isVideoIncluded: false },
    });
    // Même état que celui des réservations.
    for (const { id, status } of rows) {
      expect(await getProfessionalSubscription(db, id, SUBSCRIPTION_OPEN, at(now))).toEqual(status);
    }
  });

  it("avant l'ouverture : par nom, sans échéance ni formule", async () => {
    const z = await createPro("2027-01-01", "Zineb");
    const e = await createPro("2027-01-03", "Élias");
    const f = await createPro("2027-01-02", "Fatima");
    await db.subscriptionEntry.create({ data: testPaymentData(z) });
    const rows = (
      await admin.listProfessionals({ opening: SUBSCRIPTION_NOT_OPEN, now: at("2027-02-10") })
    ).filter(({ id }) => [z, e, f].includes(id));
    expect(rows.map(({ id }) => id)).toEqual([e, f, z]);
    expect(rows[2]).toMatchObject({ status: { state: "NOT_OPEN", dueOn: null }, shownPlan: null });
  });

  it("numéro prouvé, sinon déclaré, sinon aucun", async () => {
    const [proven, declared, none] = [await createPro(), await createPro(), await createPro()];
    const digits = () => String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
    const [provenPhone, declaredPhone] = [`+2126${digits()}`, `+2127${digits()}`];
    await db.professional.update({
      where: { id: proven },
      data: {
        declaredPhoneE164: `+2127${digits()}`,
        user: { update: { phoneNumber: provenPhone, phoneNumberVerified: true } },
      },
    });
    await db.professional.update({ where: { id: declared }, data: { declaredPhoneE164: declaredPhone } });
    const rows = await admin.listProfessionals({ opening: SUBSCRIPTION_OPEN, now: at("2027-01-10") });
    const phoneOf = (id: string) => rows.find((row) => row.id === id)?.phone;
    expect(phoneOf(proven)).toEqual({ e164: provenPhone, isProven: true });
    expect(phoneOf(declared)).toEqual({ e164: declaredPhone, isProven: false });
    expect(phoneOf(none)).toBeNull();
  });
});

describe("findProfessional (CA2, CA9)", () => {
  it("registre et suspensions avec motifs, échéance avant et après chaque ligne", async () => {
    const id = await createPro();
    const wrong = await admin.recordPayment(
      on("2027-01-20"),
      id,
      payment({ months: 12, plan: "WITHOUT_VIDEO", note: "  Reçu\u00a0 au bureau " }),
    );
    await admin.voidLastEntry(on("2027-01-21"), id, { entryId: wrong.targetId, reason: "Erreur de durée" });
    const right = await admin.recordPayment(on("2027-01-22"), id, payment({ plan: "WITHOUT_VIDEO" }));
    const suspension = await suspend(id, "2027-01-23");
    await admin.reactivate(on("2027-01-24"), id);

    const record = await admin.findProfessional(id, on("2027-01-25"));
    expect(record).toMatchObject({
      id,
      profession: "Coach",
      locale: "fr",
      createdAt: at("2027-01-05"),
      status: {
        state: "ACTIVE",
        dueOn: day("2027-03-04"),
        nextVideoChange: { startsOn: day("2027-02-05"), isVideoIncluded: false },
      },
      shownPlan: "WITH_VIDEO",
      voidableEntryId: right.targetId,
      unsentNotices: [],
    });
    expect(record?.entries).toMatchObject([
      {
        id: right.targetId,
        kind: "PAYMENT",
        plan: "WITHOUT_VIDEO",
        months: 1,
        receivedOn: day("2027-01-20"),
        recordedEffect: { dueBefore: day("2027-02-04"), dueAfter: day("2027-03-04"), statusBefore: "TRIAL" },
        voidedEffect: null,
      },
      {
        id: wrong.targetId,
        months: 12,
        note: "Reçu au bureau",
        voidReason: "Erreur de durée",
        voidedAt: at("2027-01-21"),
        recordedEffect: { dueBefore: day("2027-02-04"), dueAfter: day("2028-02-04"), statusAfter: "ACTIVE" },
        voidedEffect: { dueBefore: day("2028-02-04"), dueAfter: day("2027-02-04"), statusAfter: "TRIAL" },
      },
    ]);
    expect(record?.suspensions).toMatchObject([
      {
        id: suspension.targetId,
        reason: "Litige",
        liftedAt: at("2027-01-24"),
        suspendedEffect: { statusBefore: "ACTIVE", statusAfter: "SUSPENDED_MANUALLY" },
        liftedEffect: { statusBefore: "SUSPENDED_MANUALLY", statusAfter: "ACTIVE" },
      },
    ]);
  });

  it("e-mails : échec, ou réservés depuis 10 minutes au moins sans résultat ; ni envoyés, ni en cours", async () => {
    const id = await createPro();
    const notice = (eventKey: string, status: "PLANNED" | "SENT" | "FAILED", lastAttemptAt: string | null) =>
      db.subscriptionNotice.create({
        data: {
          professionalId: id,
          kind: "GRACE",
          eventKey,
          status,
          attempts: 1,
          lastAttemptAt: lastAttemptAt === null ? null : new Date(lastAttemptAt),
        },
      });
    await notice("envoyé", "SENT", "2027-02-05T09:00:00Z");
    await notice("en cours", "PLANNED", "2027-02-05T11:50:00.001Z");
    await notice("interrompu", "PLANNED", "2027-02-05T11:50:00Z");
    await notice("échec", "FAILED", "2027-02-05T11:59:00Z");
    await notice("sans date", "PLANNED", null);
    const record = await admin.findProfessional(id, on("2027-02-05"));
    expect(record?.unsentNotices.map(({ eventKey, outcome }) => [eventKey, outcome])).toEqual([
      ["échec", "FAILED"],
      ["interrompu", "OUTCOME_UNKNOWN"],
      ["sans date", "OUTCOME_UNKNOWN"],
    ]);
    expect(record?.unsentNotices[0]).toMatchObject({
      kind: "GRACE",
      attempts: 1,
      lastAttemptAt: new Date("2027-02-05T11:59:00Z"),
    });
  });

  it("sommes du mois et depuis le début, sans l'usage d'un autre", async () => {
    const [id, other] = [await createPro(), await createPro()];
    const usage = (
      professionalId: string,
      kind: "WA_UTILITY" | "WA_AUTH" | "VIDEO_PARTICIPANT_MINUTES",
      quantity: number,
      occurredAt: string,
    ) => ({ professionalId, kind, quantity, occurredAt: new Date(occurredAt), refId: randomUUID() });
    await db.usageEvent.createMany({
      data: [
        usage(id, "WA_UTILITY", 1, "2027-01-31T23:59:59.999Z"),
        usage(id, "WA_UTILITY", 1, "2027-02-01T00:00:00Z"),
        usage(id, "WA_AUTH", 1, "2027-02-02T00:00:00Z"),
        usage(id, "VIDEO_PARTICIPANT_MINUTES", 60, "2027-01-10T00:00:00Z"),
        usage(id, "VIDEO_PARTICIPANT_MINUTES", 45, "2027-02-10T00:00:00Z"),
        usage(other, "WA_UTILITY", 100, "2027-02-10T00:00:00Z"),
      ],
    });
    expect((await admin.findProfessional(id, on("2027-02-10")))?.usage).toEqual({
      thisMonth: { whatsAppMessages: 2, videoParticipantMinutes: 45 },
      allTime: { whatsAppMessages: 3, videoParticipantMinutes: 105 },
    });
  });

  it("identifiant inconnu ou mal formé : rien ; en suppression : aucune ligne annulable", async () => {
    expect(await admin.findProfessional(randomUUID(), on("2027-02-10"))).toBeNull();
    expect(await admin.findProfessional("pas-un-identifiant", on("2027-02-10"))).toBeNull();
    const id = await createPro();
    await admin.recordPayment(on("2027-01-20"), id, payment());
    await db.professional.update({ where: { id }, data: { deletionRequestedAt: at("2027-01-21") } });
    expect(await admin.findProfessional(id, on("2027-01-22"))).toMatchObject({
      status: { state: "DELETING" },
      voidableEntryId: null,
    });
  });
});

describe("écritures : effet et journal (CA3, CA9, CA10)", () => {
  it("exemple de US-A5 : « 1 an » par erreur, annulé, puis « 1 mois »", async () => {
    const id = await createPro();
    const wrong = await admin.recordPayment(on("2027-01-20"), id, payment({ months: 12 }));
    expect(wrong).toMatchObject({
      before: { state: "TRIAL", dueOn: day("2027-02-04") },
      after: { state: "ACTIVE", dueOn: day("2028-02-04") },
    });
    const voided = await admin.voidLastEntry(on("2027-01-20"), id, {
      entryId: wrong.targetId,
      reason: "Erreur",
    });
    expect(voided.after).toMatchObject({ state: "TRIAL", dueOn: day("2027-02-04") });
    const right = await admin.recordPayment(on("2027-01-20"), id, payment());
    expect(right.after).toMatchObject({ state: "ACTIVE", dueOn: day("2027-03-04") });

    expect(
      await db.adminAction.findMany({
        where: { professionalId: id, targetId: wrong.targetId, kind: "PAYMENT_RECORDED" },
        omit: { id: true },
      }),
    ).toEqual([
      {
        occurredAt: at("2027-01-20"),
        kind: "PAYMENT_RECORDED",
        actorUserId,
        professionalId: id,
        targetId: wrong.targetId,
        dueBefore: at("2027-02-04T00:00:00Z"),
        dueAfter: at("2028-02-04T00:00:00Z"),
        statusBefore: "TRIAL",
        statusAfter: "ACTIVE",
      },
    ]);
    expect(await db.subscriptionEntry.findUnique({ where: { id: right.targetId } })).toMatchObject({
      currency: "MAD",
      amountCentimes: 12_345,
      note: null,
    });
  });

  it("paiement d'un compte impayé, puis pendant une suspension à la main", async () => {
    const id = await createPro();
    const now = "2027-02-20";
    const paid = await admin.recordPayment(on(now), id, payment({ receivedOn: day(now) }));
    expect(paid).toMatchObject({
      before: { state: "SUSPENDED_UNPAID" },
      after: { state: "ACTIVE", dueOn: day("2027-03-20") },
    });
    await suspend(id, now);
    const paidWhileSuspended = await admin.recordPayment(on(now), id, payment({ receivedOn: day(now) }));
    expect(paidWhileSuspended).toMatchObject({
      before: { state: "SUSPENDED_MANUALLY" },
      after: { state: "SUSPENDED_MANUALLY", dueOn: day("2027-04-20") },
    });
    // Annuler reste permis pendant la suspension.
    const { after } = await admin.voidLastEntry(on(now), id, {
      entryId: paidWhileSuspended.targetId,
      reason: "Erreur",
    });
    expect(after).toMatchObject({ state: "SUSPENDED_MANUALLY", dueOn: day("2027-03-20") });
  });

  it.each([
    ["en essai", "2027-01-20", "2027-02-14", "TRIAL"],
    ["en grâce", "2027-02-08", "2027-02-14", "TRIAL"],
    ["impayé", "2027-02-20", "2027-03-02", "TRIAL"],
  ])("prolongation de 10 jours, compte %s", async (_label, now, dueOn, state) => {
    const id = await createPro();
    const { after } = await admin.grantExtension(on(now), id, extension());
    expect(after).toMatchObject({ state, dueOn: day(dueOn) });
  });

  it("activer la visio : échéance inchangée, puis annulation", async () => {
    const id = await createPro();
    await admin.recordPayment(on("2027-01-20"), id, payment({ plan: "WITHOUT_VIDEO" }));
    const activated = await admin.activateVideo(on("2027-02-15"), id, activation());
    expect(activated).toMatchObject({
      before: { plan: "WITHOUT_VIDEO", isVideoIncluded: false, dueOn: day("2027-03-04") },
      after: { plan: "WITH_VIDEO", isVideoIncluded: true, dueOn: day("2027-03-04") },
    });
    const voided = await admin.voidLastEntry(on("2027-02-16"), id, {
      entryId: activated.targetId,
      reason: "Refusé",
    });
    expect(voided.after).toMatchObject({ isVideoIncluded: false, dueOn: day("2027-03-04") });
  });

  it("suspendre et réactiver, même avant l'ouverture ; effet immédiat sur la réservation", async () => {
    const id = await createPro();
    const { after } = await suspend(id, "2027-01-10", SUBSCRIPTION_NOT_OPEN);
    expect(after).toMatchObject({ state: "SUSPENDED_MANUALLY", dueOn: null });
    const book = () =>
      forProfessional(db, id).bookAppointment(
        {
          bookedName: "Salma",
          phoneE164: "+212612345678",
          startsAt: at("2027-01-20T10:00:00Z"),
          endsAt: at("2027-01-20T11:00:00Z"),
          mode: "VIDEO",
          bookingKey: randomUUID(),
          reminders: [],
        },
        SUBSCRIPTION_NOT_OPEN,
        at("2027-01-10"),
      );
    await expect(book()).rejects.toBeInstanceOf(BookingClosedError);
    const reactivated = await admin.reactivate(on("2027-01-10", SUBSCRIPTION_NOT_OPEN), id);
    expect(reactivated.after.state).toBe("NOT_OPEN");
    await expect(book()).resolves.toBeTypeOf("string");
  });

  it("réactiver un compte impayé : aucun jour rendu, toujours fermé", async () => {
    const id = await createPro();
    await suspend(id, "2027-02-01");
    const { after } = await admin.reactivate(on("2027-02-20"), id);
    expect(after).toMatchObject({ state: "SUSPENDED_UNPAID", dueOn: day("2027-02-04") });
  });

  it("réactiver avec une heure lue avant celle de la suspension : accepté", async () => {
    const id = await createPro();
    await suspend(id, "2027-01-10T12:00:00.500Z");
    await admin.reactivate(on("2027-01-10T12:00:00.400Z"), id);
    expect(await countWritten(id)).toMatchObject({ openSuspensions: 0, actions: 2 });
  });
});

describe("refus nommés, sans aucune écriture (CA4)", () => {
  type Run = (id: string, context: AdminActionContext) => Promise<unknown>;
  const pay: Run = (id, context) =>
    admin.recordPayment(context, id, payment({ receivedOn: day("2027-01-06") }));
  const extend: Run = (id, context) => admin.grantExtension(context, id, extension());
  const activate: Run = (id, context) => admin.activateVideo(context, id, activation());
  const voidUnknown: Run = (id, context) =>
    admin.voidLastEntry(context, id, { entryId: randomUUID(), reason: "Erreur" });
  const close: Run = (id, context) => admin.suspend(context, id, { reason: "Litige" });
  const reopen: Run = (id, context) => admin.reactivate(context, id);
  const all: [string, Run][] = [
    ["paiement", pay],
    ["prolongation", extend],
    ["visio", activate],
    ["annulation", voidUnknown],
    ["suspension", close],
    ["réactivation", reopen],
  ];

  it.each(all)("%s : compte introuvable, ou en suppression", async (_label, run) => {
    await expectRefused(randomUUID(), () => run(randomUUID(), on("2027-01-10")), "NOT_FOUND");
    const id = await createPro();
    await expectRefused(id, () => run("pas-un-identifiant", on("2027-01-10")), "NOT_FOUND");
    await suspend(id, "2027-01-08");
    await db.professional.update({ where: { id }, data: { deletionRequestedAt: at("2027-01-09") } });
    await expectRefused(id, () => run(id, on("2027-01-10")), "DELETING");
  });

  it.each(all.slice(0, 4))("%s : abonnement pas ouvert, même suspendu à la main", async (_label, run) => {
    const id = await createPro();
    const future = { isOpen: true as const, startsOn: day("2027-03-01") };
    await expectRefused(id, () => run(id, on("2027-01-10", SUBSCRIPTION_NOT_OPEN)), "NOT_OPEN");
    await expectRefused(id, () => run(id, on("2027-01-10", future)), "NOT_OPEN");
    await suspend(id, "2027-01-10", SUBSCRIPTION_NOT_OPEN);
    await expectRefused(id, () => run(id, on("2027-01-10", SUBSCRIPTION_NOT_OPEN)), "NOT_OPEN");
  });

  it("pendant une suspension à la main : ni prolonger, ni activer la visio, ni suspendre encore", async () => {
    const id = await createPro();
    await admin.recordPayment(on("2027-01-20"), id, payment({ plan: "WITHOUT_VIDEO" }));
    await expectRefused(id, () => reopen(id, on("2027-02-10")), "NOT_SUSPENDED");
    await suspend(id, "2027-02-10");
    await expectRefused(id, () => extend(id, on("2027-02-10")), "SUSPENDED_MANUALLY");
    await expectRefused(id, () => activate(id, on("2027-02-10")), "SUSPENDED_MANUALLY");
    await expectRefused(id, () => close(id, on("2027-02-10")), "ALREADY_SUSPENDED");
  });

  it("activer la visio : refusé en essai, déjà comprise, en grâce et impayé", async () => {
    const id = await createPro();
    await expectRefused(id, () => activate(id, on("2027-01-10")), "VIDEO_NOT_ACTIVATABLE");
    await admin.recordPayment(on("2027-01-20"), id, payment({ plan: "WITHOUT_VIDEO" }));
    await expectRefused(id, () => activate(id, on("2027-03-05")), "VIDEO_NOT_ACTIVATABLE");
    await expectRefused(id, () => activate(id, on("2027-03-20")), "VIDEO_NOT_ACTIVATABLE");
    await activate(id, on("2027-02-10"));
    await expectRefused(id, () => activate(id, on("2027-02-10")), "VIDEO_NOT_ACTIVATABLE");
  });

  it("annuler : seulement la dernière ligne valable de ce professionnel, une seule fois", async () => {
    const [id, other] = [await createPro(), await createPro()];
    const now = on("2027-01-20");
    const first = await admin.recordPayment(now, id, payment());
    const second = await admin.grantExtension(now, id, extension());
    const foreign = await admin.recordPayment(now, other, payment());
    const cancel = (entryId: string) => () => admin.voidLastEntry(now, id, { entryId, reason: "Erreur" });
    await expectRefused(id, cancel(first.targetId), "NOT_LAST_ENTRY");
    await expectRefused(id, cancel(foreign.targetId), "NOT_LAST_ENTRY");
    await cancel(second.targetId)();
    await expectRefused(id, cancel(second.targetId), "ALREADY_VOIDED");
    await cancel(first.targetId)();
  });

  it.each<[string, Partial<NewPayment>]>([
    ["submissionKey", { submissionKey: "clé" }],
    ["plan", { plan: undefined }],
    ["plan", { plan: "AUTRE" as "WITH_VIDEO" }],
    ["months", { months: 3 }],
    ["amountCentimes", { amountCentimes: 0 }],
    ["amountCentimes", { amountCentimes: 10_000_001 }],
    ["amountCentimes", { amountCentimes: 1.5 }],
    ["method", { method: "CHEQUE" as "CASH" }],
    ["receivedOn", { receivedOn: Number.NaN }],
    ["receivedOn", { receivedOn: day("2027-01-21") }],
    ["receivedOn", { receivedOn: day("2027-01-04") }],
    ["receivedOn", { receivedOn: day("2027-01-10") + 1 }],
  ])("paiement, saisie refusée : %s %j", async (field, overrides) => {
    const id = await createPro();
    await expectRefused(
      id,
      () => admin.recordPayment(on("2027-01-20"), id, payment(overrides)),
      "INVALID_INPUT",
      field,
    );
  });

  it.each([0, 366, 1.5, Number.NaN])("prolongation de %s jours : refusée", async (days) => {
    const id = await createPro();
    await expectRefused(
      id,
      () => admin.grantExtension(on("2027-01-20"), id, extension(days)),
      "INVALID_INPUT",
      "days",
    );
  });

  it.each([
    ["vide", ""],
    ["espaces et retours à la ligne", " \n\t "],
    ["espace insécable", "\u00a0"],
    ["espace fine insécable", "\u202f"],
    ["caractère sans largeur", "\u200b"],
  ])("motif %s : refusé pour chaque action", async (_label, reason) => {
    const id = await createPro();
    const now = on("2027-01-20");
    const submissionKey = randomUUID();
    const { targetId: entryId } = await admin.recordPayment(now, id, payment());
    for (const run of [
      () => admin.grantExtension(now, id, { submissionKey, days: 1, reason }),
      () => admin.activateVideo(now, id, { submissionKey, reason }),
      () => admin.voidLastEntry(now, id, { entryId, reason }),
      () => admin.suspend(now, id, { reason }),
    ]) {
      await expectRefused(id, run, "INVALID_INPUT", "reason");
    }
  });
});

it.each(["", " \n ", "\u00a0", "\u200b"])("note sans rien de visible (%j) : aucune note", async (note) => {
  const id = await createPro();
  const { targetId } = await admin.recordPayment(on("2027-01-20"), id, payment({ note }));
  expect(await db.subscriptionEntry.findUnique({ where: { id: targetId } })).toMatchObject({ note: null });
});

describe("double envoi et actions simultanées (CA5)", () => {
  it.each(["paiement", "prolongation", "visio"])("%s : une ligne, une entrée, même réponse", async (kind) => {
    const id = await createPro();
    await admin.recordPayment(on("2027-01-20"), id, payment({ plan: "WITHOUT_VIDEO" }));
    const before = await countWritten(id);
    const [newPayment, newExtension, newActivation] = [
      payment({ receivedOn: day("2027-02-10") }),
      extension(),
      activation(),
    ];
    const send = (instant = "2027-02-10") =>
      kind === "paiement"
        ? admin.recordPayment(on(instant), id, newPayment)
        : kind === "prolongation"
          ? admin.grantExtension(on(instant), id, newExtension)
          : admin.activateVideo(on(instant), id, newActivation);
    const answers = await Promise.all([send(), send(), send(), send()]);
    for (const answer of answers) expect(answer).toEqual(answers[0]);
    expect(await countWritten(id)).toEqual({
      ...before,
      entries: before.entries + 1,
      actions: before.actions + 1,
    });

    // Renvoyée plus tard, après d'autres actions : toujours la première réponse.
    await admin.voidLastEntry(on("2027-02-11"), id, { entryId: answers[0]!.targetId, reason: "Erreur" });
    await admin.grantExtension(on("2027-02-12"), id, extension(30));
    await suspend(id, "2027-02-12");
    const later = await countWritten(id);
    expect(await send("2027-02-13")).toEqual(answers[0]);
    expect(await countWritten(id)).toEqual(later);
  });

  it("réponse répétée d'un paiement noté pendant une suspension à la main", async () => {
    const id = await createPro();
    await suspend(id, "2027-01-10");
    const input = payment();
    const first = await admin.recordPayment(on("2027-01-20"), id, input);
    await admin.reactivate(on("2027-01-21"), id);
    expect(await admin.recordPayment(on("2027-01-22"), id, input)).toEqual(first);
    expect(first.after.state).toBe("SUSPENDED_MANUALLY");
  });

  it("même clé pour une autre saisie, un autre genre ou un autre professionnel : refusée", async () => {
    const [id, other] = [await createPro(), await createPro()];
    const now = on("2027-01-20");
    const input = payment();
    const { submissionKey } = input;
    await admin.recordPayment(now, id, input);
    for (const [target, run] of [
      [id, () => admin.recordPayment(now, id, { ...input, amountCentimes: 99 })],
      [id, () => admin.grantExtension(now, id, { ...extension(), submissionKey })],
      [other, () => admin.recordPayment(now, other, input)],
    ] as const) {
      await expectRefused(target, run, "INVALID_INPUT", "submissionKey");
    }
  });

  it("même clé au même instant pour deux professionnels : une seule ligne", async () => {
    const ids = [await createPro(), await createPro()];
    const input = payment();
    const results = await Promise.allSettled(
      ids.map((id) => admin.recordPayment(on("2027-01-20"), id, input)),
    );
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(results.find(({ status }) => status === "rejected")).toMatchObject({
      reason: { refusal: "INVALID_INPUT", field: "submissionKey" },
    });
    expect(await db.adminAction.count({ where: { professionalId: { in: ids } } })).toBe(1);
  });

  it("deux suspensions, puis deux réactivations, puis deux annulations simultanées : un seul effet", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const { targetId: entryId } = await admin.recordPayment(now, id, payment());
    const twice = async (run: () => Promise<unknown>) =>
      (await Promise.allSettled([run(), run()])).map(({ status }) => status).sort();
    const once = ["fulfilled", "rejected"];
    expect(await twice(() => admin.suspend(now, id, { reason: "Litige" }))).toEqual(once);
    expect(await twice(() => admin.reactivate(now, id))).toEqual(once);
    expect(await twice(() => admin.voidLastEntry(now, id, { entryId, reason: "Erreur" }))).toEqual(once);
    expect(await countWritten(id)).toEqual({
      entries: 1,
      voided: 1,
      openSuspensions: 0,
      suspensions: 1,
      actions: 4,
    });
  });

  it("paiement et suspension simultanés, préparés sur la même fiche : le premier arrivé passe, l'autre est refusé", async () => {
    for (let round = 0; round < 8; round += 1) {
      const id = await createPro();
      const now = on("2027-01-20");
      const input = payment();
      const shownEffect = await readShownPaymentEffect(db, now, id, input);
      const suspensionEffect = await readShownSuspensionEffect(db, now, id);
      const [paid, suspended] = await Promise.allSettled([
        forAdmin(db).recordPayment(now, id, { ...input, shownEffect }),
        forAdmin(db).suspend(now, id, { reason: "Litige", shownEffect: suspensionEffect }),
      ]);
      const isPaid = paid.status === "fulfilled";
      const [done, refused] = isPaid ? [paid, suspended] : [suspended, paid];
      expect(done).toMatchObject({
        status: "fulfilled",
        value: {
          before: { state: "TRIAL", dueOn: day("2027-02-04") },
          after: isPaid
            ? { state: "ACTIVE", dueOn: day("2027-03-04") }
            : { state: "SUSPENDED_MANUALLY", dueOn: day("2027-02-04") },
        },
      });
      expect(refused).toMatchObject({ status: "rejected", reason: { refusal: "SITUATION_CHANGED" } });
      expect(await countWritten(id)).toMatchObject({
        entries: isPaid ? 1 : 0,
        suspensions: isPaid ? 0 : 1,
        actions: 1,
      });
    }
  });

  it("annulation et paiement simultanés : la première arrivée passe, l'autre est refusée", async () => {
    for (let round = 0; round < 8; round += 1) {
      const id = await createPro();
      const now = on("2027-01-20");
      const { targetId: entryId } = await admin.recordPayment(now, id, payment());
      const input = payment();
      const [paymentEffect, voidEffect] = [
        await readShownPaymentEffect(db, now, id, input),
        await readShownVoidEffect(db, now, id),
      ];
      const [voided, paid] = await Promise.allSettled([
        forAdmin(db).voidLastEntry(now, id, { entryId, reason: "Erreur", shownEffect: voidEffect }),
        forAdmin(db).recordPayment(now, id, { ...input, shownEffect: paymentEffect }),
      ]);
      if (voided.status === "fulfilled") {
        expect(paid).toMatchObject({ status: "rejected", reason: { refusal: "SITUATION_CHANGED" } });
        expect(await countWritten(id)).toMatchObject({ entries: 1, voided: 1, actions: 2 });
      } else {
        expect(voided.reason).toMatchObject({ refusal: "NOT_LAST_ENTRY" });
        expect(paid).toMatchObject({ value: { after: { dueOn: day("2027-04-04") } } });
        expect(await countWritten(id)).toMatchObject({ entries: 2, voided: 0, actions: 2 });
      }
    }
  });

  it("suppression du compte et paiement simultanés : noté avant la demande, ou refusé", async () => {
    for (let round = 0; round < 8; round += 1) {
      const id = await createPro();
      const now = on("2027-01-20");
      const [paid] = await Promise.allSettled([
        admin.recordPayment(now, id, payment()),
        forProfessional(db, id).requestAccountDeletion(now.now),
      ]);
      const isPaid = paid.status === "fulfilled";
      if (!isPaid) expect(paid.reason).toMatchObject({ refusal: "DELETING" });
      expect(await countWritten(id)).toMatchObject({ entries: isPaid ? 1 : 0, actions: isPaid ? 1 : 0 });
    }
  });

  it("attend le verrou des réservations, puis relit l'état ; identifiant en majuscules compris", async () => {
    const id = await createPro();
    let isDone = false;
    let pending: Promise<unknown> | undefined;
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${id}::text))`;
      pending = admin.grantExtension(on("2027-01-20"), id.toUpperCase(), extension()).then(
        () => (isDone = true),
        (error: unknown) => error,
      );
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(isDone).toBe(false);
      await tx.subscriptionSuspension.create({ data: { professionalId: id, reason: "Test" } });
    });
    expect(await pending).toMatchObject({ refusal: "SUSPENDED_MANUALLY" });
    expect(await countWritten(id)).toMatchObject({ entries: 0, actions: 0 });
  });

  it("journal refusé par la base : la ligne n'est pas gardée non plus", async () => {
    const id = await createPro();
    const context = { ...on("2027-01-20"), actorUserId: "pas-un-identifiant" };
    await expect(admin.recordPayment(context, id, payment())).rejects.toThrow();
    await expect(admin.suspend(context, id, { reason: "Litige" })).rejects.toThrow();
    expect(await countWritten(id)).toMatchObject({ entries: 0, suspensions: 0, actions: 0 });
  });
});

describe("situation changée depuis l'aperçu (059-m, CA9)", () => {
  const scope = forAdmin(db);

  it("deux paiements différents, préparés sur le même écran : un seul est noté", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const inputs = [payment(), payment({ amountCentimes: 99 })];
    const shownEffect = await readShownPaymentEffect(db, now, id, inputs[0]!);
    const answers = await Promise.allSettled(
      inputs.map((input) => scope.recordPayment(now, id, { ...input, shownEffect })),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(answers.find(({ status }) => status === "rejected")).toMatchObject({
      reason: { refusal: "SITUATION_CHANGED", field: null },
    });
    expect(await countWritten(id)).toMatchObject({ entries: 1, actions: 1 });
  });

  it("impayé, aperçu avant minuit et envoi après : même état avant, autre échéance après", async () => {
    const id = await createPro();
    const input = payment({ receivedOn: day("2027-02-20") });
    const shownEffect = await readShownPaymentEffect(db, on("2027-02-20T23:59:59Z"), id, input);
    await expectRefused(
      id,
      () => scope.recordPayment(on("2027-02-21T00:00:01Z"), id, { ...input, shownEffect }),
      "SITUATION_CHANGED",
    );
    const sent = await scope.recordPayment(on("2027-02-20T23:59:59.999Z"), id, { ...input, shownEffect });
    expect(sent.before.state).toBe("SUSPENDED_UNPAID");
  });

  it("aperçu pendant l'essai, envoi le premier jour de grâce : l'état d'avant a changé", async () => {
    const id = await createPro();
    const input = payment();
    const shownEffect = await readShownPaymentEffect(db, on("2027-02-04T23:59:00Z"), id, input);
    await expectRefused(
      id,
      () => scope.recordPayment(on("2027-02-05T00:00:01Z"), id, { ...input, shownEffect }),
      "SITUATION_CHANGED",
    );
  });

  it("formule changée depuis l'aperçu, même échéance : refusé", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const shownEffect = await readShownPaymentEffect(db, now, id, payment());
    await expectRefused(
      id,
      () => scope.recordPayment(now, id, { ...payment({ plan: "WITHOUT_VIDEO" }), shownEffect }),
      "SITUATION_CHANGED",
    );
  });

  it("suspendu à la main depuis l'aperçu : annulation refusée, même échéance", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const { targetId: entryId } = await admin.recordPayment(now, id, payment());
    const shownEffect = await readShownVoidEffect(db, now, id);
    await suspend(id, "2027-01-20");
    await expectRefused(
      id,
      () => scope.voidLastEntry(now, id, { entryId, reason: "Erreur", shownEffect }),
      "SITUATION_CHANGED",
    );
  });

  it("paiement renvoyé après un changement, avec l'ancien aperçu : première réponse, un seul paiement", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const input = payment();
    const shown = { ...input, shownEffect: await readShownPaymentEffect(db, now, id, input) };
    const first = await scope.recordPayment(now, id, shown);
    await suspend(id, "2027-01-21");
    expect(await scope.recordPayment(on("2027-01-22"), id, shown)).toEqual(first);
    expect(await countWritten(id)).toMatchObject({ entries: 1 });
  });

  it("annulation renvoyée, avec l'ancien aperçu : « déjà annulée », pas « changée »", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const { targetId: entryId } = await admin.recordPayment(now, id, payment());
    const voiding = { entryId, reason: "Erreur", shownEffect: await readShownVoidEffect(db, now, id) };
    await scope.voidLastEntry(now, id, voiding);
    await expectRefused(id, () => scope.voidLastEntry(now, id, voiding), "ALREADY_VOIDED");
  });
});

describe("suspendre, réactiver, prolonger, activer la visio : même comparaison sous le verrou (059-n)", () => {
  const scope = forAdmin(db);

  it("suspendre : échéance changée depuis l'affichage", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const shownEffect = await readShownSuspensionEffect(db, now, id);
    await admin.recordPayment(now, id, payment());
    await expectRefused(
      id,
      () => scope.suspend(now, id, { reason: "Litige", shownEffect }),
      "SITUATION_CHANGED",
    );
  });

  it("réactiver : la grâce finit à minuit, heure du Maroc, entre l'affichage et l'envoi", async () => {
    const id = await createPro();
    await suspend(id, "2027-02-01");
    const shownEffect = await readShownReactivationEffect(db, on("2027-02-11T23:59:59Z"), id);
    await expectRefused(
      id,
      () => scope.reactivate(on("2027-02-12T00:00:00Z"), id, { shownEffect }),
      "SITUATION_CHANGED",
    );
    const { after } = await scope.reactivate(on("2027-02-11T23:59:59.999Z"), id, { shownEffect });
    expect(after.state).toBe("GRACE");
  });

  it("déjà faite, avec l'ancien effet : « déjà », pas « changée »", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const suspending = { reason: "Litige", shownEffect: await readShownSuspensionEffect(db, now, id) };
    await scope.suspend(now, id, suspending);
    await expectRefused(id, () => scope.suspend(now, id, suspending), "ALREADY_SUSPENDED");
    const lifting = { shownEffect: await readShownReactivationEffect(db, now, id) };
    await scope.reactivate(now, id, lifting);
    await expectRefused(id, () => scope.reactivate(now, id, lifting), "NOT_SUSPENDED");
  });

  it("prolonger et activer la visio : effet d'une autre situation", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    await admin.recordPayment(now, id, payment({ plan: "WITHOUT_VIDEO" }));
    for (const run of [
      () => scope.grantExtension(now, id, { ...extension(), shownEffect: "autre" }),
      () => scope.activateVideo(now, id, { ...activation(), shownEffect: "autre" }),
    ]) {
      await expectRefused(id, run, "SITUATION_CHANGED");
    }
  });
});

describe("textes libres : 500 caractères au plus (059-m, CA19)", () => {
  it("500 acceptés une fois nettoyés, 501 refusés, pour chaque action", async () => {
    const id = await createPro();
    const now = on("2027-01-20");
    const [longest, tooLong] = ["é".repeat(500), "é".repeat(501)];
    await expectRefused(
      id,
      () => admin.recordPayment(now, id, payment({ note: tooLong })),
      "TEXT_TOO_LONG",
      "note",
    );
    const paid = await admin.recordPayment(now, id, payment({ note: `  ${longest}\u00a0 ` }));
    expect((await db.subscriptionEntry.findUniqueOrThrow({ where: { id: paid.targetId } })).note).toBe(
      longest,
    );
    for (const run of [
      () => admin.grantExtension(now, id, { ...extension(), reason: tooLong }),
      () => admin.activateVideo(now, id, { ...activation(), reason: tooLong }),
      () => admin.voidLastEntry(now, id, { entryId: paid.targetId, reason: tooLong }),
      () => admin.suspend(now, id, { reason: tooLong }),
    ]) {
      await expectRefused(id, run, "TEXT_TOO_LONG", "reason");
    }
    await admin.voidLastEntry(now, id, { entryId: paid.targetId, reason: longest });
    expect(await countWritten(id)).toMatchObject({ voided: 1 });
  });
});

describe("listActions (CA6)", () => {
  it("les plus récentes d'abord, motif de chaque action, accès compris, compte effacé", async () => {
    // Loin dans le futur : ces actions sont les premières du journal, quels que soient les autres tests.
    const id = await createPro("2090-01-05", "Journal");
    const note = payment({ receivedOn: day("2090-01-10"), plan: "WITHOUT_VIDEO", note: "Note" });
    const { targetId: entryId } = await admin.recordPayment(on("2090-01-10"), id, note);
    await admin.voidLastEntry(on("2090-01-11"), id, { entryId, reason: "Erreur" });
    await admin.grantExtension(on("2090-01-12"), id, extension(5));
    await suspend(id, "2090-01-13");
    await admin.reactivate(on("2090-01-14"), id);
    await db.adminAction.create({
      data: { kind: "ACCESS_GRANTED", actorUserId, occurredAt: at("2090-01-15") },
    });
    await db.adminAction.create({
      data: { kind: "PAYMENT_RECORDED", actorUserId, targetId: randomUUID(), occurredAt: at("2090-01-16") },
    });

    const { actions } = await admin.listActions();
    const professional = { id, displayName: "Journal" };
    expect(actions.slice(0, 7)).toMatchObject([
      { kind: "PAYMENT_RECORDED", professional: null, isAccountErased: true, entry: null, reason: null },
      { kind: "ACCESS_GRANTED", professional: null, isAccountErased: false, entry: null, reason: null },
      { kind: "REACTIVATED", professional, statusBefore: "SUSPENDED_MANUALLY", reason: null },
      { kind: "SUSPENDED", professional, statusAfter: "SUSPENDED_MANUALLY", reason: "Litige" },
      { kind: "EXTENSION_GRANTED", entry: { kind: "EXTENSION", days: 5 }, reason: "Geste" },
      { kind: "ENTRY_VOIDED", entry: { kind: "PAYMENT" }, reason: "Erreur" },
      {
        kind: "PAYMENT_RECORDED",
        occurredAt: at("2090-01-10"),
        entry: { kind: "PAYMENT", plan: "WITHOUT_VIDEO", months: 1 },
        isAccountErased: false,
        reason: null,
        dueBefore: day("2090-02-04"),
        dueAfter: day("2090-03-04"),
      },
    ]);
  });

  it("accès écrits par le 059-g : relus dans le journal, sans professionnel ni motif", async () => {
    const { id: userId } = await db.user.create({
      data: { name: "Administrateur", email: `admin-${randomUUID()}@example.com`, twoFactorEnabled: true },
    });
    const { id: secondFactorId } = await db.twoFactor.create({
      data: { userId, secret: "clé de test", backupCodes: "codes de test" },
    });
    const { id: sessionId } = await db.session.create({
      data: { userId, token: randomUUID(), expiresAt: at("2099-01-01") },
    });
    const grant = { sessionId, userId, secondFactorId, verifiedAt: new Date() };
    expect(await grantAdminAccess(db, { ...grant, kind: "SECOND_FACTOR_SET_UP" })).toBe("GRANTED");
    await recordAdminCodeRefused(db, userId);
    expect(await grantAdminAccess(db, { ...grant, kind: "ACCESS_GRANTED" })).toBe("GRANTED");

    const written = await db.adminAction.findMany({ where: { actorUserId: userId }, select: { id: true } });
    const ids = new Set(written.map(({ id }) => id));
    // Écrites à l'heure réelle, donc derrière les actions des autres tests, datées plus tard : on suit les pages.
    const foundById = new Map<string, AdminJournalAction>();
    let journal = await admin.listActions();
    for (;;) {
      for (const action of journal.actions) if (ids.has(action.id)) foundById.set(action.id, action);
      if (!journal.hasOlder) break;
      journal = await admin.listActions({ olderThan: journal.actions.at(-1)!.id });
    }
    const found = [...foundById.values()];
    expect(found.map(({ kind }) => kind).sort()).toEqual([
      "ACCESS_GRANTED",
      "CODE_REFUSED",
      "SECOND_FACTOR_SET_UP",
    ]);
    for (const action of found) {
      expect(action).toMatchObject({
        professional: null,
        isAccountErased: false,
        entry: null,
        reason: null,
        statusBefore: null,
        dueBefore: null,
      });
    }
  });

  it("par pages, sans trou ni doublon, même si des actions s'ajoutent entre deux pages", async () => {
    const refusals = (count: number, date: string) =>
      db.adminAction.createMany({
        data: Array.from({ length: count }, () => ({
          kind: "CODE_REFUSED" as const,
          actorUserId,
          occurredAt: at(date),
        })),
      });
    const idsOf = (page: AdminJournalPage) => page.actions.map(({ id }) => id);
    // Même instant pour toutes : l'ordre tient quand même.
    await refusals(101, "2095-01-01");
    const first = await admin.listActions();
    expect(first).toMatchObject({ hasNewer: false, hasOlder: true });
    await refusals(3, "2095-01-02");
    const second = await admin.listActions({ olderThan: idsOf(first).at(-1)! });
    expect(second).toMatchObject({ hasNewer: true, hasOlder: true });
    const third = await admin.listActions({ olderThan: idsOf(second).at(-1)! });
    expect([first.actions.length, second.actions.length]).toEqual([50, 50]);
    expect(new Set([...idsOf(first), ...idsOf(second), idsOf(third)[0]!]).size).toBe(101);

    // Retour : la même page, puis la première dès qu'il reste moins d'une page plus récente.
    const back = await admin.listActions({ newerThan: idsOf(third)[0]! });
    expect(idsOf(back)).toEqual(idsOf(second));
    expect(back).toMatchObject({ hasNewer: true, hasOlder: true });
    const latest = await admin.listActions();
    expect(await admin.listActions({ newerThan: idsOf(first)[10]! })).toEqual(latest);
    expect(latest).toMatchObject({ hasNewer: false, hasOlder: true });
    expect(latest.actions).toHaveLength(50);
  });

  it("repère inconnu ou illisible, ou rien après lui : la première page", async () => {
    const first = await admin.listActions();
    for (const id of ["", "2", "pas-un-identifiant", randomUUID()]) {
      expect(await admin.listActions({ olderThan: id })).toEqual(first);
      expect(await admin.listActions({ newerThan: id })).toEqual(first);
    }
    const oldest = await db.adminAction.findFirstOrThrow({ orderBy: [{ occurredAt: "asc" }, { id: "asc" }] });
    expect(await admin.listActions({ olderThan: oldest.id })).toEqual(first);
  });
});

describe("compte effacé pendant une lecture", () => {
  /** Appelé avant chaque requête : permet d'effacer un compte entre deux lectures de la même fonction. */
  let beforeQuery: (sql: string) => Promise<void> = async () => {};
  const adapter = new PrismaPg({
    connectionString: inject("migratedDatabaseUrl"),
    options: "-c TimeZone=UTC",
  });
  type Connection = Awaited<ReturnType<typeof adapter.connect>>;
  const intercept = (target: Pick<Connection, "queryRaw">) => {
    const queryRaw = target.queryRaw.bind(target);
    target.queryRaw = async (query) => {
      await beforeQuery(query.sql);
      return queryRaw(query);
    };
  };
  const connect = adapter.connect.bind(adapter);
  adapter.connect = async () => {
    const connection = await connect();
    intercept(connection);
    const startTransaction = connection.startTransaction.bind(connection);
    connection.startTransaction = async (...args) => {
      const transaction = await startTransaction(...args);
      intercept(transaction);
      return transaction;
    };
    return connection;
  };
  const interceptedDb = new PrismaClient({ adapter });
  afterAll(() => interceptedDb.$disconnect());

  /** Compte payé, effacé juste avant la première lecture de `table`. */
  async function createProErasedBeforeReading(table: string) {
    const id = await createPro();
    await admin.recordPayment(on("2027-01-20"), id, payment());
    const { userId } = await db.professional.findUniqueOrThrow({ where: { id } });
    let isErased = false;
    beforeQuery = async (sql) => {
      if (isErased || !sql.includes(`FROM "public"."${table}"`)) return;
      isErased = true;
      await db.user.delete({ where: { id: userId } });
    };
    return { id, wasErased: () => isErased };
  }

  // Une seule vue de la base : le compte tel qu'il était au début, jamais à moitié effacé.
  it.each(["User", "SubscriptionEntry"])("liste et fiche, effacé avant de lire %s", async (table) => {
    const scope = forAdmin(interceptedDb);
    const now = on("2027-01-25");
    const expected = { status: { state: "ACTIVE", dueOn: day("2027-03-04") }, shownPlan: "WITH_VIDEO" };

    const listed = await createProErasedBeforeReading(table);
    const rows = await scope.listProfessionals(now);
    expect(listed.wasErased()).toBe(true);
    expect(rows.find(({ id }) => id === listed.id)).toMatchObject(expected);
    expect((await scope.listProfessionals(now)).some(({ id }) => id === listed.id)).toBe(false);

    const opened = await createProErasedBeforeReading(table);
    expect(await scope.findProfessional(opened.id, now)).toMatchObject(expected);
    expect(opened.wasErased()).toBe(true);
    expect(await scope.findProfessional(opened.id, now)).toBeNull();
  });

  it("journal : l'action reste, avec « compte effacé »", async () => {
    const { id, wasErased } = await createProErasedBeforeReading("Professional");
    const action = await db.adminAction.findFirstOrThrow({ where: { professionalId: id } });
    // Loin dans le futur : première page du journal.
    await db.adminAction.update({ where: { id: action.id }, data: { occurredAt: at("2099-01-01") } });
    const { actions } = await forAdmin(interceptedDb).listActions();
    expect(wasErased()).toBe(true);
    expect(actions.find((line) => line.id === action.id)).toMatchObject({
      professional: null,
      isAccountErased: true,
    });
  });
});

describe("aucune donnée de client (CA7)", () => {
  const ALLOWED_TABLES = [
    "AdminAction",
    "Professional",
    "SubscriptionEntry",
    "SubscriptionNotice",
    "SubscriptionSuspension",
    "UsageEvent",
    "User",
  ];
  const queries: string[] = [];
  const watchedDb = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: inject("migratedDatabaseUrl"),
      options: "-c TimeZone=UTC",
    }),
    log: [{ emit: "event", level: "query" }],
  });
  watchedDb.$on("query", ({ query }) => queries.push(query));
  afterAll(() => watchedDb.$disconnect());

  const tablesOf = (sql: readonly string[]) => [
    ...new Set(
      sql.flatMap((query) =>
        [...query.matchAll(/(?:FROM|JOIN|INTO|UPDATE)\s+(?:"public"\.)?"(\w+)"/gi)].map((match) => match[1]!),
      ),
    ),
  ];

  const witness = { name: "Témoin Client", phone: "+212655443322", booked: "Témoin Réservé" };
  let professionalId: string;
  let secrets: string[];

  beforeAll(async () => {
    professionalId = await createPro();
    const client = await db.client.create({
      data: { professionalId, displayName: witness.name, phoneE164: witness.phone },
    });
    const appointment = await db.appointment.create({
      data: {
        ...testAppointmentData(professionalId, client.id, at("2027-01-15")),
        bookedName: witness.booked,
      },
    });
    const reminder = await db.reminder.create({
      data: {
        appointmentId: appointment.id,
        kind: "DAY_BEFORE",
        dueAt: at("2027-01-14"),
        templateName: "rappel",
        locale: "fr",
      },
    });
    const refId = `message-${randomUUID()}`;
    await db.usageEvent.createMany({
      data: [
        { professionalId, kind: "WA_UTILITY", quantity: 1, refId },
        { professionalId, kind: "VIDEO_PARTICIPANT_MINUTES", quantity: 30, refId: appointment.id },
      ],
    });
    secrets = [...Object.values(witness), client.id, appointment.id, reminder.id, refId];
  });

  it("témoin : le relevé voit bien une lecture de clients et de rendez-vous", async () => {
    queries.length = 0;
    await watchedDb.professional.findUnique({
      where: { id: professionalId },
      select: { clients: true, appointments: true, usageEvents: true },
    });
    expect(tablesOf(queries)).toEqual(expect.arrayContaining(["Client", "Appointment", "UsageEvent"]));
    expect(queries.join("\n")).toContain("refId");
  });

  it("toutes les fonctions : ni valeur, ni identifiant, ni table de client ; journal jamais modifié", async () => {
    const watched = forAdminUpToDate(watchedDb);
    const now = on("2027-02-15");
    queries.length = 0;
    const calls: Record<keyof typeof watched, () => Promise<unknown>> = {
      listProfessionals: () => watched.listProfessionals(now),
      recordPayment: () =>
        watched.recordPayment(
          now,
          professionalId,
          payment({ plan: "WITHOUT_VIDEO", receivedOn: day("2027-02-15") }),
        ),
      grantExtension: () => watched.grantExtension(now, professionalId, extension()),
      activateVideo: () => watched.activateVideo(now, professionalId, activation()),
      voidLastEntry: async () => {
        const record = await watched.findProfessional(professionalId, now);
        return watched.voidLastEntry(now, professionalId, {
          entryId: record!.voidableEntryId!,
          reason: "Erreur",
        });
      },
      suspend: () => watched.suspend(now, professionalId, { reason: "Litige" }),
      reactivate: () => watched.reactivate(now, professionalId),
      findProfessional: () => watched.findProfessional(professionalId, now),
      listActions: () => watched.listActions(),
    };
    // Une fonction ajoutée sans être appelée ici ne passe pas inaperçue.
    expect(Object.keys(calls).sort()).toEqual(Object.keys(watched).sort());
    const outputs: unknown[] = [];
    for (const call of Object.values(calls)) outputs.push(await call());

    const answer = JSON.stringify(outputs);
    expect(answer).toContain(professionalId);
    for (const secret of secrets) expect(answer).not.toContain(secret);

    const sql = queries.join("\n");
    expect(tablesOf(queries).sort()).toEqual(ALLOWED_TABLES);
    expect(sql).not.toMatch(/"(Client|Appointment|Reminder|AccessLink|refId)"/);
    expect(sql).not.toMatch(/(UPDATE|DELETE FROM)\s+(?:"public"\.)?"AdminAction"/i);
  });

  it("la liste : quatre requêtes, quel que soit le nombre de professionnels", async () => {
    queries.length = 0;
    const rows = await forAdmin(watchedDb).listProfessionals(on("2027-02-15"));
    expect(rows.length).toBeGreaterThan(4);
    expect(queries.filter((query) => query.startsWith("SELECT"))).toHaveLength(4);
  });

  it("le journal : quatre requêtes par page, quel que soit le nombre d'actions", async () => {
    const first = await forAdmin(watchedDb).listActions();
    expect(first.hasOlder).toBe(true);
    queries.length = 0;
    await forAdmin(watchedDb).listActions({ olderThan: first.actions.at(-1)!.id });
    expect(queries.filter((query) => query.startsWith("SELECT"))).toHaveLength(4);
  });
});
