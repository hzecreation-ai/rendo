import { describe, expect, it } from "vitest";
import {
  type SubscriptionEntry,
  type SubscriptionFacts,
  getSubscriptionStatus,
  isBookingOpen,
  isVideoBookingOpen,
} from "./subscription-status";
import {
  at,
  extension,
  facts,
  iso,
  payment,
  paymentWithoutVideo,
  videoActivated,
  voided,
} from "./test-facts";

// Cas de référence du ticket 059-q (CA3) : les 15 exemples du besoin 10.3 bis, dans l'ordre et avec les noms du
// tableau, puis les trois cas de l'ADR 010, partie 2 ter. Les dates attendues sont recopiées de ces documents.
// Point de départ, sauf mention : essai jusqu'au 4 février 2027.

const withEntries = (...entries: SubscriptionEntry[]) => facts({ entries });
const statusOn = (input: SubscriptionFacts, today: string, time?: string) =>
  getSubscriptionStatus(input, at(today, time));
const dueOn = (input: SubscriptionFacts, today: string) => iso(statusOn(input, today).dueOn);

/** Ce qu'un client peut réserver ce jour-là. */
function bookable(input: SubscriptionFacts, today: string, time?: string) {
  const status = statusOn(input, today, time);
  if (!isBookingOpen(status.state)) return "rien";
  return isVideoBookingOpen(status) ? "visio et sur place" : "sur place";
}

/** Prochain changement connu, écrit « AAAA-MM-JJ : avec visio » ou « AAAA-MM-JJ : sans visio ». */
function nextChange(input: SubscriptionFacts, today: string) {
  const change = statusOn(input, today).nextVideoChange;
  return change && `${iso(change.startsOn)} : ${change.isVideoIncluded ? "avec visio" : "sans visio"}`;
}

/** Vérifie la dernière minute de la veille et la première minute du jour où ce qui est réservable change. */
function expectSwitch(input: SubscriptionFacts, eve: string, before: string, day: string, after: string) {
  expect(bookable(input, eve, "23:59")).toBe(before);
  expect(bookable(input, day, "00:00")).toBe(after);
}

const ALL = "visio et sur place";
const IN_PERSON = "sur place";
const NOTHING = "rien";

/** « Avec visio » ou « Sans visio » jusqu'au 4 mars 2027, payé pendant l'essai. */
const paidWithVideo = payment(1, 1, "2027-01-20");
const paidWithoutVideo = paymentWithoutVideo(1, 1, "2027-01-20");

describe("cas de référence du besoin 10.3 bis (CA3)", () => {
  it("Payé pendant l'essai : visio jusqu'au 4 février, sans visio du 5 février au 4 mars", () => {
    const input = withEntries(paidWithoutVideo);
    expect(statusOn(input, "2027-01-20")).toMatchObject({
      state: "ACTIVE",
      plan: null,
      isVideoIncluded: true,
    });
    expect(nextChange(input, "2027-01-20")).toBe("2027-02-05 : sans visio");
    expectSwitch(input, "2027-02-04", ALL, "2027-02-05", IN_PERSON);
    expect(statusOn(input, "2027-02-05")).toMatchObject({ plan: "WITHOUT_VIDEO", nextVideoChange: null });
    expect(bookable(input, "2027-03-04")).toBe(IN_PERSON);
    expect(dueOn(input, "2027-01-20")).toBe("2027-03-04");
  });

  it("En avance, vers sans visio : visio jusqu'au 4 mars, sans visio du 5 mars au 4 avril", () => {
    const input = withEntries(paidWithVideo, paymentWithoutVideo(2, 1, "2027-03-01"));
    expect(statusOn(input, "2027-03-01").plan).toBe("WITH_VIDEO");
    expect(nextChange(input, "2027-03-01")).toBe("2027-03-05 : sans visio");
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", IN_PERSON);
    expect(bookable(input, "2027-04-04")).toBe(IN_PERSON);
    expect(dueOn(input, "2027-03-01")).toBe("2027-04-04");
  });

  it("En avance, vers avec visio : sans visio jusqu'au 4 mars, visio du 5 mars au 4 avril", () => {
    const input = withEntries(paidWithoutVideo, payment(2, 1, "2027-03-01"));
    expect(statusOn(input, "2027-03-01").plan).toBe("WITHOUT_VIDEO");
    expect(nextChange(input, "2027-03-01")).toBe("2027-03-05 : avec visio");
    expectSwitch(input, "2027-03-04", IN_PERSON, "2027-03-05", ALL);
    expect(bookable(input, "2027-04-04")).toBe(ALL);
    expect(dueOn(input, "2027-03-01")).toBe("2027-04-04");
  });

  it("Grâce après « Avec visio » : visio ouverte du 5 au 11 mars, tout s'arrête le 12 à 0 h", () => {
    const input = withEntries(paidWithVideo);
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", ALL);
    expect(statusOn(input, "2027-03-05")).toMatchObject({ state: "GRACE", plan: "WITH_VIDEO" });
    expectSwitch(input, "2027-03-11", ALL, "2027-03-12", NOTHING);
  });

  it("Grâce, vers sans visio : la visio ferme le 9 février, dès l'enregistrement ; échéance le 4 mars", () => {
    expect(bookable(withEntries(), "2027-02-08")).toBe(ALL);
    expect(bookable(withEntries(), "2027-02-09")).toBe(ALL);
    const input = withEntries(paymentWithoutVideo(1, 1, "2027-02-09"));
    expect(bookable(input, "2027-02-09")).toBe(IN_PERSON);
    expect(dueOn(input, "2027-02-09")).toBe("2027-03-04");
  });

  it("Reçu à temps, noté tard : réservations rouvertes le 14, sans visio ; échéance le 4 mars", () => {
    expectSwitch(withEntries(), "2027-02-11", ALL, "2027-02-12", NOTHING);
    expect(bookable(withEntries(), "2027-02-13")).toBe(NOTHING);
    const input = withEntries(paymentWithoutVideo(1, 1, "2027-02-10", "2027-02-14"));
    expect(bookable(input, "2027-02-14")).toBe(IN_PERSON);
    expect(dueOn(input, "2027-02-14")).toBe("2027-03-04");
  });

  it("Après suspension : sans visio du 20 février au 20 mars", () => {
    expect(bookable(withEntries(), "2027-02-19")).toBe(NOTHING);
    const input = withEntries(paymentWithoutVideo(1, 1, "2027-02-20"));
    expect(bookable(input, "2027-02-20")).toBe(IN_PERSON);
    expect(bookable(input, "2027-03-20")).toBe(IN_PERSON);
    expect(dueOn(input, "2027-02-20")).toBe("2027-03-20");
  });

  it("Prolongation, avec visio : visio jusqu'au 14 mars", () => {
    const input = withEntries(paidWithVideo, extension(2, 10, "2027-03-01"));
    expect(dueOn(input, "2027-03-01")).toBe("2027-03-14");
    expect(nextChange(input, "2027-03-01")).toBeNull();
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", ALL);
    expect(statusOn(input, "2027-03-14")).toMatchObject({ state: "ACTIVE", plan: "WITH_VIDEO" });
  });

  it("Prolongation pendant l'essai : essai et visio jusqu'au 14 février", () => {
    const input = withEntries(extension(1, 10, "2027-01-20"));
    expect(dueOn(input, "2027-01-20")).toBe("2027-02-14");
    expectSwitch(input, "2027-02-04", ALL, "2027-02-05", ALL);
    expect(statusOn(input, "2027-02-14")).toMatchObject({
      state: "TRIAL",
      plan: null,
      isVideoIncluded: true,
    });
  });

  it("Prolongation, essai déjà suivi d'un paiement : visio jusqu'au 4 février, sans visio jusqu'au 14 mars", () => {
    const input = withEntries(paidWithoutVideo, extension(2, 10, "2027-01-25"));
    expect(nextChange(input, "2027-01-25")).toBe("2027-02-05 : sans visio");
    expectSwitch(input, "2027-02-04", ALL, "2027-02-05", IN_PERSON);
    expect(dueOn(input, "2027-01-25")).toBe("2027-03-14");
    expect(bookable(input, "2027-03-14")).toBe(IN_PERSON);
  });

  it("Activer la visio : visio du 15 février au 4 mars, échéance inchangée", () => {
    const before = withEntries(paidWithoutVideo);
    expect(bookable(before, "2027-02-14")).toBe(IN_PERSON);
    const input = withEntries(paidWithoutVideo, videoActivated(2, "2027-02-15"));
    expectSwitch(input, "2027-02-14", IN_PERSON, "2027-02-15", ALL);
    expect(statusOn(input, "2027-02-15").plan).toBe("WITH_VIDEO");
    expect(bookable(input, "2027-03-04")).toBe(ALL);
    expect(dueOn(input, "2027-02-15")).toBe(dueOn(before, "2027-02-15"));
    expect(dueOn(input, "2027-02-15")).toBe("2027-03-04");
  });

  it("Activer, avec un mois d'avance : visio du 15 février au 4 avril", () => {
    const paidTwice = [paidWithoutVideo, paymentWithoutVideo(2, 1, "2027-02-10")];
    const input = withEntries(...paidTwice, videoActivated(3, "2027-02-15"));
    expectSwitch(input, "2027-02-14", IN_PERSON, "2027-02-15", ALL);
    expect(nextChange(input, "2027-02-15")).toBeNull();
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", ALL);
    expect(bookable(input, "2027-04-04")).toBe(ALL);
    expect(dueOn(input, "2027-02-15")).toBe("2027-04-04");
  });

  it("Annuler l'activation : sans visio dès le 16", () => {
    const activation = videoActivated(2, "2027-02-15");
    expect(bookable(withEntries(paidWithoutVideo, activation), "2027-02-15")).toBe(ALL);
    const cancelled = withEntries(paidWithoutVideo, voided(activation, "2027-02-16"));
    expect(bookable(cancelled, "2027-02-16")).toBe(IN_PERSON);
    expect(dueOn(cancelled, "2027-02-16")).toBe("2027-03-04");
  });

  it("Annuler une mauvaise formule : échéance le 4 mars, sans visio dès le 5 février", () => {
    const input = withEntries(voided(paidWithVideo, "2027-01-21"), paymentWithoutVideo(2, 1, "2027-01-21"));
    expect(dueOn(input, "2027-01-21")).toBe("2027-03-04");
    expectSwitch(input, "2027-02-04", ALL, "2027-02-05", IN_PERSON);
  });

  it("Dernier jour de visio : réservation acceptée le 4 mars, plus aucun créneau en visio le 5", () => {
    // Seul compte le jour où le client réserve : le jour du rendez-vous (20 mars) n'entre pas dans la décision.
    const input = withEntries(paidWithVideo, paymentWithoutVideo(2, 1, "2027-03-01"));
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", IN_PERSON);
  });
});

describe("cas de l'ADR 010, partie 2 ter : sans visio jusqu'au 4 mars, visio activée le 15 février (CA3)", () => {
  const activated = [paidWithoutVideo, videoActivated(2, "2027-02-15")];

  it("puis 1 mois « sans visio » reçu le 1er mars : ouverte du 15 février au 4 mars, fermée le 5", () => {
    const input = withEntries(...activated, paymentWithoutVideo(3, 1, "2027-03-01"));
    expectSwitch(input, "2027-02-14", IN_PERSON, "2027-02-15", ALL);
    expect(nextChange(input, "2027-03-01")).toBe("2027-03-05 : sans visio");
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", IN_PERSON);
  });

  it("puis aucun paiement : ouverte aussi pendant la grâce, du 5 au 11 mars, puis tout est fermé", () => {
    const input = withEntries(...activated);
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", ALL);
    expectSwitch(input, "2027-03-11", ALL, "2027-03-12", NOTHING);
  });

  it("puis + 10 jours : ouverte jusqu'au 14 mars", () => {
    const input = withEntries(...activated, extension(3, 10, "2027-03-01"));
    expect(dueOn(input, "2027-03-01")).toBe("2027-03-14");
    expectSwitch(input, "2027-03-04", ALL, "2027-03-05", ALL);
    expect(bookable(input, "2027-03-14")).toBe(ALL);
  });
});
