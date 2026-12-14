import { describe, expect, it } from "vitest";
import {
  DEFAULT_REMINDER_SETTINGS,
  REMINDER_OFFSET_MIN,
  getRemindersToSkip,
  planReminders,
  type ExistingReminder,
} from "./reminder-schedule";

const startsAt = new Date("2027-01-10T10:00:00Z");
const minutesBefore = (minutes: number): Date => new Date(startsAt.getTime() - minutes * 60_000);

describe("rappels à planifier", () => {
  it("par défaut : deux rappels, 24 h et 60 min avant", () => {
    expect(DEFAULT_REMINDER_SETTINGS.kinds).toHaveLength(2);
    expect(REMINDER_OFFSET_MIN).toEqual({ DAY_BEFORE: 1440, HOUR_BEFORE: 60 });
  });

  it("réservé une semaine avant : les deux rappels sont planifiés aux bonnes heures", () => {
    expect(planReminders(startsAt, minutesBefore(7 * 24 * 60))).toEqual([
      { kind: "DAY_BEFORE", dueAt: new Date("2027-01-09T10:00:00Z"), status: "PLANNED" },
      { kind: "HOUR_BEFORE", dueAt: new Date("2027-01-10T09:00:00Z"), status: "PLANNED" },
    ]);
  });

  it("réservé 3 h avant : DAY_BEFORE sauté, HOUR_BEFORE planifié", () => {
    expect(planReminders(startsAt, minutesBefore(180)).map((r) => [r.kind, r.status])).toEqual([
      ["DAY_BEFORE", "SKIPPED"],
      ["HOUR_BEFORE", "PLANNED"],
    ]);
  });

  it("réservé 30 min avant : les deux rappels sont sautés", () => {
    expect(planReminders(startsAt, minutesBefore(30)).map((r) => r.status)).toEqual(["SKIPPED", "SKIPPED"]);
  });

  it("rendez-vous dans 1 min : les deux rappels sont sautés", () => {
    expect(planReminders(startsAt, minutesBefore(1)).map((r) => r.status)).toEqual(["SKIPPED", "SKIPPED"]);
  });

  it("rendez-vous dans 1 an : les deux rappels sont planifiés", () => {
    const now = new Date("2026-01-10T10:00:00Z");
    expect(planReminders(startsAt, now).map((r) => r.status)).toEqual(["PLANNED", "PLANNED"]);
  });

  it("un rappel dû exactement maintenant reste planifié ; une milliseconde plus tard, il est sauté", () => {
    const exactlyDue = minutesBefore(60);
    expect(planReminders(startsAt, exactlyDue)[1]).toMatchObject({ kind: "HOUR_BEFORE", status: "PLANNED" });
    const justAfter = new Date(exactlyDue.getTime() + 1);
    expect(planReminders(startsAt, justAfter)[1]).toMatchObject({ kind: "HOUR_BEFORE", status: "SKIPPED" });
  });

  it("le nombre de rappels suit le réglage", () => {
    const now = minutesBefore(7 * 24 * 60);
    expect(planReminders(startsAt, now, { kinds: [] })).toEqual([]);
    expect(planReminders(startsAt, now, { kinds: ["HOUR_BEFORE"] }).map((r) => r.kind)).toEqual([
      "HOUR_BEFORE",
    ]);
  });

  it("trie par heure d'envoi et ignore les doublons du réglage", () => {
    const now = minutesBefore(7 * 24 * 60);
    const kinds = planReminders(startsAt, now, { kinds: ["HOUR_BEFORE", "DAY_BEFORE", "HOUR_BEFORE"] }).map(
      (r) => r.kind,
    );
    expect(kinds).toEqual(["DAY_BEFORE", "HOUR_BEFORE"]);
  });
});

describe("rappels à sauter", () => {
  it("ne garde que les rappels encore planifiés, jamais le message d'annulation", () => {
    const reminders: ExistingReminder[] = [
      { kind: "DAY_BEFORE", status: "SENT" },
      { kind: "HOUR_BEFORE", status: "PLANNED" },
      { kind: "CANCELLED_BY_PROFESSIONAL", status: "PLANNED" },
    ];
    expect(getRemindersToSkip(reminders)).toEqual(["HOUR_BEFORE"]);
  });

  it("liste vide : rien à sauter", () => {
    expect(getRemindersToSkip([])).toEqual([]);
  });
});
