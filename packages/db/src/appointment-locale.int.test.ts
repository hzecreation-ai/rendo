import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { getAppointmentLocale } from "./appointment-locale";
import { createDbClient } from "./client";
import { createTestProfessional, testAppointmentData } from "./testing";

// Tickets 018 et 021-e : langue du rendez-vous = `locale` du rappel `DAY_BEFORE` (architecture 5.2).
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

async function appointmentWith(reminders: { kind: "DAY_BEFORE" | "HOUR_BEFORE"; locale: "fr" | "ar" }[]) {
  const pro = await createTestProfessional(db);
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client", phoneE164: "+212600000201" },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(pro.id, client.id, new Date("2031-04-01T10:00:00Z")),
  });
  for (const reminder of reminders) {
    await db.reminder.create({
      data: {
        appointmentId: appointment.id,
        kind: reminder.kind,
        locale: reminder.locale,
        templateName: "rappel_sur_place",
        dueAt: new Date("2031-03-31T10:00:00Z"),
        status: "PLANNED",
      },
    });
  }
  return appointment.id;
}

describe("getAppointmentLocale", () => {
  it("lit la langue du rappel de la veille", async () => {
    const id = await appointmentWith([
      { kind: "DAY_BEFORE", locale: "ar" },
      { kind: "HOUR_BEFORE", locale: "fr" },
    ]);
    expect(await getAppointmentLocale(db, id)).toBe("ar");
  });

  it("français aussi", async () => {
    const id = await appointmentWith([{ kind: "DAY_BEFORE", locale: "fr" }]);
    expect(await getAppointmentLocale(db, id)).toBe("fr");
  });

  it("sans rappel de la veille : null (jamais la langue d'un autre rappel)", async () => {
    const id = await appointmentWith([{ kind: "HOUR_BEFORE", locale: "ar" }]);
    expect(await getAppointmentLocale(db, id)).toBeNull();
  });

  it("identifiant inconnu ou mal formé : null, sans requête en erreur", async () => {
    expect(await getAppointmentLocale(db, randomUUID())).toBeNull();
    expect(await getAppointmentLocale(db, "pas-un-uuid")).toBeNull();
  });

  it("marche aussi dans une transaction", async () => {
    const id = await appointmentWith([{ kind: "DAY_BEFORE", locale: "ar" }]);
    expect(await db.$transaction((tx) => getAppointmentLocale(tx, id))).toBe("ar");
  });
});
