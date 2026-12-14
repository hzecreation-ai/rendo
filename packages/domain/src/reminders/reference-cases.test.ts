/**
 * Cas de référence du ticket 004, calculés à la main par la QA (docs/tests.md, partie 3).
 * Les heures sont des instants UTC ; l'heure du Maroc est UTC+0 depuis le 2026-09-20 (ADR 006).
 */
import { describe, expect, it } from "vitest";
import { planCancellation } from "../appointments/cancellation";
import { getUtcOffsetMinutes } from "../time/time-zone";
import { getVideoAccessWindow } from "../video/video-access";
import { handleReminderReply } from "./reminder-reply";
import { planReminders } from "./reminder-schedule";

describe("cas de référence (QA 004)", () => {
  it("R-R01 : rendez-vous le 10/01/2027 à 18 h au Maroc, pris une semaine avant", () => {
    // 18 h à Casablanca = 18 h UTC. Veille : 09/01 18 h ; une heure avant : 10/01 17 h.
    // Visio : de 17 h 45 à 19 h 30 (fin 19 h + 30 min).
    const startsAt = new Date("2027-01-10T18:00:00Z");
    const endsAt = new Date("2027-01-10T19:00:00Z");
    expect(planReminders(startsAt, new Date("2027-01-03T12:00:00Z"))).toEqual([
      { kind: "DAY_BEFORE", dueAt: new Date("2027-01-09T18:00:00Z"), status: "PLANNED" },
      { kind: "HOUR_BEFORE", dueAt: new Date("2027-01-10T17:00:00Z"), status: "PLANNED" },
    ]);
    expect(getVideoAccessWindow({ startsAt, endsAt })).toEqual({
      opensAt: new Date("2027-01-10T17:45:00Z"),
      closesAt: new Date("2027-01-10T19:30:00Z"),
    });
  });

  it("R-R02 : « la veille » = 24 h avant l'instant, même quand le client à Paris change d'heure entre-temps", () => {
    // 28/03/2027 : passage à l'heure d'été à Paris. Rendez-vous à 10 h heure de Paris (UTC+2) = 8 h UTC.
    // Rappel de la veille : 27/03 8 h UTC = 9 h heure de Paris (UTC+1), et non 10 h (ADR 006).
    const startsAt = new Date("2027-03-28T08:00:00Z");
    const expectedDueAt = new Date("2027-03-27T08:00:00Z");
    expect(planReminders(startsAt, new Date("2027-03-20T08:00:00Z"))[0]).toEqual({
      kind: "DAY_BEFORE",
      dueAt: expectedDueAt,
      status: "PLANNED",
    });
    expect(getUtcOffsetMinutes("Europe/Paris", startsAt)).toBe(120);
    expect(getUtcOffsetMinutes("Europe/Paris", expectedDueAt)).toBe(60);
  });

  it("R-L01 : réservé exactement 24 h avant → rappel de la veille gardé ; 1 ms plus tard → sauté", () => {
    const startsAt = new Date("2027-01-10T18:00:00Z");
    const exactly24h = new Date("2027-01-09T18:00:00Z");
    expect(planReminders(startsAt, exactly24h).map((r) => r.status)).toEqual(["PLANNED", "PLANNED"]);
    expect(planReminders(startsAt, new Date(exactly24h.getTime() + 1)).map((r) => r.status)).toEqual([
      "SKIPPED",
      "PLANNED",
    ]);
  });

  it("R-L02 : rendez-vous déjà commencé (déplacement mal saisi) → les deux rappels sautés", () => {
    const startsAt = new Date("2027-01-10T18:00:00Z");
    expect(planReminders(startsAt, new Date("2027-01-10T18:30:00Z")).map((r) => r.status)).toEqual([
      "SKIPPED",
      "SKIPPED",
    ]);
  });

  const appointment = {
    status: "BOOKED" as const,
    startsAt: new Date("2027-01-10T18:00:00Z"),
    endsAt: new Date("2027-01-10T19:00:00Z"),
  };
  const justBeforeStart = new Date(appointment.startsAt.getTime() - 1);

  it("R-L03 : le professionnel annule 1 ms avant le début → message d'annulation créé", () => {
    const result = planCancellation(appointment, "PROFESSIONAL", justBeforeStart, []);
    expect(result).toMatchObject({
      isAllowed: true,
      plan: { cancellationMessage: { kind: "CANCELLED_BY_PROFESSIONAL", dueAt: justBeforeStart } },
    });
  });

  it("R-L04 : réponse au rappel 1 ms avant le début → appliquée ; à l'heure de début → ignorée", () => {
    expect(handleReminderReply(appointment, "CONFIRM", justBeforeStart, [])).toMatchObject({
      isApplied: true,
      status: "CONFIRMED",
    });
    expect(handleReminderReply(appointment, "CONFIRM", appointment.startsAt, [])).toEqual({
      isApplied: false,
      reason: "APPOINTMENT_PAST",
    });
  });
});
