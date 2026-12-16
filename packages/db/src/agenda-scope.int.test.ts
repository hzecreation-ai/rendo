import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import type { Client, Professional } from "./generated/prisma/client";
import { forProfessional, type ProfessionalScope } from "./professional-scope";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 016-a, CA2 et CA3 ; ADR 008, point 4 : lectures de l'agenda, chacune avec son test « A ne voit rien
// de B ». A et B ont les mêmes heures de rendez-vous : un oubli du filtre du professionnel se verrait aussitôt.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const DAY_FROM = new Date("2031-03-10T00:00:00Z");
const DAY_TO = new Date("2031-03-11T00:00:00Z");

type Side = { pro: Professional; scope: ProfessionalScope; client: Client };
let a: Side;
let b: Side;

async function side(name: string, phone: string): Promise<Side> {
  const pro = await createTestProfessional(db, { displayName: name });
  const scope = forProfessional(db, pro.id);
  const client = await scope.findOrCreateClient({ displayName: `Client de ${name}`, phoneE164: phone });
  return { pro, scope, client };
}

/** Rendez-vous écrit directement en base (statut, auteur de l'annulation, date d'enregistrement libres). */
async function appointment(
  owner: Side,
  startsAt: string,
  options: { status?: "BOOKED" | "CONFIRMED" | "CANCELLED"; createdAt?: string; durationMin?: number } = {},
) {
  const isCancelled = options.status === "CANCELLED";
  return db.appointment.create({
    data: {
      ...testAppointmentData(owner.pro.id, owner.client.id, new Date(startsAt), options.durationMin ?? 60),
      status: options.status ?? "BOOKED",
      cancelledAt: isCancelled ? new Date(startsAt) : null,
      cancelledBy: isCancelled ? "CLIENT" : null,
      ...(options.createdAt ? { createdAt: new Date(options.createdAt) } : {}),
    },
  });
}

beforeEach(async () => {
  a = await side("Professionnel A", "+212600000101");
  b = await side("Professionnel B", "+212600000101");
});

describe("listAgendaAppointments", () => {
  it("A ne voit que ses rendez-vous de la période, annulés compris, sans numéro de téléphone", async () => {
    const mine = await appointment(a, "2031-03-10T09:00:00Z", { status: "CONFIRMED" });
    const cancelled = await appointment(a, "2031-03-10T10:00:00Z", { status: "CANCELLED" });
    await appointment(a, "2031-03-11T09:00:00Z"); // lendemain : hors de la période
    await appointment(b, "2031-03-10T09:00:00Z");
    await appointment(b, "2031-03-10T11:00:00Z");

    const list = await a.scope.listAgendaAppointments({ from: DAY_FROM, to: DAY_TO });
    expect(list.map((item) => item.id)).toEqual([mine.id, cancelled.id]);
    expect(list[1]).toMatchObject({ status: "CANCELLED", cancelledBy: "CLIENT" });
    expect(Object.keys(list[0]!).sort()).toEqual(
      ["cancelledBy", "createdAt", "displayName", "endsAt", "id", "mode", "startsAt", "status"].sort(),
    );
    expect(JSON.stringify(list)).not.toContain("+212");
  });

  it("B ne voit rien de A sur le même jour (même chose qu'un jour vide)", async () => {
    await appointment(a, "2031-03-10T09:00:00Z");
    expect(await b.scope.listAgendaAppointments({ from: DAY_FROM, to: DAY_TO })).toEqual([]);
  });

  it("nom affiché : celui de la fiche tant que le ticket 015 n'a pas ajouté le nom tapé", async () => {
    await appointment(a, "2031-03-10T09:00:00Z");
    const [first] = await a.scope.listAgendaAppointments({ from: DAY_FROM, to: DAY_TO });
    expect(first?.displayName).toBe("Client de Professionnel A");
  });

  // CA3 : à brancher sur `Appointment.bookedName` par le ticket fusionné en second (015 ou 016-a), dans
  // `agendaDisplayNameOf` (seule fonction qui choisit le nom). Test à écrire alors : une fiche « Yasmine »,
  // un rendez-vous réservé sous le nom « Adam » → l'agenda montre « Adam ».
  it.todo("nom affiché = nom tapé pour le rendez-vous (bookedName), jamais celui de la fiche (ticket 015)");
});

describe("getAgendaAppointment", () => {
  it("A lit son rendez-vous ; celui de B se comporte comme un identifiant inexistant", async () => {
    const mine = await appointment(a, "2031-03-10T09:00:00Z");
    const theirs = await appointment(b, "2031-03-10T09:00:00Z");
    expect((await a.scope.getAgendaAppointment(mine.id))?.displayName).toBe("Client de Professionnel A");
    expect(await a.scope.getAgendaAppointment(theirs.id)).toBeNull();
    expect(await a.scope.getAgendaAppointment("pas-un-uuid")).toBeNull();
  });
});

describe("hasActiveAppointmentFrom", () => {
  it("vrai seulement pour un rendez-vous non annulé de A à partir de l'instant donné", async () => {
    await appointment(a, "2031-03-10T09:00:00Z", { status: "CANCELLED" });
    await appointment(b, "2031-03-10T12:00:00Z");
    expect(await a.scope.hasActiveAppointmentFrom(DAY_FROM)).toBe(false);
    await appointment(a, "2031-03-09T09:00:00Z"); // avant l'instant : ne compte pas
    expect(await a.scope.hasActiveAppointmentFrom(DAY_FROM)).toBe(false);
    await appointment(a, "2031-03-10T15:00:00Z", { status: "CONFIRMED" });
    expect(await a.scope.hasActiveAppointmentFrom(DAY_FROM)).toBe(true);
  });
});

describe("findNextActiveAppointment", () => {
  it("le premier rendez-vous non annulé de A à partir de l'instant ; jamais un de B", async () => {
    await appointment(b, "2031-03-11T08:00:00Z");
    await appointment(a, "2031-03-11T09:00:00Z", { status: "CANCELLED" });
    expect(await a.scope.findNextActiveAppointment(DAY_TO)).toBeNull();
    await appointment(a, "2031-03-12T10:00:00Z");
    await appointment(a, "2031-03-11T10:00:00Z");
    expect(await a.scope.findNextActiveAppointment(DAY_TO)).toEqual({
      startsAt: new Date("2031-03-11T10:00:00Z"),
    });
  });
});

describe("listNewActiveAppointments", () => {
  it("non annulés de A, enregistrés après l'instant, à venir, par heure de début, dans la limite", async () => {
    const since = "2031-03-01T12:00:00Z";
    await appointment(a, "2031-03-12T09:00:00Z", { createdAt: "2031-03-01T11:00:00Z" }); // avant l'ouverture
    await appointment(a, "2031-03-13T09:00:00Z", { createdAt: "2031-03-01T13:00:00Z", status: "CANCELLED" });
    await appointment(a, "2031-02-20T09:00:00Z", { createdAt: "2031-03-01T13:00:00Z" }); // déjà commencé
    const later = await appointment(a, "2031-03-14T09:00:00Z", { createdAt: "2031-03-01T13:00:00Z" });
    const sooner = await appointment(a, "2031-03-12T15:00:00Z", { createdAt: "2031-03-01T14:00:00Z" });
    await appointment(b, "2031-03-12T10:00:00Z", { createdAt: "2031-03-01T13:00:00Z" });

    const query = { createdAfter: new Date(since), startsFrom: DAY_FROM, take: 20 };
    const list = await a.scope.listNewActiveAppointments(query);
    expect(list.map((item) => item.id)).toEqual([sooner.id, later.id]);
    expect(list[0]?.displayName).toBe("Client de Professionnel A");
    expect(await a.scope.listNewActiveAppointments({ ...query, take: 1 })).toHaveLength(1);
    expect((await b.scope.listNewActiveAppointments(query)).map((item) => item.displayName)).toEqual([
      "Client de Professionnel B",
    ]);
  });
});
