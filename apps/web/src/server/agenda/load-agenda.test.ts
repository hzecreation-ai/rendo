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
    ...overrides,
  };
}

function fakeScope(values: {
  appointments?: AgendaAppointment[];
  hasUpcoming?: boolean;
  next?: Date | null;
  newOnes?: AgendaAppointment[];
  slotCount?: number;
}) {
  const scope = {
    listAgendaAppointments: vi.fn().mockResolvedValue(values.appointments ?? []),
    hasActiveAppointmentFrom: vi.fn().mockResolvedValue(values.hasUpcoming ?? false),
    findNextActiveAppointment: vi.fn().mockResolvedValue(values.next ? { startsAt: values.next } : null),
    listNewActiveAppointments: vi.fn().mockResolvedValue(values.newOnes ?? []),
    listWeeklyAvailabilities: vi.fn().mockResolvedValue(new Array(values.slotCount ?? 1).fill({})),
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
});
