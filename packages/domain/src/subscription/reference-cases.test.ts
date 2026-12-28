import { describe, expect, it } from "vitest";
import {
  getSubscriptionStatus,
  isBookingOpen,
  type SubscriptionEntry,
  type SubscriptionFacts,
} from "./subscription-status";
import { at, extension, facts, iso, payment, voided } from "./test-facts";

// Cas de référence du ticket 059-a (CA3) : les 13 exemples du besoin 10.3, dans l'ordre et avec les noms du
// tableau, puis l'exemple de US-A5. Les dates attendues sont recopiées du besoin, jamais calculées ici.

const dueOn = (input: SubscriptionFacts, today: string) => iso(getSubscriptionStatus(input, at(today)).dueOn);
const stateOn = (input: SubscriptionFacts, today: string, time?: string) =>
  getSubscriptionStatus(input, at(today, time)).state;

/** Échéances obtenues après chaque ligne, notées l'une après l'autre. */
const dueDatesAfterEach = (base: SubscriptionFacts, entries: SubscriptionEntry[], today: string) =>
  entries.map((_, index) => dueOn({ ...base, entries: entries.slice(0, index + 1) }, today));

describe("cas de référence du besoin 10.3 (CA3)", () => {
  it("Essai : compte créé le 5 janvier 2027, échéance le 4 février 2027", () => {
    expect(dueOn(facts(), "2027-01-05")).toBe("2027-02-04");
    expect(stateOn(facts(), "2027-01-05")).toBe("TRIAL");
  });

  it("Impayé : échéance inchangée, grâce du 5 au 11 février, suspendu le 12 à 0 h", () => {
    expect(stateOn(facts(), "2027-02-04", "23:59")).toBe("TRIAL");
    expect(stateOn(facts(), "2027-02-05", "00:00")).toBe("GRACE");
    expect(stateOn(facts(), "2027-02-11", "23:59")).toBe("GRACE");
    expect(stateOn(facts(), "2027-02-12", "00:00")).toBe("SUSPENDED_UNPAID");
    expect(dueOn(facts(), "2027-02-12")).toBe("2027-02-04");
  });

  it("Pendant l'essai : 1 mois reçu le 20 janvier, échéance le 4 mars 2027", () => {
    const input = facts({ entries: [payment(1, 1, "2027-01-20")] });
    expect(dueOn(input, "2027-01-20")).toBe("2027-03-04");
    expect(stateOn(input, "2027-01-20")).toBe("ACTIVE");
  });

  it("En avance : échéance le 4 mars, 1 mois reçu le 1er mars, échéance le 4 avril 2027", () => {
    const entries = [payment(1, 1, "2027-01-20"), payment(2, 1, "2027-03-01")];
    expect(dueDatesAfterEach(facts(), entries, "2027-03-01")).toEqual(["2027-03-04", "2027-04-04"]);
  });

  it("En retard, pendant la grâce : 1 mois reçu le 9 février, échéance le 4 mars 2027", () => {
    const input = facts({ entries: [payment(1, 1, "2027-02-09")] });
    expect(dueOn(input, "2027-02-09")).toBe("2027-03-04");
  });

  it("Reçu à temps, noté tard : reçu le 10, noté le 14 février, échéance le 4 mars, réservations rouvertes", () => {
    expect(isBookingOpen(stateOn(facts(), "2027-02-14"))).toBe(false);
    const input = facts({ entries: [payment(1, 1, "2027-02-10", "2027-02-14")] });
    expect(dueOn(input, "2027-02-14")).toBe("2027-03-04");
    expect(stateOn(input, "2027-02-14")).toBe("ACTIVE");
    expect(isBookingOpen(stateOn(input, "2027-02-14"))).toBe(true);
  });

  it("Après suspension : reçu et noté le 20 février, échéance le 20 mars 2027", () => {
    const input = facts({ entries: [payment(1, 1, "2027-02-20")] });
    expect(dueOn(input, "2027-02-20")).toBe("2027-03-20");
  });

  it("À l'année : 1 an reçu le 1er février, échéance le 4 février 2028", () => {
    const input = facts({ entries: [payment(1, 12, "2027-02-01")] });
    expect(dueOn(input, "2027-02-01")).toBe("2028-02-04");
  });

  it("Mois courts : échéance le 31 janvier, puis 28 février, 31 mars et 30 avril 2027", () => {
    const base = facts({ profileCreatedAt: at("2027-01-01") });
    expect(dueOn(base, "2027-01-01")).toBe("2027-01-31");
    const entries = [payment(1, 1, "2027-01-20"), payment(2, 1, "2027-01-20"), payment(3, 1, "2027-01-20")];
    expect(dueDatesAfterEach(base, entries, "2027-01-20")).toEqual([
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
    ]);
  });

  it("Année bissextile : échéance le 29 février 2028 (jour de référence 31), 1 an, 28 février 2029", () => {
    const base = facts({ profileCreatedAt: at("2027-01-01") });
    const entries = [payment(1, 12, "2027-01-20"), payment(2, 1, "2028-01-20"), payment(3, 12, "2028-02-20")];
    expect(dueDatesAfterEach(base, entries, "2028-02-20")).toEqual([
      "2028-01-31",
      "2028-02-29",
      "2029-02-28",
    ]);
  });

  it("Prolongation : en essai, + 10 jours, échéance le 14 février 2027 (jour de référence 14)", () => {
    const extended = facts({ entries: [extension(1, 10, "2027-01-20")] });
    expect(dueOn(extended, "2027-01-20")).toBe("2027-02-14");
    expect(stateOn(extended, "2027-02-14")).toBe("TRIAL");
    // Le jour de référence se voit au paiement suivant.
    const paid = facts({ entries: [...extended.entries, payment(2, 1, "2027-02-10")] });
    expect(dueOn(paid, "2027-02-10")).toBe("2027-03-14");
  });

  it("Prolongation après suspension : le 20 février, + 10 jours, échéance le 2 mars 2027", () => {
    const extended = facts({ entries: [extension(1, 10, "2027-02-20")] });
    expect(dueOn(extended, "2027-02-20")).toBe("2027-03-02");
    const paid = facts({ entries: [...extended.entries, payment(2, 1, "2027-03-01")] });
    expect(dueOn(paid, "2027-03-01")).toBe("2027-04-02");
  });

  it("Minuit : profil enregistré le 5 janvier à 23 h 59 ou le 6 à 0 h, échéance le 4 ou le 5 février 2027", () => {
    expect(dueOn(facts({ profileCreatedAt: at("2027-01-05", "23:59") }), "2027-01-06")).toBe("2027-02-04");
    expect(dueOn(facts({ profileCreatedAt: at("2027-01-06", "00:00") }), "2027-01-06")).toBe("2027-02-05");
  });
});

describe("exemple de US-A5 (CA3)", () => {
  it("Corriger une erreur de saisie : « 1 an » noté par erreur, annulé, puis « 1 mois » noté", () => {
    const wrong = payment(1, 12, "2027-01-20");
    expect(dueOn(facts(), "2027-01-20")).toBe("2027-02-04");
    expect(dueOn(facts({ entries: [wrong] }), "2027-01-20")).toBe("2028-02-04");
    const cancelled = voided(wrong, "2027-01-20");
    expect(dueOn(facts({ entries: [cancelled] }), "2027-01-20")).toBe("2027-02-04");
    expect(stateOn(facts({ entries: [cancelled] }), "2027-01-20")).toBe("TRIAL");
    expect(dueOn(facts({ entries: [cancelled, payment(2, 1, "2027-01-20")] }), "2027-01-20")).toBe(
      "2027-03-04",
    );
  });
});
