import { readdirSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { SlotTakenError, isSlotOverlapError } from "./errors";
import { forProfessional } from "./professional-scope";
import { createTestProfessional, testAppointmentData } from "./testing";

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
    // 14 tables avec un `id` depuis le ticket 027-f (`AuthCodeMessage`).
    expect(ids).toHaveLength(14);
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
      clientTimeZone: "Africa/Casablanca",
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
      clientTimeZone: "Europe/Paris",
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
          clientTimeZone: "Africa/Casablanca",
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
      clientTimeZone: "Africa/Casablanca",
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
