import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { SlotTakenError, isSlotOverlapError } from "./errors";
import { forProfessional } from "./professional-scope";
import {
  createTestProfessional,
  testAppointmentData,
  testExtensionData,
  testPaymentData,
  testVideoActivationData,
} from "./testing";

// Tests d'intégration du schéma (ticket 002, CA1 à CA3 et CA7), sur la base jetable migrée par
// `vitest-global-setup.ts`.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const at = (iso: string) => new Date(iso);

async function proWithClient() {
  const professional = await createTestProfessional(db);
  const client = await db.client.create({
    data: { professionalId: professional.id, displayName: "Client", phoneE164: "+212600000001" },
  });
  return { professional, client, scope: forProfessional(db, professional.id) };
}

describe("migrations (CA7)", () => {
  it("toutes les migrations du dépôt sont appliquées sur la base vide", async () => {
    const migrationsDir = path.resolve(import.meta.dirname, "../prisma/migrations");
    const expected = readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    const applied = await db.$queryRaw<{ migration_name: string; finished_at: Date | null }[]>`
      SELECT migration_name, finished_at FROM "_prisma_migrations" ORDER BY migration_name`;
    expect(applied.map((row) => row.migration_name)).toEqual(expected);
    expect(applied.every((row) => row.finished_at !== null)).toBe(true);
  });

  it("l'extension btree_gist est active", async () => {
    const rows = await db.$queryRaw<{ extname: string }[]>`
      SELECT extname FROM pg_extension WHERE extname = 'btree_gist'`;
    expect(rows).toHaveLength(1);
  });

  it("les instants sont en timestamptz et les identifiants en UUID", async () => {
    const columns = await db.$queryRaw<{ table_name: string; column_name: string; data_type: string }[]>`
      SELECT table_name, column_name, data_type FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'`;
    const timestamps = columns.filter((column) => column.data_type.startsWith("timestamp"));
    expect(timestamps.length).toBeGreaterThan(10);
    expect(timestamps.filter((column) => column.data_type !== "timestamp with time zone")).toEqual([]);
    const ids = columns.filter((column) => column.column_name === "id");
    // 19 tables avec un `id` depuis le ticket 059-b (abonnement, journal, second facteur).
    expect(ids).toHaveLength(19);
    expect(ids.filter((column) => column.data_type !== "uuid")).toEqual([]);
  });
});

describe("valeurs par défaut et champs obligatoires (CA1, CA1 bis)", () => {
  it("un nouveau professionnel a le thème CLAY, le fuseau de Casablanca, le français et 60 minutes", async () => {
    const professional = await createTestProfessional(db);
    expect(professional.theme).toBe("CLAY");
    expect(professional.timeZone).toBe("Africa/Casablanca");
    expect(professional.locale).toBe("fr");
    expect(professional.appointmentDurationMin).toBe(60);
    expect(professional.deletionRequestedAt).toBeNull();
    expect(professional).not.toHaveProperty("defaultMode");
  });

  it("la base elle-même met CLAY par défaut, même pour une ligne écrite hors de Prisma (QA)", async () => {
    // Prisma remplit lui-même `@default(CLAY)` : ce test vérifie aussi la valeur par défaut de la colonne.
    const user = await db.user.create({ data: { name: "Brut", email: `brut-${Date.now()}@example.com` } });
    const rows = await db.$queryRaw<{ theme: string }[]>`
      INSERT INTO "Professional" ("id", "userId", "displayName", "profession", "slug")
      VALUES (gen_random_uuid(), ${user.id}::uuid, 'Brut', 'Coach', ${`brut-${user.id}`})
      RETURNING "theme"::text AS "theme"`;
    expect(rows).toEqual([{ theme: "CLAY" }]);
    const defaults = await db.$queryRaw<{ column_default: string | null; is_nullable: string }[]>`
      SELECT column_default, is_nullable FROM information_schema.columns
      WHERE table_name = 'Professional' AND column_name = 'theme'`;
    expect(defaults).toEqual([{ column_default: `'CLAY'::"Theme"`, is_nullable: "NO" }]);
  });

  it("le thème n'accepte que les trois valeurs prévues", async () => {
    const professional = await createTestProfessional(db);
    await expect(
      db.$executeRaw`UPDATE "Professional" SET "theme" = 'PINK'::"Theme" WHERE "id" = ${professional.id}::uuid`,
    ).rejects.toThrow();
    await expect(
      db.$executeRaw`UPDATE "Professional" SET "theme" = NULL WHERE "id" = ${professional.id}::uuid`,
    ).rejects.toThrow();
  });

  it("une plage a un mode obligatoire (visio ou sur place)", async () => {
    const professional = await createTestProfessional(db);
    await expect(
      db.$executeRaw`INSERT INTO "WeeklyAvailability" ("id", "professionalId", "weekday", "startLocal", "endLocal")
        VALUES (gen_random_uuid(), ${professional.id}::uuid, 1, '09:00', '12:00')`,
    ).rejects.toThrow();
    const scope = forProfessional(db, professional.id);
    const video = await scope.createWeeklyAvailability({
      weekday: 1,
      startLocal: "09:00",
      endLocal: "12:00",
      mode: "VIDEO",
    });
    const inPerson = await scope.createWeeklyAvailability({
      weekday: 1,
      startLocal: "14:00",
      endLocal: "24:00",
      mode: "IN_PERSON",
    });
    expect([video.mode, inPerson.mode]).toEqual(["VIDEO", "IN_PERSON"]);
  });

  it.each([
    ["jour hors de 0 à 6", 7, "09:00", "10:00"],
    ["jour négatif", -1, "09:00", "10:00"],
    ["heure mal écrite", 1, "9:00", "10:00"],
    ["heure impossible", 1, "25:00", "26:00"],
    ["début après la fin", 1, "12:00", "09:00"],
    ["début égal à la fin", 1, "09:00", "09:00"],
  ])("une plage incohérente est refusée : %s", async (_label, weekday, startLocal, endLocal) => {
    const professional = await createTestProfessional(db);
    await expect(
      forProfessional(db, professional.id).createWeeklyAvailability({
        weekday,
        startLocal,
        endLocal,
        mode: "VIDEO",
      }),
    ).rejects.toThrow();
  });

  it("le mode est gardé sur le rendez-vous, même si la plage change ensuite", async () => {
    const { professional, client, scope } = await proWithClient();
    const availability = await scope.createWeeklyAvailability({
      weekday: 1,
      startLocal: "09:00",
      endLocal: "12:00",
      mode: "IN_PERSON",
    });
    const appointment = await scope.createAppointment({
      clientId: client.id,
      startsAt: at("2031-03-03T09:00:00Z"),
      endsAt: at("2031-03-03T10:00:00Z"),
      mode: availability.mode,
      bookedName: "Client test",
    });
    await db.weeklyAvailability.update({ where: { id: availability.id }, data: { mode: "VIDEO" } });
    expect((await scope.getAppointment(appointment.id))?.mode).toBe("IN_PERSON");
    expect(appointment.professionalId).toBe(professional.id);
  });
});

describe("contrainte anti-chevauchement (CA2)", () => {
  it("la seconde réservation qui chevauche échoue avec l'erreur métier « créneau pris »", async () => {
    const { client, scope } = await proWithClient();
    const first = {
      clientId: client.id,
      startsAt: at("2030-01-07T10:00:00Z"),
      endsAt: at("2030-01-07T11:00:00Z"),
      mode: "VIDEO" as const,
      bookedName: "Client test",
    };
    await scope.createAppointment(first);
    await expect(
      scope.createAppointment({
        ...first,
        startsAt: at("2030-01-07T10:30:00Z"),
        endsAt: at("2030-01-07T11:30:00Z"),
      }),
    ).rejects.toBeInstanceOf(SlotTakenError);
    // Le même créneau exactement, et un créneau qui englobe le premier.
    await expect(scope.createAppointment(first)).rejects.toBeInstanceOf(SlotTakenError);
    await expect(
      scope.createAppointment({
        ...first,
        startsAt: at("2030-01-07T09:00:00Z"),
        endsAt: at("2030-01-07T12:00:00Z"),
      }),
    ).rejects.toBeInstanceOf(SlotTakenError);
    expect(await scope.listAppointments()).toHaveLength(1);
  });

  it("deux réservations simultanées du même créneau : une seule passe, l'autre reçoit « créneau pris » (QA)", async () => {
    const { professional, scope } = await proWithClient();
    const other = await db.client.create({
      data: { professionalId: professional.id, displayName: "Autre client", phoneE164: "+212600000002" },
    });
    const clientIds = (await scope.listClients()).map((client) => client.id);
    expect(clientIds).toContain(other.id);
    // Lancées en même temps, sur deux connexions : la vérification se fait dans la base, pas dans le code.
    const results = await Promise.allSettled(
      clientIds.map((clientId) =>
        scope.createAppointment({
          clientId,
          startsAt: at("2030-01-14T10:00:00Z"),
          endsAt: at("2030-01-14T11:00:00Z"),
          mode: "VIDEO",
          bookedName: "Client test",
        }),
      ),
    );
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.filter((result) => result.status === "rejected");
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(SlotTakenError);
    expect(await scope.listAppointments()).toHaveLength(1);
  });

  it("un rendez-vous NO_SHOW garde son créneau occupé (seul CANCELLED le libère) (QA)", async () => {
    const { professional, client } = await proWithClient();
    const data = testAppointmentData(professional.id, client.id, at("2030-01-15T10:00:00Z"));
    await db.appointment.create({ data: { ...data, status: "NO_SHOW" } });
    const error = await db.appointment.create({ data }).catch((caught: unknown) => caught);
    expect(isSlotOverlapError(error)).toBe(true);
  });

  it("l'erreur brute de la base est bien reconnue comme un chevauchement", async () => {
    const { professional, client } = await proWithClient();
    const data = testAppointmentData(professional.id, client.id, at("2030-01-08T10:00:00Z"));
    await db.appointment.create({ data });
    const error = await db.appointment.create({ data }).catch((caught: unknown) => caught);
    expect(isSlotOverlapError(error)).toBe(true);
  });

  it("deux rendez-vous qui se suivent (fin = début) sont acceptés", async () => {
    const { professional, client } = await proWithClient();
    await db.appointment.create({
      data: testAppointmentData(professional.id, client.id, at("2030-01-09T10:00Z")),
    });
    await expect(
      db.appointment.create({
        data: testAppointmentData(professional.id, client.id, at("2030-01-09T11:00Z")),
      }),
    ).resolves.toBeDefined();
  });

  it("un rendez-vous annulé libère le créneau", async () => {
    const { client, scope } = await proWithClient();
    const booking = {
      clientId: client.id,
      startsAt: at("2030-01-10T10:00:00Z"),
      endsAt: at("2030-01-10T11:00:00Z"),
      mode: "VIDEO" as const,
      bookedName: "Client test",
    };
    const first = await scope.createAppointment(booking);
    await scope.updateAppointmentStatus(first.id, {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancelledBy: "CLIENT",
    });
    const second = await scope.createAppointment(booking);
    expect(second.status).toBe("BOOKED");
    // Remettre l'ancien rendez-vous en place sur un créneau repris est refusé.
    await expect(scope.updateAppointmentStatus(first.id, { status: "BOOKED" })).rejects.toBeInstanceOf(
      SlotTakenError,
    );
  });

  it("deux professionnels différents peuvent avoir un rendez-vous à la même heure", async () => {
    const a = await proWithClient();
    const b = await proWithClient();
    const startsAt = at("2030-01-11T10:00:00Z");
    await db.appointment.create({ data: testAppointmentData(a.professional.id, a.client.id, startsAt) });
    await expect(
      db.appointment.create({ data: testAppointmentData(b.professional.id, b.client.id, startsAt) }),
    ).resolves.toBeDefined();
  });

  it("un rendez-vous qui finit avant de commencer est refusé", async () => {
    const { professional, client } = await proWithClient();
    await expect(
      db.appointment.create({
        data: testAppointmentData(professional.id, client.id, at("2030-01-12T10:00Z"), 0),
      }),
    ).rejects.toThrow();
  });

  it("la base refuse un rendez-vous qui vise le client d'un autre professionnel", async () => {
    const a = await proWithClient();
    const b = await proWithClient();
    await expect(
      db.appointment.create({
        data: testAppointmentData(a.professional.id, b.client.id, at("2030-01-13T10:00Z")),
      }),
    ).rejects.toThrow();
  });
});

describe("contraintes d'unicité (CA3)", () => {
  it("Professional.slug est unique", async () => {
    const first = await createTestProfessional(db);
    await expect(createTestProfessional(db, { slug: first.slug })).rejects.toThrow();
  });

  it("Professional.userId est unique", async () => {
    const first = await createTestProfessional(db);
    await expect(
      db.professional.create({
        data: { userId: first.userId, displayName: "Doublon", profession: "Coach", slug: `slug-${first.id}` },
      }),
    ).rejects.toThrow();
  });

  it("un même numéro n'a qu'une fiche par professionnel, mais peut exister chez un autre", async () => {
    const a = await proWithClient();
    const b = await createTestProfessional(db);
    await expect(
      db.client.create({
        data: { professionalId: a.professional.id, displayName: "Doublon", phoneE164: a.client.phoneE164 },
      }),
    ).rejects.toThrow();
    await expect(
      db.client.create({
        data: { professionalId: b.id, displayName: "Autre", phoneE164: a.client.phoneE164 },
      }),
    ).resolves.toBeDefined();
  });

  it("un seul message de chaque type par rendez-vous", async () => {
    const { professional, client } = await proWithClient();
    const appointment = await db.appointment.create({
      data: testAppointmentData(professional.id, client.id, at("2030-02-01T10:00:00Z")),
    });
    const reminder = {
      appointmentId: appointment.id,
      kind: "CANCELLED_BY_PROFESSIONAL" as const,
      templateName: "annulation_par_le_professionnel",
      locale: "fr" as const,
      dueAt: new Date(),
    };
    await db.reminder.create({ data: reminder });
    await expect(db.reminder.create({ data: reminder })).rejects.toThrow();
    await expect(
      db.reminder.create({ data: { ...reminder, kind: "DAY_BEFORE", templateName: "rappel_visio" } }),
    ).resolves.toBeDefined();
  });

  it("un webhook (fournisseur, identifiant) n'est enregistré qu'une fois ; le type est gardé", async () => {
    const externalId = `wamid.${Date.now()}`;
    const saved = await db.processedWebhook.create({
      data: { provider: "WHATSAPP", externalId, kind: "INBOUND_TEXT" },
    });
    expect(saved.kind).toBe("INBOUND_TEXT");
    await expect(
      db.processedWebhook.create({ data: { provider: "WHATSAPP", externalId, kind: "STATUS" } }),
    ).rejects.toThrow();
    await expect(
      db.processedWebhook.create({ data: { provider: "LIVEKIT", externalId, kind: "LIVEKIT_EVENT" } }),
    ).resolves.toBeDefined();
  });

  it("le nombre de tentatives d'un message reste entre 0 et 3", async () => {
    const { professional, client } = await proWithClient();
    const appointment = await db.appointment.create({
      data: testAppointmentData(professional.id, client.id, at("2030-02-02T10:00:00Z")),
    });
    await expect(
      db.reminder.create({
        data: {
          appointmentId: appointment.id,
          kind: "DAY_BEFORE",
          templateName: "rappel_visio",
          locale: "ar",
          dueAt: new Date(),
          attempts: 4,
        },
      }),
    ).rejects.toThrow();
  });
});

describe("registre de l'abonnement (ticket 059-b, CA3)", () => {
  type EntryOverrides = Parameters<typeof testPaymentData>[1];

  it("un paiement complet est accepté, au mois comme à l'année, sans ou avec visio, avec ou sans note", async () => {
    const { id } = await createTestProfessional(db);
    const first = await db.subscriptionEntry.create({ data: testPaymentData(id) });
    const second = await db.subscriptionEntry.create({
      data: testPaymentData(id, {
        plan: "WITHOUT_VIDEO",
        months: 12,
        method: "BANK_TRANSFER",
        note: "Reçu au bureau",
      }),
    });
    expect(second.number).toBeGreaterThan(first.number);
    expect(first).toMatchObject({ voidedAt: null, voidReason: null, note: null });
  });

  it.each<[string, EntryOverrides]>([
    ["sans formule", { plan: null }],
    ["sans montant", { amountCentimes: null }],
    ["montant à zéro", { amountCentimes: 0 }],
    ["montant négatif", { amountCentimes: -1 }],
    ["sans monnaie", { currency: null }],
    ["sans moyen", { method: null }],
    ["sans durée", { months: null }],
    ["durée de 3 mois", { months: 3 }],
    ["durée de 0 mois", { months: 0 }],
    ["sans date de réception", { receivedOn: null }],
    ["avec des jours offerts", { days: 10 }],
    ["avec un motif de prolongation", { reason: "Geste commercial" }],
  ])("un paiement est refusé : %s", async (_label, overrides) => {
    const { id } = await createTestProfessional(db);
    await expect(db.subscriptionEntry.create({ data: testPaymentData(id, overrides) })).rejects.toThrow(
      "SubscriptionEntry_payment_fields_check",
    );
  });

  it.each([1, 365])("une prolongation de %i jour(s) est acceptée", async (days) => {
    const { id } = await createTestProfessional(db);
    await expect(
      db.subscriptionEntry.create({ data: testExtensionData(id, { days }) }),
    ).resolves.toMatchObject({ days });
  });

  it.each<[string, EntryOverrides]>([
    ["0 jour", { days: 0 }],
    ["366 jours", { days: 366 }],
    ["sans nombre de jours", { days: null }],
    ["sans motif", { reason: null }],
    ["motif vide", { reason: "" }],
    ["motif fait d'espaces", { reason: " \n\t " }],
    ["avec une formule", { plan: "WITH_VIDEO" }],
    ["avec une durée", { months: 1 }],
    ["avec un montant", { amountCentimes: 100 }],
    ["avec une monnaie", { currency: "MAD" }],
    ["avec un moyen", { method: "CASH" }],
    ["avec une date de réception", { receivedOn: at("2030-05-02T00:00:00Z") }],
    ["avec une note", { note: "Note" }],
  ])("une prolongation est refusée : %s", async (_label, overrides) => {
    const { id } = await createTestProfessional(db);
    await expect(db.subscriptionEntry.create({ data: testExtensionData(id, overrides) })).rejects.toThrow(
      "SubscriptionEntry_extension_fields_check",
    );
  });

  it("la base ne choisit jamais la formule d'un paiement, même écrit hors de Prisma", async () => {
    const defaults = await db.$queryRaw<{ column_default: string | null }[]>`
      SELECT column_default FROM information_schema.columns
      WHERE table_name = 'SubscriptionEntry' AND column_name = 'plan'`;
    expect(defaults).toEqual([{ column_default: null }]);
  });

  it("une activation de la visio est acceptée avec son seul motif", async () => {
    const { id } = await createTestProfessional(db);
    await expect(db.subscriptionEntry.create({ data: testVideoActivationData(id) })).resolves.toMatchObject({
      kind: "VIDEO_ACTIVATED",
      plan: null,
      amountCentimes: null,
    });
  });

  it.each<[string, EntryOverrides]>([
    ["sans motif", { reason: null }],
    ["motif vide", { reason: "" }],
    ["motif fait d'espaces", { reason: " \n\t " }],
    ["avec une formule", { plan: "WITH_VIDEO" }],
    ["avec une durée", { months: 1 }],
    ["avec un montant", { amountCentimes: 100 }],
    ["avec une monnaie", { currency: "MAD" }],
    ["avec un moyen", { method: "CASH" }],
    ["avec une date de réception", { receivedOn: at("2030-05-02T00:00:00Z") }],
    ["avec une note", { note: "Note" }],
    ["avec des jours offerts", { days: 10 }],
  ])("une activation de la visio est refusée : %s", async (_label, overrides) => {
    const { id } = await createTestProfessional(db);
    await expect(
      db.subscriptionEntry.create({ data: testVideoActivationData(id, overrides) }),
    ).rejects.toThrow("SubscriptionEntry_video_activated_fields_check");
  });

  it("une même clé d'envoi ne note qu'une ligne, même en deux envois simultanés", async () => {
    const { id } = await createTestProfessional(db);
    const submissionKey = randomUUID();
    const results = await Promise.allSettled([
      db.subscriptionEntry.create({ data: testPaymentData(id, { submissionKey }) }),
      db.subscriptionEntry.create({ data: testExtensionData(id, { submissionKey }) }),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await db.subscriptionEntry.count({ where: { submissionKey } })).toBe(1);
  });

  it("une annulation demande une date et un motif", async () => {
    const { id } = await createTestProfessional(db);
    const { id: entryId } = await db.subscriptionEntry.create({ data: testPaymentData(id) });
    const update = (data: { voidedAt?: Date; voidReason?: string }) =>
      db.subscriptionEntry.update({ where: { id: entryId }, data });
    const voidedAt = at("2030-05-03T10:00:00Z");
    await expect(update({ voidedAt })).rejects.toThrow("SubscriptionEntry_void_check");
    await expect(update({ voidedAt, voidReason: "  " })).rejects.toThrow("SubscriptionEntry_void_check");
    await expect(update({ voidReason: "Erreur" })).rejects.toThrow("SubscriptionEntry_void_check");
    await expect(update({ voidedAt, voidReason: "Erreur de durée" })).resolves.toMatchObject({ voidedAt });
  });

  it("sans compte, seul un paiement sans texte libre est accepté", async () => {
    const orphan = { professionalId: null };
    await expect(
      db.subscriptionEntry.create({ data: { ...testPaymentData(""), ...orphan } }),
    ).resolves.toMatchObject(orphan);
    for (const data of [
      { ...testPaymentData(""), ...orphan, note: "Note" },
      { ...testPaymentData(""), ...orphan, voidedAt: new Date(), voidReason: "Erreur" },
      { ...testExtensionData(""), ...orphan },
      { ...testVideoActivationData(""), ...orphan },
    ]) {
      await expect(db.subscriptionEntry.create({ data })).rejects.toThrow(
        "SubscriptionEntry_erased_account_check",
      );
    }
  });
});

describe("suspensions, e-mails et second facteur (ticket 059-b, CA1 et CA3)", () => {
  it("une seule suspension ouverte par professionnel ; une nouvelle est possible une fois la première levée", async () => {
    const [a, b] = [await createTestProfessional(db), await createTestProfessional(db)];
    const suspend = (professionalId: string) =>
      db.subscriptionSuspension.create({ data: { professionalId, reason: "Demande du porteur" } });
    const results = await Promise.allSettled([suspend(a.id), suspend(a.id)]);
    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    await expect(suspend(b.id)).resolves.toBeDefined();

    await db.subscriptionSuspension.updateMany({
      where: { professionalId: a.id },
      data: { liftedAt: new Date(Date.now() + 1000) },
    });
    await expect(suspend(a.id)).resolves.toMatchObject({ liftedAt: null });
    expect(await db.subscriptionSuspension.count({ where: { professionalId: a.id } })).toBe(2);
  });

  it("une suspension sans motif, ou levée avant d'avoir commencé, est refusée", async () => {
    const { id: professionalId } = await createTestProfessional(db);
    await expect(
      db.subscriptionSuspension.create({ data: { professionalId, reason: "  " } }),
    ).rejects.toThrow("SubscriptionSuspension_reason_check");
    await expect(
      db.subscriptionSuspension.create({
        data: {
          professionalId,
          reason: "Motif",
          suspendedAt: at("2030-05-02T10:00:00Z"),
          liftedAt: at("2030-05-02T09:00:00Z"),
        },
      }),
    ).rejects.toThrow("SubscriptionSuspension_dates_check");
  });

  it("un e-mail d'abonnement n'est réservé qu'une fois par professionnel, genre et événement ; trois essais au plus", async () => {
    const [a, b] = [await createTestProfessional(db), await createTestProfessional(db)];
    const notice = { professionalId: a.id, kind: "REMINDER_7" as const, eventKey: "2030-06-01" };
    const saved = await db.subscriptionNotice.create({ data: notice });
    expect(saved).toMatchObject({ status: "PLANNED", attempts: 0, lastAttemptAt: null, sentAt: null });
    await expect(db.subscriptionNotice.create({ data: notice })).rejects.toThrow();
    for (const other of [
      { ...notice, professionalId: b.id },
      { ...notice, kind: "REMINDER_1" as const },
      { ...notice, eventKey: "2030-07-01" },
    ]) {
      await expect(db.subscriptionNotice.create({ data: other })).resolves.toBeDefined();
    }
    const setAttempts = (attempts: number) =>
      db.subscriptionNotice.update({ where: { id: saved.id }, data: { attempts } });
    await expect(setAttempts(3)).resolves.toBeDefined();
    await expect(setAttempts(4)).rejects.toThrow("SubscriptionNotice_attempts_check");
  });

  it("une personne a au plus un second facteur ; il n'est pas activé par défaut", async () => {
    const { userId } = await createTestProfessional(db);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).twoFactorEnabled).toBe(false);
    const data = { userId, secret: "chiffre", backupCodes: "chiffre" };
    expect(await db.twoFactor.create({ data })).toMatchObject({
      verified: true,
      failedVerificationCount: 0,
      lockedUntil: null,
    });
    await expect(db.twoFactor.create({ data })).rejects.toThrow();
  });
});

describe("valeurs extrêmes", () => {
  it("un nom très long, en alphabet arabe et latin, est gardé tel quel", async () => {
    const { scope } = await proWithClient();
    const longName = `${"عبد الرحمن بن محمد الإدريسي ".repeat(20)}Jean-Baptiste de La Fontaine-Saint-Exupéry`;
    const client = await scope.findOrCreateClient({ displayName: longName, phoneE164: "+212600000999" });
    expect((await scope.getClient(client.id))?.displayName).toBe(longName);
  });

  it.each([
    ["marocain", "+212612345678"],
    ["français", "+33639980101"],
    ["canadien", "+15145550101"],
    ["le plus long permis (15 chiffres)", "+123456789012345"],
  ])("un numéro %s au format E.164 est accepté", async (_label, phoneE164) => {
    const { scope } = await proWithClient();
    await expect(scope.findOrCreateClient({ displayName: "Client", phoneE164 })).resolves.toMatchObject({
      phoneE164,
    });
  });

  it.each([
    ["sans le +", "212612345678"],
    ["numéro local", "0612345678"],
    ["avec des espaces", "+212 6 12 34 56 78"],
    ["trop long", "+1234567890123456"],
    ["vide", ""],
  ])("un numéro mal écrit est refusé : %s", async (_label, phoneE164) => {
    const { scope } = await proWithClient();
    await expect(scope.findOrCreateClient({ displayName: "Client", phoneE164 })).rejects.toThrow();
  });
});
