import { describe, expect, it } from "vitest";
import {
  agendaStatusOf,
  boundAgendaSince,
  capitalizeFirst,
  formatAgendaDay,
  isCancelledAgendaStatus,
  isNewAppointment,
  isPastAppointment,
  sortAgendaAppointments,
} from "./agenda-appointments";

// Ticket 016-a, CA1, CA4, CA8 et textes ; ADR 008, point 4 ; S-024, S-036.
const at = (iso: string) => new Date(iso);

describe("agendaStatusOf (CA4)", () => {
  it("réservé, confirmé, annulé par le client ou par le professionnel", () => {
    expect(agendaStatusOf("BOOKED", null)).toBe("BOOKED");
    expect(agendaStatusOf("CONFIRMED", null)).toBe("CONFIRMED");
    expect(agendaStatusOf("CANCELLED", "CLIENT")).toBe("CANCELLED_BY_CLIENT");
    expect(agendaStatusOf("CANCELLED", "PROFESSIONAL")).toBe("CANCELLED_BY_PRO");
    expect(agendaStatusOf("NO_SHOW", null)).toBe("BOOKED");
  });

  it("annulé = l'un des deux statuts d'annulation", () => {
    expect(isCancelledAgendaStatus("CANCELLED_BY_CLIENT")).toBe(true);
    expect(isCancelledAgendaStatus("CANCELLED_BY_PRO")).toBe(true);
    expect(isCancelledAgendaStatus("CONFIRMED")).toBe(false);
  });
});

describe("sortAgendaAppointments (CA1)", () => {
  const appointment = (
    id: string,
    start: string,
    status: "BOOKED" | "CONFIRMED" | "CANCELLED",
    end?: string,
  ) => ({
    id,
    startsAt: at(start),
    endsAt: at(end ?? new Date(at(start).getTime() + 3_600_000).toISOString()),
    status,
  });

  it("par heure de début ; à heure égale, l'actif avant l'annulé, quel que soit l'ordre reçu", () => {
    const list = [
      appointment("c", "2026-12-15T17:00:00Z", "BOOKED"),
      appointment("b", "2026-12-15T17:00:00Z", "CANCELLED"),
      appointment("a", "2026-12-15T09:00:00Z", "CONFIRMED"),
    ];
    expect(sortAgendaAppointments(list).map((item) => item.id)).toEqual(["a", "c", "b"]);
    expect(sortAgendaAppointments([...list].reverse()).map((item) => item.id)).toEqual(["a", "c", "b"]);
  });

  it("deux annulés à la même heure : ordre stable (fin, puis identifiant)", () => {
    const list = [
      appointment("y", "2026-12-15T10:00:00Z", "CANCELLED", "2026-12-15T12:00:00Z"),
      appointment("x", "2026-12-15T10:00:00Z", "CANCELLED", "2026-12-15T12:00:00Z"),
      appointment("z", "2026-12-15T10:00:00Z", "CANCELLED", "2026-12-15T10:15:00Z"),
    ];
    expect(sortAgendaAppointments(list).map((item) => item.id)).toEqual(["z", "x", "y"]);
  });

  it("ne modifie pas la liste reçue", () => {
    const list = [
      appointment("b", "2026-12-15T10:00:00Z", "BOOKED"),
      appointment("a", "2026-12-15T09:00:00Z", "BOOKED"),
    ];
    sortAgendaAppointments(list);
    expect(list.map((item) => item.id)).toEqual(["b", "a"]);
  });
});

describe("passé et nouveau (CA4, CA8)", () => {
  it("passé dès l'heure de fin", () => {
    const appointment = { endsAt: at("2026-12-15T10:00:00Z") };
    expect(isPastAppointment(appointment, at("2026-12-15T09:59:59Z"))).toBe(false);
    expect(isPastAppointment(appointment, at("2026-12-15T10:00:00Z"))).toBe(true);
  });

  it("nouveau : enregistré après l'ouverture de l'agenda", () => {
    const since = at("2026-12-15T14:05:00Z");
    expect(isNewAppointment({ createdAt: at("2026-12-15T14:05:01Z") }, since)).toBe(true);
    expect(isNewAppointment({ createdAt: since }, since)).toBe(false);
  });
});

describe("boundAgendaSince (ADR 008, point 4)", () => {
  const now = at("2026-12-15T14:00:00Z");

  it("garde un instant passé de moins de 24 h", () => {
    expect(boundAgendaSince("2026-12-15T13:00:00.000Z", now)).toEqual(at("2026-12-15T13:00:00Z"));
  });

  it.each([
    ["absent", undefined],
    ["vide", ""],
    ["illisible", "hier"],
    ["dans le futur", "2026-12-15T14:00:01Z"],
  ])("%s → maintenant", (_label, value) => {
    expect(boundAgendaSince(value, now)).toEqual(now);
  });

  it("plus vieux que 24 h → maintenant moins 24 h", () => {
    expect(boundAgendaSince("2026-12-01T00:00:00Z", now)).toEqual(at("2026-12-14T14:00:00Z"));
  });
});

describe("formatAgendaDay (textes du ticket)", () => {
  it("français : « mardi 15 décembre » ; majuscule en tête de titre", () => {
    expect(formatAgendaDay(Date.UTC(2026, 11, 15), "fr")).toBe("mardi 15 décembre");
    expect(capitalizeFirst(formatAgendaDay(Date.UTC(2026, 11, 17), "fr"))).toBe("Jeudi 17 décembre");
  });

  it("arabe : « الثلاثاء 15 دجنبر », mois du Maroc, chiffres occidentaux, sans virgule", () => {
    expect(formatAgendaDay(Date.UTC(2026, 11, 15), "ar")).toBe("الثلاثاء 15 دجنبر");
  });

  it("ne dépend pas du fuseau : le jour du calendrier reste le même", () => {
    expect(formatAgendaDay(Date.UTC(2027, 0, 1), "fr")).toBe("vendredi 1 janvier");
  });
});
