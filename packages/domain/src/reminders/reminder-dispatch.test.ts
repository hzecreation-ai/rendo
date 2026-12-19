import { describe, expect, it } from "vitest";
import {
  MAX_REMINDER_ATTEMPTS,
  REMINDER_RETRY_WINDOW_MIN,
  cleanTemplateVariable,
  decideAfterFailedAttempt,
  decideReminderDispatch,
  getMessageDateTime,
  getReminderDeadline,
  isDailyPurgeTime,
} from "./reminder-dispatch";

// Ticket 021-c : règles d'envoi des messages dus (CA2, CA4, CA5, CA6) et heure de la purge quotidienne.
const STARTS_AT = new Date("2027-01-13T16:00:00Z");
const at = (iso: string) => new Date(iso);

describe("revérification avant l'envoi (CA4, CA6)", () => {
  it.each(["DAY_BEFORE", "HOUR_BEFORE"] as const)("%s d'un rendez-vous à venir → envoyé", (kind) => {
    expect(
      decideReminderDispatch(
        { kind, appointment: { status: "BOOKED", startsAt: STARTS_AT } },
        at("2027-01-12T16:00:00Z"),
      ),
    ).toEqual({ action: "SEND" });
  });

  it("rendez-vous confirmé : le rappel part quand même", () => {
    expect(
      decideReminderDispatch(
        { kind: "HOUR_BEFORE", appointment: { status: "CONFIRMED", startsAt: STARTS_AT } },
        at("2027-01-13T15:00:00Z"),
      ),
    ).toEqual({ action: "SEND" });
  });

  it.each(["DAY_BEFORE", "HOUR_BEFORE"] as const)("%s d'un rendez-vous annulé → sauté", (kind) => {
    expect(
      decideReminderDispatch(
        { kind, appointment: { status: "CANCELLED", startsAt: STARTS_AT } },
        at("2027-01-12T16:00:00Z"),
      ),
    ).toEqual({ action: "SKIP", reason: "APPOINTMENT_CANCELLED" });
  });

  it("message d'annulation d'un rendez-vous annulé et pas commencé → envoyé", () => {
    expect(
      decideReminderDispatch(
        { kind: "CANCELLED_BY_PROFESSIONAL", appointment: { status: "CANCELLED", startsAt: STARTS_AT } },
        at("2027-01-13T15:59:00Z"),
      ),
    ).toEqual({ action: "SEND" });
  });

  it.each(["DAY_BEFORE", "HOUR_BEFORE"] as const)(
    "%s d'un professionnel en cours de suppression → sauté (ticket 054)",
    (kind) => {
      expect(
        decideReminderDispatch(
          {
            kind,
            appointment: { status: "CONFIRMED", startsAt: STARTS_AT },
            isAccountDeletionRequested: true,
          },
          at("2027-01-13T15:30:00Z"),
        ),
      ).toEqual({ action: "SKIP", reason: "ACCOUNT_DELETION_REQUESTED" });
    },
  );

  it("message d'annulation d'un professionnel en cours de suppression → envoyé (ticket 054)", () => {
    expect(
      decideReminderDispatch(
        {
          kind: "CANCELLED_BY_PROFESSIONAL",
          appointment: { status: "CANCELLED", startsAt: STARTS_AT },
          isAccountDeletionRequested: true,
        },
        at("2027-01-13T15:30:00Z"),
      ),
    ).toEqual({ action: "SEND" });
  });

  it("message d'annulation dû mais rendez-vous commencé → sauté", () => {
    expect(
      decideReminderDispatch(
        { kind: "CANCELLED_BY_PROFESSIONAL", appointment: { status: "CANCELLED", startsAt: STARTS_AT } },
        STARTS_AT,
      ),
    ).toEqual({ action: "SKIP", reason: "TOO_LATE" });
  });

  it("rappel « une heure avant » après le début du rendez-vous → sauté ; une minute avant → envoyé", () => {
    const input = {
      kind: "HOUR_BEFORE" as const,
      appointment: { status: "BOOKED" as const, startsAt: STARTS_AT },
    };
    expect(decideReminderDispatch(input, STARTS_AT)).toEqual({ action: "SKIP", reason: "TOO_LATE" });
    expect(decideReminderDispatch(input, at("2027-01-13T15:59:00Z"))).toEqual({ action: "SEND" });
  });

  it("rappel de la veille quand le rappel « une heure avant » est déjà dû → sauté", () => {
    const input = {
      kind: "DAY_BEFORE" as const,
      appointment: { status: "BOOKED" as const, startsAt: STARTS_AT },
    };
    expect(getReminderDeadline("DAY_BEFORE", STARTS_AT)).toEqual(at("2027-01-13T15:00:00Z"));
    expect(decideReminderDispatch(input, at("2027-01-13T15:00:00Z"))).toEqual({
      action: "SKIP",
      reason: "TOO_LATE",
    });
    expect(decideReminderDispatch(input, at("2027-01-13T14:59:00Z"))).toEqual({ action: "SEND" });
  });
});

describe("suite d'un envoi manqué (CA5)", () => {
  const dueAt = at("2027-01-12T16:00:00Z");
  const passing = { kind: "UNAVAILABLE" as const, isOutcomeUnknown: false };

  it("panne annoncée par Meta, première tentative → nouvel essai au passage suivant", () => {
    expect(decideAfterFailedAttempt({ attempts: 1, dueAt }, passing, at("2027-01-12T16:00:00Z"))).toEqual({
      status: "PLANNED",
      errorCode: "UNAVAILABLE",
    });
  });

  it("limite atteinte, deuxième tentative → nouvel essai", () => {
    expect(
      decideAfterFailedAttempt(
        { attempts: 2, dueAt },
        { kind: "RATE_LIMITED", isOutcomeUnknown: false },
        at("2027-01-12T16:05:00Z"),
      ),
    ).toEqual({ status: "PLANNED", errorCode: "RATE_LIMITED" });
  });

  it("troisième échec → FAILED", () => {
    expect(MAX_REMINDER_ATTEMPTS).toBe(3);
    expect(decideAfterFailedAttempt({ attempts: 3, dueAt }, passing, at("2027-01-12T16:10:00Z"))).toEqual({
      status: "FAILED",
      errorCode: "UNAVAILABLE",
    });
  });

  it("fenêtre de 30 minutes finie → FAILED, même s'il reste une tentative", () => {
    expect(REMINDER_RETRY_WINDOW_MIN).toBe(30);
    expect(decideAfterFailedAttempt({ attempts: 1, dueAt }, passing, at("2027-01-12T16:30:00Z"))).toEqual({
      status: "FAILED",
      errorCode: "UNAVAILABLE",
    });
    expect(decideAfterFailedAttempt({ attempts: 1, dueAt }, passing, at("2027-01-12T16:29:59Z")).status).toBe(
      "PLANNED",
    );
  });

  it.each(["NOT_ON_WHATSAPP", "REJECTED"] as const)("%s → FAILED sans nouvel essai", (kind) => {
    expect(
      decideAfterFailedAttempt({ attempts: 1, dueAt }, { kind, isOutcomeUnknown: false }, dueAt),
    ).toEqual({ status: "FAILED", errorCode: kind });
  });

  it("issue inconnue (délai dépassé) → FAILED sans nouvel essai, jamais deux envois", () => {
    expect(
      decideAfterFailedAttempt(
        { attempts: 1, dueAt },
        { kind: "UNAVAILABLE", isOutcomeUnknown: true },
        dueAt,
      ),
    ).toEqual({ status: "FAILED", errorCode: "OUTCOME_UNKNOWN" });
  });
});

describe("date et heure du message (CA2)", () => {
  it("français : jour au Maroc en minuscules, heure seule", () => {
    expect(getMessageDateTime(at("2026-12-16T16:00:00Z"), "fr")).toEqual({
      date: "mercredi 16 décembre",
      time: "16 h 00",
    });
  });

  it("arabe : mois en usage au Maroc, chiffres occidentaux", () => {
    expect(getMessageDateTime(at("2026-12-16T16:00:00Z"), "ar")).toEqual({
      date: "الأربعاء 16 دجنبر",
      time: "16:00",
    });
  });

  it("23 h 30 au Maroc : le jour du Maroc, pas celui d'un client à l'est", () => {
    expect(getMessageDateTime(at("2026-12-16T23:30:00Z"), "fr").date).toBe("mercredi 16 décembre");
  });

  it("pendant le ramadan 2027, le Maroc reste à GMT", () => {
    expect(getMessageDateTime(at("2027-02-20T10:00:00Z"), "fr").time).toBe("10 h 00");
  });
});

describe("variables des modèles", () => {
  it("retours à la ligne, tabulations et espaces répétées → une espace", () => {
    expect(cleanTemplateVariable("  Nadia\n\tTazi      Coach ")).toBe("Nadia Tazi Coach");
  });

  it("nom en arabe gardé tel quel", () => {
    expect(cleanTemplateVariable("نادية التازي")).toBe("نادية التازي");
  });
});

describe("heure de la purge quotidienne", () => {
  it.each(["2027-01-12T03:00:00Z", "2027-01-12T03:55:00Z"])("%s → purge", (iso) => {
    expect(isDailyPurgeTime(at(iso))).toBe(true);
  });

  it.each(["2027-01-12T02:55:00Z", "2027-01-12T04:00:00Z", "2027-01-12T15:00:00Z"])(
    "%s → pas de purge",
    (iso) => {
      expect(isDailyPurgeTime(at(iso))).toBe(false);
    },
  );
});
