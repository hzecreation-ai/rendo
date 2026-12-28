import { describe, expect, it } from "vitest";
import { isBookingPageClosed, isDueSoon, isSubscriptionShown } from "./subscription-display";
import { getDueSubscriptionNotice } from "./subscription-notice";
import { type SubscriptionFacts, type SubscriptionState, getSubscriptionStatus } from "./subscription-status";
import { at, facts, payment, paymentWithoutVideo } from "./test-facts";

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
