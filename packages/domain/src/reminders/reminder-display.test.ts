import { describe, expect, it } from "vitest";
import {
  getClientReply,
  getMessageDetail,
  getMessageFailureKind,
  getMessageSkipReason,
  isMessageFailureShown,
  sortProMessages,
} from "./reminder-display";

const startsAt = new Date("2027-01-10T10:00:00Z");
const createdAt = new Date("2027-01-05T09:00:00Z");
const dayBeforeDueAt = new Date("2027-01-09T10:00:00Z");
const hourBeforeDueAt = new Date("2027-01-10T09:00:00Z");
const booked = { startsAt, createdAt, status: "BOOKED" as const, cancelledAt: null };

describe("réponse du client (carte « Messages WhatsApp »)", () => {
  const confirmedAt = new Date("2027-01-09T10:07:00Z");
  const cancelledAt = new Date("2027-01-09T12:00:00Z");

  it("aucune réponse tant que le client n'a ni confirmé ni annulé", () => {
    expect(
      getClientReply({ status: "BOOKED", cancelledBy: null, confirmedAt: null, cancelledAt: null }),
    ).toEqual({ kind: "NONE" });
  });

  it("confirmé : l'instant de la confirmation", () => {
    expect(
      getClientReply({ status: "CONFIRMED", cancelledBy: null, confirmedAt, cancelledAt: null }),
    ).toEqual({
      kind: "CONFIRMED",
      at: confirmedAt,
    });
  });

  it("annulé par le client après avoir confirmé : l'annulation l'emporte", () => {
    expect(getClientReply({ status: "CANCELLED", cancelledBy: "CLIENT", confirmedAt, cancelledAt })).toEqual({
      kind: "CANCELLED",
      at: cancelledAt,
    });
  });

  it("annulé par le professionnel : ce n'est pas une réponse du client", () => {
    expect(
      getClientReply({ status: "CANCELLED", cancelledBy: "PROFESSIONAL", confirmedAt: null, cancelledAt }),
    ).toEqual({ kind: "NONE" });
    expect(
      getClientReply({ status: "CANCELLED", cancelledBy: "PROFESSIONAL", confirmedAt, cancelledAt }),
    ).toEqual({ kind: "CONFIRMED", at: confirmedAt });
  });
});

describe("ordre des messages", () => {
  it("message d'annulation d'abord, puis la veille, puis une heure avant", () => {
    const sorted = sortProMessages([
      { kind: "HOUR_BEFORE" as const },
      { kind: "DAY_BEFORE" as const },
      { kind: "CANCELLED_BY_PROFESSIONAL" as const },
    ]);
    expect(sorted.map((message) => message.kind)).toEqual([
      "CANCELLED_BY_PROFESSIONAL",
      "DAY_BEFORE",
      "HOUR_BEFORE",
    ]);
  });
});

describe("raison d'un message « Pas envoyé »", () => {
  it("rappel de la veille sauté à la réservation : réservé moins de 24 heures avant", () => {
    const lateBooking = { ...booked, createdAt: new Date("2027-01-09T20:00:00Z") };
    expect(
      getMessageSkipReason({ kind: "DAY_BEFORE", dueAt: dayBeforeDueAt, appointment: lateBooking }),
    ).toBe("BOOKED_LATE");
  });

  it("rendez-vous annulé avant l'envoi : annulé avant", () => {
    const cancelled = {
      ...booked,
      status: "CANCELLED" as const,
      cancelledAt: new Date("2027-01-08T10:00:00Z"),
    };
    expect(getMessageSkipReason({ kind: "DAY_BEFORE", dueAt: dayBeforeDueAt, appointment: cancelled })).toBe(
      "CANCELLED",
    );
    expect(
      getMessageSkipReason({ kind: "HOUR_BEFORE", dueAt: hourBeforeDueAt, appointment: cancelled }),
    ).toBe("CANCELLED");
  });

  it("annulé après l'heure d'envoi mais avant la limite (tâche en retard) : annulé avant", () => {
    const cancelled = {
      ...booked,
      status: "CANCELLED" as const,
      cancelledAt: new Date("2027-01-09T10:10:00Z"),
    };
    expect(getMessageSkipReason({ kind: "DAY_BEFORE", dueAt: dayBeforeDueAt, appointment: cancelled })).toBe(
      "CANCELLED",
    );
  });

  it("rendez-vous maintenu, ou annulé après la limite : parti trop tard", () => {
    expect(getMessageSkipReason({ kind: "HOUR_BEFORE", dueAt: hourBeforeDueAt, appointment: booked })).toBe(
      "LATE",
    );
    const cancelledLate = {
      ...booked,
      status: "CANCELLED" as const,
      cancelledAt: new Date("2027-01-10T09:30:00Z"),
    };
    expect(
      getMessageSkipReason({ kind: "DAY_BEFORE", dueAt: dayBeforeDueAt, appointment: cancelledLate }),
    ).toBe("LATE");
  });

  it("message d'annulation sauté : parti trop tard", () => {
    const cancelled = {
      ...booked,
      status: "CANCELLED" as const,
      cancelledAt: new Date("2027-01-10T09:50:00Z"),
    };
    expect(
      getMessageSkipReason({
        kind: "CANCELLED_BY_PROFESSIONAL",
        dueAt: new Date("2027-01-10T09:50:00Z"),
        appointment: cancelled,
      }),
    ).toBe("LATE");
  });
});

describe("phrase d'un échec", () => {
  it("numéro sans WhatsApp, sinon autre cause", () => {
    expect(getMessageFailureKind("NOT_ON_WHATSAPP")).toBe("NO_WHATSAPP");
    expect(getMessageFailureKind("REJECTED")).toBe("OTHER");
    expect(getMessageFailureKind("OUTCOME_UNKNOWN")).toBe("OTHER");
    expect(getMessageFailureKind("131026")).toBe("OTHER");
    expect(getMessageFailureKind(null)).toBe("OTHER");
  });
});

describe("détail d'un message", () => {
  const base = { kind: "DAY_BEFORE" as const, dueAt: dayBeforeDueAt, sentAt: null, errorCode: null };
  const sentAt = new Date("2027-01-09T10:00:03Z");

  it("prévu : l'heure d'envoi ; message d'annulation prévu : « dans quelques minutes »", () => {
    expect(getMessageDetail({ ...base, status: "PLANNED" }, booked)).toEqual({
      kind: "PLANNED_AT",
      at: dayBeforeDueAt,
    });
    expect(
      getMessageDetail({ ...base, kind: "CANCELLED_BY_PROFESSIONAL", status: "PLANNED" }, booked),
    ).toEqual({ kind: "PLANNED_SOON" });
  });

  it("envoyé, reçu, lu : l'heure d'envoi", () => {
    for (const status of ["SENT", "DELIVERED", "READ"] as const) {
      expect(getMessageDetail({ ...base, status, sentAt }, booked)).toEqual({ kind: "SENT_AT", at: sentAt });
    }
    expect(getMessageDetail({ ...base, status: "SENT" }, booked)).toEqual({ kind: "NONE" });
  });

  it("échec et sauté : la phrase et la raison", () => {
    expect(getMessageDetail({ ...base, status: "FAILED", errorCode: "NOT_ON_WHATSAPP" }, booked)).toEqual({
      kind: "FAILED",
      failure: "NO_WHATSAPP",
    });
    expect(getMessageDetail({ ...base, status: "SKIPPED" }, booked)).toEqual({
      kind: "SKIPPED",
      reason: "LATE",
    });
  });
});

describe("étiquette « Message en échec »", () => {
  const now = new Date("2027-01-09T12:00:00Z");

  it("rendez-vous à venir et non annulé, avec un message en échec", () => {
    expect(isMessageFailureShown({ status: "BOOKED", startsAt, hasFailedMessage: true }, now)).toBe(true);
    expect(isMessageFailureShown({ status: "CONFIRMED", startsAt, hasFailedMessage: true }, now)).toBe(true);
  });

  it("jamais sans échec, ni pour un rendez-vous annulé, commencé ou passé", () => {
    expect(isMessageFailureShown({ status: "BOOKED", startsAt, hasFailedMessage: false }, now)).toBe(false);
    expect(isMessageFailureShown({ status: "CANCELLED", startsAt, hasFailedMessage: true }, now)).toBe(false);
    expect(isMessageFailureShown({ status: "BOOKED", startsAt, hasFailedMessage: true }, startsAt)).toBe(
      false,
    );
  });
});
