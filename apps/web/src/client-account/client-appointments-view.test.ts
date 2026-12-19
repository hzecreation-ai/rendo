import { describe, expect, it } from "vitest";
import {
  clientAccountAppointmentPath,
  clientAccountCancelConfirmPath,
  clientAppointmentsHref,
} from "./client-account-paths";
import { buildClientAppointmentRow } from "./client-appointments-view";

const startsAt = new Date("2031-03-02T10:00:00Z");
const endsAt = new Date("2031-03-02T11:00:00Z");
const minutes = (instant: Date, count: number) => new Date(instant.getTime() + count * 60_000);

const video = (
  status: "BOOKED" | "CONFIRMED" | "CANCELLED",
  cancelledBy: "CLIENT" | "PROFESSIONAL" | null = null,
) => ({
  startsAt,
  endsAt,
  mode: "VIDEO" as const,
  status,
  cancelledBy,
});

describe("ligne de C7 (ticket 027-b)", () => {
  it("reprend le statut de C4 : réservé, confirmé, puis passé après l'heure de fin", () => {
    const before = minutes(startsAt, -120);
    expect(buildClientAppointmentRow(video("BOOKED"), before, true).tag).toBe("booked");
    expect(buildClientAppointmentRow(video("CONFIRMED"), before, true).tag).toBe("confirmed");
    expect(buildClientAppointmentRow(video("CONFIRMED"), minutes(endsAt, 31), true).tag).toBe("past");
  });

  it("un annulé est « Annulé », barré, avant comme après son heure (« Annulé » passe avant « Passé »)", () => {
    for (const now of [minutes(startsAt, -120), minutes(endsAt, 600)]) {
      const row = buildClientAppointmentRow(video("CANCELLED", "PROFESSIONAL"), now, true);
      expect(row).toEqual({ tag: "cancelled", isStruckThrough: true, isVideoOpen: false });
    }
  });

  it("« Visio ouverte » de 15 min avant le début à 30 min après la fin, comme l'agenda", () => {
    const at = (now: Date) => buildClientAppointmentRow(video("BOOKED"), now, true).isVideoOpen;
    expect(at(minutes(startsAt, -16))).toBe(false);
    expect(at(minutes(startsAt, -15))).toBe(true);
    expect(at(minutes(endsAt, 29))).toBe(true);
    expect(at(minutes(endsAt, 30))).toBe(false);
  });

  it("jamais « Visio ouverte » : annulé, sur place, ou visio cachée par l'interrupteur", () => {
    const during = minutes(startsAt, 5);
    expect(buildClientAppointmentRow(video("CANCELLED", "CLIENT"), during, true).isVideoOpen).toBe(false);
    expect(
      buildClientAppointmentRow({ ...video("BOOKED"), mode: "IN_PERSON" }, during, true).isVideoOpen,
    ).toBe(false);
    expect(buildClientAppointmentRow(video("BOOKED"), during, false).isVideoOpen).toBe(false);
  });
});

describe("adresses de C7", () => {
  it("`?n=` seulement au-delà du premier lot de 20, comme P8", () => {
    expect(clientAppointmentsHref()).toBe("/mes-rendez-vous");
    expect(clientAppointmentsHref(20)).toBe("/mes-rendez-vous");
    expect(clientAppointmentsHref(40)).toBe("/mes-rendez-vous?n=40");
  });

  it("C4 ouvert depuis C7, avec son message de retour et la confirmation sans JavaScript", () => {
    const id = "0b8f1c2e-1111-4222-8333-944455556666";
    expect(clientAccountAppointmentPath(id)).toBe(`/mes-rendez-vous/${id}`);
    expect(clientAccountAppointmentPath(id, "cancelled")).toBe(`/mes-rendez-vous/${id}?fait=annule`);
    expect(clientAccountCancelConfirmPath(id)).toBe(`/mes-rendez-vous/${id}?annuler`);
  });
});
