import type { ClientAppointment } from "@rdv/db";
import type { ClientActivity } from "@rdv/domain";
import { describe, expect, it, vi } from "vitest";
import { type ClientSheetScope, type ClientsScope, loadClientSheet, loadClients } from "./load-clients";

// Ticket 019 : données des écrans P7 et P8, sans base (fausse couche d'accès).
const NOW = new Date("2026-12-15T14:05:00Z");
const TOTALS = {
  thisMonth: { count: 18, upcoming: 7, cancelled: 2 },
  lastMonth: { count: 22, upcoming: 0, cancelled: 3 },
  allTime: { count: 143, upcoming: 9, cancelled: 11 },
};

function client(index: number, overrides: Partial<ClientActivity> = {}): ClientActivity {
  return {
    id: `id-${String(index).padStart(4, "0")}`,
    displayName: `Client ${String(index).padStart(4, "0")}`,
    phoneE164: `+21260000${String(index).padStart(4, "0")}`,
    activeCount: 1,
    cancelledCount: 0,
    nextStartsAt: null,
    lastStartedAt: new Date(Date.UTC(2026, 0, 1) + index * 60_000),
    lastCancelledStartsAt: null,
    lastPastCancelledStartsAt: null,
    ...overrides,
  };
}

function clientsScope(activities: ClientActivity[]) {
  const scope = {
    countAppointmentTotals: vi.fn().mockResolvedValue(TOTALS),
    listClientActivities: vi.fn().mockResolvedValue(activities),
  };
  return scope as typeof scope & ClientsScope;
}

describe("loadClients (P7)", () => {
  const thousand = Array.from({ length: 1000 }, (_, index) => client(index));

  it("1 000 clients : les 50 premiers, dans l'ordre (dernier rendez-vous le plus récent d'abord)", async () => {
    const screen = await loadClients({
      scope: clientsScope(thousand),
      now: NOW,
      timeZone: "Africa/Casablanca",
      query: undefined,
      shown: undefined,
    });
    expect(screen.clientCount).toBe(1000);
    expect(screen.matchingCount).toBe(1000);
    expect(screen.isSearching).toBe(false);
    expect(screen.clients).toHaveLength(50);
    expect(screen.clients[0]?.id).toBe("id-0999");
    expect(screen.totals).toEqual(TOTALS);
  });

  it("« Voir plus » (?n=100) : les 100 premiers, les 50 premiers inchangés", async () => {
    const first = await loadClients({
      scope: clientsScope(thousand),
      now: NOW,
      timeZone: "Africa/Casablanca",
      query: "",
      shown: "50",
    });
    const more = await loadClients({
      scope: clientsScope(thousand),
      now: NOW,
      timeZone: "Africa/Casablanca",
      query: "",
      shown: "100",
    });
    expect(more.clients).toHaveLength(100);
    expect(more.clients.slice(0, 50)).toEqual(first.clients);
  });

  it("les nombres du haut sont demandés pour le mois en cours et le mois dernier, à l'heure du Maroc", async () => {
    const scope = clientsScope([]);
    await loadClients({ scope, now: NOW, timeZone: "Africa/Casablanca", query: undefined, shown: undefined });
    expect(scope.countAppointmentTotals).toHaveBeenCalledWith(
      {
        thisMonth: { from: new Date("2026-12-01T00:00:00Z"), to: new Date("2027-01-01T00:00:00Z") },
        lastMonth: { from: new Date("2026-11-01T00:00:00Z"), to: new Date("2026-12-01T00:00:00Z") },
      },
      NOW,
    );
  });

  it("recherche : filtre par nom ou par chiffres du numéro, compte les résultats", async () => {
    const activities = [
      client(1, { displayName: "Imane Chraïbi", phoneE164: "+212612345678" }),
      client(2, { displayName: "Omar Kettani" }),
    ];
    const byName = await loadClients({
      scope: clientsScope(activities),
      now: NOW,
      timeZone: "Africa/Casablanca",
      query: "chraibi",
      shown: undefined,
    });
    expect(byName).toMatchObject({ isSearching: true, matchingCount: 1, clientCount: 2 });
    expect(byName.clients.map((item) => item.displayName)).toEqual(["Imane Chraïbi"]);
    const byPhone = await loadClients({
      scope: clientsScope(activities),
      now: NOW,
      timeZone: "Africa/Casablanca",
      query: "612345",
      shown: undefined,
    });
    expect(byPhone.matchingCount).toBe(1);
    const none = await loadClients({
      scope: clientsScope(activities),
      now: NOW,
      timeZone: "Africa/Casablanca",
      query: "Karim",
      shown: undefined,
    });
    expect(none).toMatchObject({ isSearching: true, matchingCount: 0, clients: [] });
  });
});

function appointment(id: string, startsAt: string): ClientAppointment {
  const start = new Date(startsAt);
  return {
    id,
    startsAt: start,
    endsAt: new Date(start.getTime() + 3_600_000),
    mode: "VIDEO",
    status: "CONFIRMED",
    cancelledBy: null,
    bookedName: "Yasmine",
  };
}

function sheetScope(found: boolean) {
  const scope = {
    getClient: vi.fn().mockResolvedValue(
      found
        ? {
            id: "c1",
            displayName: "Yasmine",
            phoneE164: "+212612345678",
            professionalId: "p",
            userId: null,
            createdAt: NOW,
          }
        : null,
    ),
    countClientAppointments: vi.fn().mockResolvedValue({ upcoming: 1, past: 150, cancelled: 50 }),
    listClientUpcomingAppointments: vi.fn().mockResolvedValue([appointment("u1", "2026-12-16T16:00:00Z")]),
    listClientHistory: vi.fn().mockResolvedValue([appointment("h1", "2026-12-09T16:00:00Z")]),
  };
  return scope as typeof scope & ClientSheetScope;
}

describe("loadClientSheet (P8)", () => {
  it("client avec 200 rendez-vous : l'historique est demandé 20 par 20, le total compte passés et annulés", async () => {
    const scope = sheetScope(true);
    const sheet = await loadClientSheet({ scope, clientId: "c1", now: NOW, shown: undefined });
    expect(scope.listClientHistory).toHaveBeenCalledWith("c1", NOW, 20);
    expect(sheet?.historyTotal).toBe(200);
    expect(sheet?.client).toEqual({ id: "c1", displayName: "Yasmine", phoneE164: "+212612345678" });
    await loadClientSheet({ scope, clientId: "c1", now: NOW, shown: "40" });
    expect(scope.listClientHistory).toHaveBeenLastCalledWith("c1", NOW, 40);
  });

  it("fiche inconnue ou d'un autre professionnel : rien d'autre n'est lu", async () => {
    const scope = sheetScope(false);
    expect(await loadClientSheet({ scope, clientId: "c1", now: NOW, shown: undefined })).toBeNull();
    expect(scope.countClientAppointments).not.toHaveBeenCalled();
    expect(scope.listClientHistory).not.toHaveBeenCalled();
  });
});
