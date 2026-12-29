import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { RecordNotFoundError } from "./errors";
import type { Appointment, Client, Professional, WeeklyAvailability } from "./generated/prisma/client";
import { findProfessionalByUserId, forProfessional, type ProfessionalScope } from "./professional-scope";
import { createTestProfessional } from "./testing";

// Cloisonnement entre professionnels (ticket 002, CA4 et CA5 ; architecture, partie 9.3) :
// pour CHAQUE fonction de la couche d'accès, le professionnel A ne voit ni ne modifie rien de B.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

type World = {
  a: ProfessionalScope;
  b: ProfessionalScope;
  proB: Professional;
  clientA: Client;
  clientB: Client;
  availabilityB: WeeklyAvailability;
  appointmentA: Appointment;
  appointmentB: Appointment;
};

let world: World;

/** Deux professionnels, chacun avec une plage, un client (même numéro chez les deux) et un rendez-vous. */
beforeEach(async () => {
  const proA = await createTestProfessional(db, { displayName: "Professionnel A" });
  const proB = await createTestProfessional(db, { displayName: "Professionnel B" });
  const a = forProfessional(db, proA.id);
  const b = forProfessional(db, proB.id);
  await a.createWeeklyAvailability({ weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" });
  const availabilityB = await b.createWeeklyAvailability({
    weekday: 2,
    startLocal: "14:00",
    endLocal: "18:00",
    mode: "IN_PERSON",
  });
  const sharedPhone = "+212600000042";
  const clientA = await a.findOrCreateClient({ displayName: "Client chez A", phoneE164: sharedPhone });
  const clientB = await b.findOrCreateClient({ displayName: "Client chez B", phoneE164: sharedPhone });
  const startsAt = new Date("2030-05-06T10:00:00Z");
  const endsAt = new Date("2030-05-06T11:00:00Z");
  const booking = {
    startsAt,
    endsAt,
    mode: "VIDEO" as const,
    bookedName: "Client test",
  };
  const appointmentA = await a.createAppointment({ ...booking, clientId: clientA.id });
  const appointmentB = await b.createAppointment({ ...booking, clientId: clientB.id });
  world = { a, b, proB, clientA, clientB, availabilityB, appointmentA, appointmentB };
});

describe("forProfessional", () => {
  it("refuse un identifiant de professionnel absent ou mal formé", () => {
    expect(() => forProfessional(db, "")).toThrow();
    expect(() => forProfessional(db, "1 OR 1=1")).toThrow();
  });
});

describe("findProfessionalByUserId", () => {
  it("retrouve le professionnel de ce compte, et seulement lui", async () => {
    const found = await findProfessionalByUserId(db, world.proB.userId);
    expect(found?.id).toBe(world.proB.id);
    expect(await findProfessionalByUserId(db, "pas-un-uuid")).toBeNull();
    const userWithoutProfile = await db.user.create({
      data: { name: "Client", email: `c-${Date.now()}@example.com` },
    });
    expect(await findProfessionalByUserId(db, userWithoutProfile.id)).toBeNull();
  });
});

describe("profil", () => {
  it("getProfile : A ne lit que son propre profil", async () => {
    expect((await world.a.getProfile())?.displayName).toBe("Professionnel A");
  });

  it("updateProfile : A corrige son nom et son métier sans changer son lien ni toucher B", async () => {
    const before = await world.a.getProfile();
    const updated = await world.a.updateProfile({
      displayName: "Nouveau nom",
      profession: "Professeur de piano",
      theme: "INK",
    });
    expect(updated).toMatchObject({
      displayName: "Nouveau nom",
      profession: "Professeur de piano",
      theme: "INK",
    });
    expect(updated.slug).toBe(before?.slug);
    expect(await world.b.getProfile()).toEqual(world.proB);
  });

  it("updateProfile n'accepte pas de changer le lien de réservation", async () => {
    const before = await world.a.getProfile();
    // Un champ en trop (envoyé par erreur) est ignoré : le lien a déjà été partagé.
    const updated = await world.a.updateProfile({ displayName: "X", slug: "vole" } as never);
    expect(updated.slug).toBe(before?.slug);
  });
});

describe("plages hebdomadaires", () => {
  it("listWeeklyAvailabilities : A ne voit que ses plages", async () => {
    const list = await world.a.listWeeklyAvailabilities();
    expect(list).toHaveLength(1);
    expect(list.every((availability) => availability.professionalId === world.a.professionalId)).toBe(true);
  });

  it("createWeeklyAvailability : la plage créée appartient toujours à A", async () => {
    const created = await world.a.createWeeklyAvailability({
      weekday: 3,
      startLocal: "10:00",
      endLocal: "11:00",
      mode: "VIDEO",
      professionalId: world.proB.id,
    } as never);
    expect(created.professionalId).toBe(world.a.professionalId);
    expect(await world.b.listWeeklyAvailabilities()).toHaveLength(1);
  });

  it("replaceWeeklySchedule : remplace toute la semaine et la durée de A, sans toucher B ni les rendez-vous", async () => {
    await world.a.replaceWeeklySchedule({
      appointmentDurationMin: 45,
      availabilities: [
        { weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "IN_PERSON" },
        { weekday: 0, startLocal: "00:00", endLocal: "24:00", mode: "VIDEO" },
      ],
    });
    const list = await world.a.listWeeklyAvailabilities();
    expect(
      list.map(({ weekday, startLocal, endLocal, mode }) => [weekday, startLocal, endLocal, mode]),
    ).toEqual([
      [0, "00:00", "24:00", "VIDEO"],
      [1, "09:00", "12:00", "IN_PERSON"],
    ]);
    expect((await world.a.getProfile())?.appointmentDurationMin).toBe(45);
    // Le rendez-vous déjà pris garde ses heures et son mode (CA3).
    const kept = await world.a.getAppointment(world.appointmentA.id);
    expect(kept).toMatchObject({
      startsAt: world.appointmentA.startsAt,
      endsAt: world.appointmentA.endsAt,
      mode: "VIDEO",
    });
    // B ne change pas.
    expect(await world.b.listWeeklyAvailabilities()).toEqual([world.availabilityB]);
    expect((await world.b.getProfile())?.appointmentDurationMin).toBe(world.proB.appointmentDurationMin);
  });

  it("créneaux enregistrés : le lien ne suit plus le nom, celui d'un autre professionnel n'est pas touché (060)", async () => {
    const isFollowing = async (id: string) =>
      (await db.professional.findUniqueOrThrow({ where: { id } })).isSlugFollowingName;
    const { a, b } = world;
    const [availability] = await a.listWeeklyAvailabilities();
    const { weekday, startLocal, endLocal, mode } = availability!;
    const slot = { weekday, startLocal, endLocal, mode };
    for (const saveSlots of [
      () => a.replaceWeeklySchedule({ appointmentDurationMin: 45, availabilities: [slot] }),
      () => a.createWeeklyAvailability({ ...slot, weekday: 5 }),
    ]) {
      await db.professional.updateMany({
        where: { id: { in: [a.professionalId, b.professionalId] } },
        data: { isSlugFollowingName: true },
      });
      await saveSlots();
      expect(await isFollowing(a.professionalId)).toBe(false);
      expect(await isFollowing(b.professionalId)).toBe(true);
    }
  });

  it("freezeSlug : fige et rend le lien de A, une seconde fois aussi, sans toucher B (060)", async () => {
    const { a, b } = world;
    await db.professional.updateMany({
      where: { id: { in: [a.professionalId, b.professionalId] } },
      data: { isSlugFollowingName: true },
    });
    const before = await a.getProfile();
    expect(await a.freezeSlug()).toBe(before?.slug);
    expect(await a.getProfile()).toEqual({ ...before, isSlugFollowingName: false });
    expect(await a.freezeSlug()).toBe(before?.slug);
    expect((await b.getProfile())?.isSlugFollowingName).toBe(true);
    await expect(forProfessional(db, "00000000-0000-4000-8000-000000000000").freezeSlug()).rejects.toThrow(
      RecordNotFoundError,
    );
  });

  it("replaceWeeklySchedule : une erreur en cours de route n'enregistre rien (transaction)", async () => {
    const before = await world.a.listWeeklyAvailabilities();
    await expect(
      world.a.replaceWeeklySchedule({
        appointmentDurationMin: 30,
        // Mode inconnu : refusé par la base après la suppression des anciennes plages.
        availabilities: [{ weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "PHONE" as never }],
      }),
    ).rejects.toThrow();
    expect(await world.a.listWeeklyAvailabilities()).toEqual(before);
    expect((await world.a.getProfile())?.appointmentDurationMin).toBe(60);
  });

  it("replaceWeeklySchedule : un professionnel inconnu est refusé, rien n'est supprimé", async () => {
    const ghost = forProfessional(db, "00000000-0000-4000-8000-000000000000");
    await expect(
      ghost.replaceWeeklySchedule({ appointmentDurationMin: 30, availabilities: [] }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await world.b.listWeeklyAvailabilities()).toHaveLength(1);
  });

  it("deleteWeeklyAvailability : A ne peut pas supprimer une plage de B", async () => {
    await expect(world.a.deleteWeeklyAvailability(world.availabilityB.id)).rejects.toBeInstanceOf(
      RecordNotFoundError,
    );
    await expect(world.a.deleteWeeklyAvailability("pas-un-uuid")).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await world.b.listWeeklyAvailabilities()).toHaveLength(1);
    await world.b.deleteWeeklyAvailability(world.availabilityB.id);
    expect(await world.b.listWeeklyAvailabilities()).toHaveLength(0);
  });
});

describe("clients", () => {
  it("listClients : A ne voit que ses clients", async () => {
    const list = await world.a.listClients();
    expect(list.map((client) => client.id)).toEqual([world.clientA.id]);
  });

  it("getClient : la fiche de B est introuvable pour A", async () => {
    expect(await world.a.getClient(world.clientB.id)).toBeNull();
    expect(await world.a.getClient("pas-un-uuid")).toBeNull();
    expect((await world.a.getClient(world.clientA.id))?.displayName).toBe("Client chez A");
  });

  it("findOrCreateClient : le même numéro donne la fiche de A chez A, sans toucher celle de B", async () => {
    const again = await world.a.findOrCreateClient({ displayName: "Autre nom", phoneE164: "+212600000042" });
    expect(again.id).toBe(world.clientA.id);
    expect(again.displayName).toBe("Client chez A");
    expect((await world.b.getClient(world.clientB.id))?.displayName).toBe("Client chez B");
  });

  // BUG-001 : des appels simultanés pour un nouveau numéro échouaient (P2002, unicité)
  // (docs/tickets/BUG-001-fiche-client-simultanee.md).
  it("BUG-001 : findOrCreateClient simultané pour un nouveau numéro renvoie la même fiche, sans erreur", async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      const phoneE164 = `+21261000010${attempt}`;
      const results = await Promise.allSettled(
        [1, 2, 3].map(() => world.a.findOrCreateClient({ displayName: "Simultané", phoneE164 })),
      );
      expect(results.filter((result) => result.status === "rejected")).toEqual([]);
      const ids = results.map((result) => (result as PromiseFulfilledResult<Client>).value.id);
      expect(new Set(ids).size).toBe(1);
    }
  });

  it("BUG-001 : findOrCreateClient simultané chez A et chez B pour un même nouveau numéro garde deux fiches séparées", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const phoneE164 = `+21261000020${attempt}`;
      const [fromA1, fromB1, fromA2, fromB2] = await Promise.all([
        world.a.findOrCreateClient({ displayName: "Chez A", phoneE164 }),
        world.b.findOrCreateClient({ displayName: "Chez B", phoneE164 }),
        world.a.findOrCreateClient({ displayName: "Chez A", phoneE164 }),
        world.b.findOrCreateClient({ displayName: "Chez B", phoneE164 }),
      ]);
      expect(fromA1.id).toBe(fromA2.id);
      expect(fromB1.id).toBe(fromB2.id);
      expect(fromA1.id).not.toBe(fromB1.id);
      expect(fromA1.professionalId).toBe(world.a.professionalId);
      expect(fromB1.professionalId).toBe(world.b.professionalId);
      expect(fromA1.displayName).toBe("Chez A");
      expect(fromB1.displayName).toBe("Chez B");
    }
  });

  it("deleteClient : A ne peut pas supprimer un client de B", async () => {
    await expect(world.a.deleteClient(world.clientB.id)).rejects.toBeInstanceOf(RecordNotFoundError);
    await expect(world.a.deleteClient("pas-un-uuid")).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await world.b.getClient(world.clientB.id)).not.toBeNull();
    expect(await world.b.listAppointments()).toHaveLength(1);
  });
});

describe("rendez-vous", () => {
  it("listAppointments : A ne voit que ses rendez-vous, dans la période demandée", async () => {
    const all = await world.a.listAppointments();
    expect(all.map((appointment) => appointment.id)).toEqual([world.appointmentA.id]);
    const before = await world.a.listAppointments({ to: new Date("2030-05-06T10:00:00Z") });
    expect(before).toEqual([]);
    const during = await world.a.listAppointments({
      from: new Date("2030-05-06T00:00:00Z"),
      to: new Date("2030-05-07T00:00:00Z"),
    });
    expect(during).toHaveLength(1);
  });

  it("listClientAppointments : l'historique d'un client de B est vide pour A", async () => {
    expect(await world.a.listClientAppointments(world.clientB.id)).toEqual([]);
    expect(await world.a.listClientAppointments("pas-un-uuid")).toEqual([]);
    expect(await world.a.listClientAppointments(world.clientA.id)).toHaveLength(1);
  });

  it("getAppointment : le rendez-vous de B est introuvable pour A", async () => {
    expect(await world.a.getAppointment(world.appointmentB.id)).toBeNull();
    expect(await world.a.getAppointment("pas-un-uuid")).toBeNull();
    expect((await world.a.getAppointment(world.appointmentA.id))?.id).toBe(world.appointmentA.id);
  });

  it("createAppointment : A ne peut pas prendre rendez-vous pour un client de B", async () => {
    const booking = {
      startsAt: new Date("2030-05-07T10:00:00Z"),
      endsAt: new Date("2030-05-07T11:00:00Z"),
      mode: "VIDEO" as const,
      bookedName: "Client test",
    };
    await expect(
      world.a.createAppointment({ ...booking, clientId: world.clientB.id }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    await expect(world.a.createAppointment({ ...booking, clientId: "pas-un-uuid" })).rejects.toBeInstanceOf(
      RecordNotFoundError,
    );
    expect(await world.b.listAppointments()).toHaveLength(1);
  });

  it("updateAppointmentStatus : A ne peut pas annuler un rendez-vous de B", async () => {
    await expect(
      world.a.updateAppointmentStatus(world.appointmentB.id, {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelledBy: "PROFESSIONAL",
      }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    await expect(
      world.a.updateAppointmentStatus("pas-un-uuid", { status: "CONFIRMED" }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    expect((await world.b.getAppointment(world.appointmentB.id))?.status).toBe("BOOKED");

    const confirmed = await world.a.updateAppointmentStatus(world.appointmentA.id, {
      status: "CONFIRMED",
      confirmedAt: new Date(),
    });
    expect(confirmed.status).toBe("CONFIRMED");
  });
});

describe("champs en trop (QA)", () => {
  // Un objet venu d'un formulaire peut porter un `professionalId` ou un `id` : ils n'atteignent pas la base.
  it("findOrCreateClient et createAppointment ignorent un professionalId glissé dans les données", async () => {
    const client = await world.a.findOrCreateClient({
      displayName: "Glissé",
      phoneE164: "+212600000043",
      professionalId: world.proB.id,
    } as never);
    expect(client.professionalId).toBe(world.a.professionalId);
    expect(await world.b.listClients()).toHaveLength(1);

    const appointment = await world.a.createAppointment({
      clientId: client.id,
      startsAt: new Date("2030-05-08T10:00:00Z"),
      endsAt: new Date("2030-05-08T11:00:00Z"),
      mode: "VIDEO",
      bookedName: "Client test",
      professionalId: world.proB.id,
      status: "CONFIRMED",
    } as never);
    expect(appointment.professionalId).toBe(world.a.professionalId);
    expect(appointment.status).toBe("BOOKED");
    expect(await world.b.listAppointments()).toHaveLength(1);
  });

  it("updateAppointmentStatus ne déplace pas un rendez-vous vers un autre professionnel", async () => {
    const updated = await world.a.updateAppointmentStatus(world.appointmentA.id, {
      status: "CONFIRMED",
      professionalId: world.proB.id,
      startsAt: new Date("2031-01-01T00:00:00Z"),
    } as never);
    expect(updated.professionalId).toBe(world.a.professionalId);
    expect(updated.startsAt).toEqual(world.appointmentA.startsAt);
    expect(await world.b.listAppointments()).toHaveLength(1);
  });

  it("updateProfile de A ne touche pas un autre professionnel même avec un id glissé", async () => {
    await world.a.updateProfile({
      displayName: "A modifié",
      id: world.proB.id,
      userId: world.proB.userId,
    } as never);
    expect(await world.b.getProfile()).toEqual(world.proB);
    expect((await world.a.getProfile())?.displayName).toBe("A modifié");
  });
});

describe("base vide", () => {
  it("un professionnel sans données voit des listes vides", async () => {
    const empty = forProfessional(db, (await createTestProfessional(db)).id);
    expect(await empty.listClients()).toEqual([]);
    expect(await empty.listAppointments()).toEqual([]);
    expect(await empty.listWeeklyAvailabilities()).toEqual([]);
  });
});
