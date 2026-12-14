import { describe, expect, it } from "vitest";
import type { AppointmentStatusInput } from "../appointments/appointment-status";
import { handleReminderReply } from "./reminder-reply";
import type { ExistingReminder } from "./reminder-schedule";

const booked: AppointmentStatusInput = {
  status: "BOOKED",
  startsAt: new Date("2027-01-10T10:00:00Z"),
  endsAt: new Date("2027-01-10T11:00:00Z"),
};
const reminders: ExistingReminder[] = [
  { kind: "DAY_BEFORE", status: "READ" },
  { kind: "HOUR_BEFORE", status: "PLANNED" },
];
const dayBefore = new Date("2027-01-09T10:05:00Z");

describe("réponse au rappel", () => {
  it("« Je confirme » sur un rendez-vous réservé → CONFIRMED", () => {
    expect(handleReminderReply(booked, "CONFIRM", dayBefore, reminders)).toEqual({
      isApplied: true,
      status: "CONFIRMED",
      confirmedAt: dayBefore,
    });
  });

  it("« J'annule » → CANCELLED par le client, rappels restants sautés, sans message d'annulation", () => {
    expect(handleReminderReply(booked, "CANCEL", dayBefore, reminders)).toEqual({
      isApplied: true,
      status: "CANCELLED",
      cancellation: {
        status: "CANCELLED",
        cancelledBy: "CLIENT",
        cancelledAt: dayBefore,
        remindersToSkip: ["HOUR_BEFORE"],
        cancellationMessage: null,
      },
    });
  });

  it("« J'annule » après avoir confirmé reste possible avant le début", () => {
    const result = handleReminderReply({ ...booked, status: "CONFIRMED" }, "CANCEL", dayBefore, reminders);
    expect(result).toMatchObject({ isApplied: true, status: "CANCELLED" });
  });

  it("« Je confirme » deux fois : la seconde est ignorée", () => {
    expect(handleReminderReply({ ...booked, status: "CONFIRMED" }, "CONFIRM", dayBefore, reminders)).toEqual({
      isApplied: false,
      reason: "ALREADY_CONFIRMED",
    });
  });

  it.each(["CONFIRM", "CANCEL"] as const)("réponse %s sur un rendez-vous annulé → ignorée", (reply) => {
    expect(handleReminderReply({ ...booked, status: "CANCELLED" }, reply, dayBefore, reminders)).toEqual({
      isApplied: false,
      reason: "APPOINTMENT_CANCELLED",
    });
  });

  it.each(["CONFIRM", "CANCEL"] as const)(
    "réponse %s sur un rendez-vous commencé ou passé → ignorée",
    (reply) => {
      for (const now of [booked.startsAt, booked.endsAt, new Date("2027-02-01T00:00:00Z")]) {
        expect(handleReminderReply(booked, reply, now, reminders)).toEqual({
          isApplied: false,
          reason: "APPOINTMENT_PAST",
        });
      }
    },
  );

  it.each(["CONFIRM", "CANCEL"] as const)(
    "réponse %s sur un statut inattendu (NO_SHOW) → ignorée",
    (reply) => {
      expect(handleReminderReply({ ...booked, status: "NO_SHOW" }, reply, dayBefore, reminders)).toEqual({
        isApplied: false,
        reason: "TRANSITION_NOT_ALLOWED",
      });
    },
  );
});
