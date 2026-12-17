import { describe, expect, it } from "vitest";
import { decideProCancellation, getProAppointmentState } from "./pro-cancellation";

// Ticket 018, CA2 et CA3 : bouton « Annuler » de l'écran P6 et décision prise au moment de l'appui sur « Oui ».
const startsAt = new Date("2031-03-10T16:00:00Z");
const endsAt = new Date("2031-03-10T17:00:00Z");
const MINUTE_MS = 60_000;
const before = (minutes: number) => new Date(startsAt.getTime() - minutes * MINUTE_MS);

const booked = { status: "BOOKED" as const, startsAt, endsAt, cancelledBy: null };
const confirmed = { ...booked, status: "CONFIRMED" as const };

describe("état de l'écran P6", () => {
  it("bouton présent 1 minute avant le début, absent à l'heure de début (CA2)", () => {
    expect(getProAppointmentState(booked, before(1))).toEqual({
      canCancel: true,
      isInProgress: false,
      isPast: false,
    });
    expect(getProAppointmentState(confirmed, startsAt)).toEqual({
      canCancel: false,
      isInProgress: true,
      isPast: false,
    });
  });

  it("passé : ni bouton ni phrase « a commencé », étiquette « Passé »", () => {
    expect(getProAppointmentState(confirmed, endsAt)).toEqual({
      canCancel: false,
      isInProgress: false,
      isPast: true,
    });
  });

  it("annulé (par l'un ou l'autre) : aucune action, jamais « Passé »", () => {
    for (const cancelledBy of ["CLIENT", "PROFESSIONAL"] as const) {
      const cancelled = { ...booked, status: "CANCELLED" as const, cancelledBy };
      expect(getProAppointmentState(cancelled, before(60))).toEqual({
        canCancel: false,
        isInProgress: false,
        isPast: false,
      });
      expect(getProAppointmentState(cancelled, endsAt).isPast).toBe(false);
    }
  });
});

describe("décision d'annuler (relue au moment de l'appui sur « Oui »)", () => {
  const reminders = [
    { kind: "DAY_BEFORE" as const, status: "SENT" as const },
    { kind: "HOUR_BEFORE" as const, status: "PLANNED" as const },
  ];

  it("avant le début : statut annulé par le professionnel, rappels restants sautés, message prévu (CA3)", () => {
    const now = before(1);
    const decision = decideProCancellation(confirmed, now, reminders);
    expect(decision).toEqual({
      isAllowed: true,
      plan: {
        status: "CANCELLED",
        cancelledBy: "PROFESSIONAL",
        cancelledAt: now,
        remindersToSkip: ["HOUR_BEFORE"],
        cancellationMessage: { kind: "CANCELLED_BY_PROFESSIONAL", dueAt: now, status: "PLANNED" },
      },
    });
  });

  it("à l'heure de début ou après : refus « commencé »", () => {
    expect(decideProCancellation(booked, startsAt, reminders)).toEqual({
      isAllowed: false,
      reason: "STARTED",
    });
    expect(decideProCancellation(booked, endsAt, reminders)).toEqual({ isAllowed: false, reason: "STARTED" });
  });

  it("annulé par le client entre-temps : refus, aucun message", () => {
    const cancelled = { ...booked, status: "CANCELLED" as const, cancelledBy: "CLIENT" as const };
    expect(decideProCancellation(cancelled, before(30), [])).toEqual({
      isAllowed: false,
      reason: "CANCELLED_BY_CLIENT",
    });
  });

  it("déjà annulé par le professionnel (double envoi) : reconnu comme tel", () => {
    const cancelled = { ...booked, status: "CANCELLED" as const, cancelledBy: "PROFESSIONAL" as const };
    expect(decideProCancellation(cancelled, before(30), [])).toEqual({
      isAllowed: false,
      reason: "ALREADY_CANCELLED_BY_PROFESSIONAL",
    });
  });
});
