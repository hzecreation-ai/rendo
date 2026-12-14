import { describe, expect, it } from "vitest";
import type { ExistingReminder } from "../reminders/reminder-schedule";
import type { AppointmentStatusInput } from "./appointment-status";
import { planCancellation } from "./cancellation";

const appointment: AppointmentStatusInput = {
  status: "CONFIRMED",
  startsAt: new Date("2027-01-10T10:00:00Z"),
  endsAt: new Date("2027-01-10T11:00:00Z"),
};
const reminders: ExistingReminder[] = [
  { kind: "DAY_BEFORE", status: "DELIVERED" },
  { kind: "HOUR_BEFORE", status: "PLANNED" },
];
const before = new Date("2027-01-10T08:00:00Z");

describe("annulation par le professionnel", () => {
  it("avant le début : rappels restants sautés et message d'annulation dû tout de suite", () => {
    expect(planCancellation(appointment, "PROFESSIONAL", before, reminders)).toEqual({
      isAllowed: true,
      plan: {
        status: "CANCELLED",
        cancelledBy: "PROFESSIONAL",
        cancelledAt: before,
        remindersToSkip: ["HOUR_BEFORE"],
        cancellationMessage: { kind: "CANCELLED_BY_PROFESSIONAL", dueAt: before, status: "PLANNED" },
      },
    });
  });

  it("une fois le rendez-vous commencé : aucun message d'annulation", () => {
    const result = planCancellation(appointment, "PROFESSIONAL", appointment.startsAt, reminders);
    expect(result.isAllowed && result.plan.cancellationMessage).toBeNull();
  });

  it("refusée sur un rendez-vous déjà annulé ou terminé", () => {
    expect(
      planCancellation({ ...appointment, status: "CANCELLED" }, "PROFESSIONAL", before, reminders),
    ).toEqual({ isAllowed: false, reason: "TRANSITION_NOT_ALLOWED" });
    expect(planCancellation(appointment, "PROFESSIONAL", appointment.endsAt, reminders)).toEqual({
      isAllowed: false,
      reason: "TRANSITION_NOT_ALLOWED",
    });
  });
});

describe("annulation par le client", () => {
  it("rappels restants sautés, pas de message d'annulation", () => {
    const result = planCancellation(appointment, "CLIENT", before, reminders);
    expect(result).toMatchObject({
      isAllowed: true,
      plan: { cancelledBy: "CLIENT", remindersToSkip: ["HOUR_BEFORE"], cancellationMessage: null },
    });
  });
});
