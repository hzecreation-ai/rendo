import { describe, expect, it } from "vitest";
import {
  getVideoEndsOn,
  isBookingPageClosed,
  isDueSoon,
  isMissingInPersonSlots,
  isSubscriptionShown,
  isVideoEndingSoon,
} from "./subscription-display";
import { getDueSubscriptionNotice } from "./subscription-notice";
import { type SubscriptionFacts, type SubscriptionState, getSubscriptionStatus } from "./subscription-status";
import { at, facts, iso, payment, paymentWithoutVideo, videoActivated } from "./test-facts";

// Ticket 059-j : compte d'exemple, échéance de l'essai le 4 février 2027.

const statusOn = (isoDay: string, overrides: Partial<SubscriptionFacts> = {}, time = "12:00") =>
  getSubscriptionStatus(facts(overrides), at(isoDay, time));

describe("échéance proche (CA4)", () => {
  it.each([
    ["2027-01-27", "23:59", false],
    ["2027-01-28", "00:00", true],
    ["2027-02-04", "23:59", true],
    ["2027-02-05", "00:00", false],
  ])("essai, le %s à %s : %s", (isoDay, time, expected) => {
    expect(isDueSoon(statusOn(isoDay, {}, time), at(isoDay, time))).toBe(expected);
  });

  it.each([
    ["2027-01-28", false],
    ["2027-02-24", false],
    ["2027-02-25", true],
    ["2027-03-04", true],
    ["2027-03-05", false],
  ])("payé pendant l'essai, échéance le 4 mars, le %s : %s", (isoDay, expected) => {
    const status = statusOn(isoDay, { entries: [payment(1, 1, "2027-01-20")] });
    expect(isDueSoon(status, at(isoDay))).toBe(expected);
  });

  it("jamais suspendu à la main, ni avant l'ouverture", () => {
    const now = at("2027-02-01");
    expect(isDueSoon(statusOn("2027-02-01", { isManuallySuspended: true }), now)).toBe(false);
    expect(isDueSoon(statusOn("2027-02-01", { startsOn: null }), now)).toBe(false);
  });

  it("commence le jour du premier e-mail des consignes, et pas un autre", () => {
    for (const isoDay of ["2027-01-27", "2027-01-28", "2027-02-03", "2027-02-04"]) {
      const all = facts();
      const status = statusOn(isoDay);
      const notice = getDueSubscriptionNotice(
        { status, startsOn: all.startsOn!, profileCreatedAt: all.profileCreatedAt, notices: [] },
        at(isoDay),
      );
      expect(notice !== null, isoDay).toBe(isDueSoon(status, at(isoDay)));
    }
  });
});

describe("« Votre abonnement » existe ou non (CA6)", () => {
  it.each<[SubscriptionState, boolean]>([
    ["NOT_OPEN", false],
    ["DELETING", false],
    ["TRIAL", true],
    ["ACTIVE", true],
    ["GRACE", true],
    ["SUSPENDED_UNPAID", true],
    ["SUSPENDED_MANUALLY", true],
  ])("%s : %s", (state, expected) => {
    expect(isSubscriptionShown(state)).toBe(expected);
  });
});

describe("lien fermé aux clients (CA5)", () => {
  const video = { mode: "VIDEO" } as const;
  const inPerson = { mode: "IN_PERSON" } as const;
  const withoutVideo = { entries: [paymentWithoutVideo(1, 1, "2027-01-20")] };

  it("suspendu par la date ou à la main : toujours", () => {
    expect(isBookingPageClosed(statusOn("2027-02-12"), [video, inPerson])).toBe(true);
    expect(isBookingPageClosed(statusOn("2027-01-10", { isManuallySuspended: true }), [inPerson])).toBe(true);
  });

  it("sans visio : seulement s'il n'y a aucune plage sur place", () => {
    expect(isBookingPageClosed(statusOn("2027-02-10", withoutVideo), [video])).toBe(true);
    expect(isBookingPageClosed(statusOn("2027-02-10", withoutVideo), [])).toBe(true);
    expect(isBookingPageClosed(statusOn("2027-02-10", withoutVideo), [video, inPerson])).toBe(false);
    // Encore dans l'essai : la visio est comprise.
    expect(isBookingPageClosed(statusOn("2027-02-04", withoutVideo), [video])).toBe(false);
  });

  it("essai, grâce, pas ouvert : jamais, même sans plage", () => {
    for (const status of [
      statusOn("2027-01-10"),
      statusOn("2027-02-11"),
      statusOn("2027-02-12", { startsOn: null }),
    ]) {
      expect(isBookingPageClosed(status, [])).toBe(false);
      expect(isBookingPageClosed(status, [video])).toBe(false);
    }
  });
});

describe("aucune plage sur place, sans visio (059-r, CA5)", () => {
  const video = { mode: "VIDEO" } as const;
  const withoutVideo = { entries: [paymentWithoutVideo(1, 1, "2027-01-20")] };

  it("sans visio, plages en visio seulement ou aucune plage", () => {
    expect(isMissingInPersonSlots(statusOn("2027-02-05", withoutVideo), [video])).toBe(true);
    expect(isMissingInPersonSlots(statusOn("2027-02-05", withoutVideo), [])).toBe(true);
    expect(isMissingInPersonSlots(statusOn("2027-02-05", withoutVideo), [video, { mode: "IN_PERSON" }])).toBe(
      false,
    );
  });

  it("jamais pendant l'essai, ni pour un compte suspendu : ses textes l'emportent", () => {
    expect(isMissingInPersonSlots(statusOn("2027-02-04", withoutVideo), [video])).toBe(false);
    expect(isMissingInPersonSlots(statusOn("2027-03-12", withoutVideo), [video])).toBe(false);
    expect(
      isMissingInPersonSlots(statusOn("2027-02-05", { ...withoutVideo, isManuallySuspended: true }), [video]),
    ).toBe(false);
  });
});

describe("fin de la visio déjà connue (059-r, CA4 et CA5 bis)", () => {
  const entries = [paymentWithoutVideo(1, 1, "2027-01-20")];

  it("payé sans visio pendant l'essai : dernier jour de l'essai, puis plus rien à annoncer", () => {
    expect(iso(getVideoEndsOn(statusOn("2027-01-20", { entries })))).toBe("2027-02-04");
    expect(iso(getVideoEndsOn(statusOn("2027-02-04", { entries }, "23:59")))).toBe("2027-02-04");
    expect(getVideoEndsOn(statusOn("2027-02-05", { entries }, "00:00"))).toBeNull();
  });

  it("échéance sans paiement derrière, visio payée ensuite, activée ou à venir : rien", () => {
    expect(getVideoEndsOn(statusOn("2027-02-04"))).toBeNull();
    expect(getVideoEndsOn(statusOn("2027-03-04", { entries: [payment(1, 1, "2027-01-20")] }))).toBeNull();
    expect(
      getVideoEndsOn(statusOn("2027-02-01", { entries: [...entries, videoActivated(2, "2027-01-25")] })),
    ).toBeNull();
    // Sans visio aujourd'hui, avec visio ensuite.
    const later = [...entries, payment(2, 1, "2027-02-10")];
    expect(getVideoEndsOn(statusOn("2027-02-10", { entries: later }))).toBeNull();
  });

  it("jamais suspendu à la main, ni avant l'ouverture", () => {
    expect(getVideoEndsOn(statusOn("2027-02-01", { entries, isManuallySuspended: true }))).toBeNull();
    expect(getVideoEndsOn(statusOn("2027-02-01", { entries, startsOn: null }))).toBeNull();
  });

  it.each([
    ["2027-01-28", "23:59", false],
    ["2027-01-29", "00:00", true],
    ["2027-02-04", "23:59", true],
    ["2027-02-05", "00:00", false],
  ])("les 7 derniers jours, dernier compris : le %s à %s : %s", (isoDay, time, expected) => {
    expect(isVideoEndingSoon(statusOn(isoDay, { entries }, time), at(isoDay, time))).toBe(expected);
  });
});
