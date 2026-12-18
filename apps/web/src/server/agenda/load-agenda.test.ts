import type { AgendaAppointment } from "@rdv/db";
import { describe, expect, it, vi } from "vitest";
import { type AgendaScope, loadAgenda } from "./load-agenda";

// Ticket 016-a, CA1, CA4, CA8 à CA10 ; ADR 008, point 4 ; S-036, S-037. Sans base : une fausse couche d'accès.
const NOW = new Date("2026-12-15T14:05:00Z"); // mardi 15 décembre, 14 h 05 au Maroc (GMT)
const SINCE = new Date("2026-12-15T14:00:00Z");
const TODAY = Date.UTC(2026, 11, 15);
/** Heure en français : espaces insécables (« 9 h 00 » ne se coupe jamais). */
const hm = (text: string) => text.replace(/ /g, "\u00a0");

function appointment(
  id: string,
  startsAt: string,
  overrides: Partial<AgendaAppointment> = {},
): AgendaAppointment {
  const start = new Date(startsAt);
  return {
    id,
    startsAt: start,
    endsAt: new Date(start.getTime() + 3_600_000),
    mode: "VIDEO",
    status: "BOOKED",
    cancelledBy: null,
    createdAt: new Date("2026-12-01T10:00:00Z"),
    displayName: `Client ${id}`,
    hasFailedMessage: false,
    ...overrides,
  };
}

function fakeScope(values: {
  appointments?: AgendaAppointment[];
  hasUpcoming?: boolean;
  next?: Date | null;
  newOnes?: AgendaAppointment[];
  monthStarts?: string[];
  slotCount?: number;
  availabilities?: { startLocal: string; endLocal: string }[];
}) {
  const scope = {
    listAgendaAppointments: vi.fn().mockResolvedValue(values.appointments ?? []),
    listActiveAppointmentStarts: vi
      .fn()
      .mockResolvedValue((values.monthStarts ?? []).map((value) => new Date(value))),
    hasActiveAppointmentFrom: vi.fn().mockResolvedValue(values.hasUpcoming ?? false),
    findNextActiveAppointment: vi.fn().mockResolvedValue(values.next ? { startsAt: values.next } : null),
    listNewActiveAppointments: vi.fn().mockResolvedValue(values.newOnes ?? []),
    listWeeklyAvailabilities: vi
      .fn()
      .mockResolvedValue(
        values.availabilities ??
          new Array(values.slotCount ?? 1).fill({ startLocal: "09:00", endLocal: "12:00" }),
      ),
  };
  return scope as typeof scope & AgendaScope;
}

const base = { timeZone: "Africa/Casablanca", view: "day" as const, day: TODAY, since: SINCE, now: NOW };

describe("loadAgenda", () => {
  it("lit la journée du Maroc, de minuit à minuit, et prépare les lignes dans l'ordre de l'agenda", async () => {
    const scope = fakeScope({
      hasUpcoming: true,
      appointments: [
        appointment("annule", "2026-12-15T17:00:00Z", { status: "CANCELLED", cancelledBy: "PROFESSIONAL" }),
        appointment("actif", "2026-12-15T17:00:00Z", { status: "CONFIRMED", mode: "IN_PERSON" }),
        appointment("matin", "2026-12-15T09:00:00Z"),
      ],
    });
    const payload = await loadAgenda({ ...base, scope, locale: "fr" });
    expect(scope.listAgendaAppointments).toHaveBeenCalledWith({
      from: new Date("2026-12-15T00:00:00Z"),
      to: new Date("2026-12-16T00:00:00Z"),
    });
    expect(payload).toMatchObject({ date: "2026-12-15", today: "2026-12-15", dayLabel: "mardi 15 décembre" });
    expect(payload.activeCount).toBe(2);
    expect(payload.appointments.map((item) => [item.id, item.status])).toEqual([
      ["matin", "BOOKED"],
      ["actif", "CONFIRMED"],
      ["annule", "CANCELLED_BY_PRO"],
    ]);
    expect(payload.appointments[0]).toMatchObject({
      startTime: hm("9 h 00"),
      endTime: hm("10 h 00"),
      name: "Client matin",
      isPast: true,
      isNew: false,
    });
    expect(payload.appointments[1]).toMatchObject({ mode: "IN_PERSON", isPast: false });
    expect(payload.updatedAt).toBe(hm("14 h 05"));
    expect(payload.since).toBe(SINCE.toISOString());
  });

  it("« Visio ouverte » (ticket 022-d) : visio dans sa fenêtre, seulement avec l'interrupteur allumé", async () => {
    // Maintenant 14 h 05 : fenêtres 13 h 45 → 15 h 30 (début 14 h 00) et 14 h 05 → 15 h 50 (début 14 h 20).
    const scope = fakeScope({
      appointments: [
        appointment("ouverte", "2026-12-15T14:00:00Z"),
        appointment("a-l-ouverture", "2026-12-15T14:20:00Z"),
        appointment("trop-tot", "2026-12-15T14:21:00Z"),
        appointment("fermee", "2026-12-15T12:30:00Z"),
        appointment("sur-place", "2026-12-15T13:30:00Z", { mode: "IN_PERSON" }),
        appointment("annulee", "2026-12-15T13:45:00Z", { status: "CANCELLED", cancelledBy: "CLIENT" }),
      ],
    });
    const isOpenById = (items: { id: string; isVideoOpen: boolean }[]) =>
      Object.fromEntries(items.map((item) => [item.id, item.isVideoOpen]));
    const visible = await loadAgenda({ ...base, scope, locale: "fr", isVideoVisible: true });
    expect(isOpenById(visible.appointments)).toEqual({
      ouverte: true,
      "a-l-ouverture": true,
      "trop-tot": false,
      fermee: false,
      "sur-place": false,
      annulee: false,
    });
    const hidden = await loadAgenda({ ...base, scope, locale: "fr" });
    expect(hidden.appointments.every((item) => !item.isVideoOpen)).toBe(true);
  });

  it("« Message en échec » (ticket 021-f) : à venir et non annulé, seulement avec l'interrupteur allumé", async () => {
    // Maintenant 14 h 05.
    const scope = fakeScope({
      appointments: [
        appointment("a-venir", "2026-12-15T16:00:00Z", { hasFailedMessage: true }),
        appointment("confirme", "2026-12-15T17:00:00Z", { status: "CONFIRMED", hasFailedMessage: true }),
        appointment("sans-echec", "2026-12-15T18:00:00Z"),
        appointment("commence", "2026-12-15T14:00:00Z", { hasFailedMessage: true }),
        appointment("passe", "2026-12-15T09:00:00Z", { hasFailedMessage: true }),
        appointment("annule", "2026-12-15T19:00:00Z", {
          status: "CANCELLED",
          cancelledBy: "PROFESSIONAL",
          hasFailedMessage: true,
        }),
      ],
    });
    const failedById = (items: { id: string; isMessageFailed: boolean }[]) =>
      Object.fromEntries(items.map((item) => [item.id, item.isMessageFailed]));
    const visible = await loadAgenda({ ...base, scope, locale: "fr", isRemindersVisible: true });
    expect(failedById(visible.appointments)).toEqual({
      "a-venir": true,
      confirme: true,
      "sans-echec": false,
      commence: false,
      passe: false,
      annule: false,
    });
    const hidden = await loadAgenda({ ...base, scope, locale: "fr" });
    expect(hidden.appointments.every((item) => !item.isMessageFailed)).toBe(true);
  });

  it("heures en arabe : « 09:00 », date « الثلاثاء 15 دجنبر »", async () => {
    const scope = fakeScope({ appointments: [appointment("a", "2026-12-15T09:00:00Z")] });
    const payload = await loadAgenda({ ...base, scope, locale: "ar" });
    expect(payload.appointments[0]).toMatchObject({ startTime: "09:00", endTime: "10:00" });
    expect(payload.dayLabel).toBe("الثلاثاء 15 دجنبر");
  });

  it("« nouveau » : enregistré après l'ouverture de l'agenda (S-036)", async () => {
    const scope = fakeScope({
      appointments: [
        appointment("neuf", "2026-12-15T18:00:00Z", { createdAt: new Date("2026-12-15T14:01:00Z") }),
      ],
    });
    const payload = await loadAgenda({ ...base, scope, locale: "fr" });
    expect(payload.appointments[0]?.isNew).toBe(true);
  });

  it("agenda vide : aucun rendez-vous non annulé à partir de minuit aujourd'hui (S-037)", async () => {
    const scope = fakeScope({ hasUpcoming: false, slotCount: 0 });
    const payload = await loadAgenda({ ...base, day: Date.UTC(2026, 11, 20), scope, locale: "fr" });
    expect(scope.hasActiveAppointmentFrom).toHaveBeenCalledWith(new Date("2026-12-15T00:00:00Z"));
    expect(payload).toMatchObject({ isAgendaEmpty: true, hasSlots: false, appointments: [] });
  });

  it("prochain rendez-vous : après la fin du jour regardé, ou après maintenant pour un jour passé", async () => {
    const scope = fakeScope({ next: new Date("2026-12-21T10:00:00Z"), hasUpcoming: true });
    const future = await loadAgenda({ ...base, day: Date.UTC(2026, 11, 20), scope, locale: "fr" });
    expect(scope.findNextActiveAppointment).toHaveBeenLastCalledWith(new Date("2026-12-21T00:00:00Z"));
    expect(future.nextAppointment).toEqual({
      date: "2026-12-21",
      dayLabel: "lundi 21 décembre",
      time: hm("10 h 00"),
    });

    await loadAgenda({ ...base, day: Date.UTC(2026, 11, 1), scope, locale: "fr" });
    expect(scope.findNextActiveAppointment).toHaveBeenLastCalledWith(NOW);
  });

  it("encadré : nouveaux rendez-vous hors du jour regardé seulement, demandés depuis l'ouverture", async () => {
    const created = new Date("2026-12-15T14:02:00Z");
    const scope = fakeScope({
      newOnes: [
        appointment("aujourdhui", "2026-12-15T18:00:00Z", { createdAt: created }),
        appointment("demain", "2026-12-16T09:00:00Z", { createdAt: created, displayName: "Omar Kettani" }),
      ],
    });
    const payload = await loadAgenda({ ...base, scope, locale: "fr" });
    expect(scope.listNewActiveAppointments).toHaveBeenCalledWith({
      createdAfter: SINCE,
      startsFrom: NOW,
      take: 20,
    });
    expect(payload.newElsewhere).toEqual([
      {
        id: "demain",
        name: "Omar Kettani",
        date: "2026-12-16",
        dayLabel: "mercredi 16 décembre",
        time: hm("9 h 00"),
      },
    ]);
  });

  it("jour et minutes de chaque rendez-vous (place du bloc de la semaine) ; pas de grille en affichage Jour", async () => {
    const scope = fakeScope({
      appointments: [
        appointment("court", "2026-12-15T10:15:00Z", { endsAt: new Date("2026-12-15T10:30:00Z") }),
      ],
    });
    const payload = await loadAgenda({ ...base, scope, locale: "fr" });
    expect(payload.appointments[0]).toMatchObject({
      date: "2026-12-15",
      dayLabel: "mardi 15 décembre",
      startMinute: 615,
      endMinute: 630,
    });
    expect(payload.week).toBeNull();
  });
});

// Ticket 016-b : affichage Semaine (CA1, CA3, CA5 ; ADR 008, point 4).
describe("loadAgenda, affichage Semaine", () => {
  const week = { ...base, view: "week" as const };

  it("lit la semaine du lundi minuit au lundi suivant minuit, quel que soit le jour regardé", async () => {
    const scope = fakeScope({});
    const payload = await loadAgenda({ ...week, day: Date.UTC(2026, 11, 17), scope, locale: "fr" });
    expect(scope.listAgendaAppointments).toHaveBeenCalledWith({
      from: new Date("2026-12-14T00:00:00Z"),
      to: new Date("2026-12-21T00:00:00Z"),
    });
    expect(payload.week?.days.map((day) => day.date)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    expect(payload.week?.days[1]).toEqual({
      date: "2026-12-15",
      dayLabel: "mardi 15 décembre",
      weekday: "mar.",
      dayNumber: "15",
    });
  });

  it("prochain rendez-vous : après la fin de la semaine regardée", async () => {
    const scope = fakeScope({ next: new Date("2027-01-18T09:00:00Z"), hasUpcoming: true });
    await loadAgenda({ ...week, day: Date.UTC(2027, 0, 6), scope, locale: "fr" });
    expect(scope.findNextActiveAppointment).toHaveBeenCalledWith(new Date("2027-01-11T00:00:00Z"));
  });

  it("bornes de la grille : plages de la semaine type et rendez-vous (annulés compris), heures écrites", async () => {
    const scope = fakeScope({
      availabilities: [
        { startLocal: "09:00", endLocal: "12:00" },
        { startLocal: "14:00", endLocal: "18:30" },
      ],
      appointments: [
        appointment("tot", "2026-12-16T07:30:00Z", { status: "CANCELLED", cancelledBy: "CLIENT" }),
      ],
    });
    const fr = await loadAgenda({ ...week, scope, locale: "fr" });
    expect(fr.week).toMatchObject({ startMinute: 420, endMinute: 1140, hourHeightEm: 4 });
    expect(fr.week?.hours).toEqual(
      ["7 h", "8 h", "9 h", "10 h", "11 h", "12 h", "13 h", "14 h", "15 h", "16 h", "17 h", "18 h"].map(hm),
    );
    const ar = await loadAgenda({ ...week, scope, locale: "ar" });
    expect(ar.week?.hours.slice(0, 2)).toEqual(["07:00", "08:00"]);
  });

  it("semaine sans plage ni rendez-vous : 8 h à 20 h", async () => {
    const payload = await loadAgenda({ ...week, scope: fakeScope({ availabilities: [] }), locale: "fr" });
    expect(payload.week).toMatchObject({ startMinute: 480, endMinute: 1200, hourHeightEm: 4 });
    expect(payload.week?.hours).toHaveLength(12);
  });

  it("chevauchements : l'actif en premier, la largeur partagée ; heure de 8 em avec un rendez-vous de 15 min", async () => {
    const scope = fakeScope({
      appointments: [
        appointment("annule", "2026-12-16T17:00:00Z", { status: "CANCELLED", cancelledBy: "CLIENT" }),
        appointment("actif", "2026-12-16T17:00:00Z"),
        appointment("seul", "2026-12-17T17:00:00Z"),
        appointment("quart", "2026-12-18T08:00:00Z", { endsAt: new Date("2026-12-18T08:15:00Z") }),
      ],
    });
    const payload = await loadAgenda({ ...week, scope, locale: "fr" });
    expect(payload.week?.columns).toEqual({
      actif: { column: 0, columnCount: 2 },
      annule: { column: 1, columnCount: 2 },
      seul: { column: 0, columnCount: 1 },
      quart: { column: 0, columnCount: 1 },
    });
    expect(payload.week?.hourHeightEm).toBe(8);
  });
});

// Ticket 016-c, CA2, CA3, CA6 ; ADR 008, point 4 : le mois ne lit que les heures de début des rendez-vous non
// annulés, du 1er au 1er du mois suivant, et les regroupe par jour du Maroc.
describe("loadAgenda, affichage Mois", () => {
  const month = { ...base, view: "month" as const };

  it("lit le mois du 1er au 1er suivant, sans noms, et compte par jour (passés compris)", async () => {
    const scope = fakeScope({
      hasUpcoming: true,
      monthStarts: [
        "2026-12-01T09:00:00Z",
        "2026-12-15T08:00:00Z",
        "2026-12-15T10:00:00Z",
        "2026-12-15T23:30:00Z",
        "2026-12-31T22:00:00Z",
      ],
    });
    const payload = await loadAgenda({ ...month, scope, locale: "fr" });
    expect(scope.listActiveAppointmentStarts).toHaveBeenCalledWith({
      from: new Date("2026-12-01T00:00:00Z"),
      to: new Date("2027-01-01T00:00:00Z"),
    });
    expect(scope.listAgendaAppointments).not.toHaveBeenCalled();
    expect(payload.appointments).toEqual([]);
    expect(payload.week).toBeNull();
    expect(payload.activeCount).toBe(5);
    const grid = payload.month!;
    expect(grid.weeks).toHaveLength(5);
    expect(grid.weeks[0]![0]).toBeNull();
    expect(grid.weeks[0]![1]).toEqual({
      date: "2026-12-01",
      dayNumber: "1",
      dayLabel: "mardi 1 décembre",
      listLabel: "mardi 1",
      count: 1,
    });
    const counts = Object.fromEntries(
      grid.weeks.flat().flatMap((cell) => (cell && cell.count > 0 ? [[cell.date, cell.count]] : [])),
    );
    expect(counts).toEqual({ "2026-12-01": 1, "2026-12-15": 3, "2026-12-31": 1 });
    expect(grid.weekdays[0]).toEqual({ long: "lundi", short: "lun." });
  });

  it("février 2027 : 4 lignes ; en arabe, lettres des jours", async () => {
    const payload = await loadAgenda({
      ...month,
      day: Date.UTC(2027, 1, 14),
      scope: fakeScope({}),
      locale: "ar",
    });
    expect(payload.month!.weeks).toHaveLength(4);
    expect(payload.month!.weekdays.map((item) => item.short).join("")).toBe("نثرخجسح");
    expect(payload.month!.weeks[0]![0]!.listLabel).toBe("الاثنين 1"); // forme de `Intl`, la même que l’affichage Jour
  });

  it("nouveau rendez-vous : dans le mois → annonce seulement ; hors du mois → encadré", async () => {
    const created = { createdAt: new Date("2026-12-15T14:03:00Z") };
    const scope = fakeScope({
      hasUpcoming: true,
      monthStarts: ["2026-12-20T09:00:00Z"],
      newOnes: [
        appointment("dedans", "2026-12-20T09:00:00Z", created),
        appointment("dehors", "2027-01-04T09:00:00Z", created),
      ],
    });
    const payload = await loadAgenda({ ...month, scope, locale: "fr" });
    expect(payload.month!.newInPeriod.map((item) => item.id)).toEqual(["dedans"]);
    expect(payload.newElsewhere.map((item) => item.id)).toEqual(["dehors"]);
  });

  it("Jour et Semaine : pas de nombres du mois", async () => {
    const payload = await loadAgenda({ ...base, scope: fakeScope({}), locale: "fr" });
    expect(payload.month).toBeNull();
  });
});
