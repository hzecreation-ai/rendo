import { describe, expect, it } from "vitest";
import {
  canTransition,
  getEffectiveStatus,
  hasStarted,
  transitionStatus,
  type AppointmentAction,
  type AppointmentStatus,
} from "./appointment-status";

const startsAt = new Date("2027-01-10T10:00:00Z");
const endsAt = new Date("2027-01-10T11:00:00Z");
const before = new Date("2027-01-09T10:00:00Z");

const CONFIRM: AppointmentAction = { type: "CONFIRM" };
const CANCEL_BY_CLIENT: AppointmentAction = { type: "CANCEL", cancelledBy: "CLIENT" };
const CANCEL_BY_PRO: AppointmentAction = { type: "CANCEL", cancelledBy: "PROFESSIONAL" };

describe("transitions de statut", () => {
  it("BOOKED → CONFIRMED est permis", () => {
    expect(transitionStatus({ status: "BOOKED", endsAt }, CONFIRM, before)).toEqual({
      isAllowed: true,
      status: "CONFIRMED",
    });
  });

  it.each<[AppointmentStatus, AppointmentAction]>([
    ["BOOKED", CANCEL_BY_CLIENT],
    ["BOOKED", CANCEL_BY_PRO],
    ["CONFIRMED", CANCEL_BY_CLIENT],
    ["CONFIRMED", CANCEL_BY_PRO],
  ])("%s → CANCELLED est permis (%o) et garde l'auteur", (status, action) => {
    const result = transitionStatus({ status, endsAt }, action, before);
    expect(result).toEqual({
      isAllowed: true,
      status: "CANCELLED",
      cancelledBy: action.type === "CANCEL" ? action.cancelledBy : undefined,
    });
  });

  it.each<[AppointmentStatus, AppointmentAction]>([
    ["CONFIRMED", CONFIRM],
    ["CANCELLED", CONFIRM],
    ["CANCELLED", CANCEL_BY_CLIENT],
    ["CANCELLED", CANCEL_BY_PRO],
    ["COMPLETED", CONFIRM],
    ["COMPLETED", CANCEL_BY_PRO],
    ["NO_SHOW", CONFIRM],
    ["NO_SHOW", CANCEL_BY_CLIENT],
  ])("%s refuse l'action %o", (status, action) => {
    expect(transitionStatus({ status, endsAt }, action, before)).toEqual({
      isAllowed: false,
      reason: "TRANSITION_NOT_ALLOWED",
      from: status,
    });
  });

  it("refuse toute transition une fois l'heure de fin atteinte (rendez-vous passé)", () => {
    expect(transitionStatus({ status: "BOOKED", endsAt }, CANCEL_BY_PRO, endsAt)).toEqual({
      isAllowed: false,
      reason: "TRANSITION_NOT_ALLOWED",
      from: "COMPLETED",
    });
  });

  it("permet encore d'annuler un rendez-vous commencé mais pas fini", () => {
    const during = new Date("2027-01-10T10:30:00Z");
    expect(transitionStatus({ status: "CONFIRMED", endsAt }, CANCEL_BY_PRO, during).isAllowed).toBe(true);
  });

  it("canTransition ne permet que les deux familles de transitions prévues", () => {
    const statuses: AppointmentStatus[] = ["BOOKED", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"];
    expect(statuses.filter((s) => canTransition(s, "CONFIRM"))).toEqual(["BOOKED"]);
    expect(statuses.filter((s) => canTransition(s, "CANCEL"))).toEqual(["BOOKED", "CONFIRMED"]);
  });
});

describe("statut effectif (COMPLETED calculé)", () => {
  it.each<AppointmentStatus>(["BOOKED", "CONFIRMED"])("%s devient COMPLETED à l'heure de fin", (status) => {
    expect(getEffectiveStatus({ status, endsAt }, endsAt)).toBe("COMPLETED");
    expect(getEffectiveStatus({ status, endsAt }, new Date("2028-01-01T00:00:00Z"))).toBe("COMPLETED");
  });

  it("reste inchangé une milliseconde avant la fin", () => {
    expect(getEffectiveStatus({ status: "CONFIRMED", endsAt }, new Date(endsAt.getTime() - 1))).toBe(
      "CONFIRMED",
    );
  });

  it("un rendez-vous annulé ne devient jamais COMPLETED", () => {
    expect(getEffectiveStatus({ status: "CANCELLED", endsAt }, new Date("2028-01-01T00:00:00Z"))).toBe(
      "CANCELLED",
    );
  });

  it("NO_SHOW n'est jamais produit", () => {
    const statuses: AppointmentStatus[] = ["BOOKED", "CONFIRMED", "CANCELLED"];
    const instants = [before, startsAt, endsAt, new Date("2030-01-01T00:00:00Z")];
    for (const status of statuses) {
      for (const now of instants) {
        expect(getEffectiveStatus({ status, endsAt }, now)).not.toBe("NO_SHOW");
      }
    }
  });
});

describe("hasStarted", () => {
  it("vrai dès l'heure de début, faux avant", () => {
    expect(hasStarted({ startsAt }, new Date(startsAt.getTime() - 1))).toBe(false);
    expect(hasStarted({ startsAt }, startsAt)).toBe(true);
  });
});
