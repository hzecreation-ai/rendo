import { describe, expect, it } from "vitest";
import {
  ACCOUNT_ERASURE_FORCED_AFTER_MIN,
  ACCOUNT_ERASURE_MAX_DELAY_MIN,
  SCHEDULED_PASS_INTERVAL_MIN,
  isAccountErasureDue,
  isStartingSoon,
} from "./account-deletion";

const REQUESTED_AT = new Date("2026-12-18T10:00:00Z");
const minutesAfter = (minutes: number) => new Date(REQUESTED_AT.getTime() + minutes * 60_000);

describe("effacement du compte (ticket 036, CA4)", () => {
  it("efface dès qu'aucun message d'annulation n'attend", () => {
    expect(
      isAccountErasureDue(
        { deletionRequestedAt: REQUESTED_AT, hasPlannedCancellationMessages: false },
        minutesAfter(0),
      ),
    ).toBe(true);
  });

  it("attend un message d'annulation encore prévu, jusqu'au délai forcé", () => {
    const input = { deletionRequestedAt: REQUESTED_AT, hasPlannedCancellationMessages: true };
    expect(isAccountErasureDue(input, minutesAfter(5))).toBe(false);
    expect(isAccountErasureDue(input, minutesAfter(ACCOUNT_ERASURE_FORCED_AFTER_MIN - 1))).toBe(false);
    expect(isAccountErasureDue(input, minutesAfter(ACCOUNT_ERASURE_FORCED_AFTER_MIN))).toBe(true);
  });

  it("garde une marge d'un passage de la tâche avant l'heure promise", () => {
    expect(ACCOUNT_ERASURE_MAX_DELAY_MIN).toBe(60);
    expect(ACCOUNT_ERASURE_FORCED_AFTER_MIN + SCHEDULED_PASS_INTERVAL_MIN).toBe(
      ACCOUNT_ERASURE_MAX_DELAY_MIN,
    );
  });
});

describe("rendez-vous qui commence dans moins d'une heure (S-059)", () => {
  const now = new Date("2026-12-18T23:30:00Z");
  it("signale un rendez-vous dans 5 minutes, même le lendemain après minuit", () => {
    expect(isStartingSoon(new Date("2026-12-18T23:35:00Z"), now)).toBe(true);
    expect(isStartingSoon(new Date("2026-12-19T00:20:00Z"), now)).toBe(true);
  });
  it("ne signale ni un rendez-vous dans une heure ou plus, ni un rendez-vous commencé", () => {
    expect(isStartingSoon(new Date("2026-12-19T00:30:00Z"), now)).toBe(false);
    expect(isStartingSoon(now, now)).toBe(false);
  });
});
