import { type SubscriptionEntry, type SubscriptionFacts, getSubscriptionStatus } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import {
  type SubscriptionLine,
  getAgendaBanner,
  getSubscriptionBanner,
  getSubscriptionStatusKey,
  getSubscriptionView,
} from "./subscription-view";

// Ticket 059-j, CA1 à CA4, CA6 et CA10 : assemblage de l'avis du PO (partie 2) et des « deux formules » (partie 3).
// Compte créé le 5 janvier 2027 : échéance de l'essai le 4 février, grâce jusqu'au 11.

const day = (isoDay: string) => Date.parse(`${isoDay}T00:00:00Z`);
const at = (isoDay: string, time = "12:00") => new Date(`${isoDay}T${time}:00Z`);

function payment(
  number: number,
  plan: "WITH_VIDEO" | "WITHOUT_VIDEO",
  receivedOn: string,
): SubscriptionEntry {
  return {
    id: `entry-${number}`,
    number,
    kind: "PAYMENT",
    plan,
    months: 1,
    receivedOn: day(receivedOn),
    recordedAt: at(receivedOn),
    voidedAt: null,
  };
}

const statusOn = (now: Date, overrides: Partial<SubscriptionFacts> = {}) =>
  getSubscriptionStatus(
    {
      profileCreatedAt: at("2027-01-05"),
      startsOn: day("2026-12-01"),
      entries: [],
      isManuallySuspended: false,
      isDeletionRequested: false,
      ...overrides,
    },
    now,
  );

/** Une phrase en clair : « clé », « clé date » ou « clé @adresse ». */
const written = ({ key, day: cited, address }: SubscriptionLine) =>
  [
    key,
    cited && `${cited.name}=${new Date(cited.value).toISOString().slice(0, 10)}`,
    address && `@${address}`,
  ]
    .filter(Boolean)
    .join(" ");

function pageOn(isoDay: string, overrides: Partial<SubscriptionFacts> = {}, hasSent = false, time?: string) {
  const now = at(isoDay, time);
  const view = getSubscriptionView(statusOn(now, overrides), hasSent, now);
  return (
    view && {
      status: view.status,
      situation: view.situation.map(written),
      howToPay: view.howToPay?.map(written) ?? null,
    }
  );
}

function bannerOn(isoDay: string, overrides: Partial<SubscriptionFacts> = {}, time?: string) {
  const now = at(isoDay, time);
  const banner = getSubscriptionBanner(statusOn(now, overrides), now);
  if (banner === null) return null;
  const cited = banner.day && `${banner.day.name}=${new Date(banner.day.value).toISOString().slice(0, 10)}`;
  return [banner.variant, banner.key, cited].filter(Boolean).join(" ");
}

const PAY = ["howToPay.text", "howToPay.plans"];
const BEFORE = [...PAY, "howToPay.before @email", "howToPay.contact @contact"];
const SENT = [...PAY, "howToPay.sent @email", "howToPay.contact @contact"];
const CONTACT_ONLY = [...PAY, "howToPay.contact @contact"];

const withVideo = { entries: [payment(1, "WITH_VIDEO", "2027-01-20")] };
const withoutVideo = { entries: [payment(1, "WITHOUT_VIDEO", "2027-01-20")] };

describe("page, les cinq états (CA1, CA10)", () => {
  it("essai", () => {
    expect(pageOn("2027-01-05")).toEqual({
      status: "trial",
      situation: ["trial.until date=2027-02-04", "plan.trial", "trial.next"],
      howToPay: BEFORE,
    });
  });

  it("actif, avec visio", () => {
    expect(pageOn("2027-02-05", withVideo)).toEqual({
      status: "active",
      situation: ["active.until date=2027-03-04", "plan.video", "active.next"],
      howToPay: BEFORE,
    });
  });

  it("actif, sans visio : « Pour ajouter la visio », juste après la formule", () => {
    expect(pageOn("2027-02-05", withoutVideo)?.situation).toEqual([
      "active.until date=2027-03-04",
      "plan.basic",
      "plan.addVideo @contact",
      "active.next",
    ]);
  });

  it("payé sans visio pendant l'essai : avec visio jusqu'au dernier jour de l'essai, puis sans visio", () => {
    for (const isoDay of ["2027-01-20", "2027-02-04"]) {
      expect(pageOn(isoDay, withoutVideo), isoDay).toMatchObject({
        status: "active",
        situation: ["active.until date=2027-03-04", "plan.videoThenBasic videoEnd=2027-02-04", "active.next"],
      });
    }
  });

  it("payé avec visio pendant l'essai : la formule payée, pas la phrase de l'essai", () => {
    expect(pageOn("2027-01-20", withVideo)?.situation[1]).toBe("plan.video");
  });

  it("retour de la visio déjà payé : sans « Pour ajouter la visio »", () => {
    const entries = [...withoutVideo.entries, payment(2, "WITH_VIDEO", "2027-02-10")];
    expect(pageOn("2027-02-10", { entries })?.situation).toEqual([
      "active.until date=2027-04-04",
      "plan.basicThenVideo basicEnd=2027-03-04",
      "active.next",
    ]);
  });

  it("grâce après l'essai : aucune formule", () => {
    expect(pageOn("2027-02-05", {}, true)).toEqual({
      status: "grace",
      situation: ["grace.trialEnded date=2027-02-04", "grace.next graceEnd=2027-02-11"],
      howToPay: SENT,
    });
  });

  it("grâce après un abonnement : la formule de la dernière période, jamais « Pour ajouter la visio »", () => {
    expect(pageOn("2027-03-05", withVideo, true)?.situation).toEqual([
      "grace.ended date=2027-03-04",
      "plan.video",
      "grace.next graceEnd=2027-03-11",
    ]);
    expect(pageOn("2027-03-11", withoutVideo, true)?.situation).toEqual([
      "grace.ended date=2027-03-04",
      "plan.basic",
      "grace.next graceEnd=2027-03-11",
    ]);
  });

  it("suspendu, impayé, après l'essai ou un abonnement : ni date ni formule", () => {
    const expected = {
      status: "suspended",
      situation: ["suspended.text", "suspended.kept", "suspended.reopen"],
      howToPay: SENT,
    };
    expect(pageOn("2027-02-12", {}, true)).toEqual(expected);
    expect(pageOn("2027-03-12", withoutVideo, true)).toEqual(expected);
  });

  it("suspendu à la main, avant ou après l'ouverture, payé ou non : ni date, ni « Comment payer »", () => {
    const expected = {
      status: "suspended",
      situation: ["suspended.text", "suspended.kept", "suspended.manual @contact"],
      howToPay: null,
    };
    for (const overrides of [{ startsOn: null }, {}, withVideo]) {
      expect(pageOn("2027-02-12", { ...overrides, isManuallySuspended: true }, true)).toEqual(expected);
    }
  });

  it("paiement annulé : de nouveau l'essai", () => {
    const entries = [{ ...withVideo.entries[0]!, voidedAt: at("2027-01-21") }];
    expect(pageOn("2027-01-21", { entries })?.status).toBe("trial");
  });

  it("pas ouvert, ouverture à venir ou compte en suppression : rien (CA6)", () => {
    for (const overrides of [
      { startsOn: null },
      { startsOn: day("2027-03-01") },
      { isDeletionRequested: true },
    ]) {
      expect(pageOn("2027-02-12", overrides, true)).toBeNull();
      expect(bannerOn("2027-02-12", overrides)).toBeNull();
      expect(getSubscriptionStatusKey(statusOn(at("2027-02-12"), overrides))).toBeNull();
    }
  });
});

describe("consignes (CA3)", () => {
  it.each([
    ["2027-01-27", "23:59", BEFORE, BEFORE],
    ["2027-01-28", "00:00", CONTACT_ONLY, SENT],
    ["2027-02-04", "23:59", CONTACT_ONLY, SENT],
    ["2027-02-05", "00:00", CONTACT_ONLY, SENT],
    ["2027-02-12", "00:00", CONTACT_ONLY, SENT],
  ])("le %s à %s : pas partie, puis partie", (isoDay, time, notSent, sent) => {
    expect(pageOn(isoDay, {}, false, time)?.howToPay).toEqual(notSent);
    expect(pageOn(isoDay, {}, true, time)?.howToPay).toEqual(sent);
  });
});

describe("bandeau de l'agenda (CA4)", () => {
  it.each([
    ["2027-01-27", "23:59", null],
    ["2027-01-28", "00:00", "info trial date=2027-02-04"],
    ["2027-02-04", "23:59", "info trial date=2027-02-04"],
    ["2027-02-05", "00:00", "warning grace graceEnd=2027-02-11"],
    ["2027-02-11", "23:59", "warning grace graceEnd=2027-02-11"],
    ["2027-02-12", "00:00", "warning suspended"],
  ])("essai, le %s à %s : %s", (isoDay, time, expected) => {
    expect(bannerOn(isoDay, {}, time)).toBe(expected);
  });

  it.each([
    ["2027-01-28", null],
    ["2027-02-24", null],
    ["2027-02-25", "info active date=2027-03-04"],
    ["2027-03-04", "info active date=2027-03-04"],
    ["2027-03-05", "warning grace graceEnd=2027-03-11"],
    ["2027-03-12", "warning suspended"],
  ])("payé, le %s : %s", (isoDay, expected) => {
    expect(bannerOn(isoDay, withVideo)).toBe(expected);
  });

  it("suspendu à la main, même avant l'ouverture : toujours, sans date", () => {
    expect(bannerOn("2027-01-10", { isManuallySuspended: true })).toBe("warning suspended");
    expect(bannerOn("2027-01-10", { isManuallySuspended: true, startsOn: null })).toBe("warning suspended");
  });
});

describe("un seul bandeau dans l'agenda (059-r, CA5 et CA5 bis)", () => {
  const VIDEO = { mode: "VIDEO" } as const;
  const IN_PERSON = { mode: "IN_PERSON" } as const;
  const keyOn = (
    isoDay: string,
    slots: { mode: "VIDEO" | "IN_PERSON" }[],
    overrides: Partial<SubscriptionFacts> = withoutVideo,
  ) => getAgendaBanner(statusOn(at(isoDay), overrides), slots, at(isoDay))?.key ?? null;

  it("fin de la visio : les 7 derniers jours, s'il existe une plage en visio", () => {
    expect(keyOn("2027-01-28", [VIDEO])).toBeNull();
    expect(
      getAgendaBanner(statusOn(at("2027-01-29"), withoutVideo), [VIDEO, IN_PERSON], at("2027-01-29")),
    ).toEqual({
      variant: "info",
      key: "videoEnds",
      day: { name: "videoEnd", value: day("2027-02-04") },
    });
    expect(keyOn("2027-02-04", [VIDEO])).toBe("videoEnds");
    expect(keyOn("2027-02-04", [IN_PERSON])).toBeNull();
    expect(keyOn("2027-02-04", [])).toBeNull();
  });

  it("aucune plage sur place : tant que la visio est fermée", () => {
    expect(getAgendaBanner(statusOn(at("2027-02-05"), withoutVideo), [VIDEO], at("2027-02-05"))).toEqual({
      variant: "warning",
      key: "noInPerson",
    });
    expect(keyOn("2027-02-05", [])).toBe("noInPerson");
    expect(keyOn("2027-02-05", [VIDEO, IN_PERSON])).toBeNull();
  });

  it("échéance, grâce et suspension d'abord", () => {
    expect(keyOn("2027-02-25", [VIDEO])).toBe("active");
    expect(keyOn("2027-03-05", [VIDEO])).toBe("grace");
    expect(keyOn("2027-03-12", [VIDEO])).toBe("suspended");
    expect(keyOn("2027-02-05", [VIDEO], { ...withoutVideo, isManuallySuspended: true })).toBe("suspended");
    expect(keyOn("2027-02-01", [VIDEO], { ...withoutVideo, isManuallySuspended: true })).toBe("suspended");
  });

  it("essai, formule avec visio, pas ouvert : rien de propre à la visio", () => {
    expect(keyOn("2027-01-20", [VIDEO], {})).toBeNull();
    expect(keyOn("2027-02-05", [VIDEO], withVideo)).toBeNull();
    expect(keyOn("2027-02-05", [], { startsOn: null })).toBeNull();
  });
});
