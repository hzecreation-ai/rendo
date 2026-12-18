import { getMonthPeriods } from "@rdv/domain";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import type { Client, Professional } from "./generated/prisma/client";
import { forProfessional, type ProfessionalScope } from "./professional-scope";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 019 : nombres et listes des écrans P7 et P8, calculés par requête (CA2, CA4, CA6). Les comptages faits à la
// main sur le jeu de démonstration sont dans `demo-data.int.test.ts` (le jeu ne peut être rechargé que par un seul
// fichier de tests à la fois).
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const CASABLANCA = "Africa/Casablanca";

type Side = { pro: Professional; scope: ProfessionalScope; client: Client };

async function side(name: string, phone: string): Promise<Side> {
  const pro = await createTestProfessional(db, { displayName: name });
  const scope = forProfessional(db, pro.id);
  const client = await scope.findOrCreateClient({ displayName: `Client de ${name}`, phoneE164: phone });
  return { pro, scope, client };
}

async function appointment(
  owner: Side,
  startsAt: string,
  options: { status?: "BOOKED" | "CONFIRMED" | "CANCELLED"; bookedName?: string; client?: Client } = {},
) {
  const isCancelled = options.status === "CANCELLED";
  const client = options.client ?? owner.client;
  return db.appointment.create({
    data: {
      ...testAppointmentData(owner.pro.id, client.id, new Date(startsAt)),
      bookedName: options.bookedName ?? client.displayName,
      status: options.status ?? "BOOKED",
      cancelledAt: isCancelled ? new Date(startsAt) : null,
      cancelledBy: isCancelled ? "PROFESSIONAL" : null,
    },
  });
}

describe("cloisonnement : A ne voit rien de B (CA4)", () => {
  const now = new Date("2031-03-15T12:00:00Z");
  let a: Side;
  let b: Side;

  beforeEach(async () => {
    a = await side("Professionnel A", "+212600000101");
    b = await side("Professionnel B", "+212600000101");
    // Mêmes heures des deux côtés : un oubli du filtre du professionnel doublerait les nombres.
    for (const owner of [a, b]) {
      await appointment(owner, "2031-02-10T09:00:00Z");
      await appointment(owner, "2031-03-10T09:00:00Z", { status: "CONFIRMED" });
      await appointment(owner, "2031-03-20T09:00:00Z");
      await appointment(owner, "2031-03-21T09:00:00Z", { status: "CANCELLED" });
    }
    await appointment(b, "2031-03-22T09:00:00Z");
  });

  it("nombres de P7 : seulement les rendez-vous de A", async () => {
    expect(await a.scope.countAppointmentTotals(getMonthPeriods(now, CASABLANCA), now)).toEqual({
      thisMonth: { count: 2, upcoming: 1, cancelled: 1 },
      lastMonth: { count: 1, upcoming: 0, cancelled: 0 },
      allTime: { count: 3, upcoming: 1, cancelled: 1 },
    });
  });

  it("liste de P7 : seulement les clients de A, avec leurs nombres à lui", async () => {
    const clients = await a.scope.listClientActivities(now);
    expect(clients.map((client) => client.id)).toEqual([a.client.id]);
    expect(clients[0]).toMatchObject({ activeCount: 3, cancelledCount: 1 });
  });

  it("fiche P8 : la fiche de B lue par A ne donne rien", async () => {
    expect(await a.scope.getClient(b.client.id)).toBeNull();
    expect(await a.scope.countClientAppointments(b.client.id, now)).toEqual({
      upcoming: 0,
      past: 0,
      cancelled: 0,
    });
    expect(await a.scope.listClientUpcomingAppointments(b.client.id, now)).toEqual([]);
    expect(await a.scope.listClientHistory(b.client.id, now, 20)).toEqual([]);
    expect(await a.scope.listClientHistory("pas-un-uuid", now, 20)).toEqual([]);
  });
});

describe("fiche P8 : listes", () => {
  const now = new Date("2031-03-15T12:00:00Z");

  it("à venir du plus proche au plus lointain ; historique du plus récent au plus ancien, par pages", async () => {
    const owner = await side("Professionnel P8", "+212600000555");
    await appointment(owner, "2031-03-20T09:00:00Z");
    await appointment(owner, "2031-03-17T09:00:00Z");
    await appointment(owner, "2031-03-15T11:30:00Z", { status: "CONFIRMED" }); // commencé : passé
    await appointment(owner, "2031-03-01T09:00:00Z");
    await appointment(owner, "2031-03-25T09:00:00Z", { status: "CANCELLED" });
    const upcoming = await owner.scope.listClientUpcomingAppointments(owner.client.id, now);
    expect(upcoming.map((item) => item.startsAt.toISOString())).toEqual([
      "2031-03-17T09:00:00.000Z",
      "2031-03-20T09:00:00.000Z",
    ]);
    const history = await owner.scope.listClientHistory(owner.client.id, now, 2);
    expect(history.map((item) => item.startsAt.toISOString())).toEqual([
      "2031-03-25T09:00:00.000Z",
      "2031-03-15T11:30:00.000Z",
    ]);
    expect(await owner.scope.countClientAppointments(owner.client.id, now)).toEqual({
      upcoming: 2,
      past: 2,
      cancelled: 1,
    });
  });

  it("garde le nom tapé pour chaque rendez-vous (« Adam ») à côté du nom de la fiche", async () => {
    const owner = await side("Professionnel Yasmine", "+212600000556");
    await appointment(owner, "2031-03-20T09:00:00Z", { bookedName: "Adam" });
    await appointment(owner, "2031-03-21T09:00:00Z");
    const upcoming = await owner.scope.listClientUpcomingAppointments(owner.client.id, now);
    expect(upcoming.map((item) => item.bookedName)).toEqual(["Adam", owner.client.displayName]);
  });

  it("ticket 047 : dernier annulé (pour l'ordre) et dernier annulé déjà commencé (pour « Dernier »)", async () => {
    const owner = await side("Professionnel annulés", "+212600000559");
    await appointment(owner, "2031-03-10T09:00:00Z", { status: "CANCELLED" });
    await appointment(owner, "2031-03-15T12:00:00Z", { status: "CANCELLED" }); // commence maintenant : commencé
    await appointment(owner, "2031-03-15T15:00:00Z", { status: "CANCELLED" }); // plus tard aujourd'hui : à venir
    await appointment(owner, "2031-03-20T09:00:00Z", { status: "CANCELLED" });
    const [client] = await owner.scope.listClientActivities(now);
    expect(client).toMatchObject({
      activeCount: 0,
      cancelledCount: 4,
      lastStartedAt: null,
      lastCancelledStartsAt: new Date("2031-03-20T09:00:00Z"),
      lastPastCancelledStartsAt: new Date("2031-03-15T12:00:00Z"),
    });

    const future = await side("Professionnel annulés à venir", "+212600000560");
    await appointment(future, "2031-03-15T15:00:00Z", { status: "CANCELLED" });
    const [onlyFuture] = await future.scope.listClientActivities(now);
    expect(onlyFuture).toMatchObject({
      lastCancelledStartsAt: new Date("2031-03-15T15:00:00Z"),
      lastPastCancelledStartsAt: null,
    });
  });

  it("un client sans aucun rendez-vous figure dans la liste, avec des zéros", async () => {
    const owner = await side("Professionnel vide", "+212600000557");
    const clients = await owner.scope.listClientActivities(now);
    expect(clients).toEqual([
      expect.objectContaining({
        id: owner.client.id,
        activeCount: 0,
        cancelledCount: 0,
        nextStartsAt: null,
        lastStartedAt: null,
        lastCancelledStartsAt: null,
        lastPastCancelledStartsAt: null,
      }),
    ]);
  });
});

describe("nombres de P7 et P8 : bornes des mois et NO_SHOW (revue + QA)", () => {
  const now = new Date("2031-03-15T12:00:00Z");

  it("un début à minuit local du 1er compte dans le mois, une minute avant dans le mois d'avant ; NO_SHOW compte comme non annulé", async () => {
    // Paris : minuit du 1er mars = 23 h UTC la veille (heure d'hiver) ; minuit du 1er avril = 22 h UTC (heure d'été).
    // Un fuseau décalé de l'UTC rend visibles une borne prise en UTC ou une comparaison stricte au lieu de `>=`.
    const owner = await side("Professionnel bornes", "+212600000558");
    const add = (startsAt: string, status: "BOOKED" | "NO_SHOW" | "CANCELLED" = "BOOKED") =>
      db.appointment.create({
        data: {
          // Rendez-vous d'une minute : pas de chevauchement entre des débuts voisins.
          ...testAppointmentData(owner.pro.id, owner.client.id, new Date(startsAt), 1),
          status,
          cancelledAt: status === "CANCELLED" ? new Date(startsAt) : null,
          cancelledBy: status === "CANCELLED" ? "CLIENT" : null,
        },
      });
    await add("2031-02-28T22:58:00Z"); // 28 février, 23 h 58 à Paris : mois dernier
    await add("2031-02-28T23:00:00Z", "NO_SHOW"); // 1er mars, 0 h 00 : ce mois-ci, passé
    await add("2031-03-01T09:00:00Z", "CANCELLED"); // annulé, ce mois-ci
    await add("2031-03-31T21:58:00Z"); // 31 mars, 23 h 58 : ce mois-ci, à venir
    await add("2031-03-31T22:00:00Z"); // 1er avril, 0 h 00 : hors des deux mois, à venir
    expect(await owner.scope.countAppointmentTotals(getMonthPeriods(now, "Europe/Paris"), now)).toEqual({
      thisMonth: { count: 2, upcoming: 1, cancelled: 1 },
      lastMonth: { count: 1, upcoming: 0, cancelled: 0 },
      allTime: { count: 4, upcoming: 2, cancelled: 1 },
    });
    expect(await owner.scope.countClientAppointments(owner.client.id, now)).toEqual({
      upcoming: 2,
      past: 2,
      cancelled: 1,
    });
  });
});
