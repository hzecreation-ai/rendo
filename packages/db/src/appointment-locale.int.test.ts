import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { getAppointmentLocale } from "./appointment-locale";
import { createDbClient } from "./client";
import type { Locale } from "./generated/prisma/client";
import { createTestProfessional, testAppointmentData } from "./testing";

// Tickets 018 et 021-e : langue du rendez-vous = `locale` du rappel `DAY_BEFORE` (architecture, partie 5.2).
const db = createDbClient(inject("migratedDatabaseUrl"));

let professionalId: string;
let clientId: string;

beforeAll(async () => {
  const pro = await createTestProfessional(db);
  professionalId = pro.id;
  const client = await db.client.create({
    data: { professionalId, displayName: "Client test", phoneE164: "+212600000971" },
  });
  clientId = client.id;
});

afterAll(async () => {
  await db.$disconnect();
});

let nextDay = 0;

/** Rendez-vous avec ses deux rappels : `DAY_BEFORE` dans `dayBeforeLocale`, `HOUR_BEFORE` dans `hourBeforeLocale`. */
async function appointmentWithReminders(dayBeforeLocale: Locale | null, hourBeforeLocale: Locale = "fr") {
  nextDay += 1;
  const startsAt = new Date(Date.UTC(2027, 1, nextDay, 10));
  const appointment = await db.appointment.create({
    data: testAppointmentData(professionalId, clientId, startsAt),
  });
  const reminders = [
    ...(dayBeforeLocale ? [{ kind: "DAY_BEFORE" as const, locale: dayBeforeLocale }] : []),
    { kind: "HOUR_BEFORE" as const, locale: hourBeforeLocale },
  ];
  await db.reminder.createMany({
    data: reminders.map(({ kind, locale }) => ({
      appointmentId: appointment.id,
      kind,
      locale,
      templateName: "rappel_visio",
      dueAt: startsAt,
    })),
  });
  return appointment.id;
}

describe("langue du rendez-vous", () => {
  it("est celle du rappel de la veille, en arabe comme en français", async () => {
    expect(await getAppointmentLocale(db, await appointmentWithReminders("ar"))).toBe("ar");
    expect(await getAppointmentLocale(db, await appointmentWithReminders("fr"))).toBe("fr");
  });

  it("ne lit que le rappel de la veille, pas celui d'une heure avant", async () => {
    expect(await getAppointmentLocale(db, await appointmentWithReminders("ar", "fr"))).toBe("ar");
  });

  it("est inconnue sans rappel de la veille", async () => {
    expect(await getAppointmentLocale(db, await appointmentWithReminders(null, "ar"))).toBeNull();
  });

  it("est inconnue pour un rendez-vous inconnu ou un identifiant mal formé, sans erreur", async () => {
    expect(await getAppointmentLocale(db, randomUUID())).toBeNull();
    expect(await getAppointmentLocale(db, "pas-un-identifiant")).toBeNull();
    expect(await getAppointmentLocale(db, "")).toBeNull();
  });
});
