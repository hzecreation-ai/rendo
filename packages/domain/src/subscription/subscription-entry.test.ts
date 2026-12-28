import { describe, expect, it } from "vitest";
import {
  checkReceivedOn,
  findVoidableEntry,
  isExtensionDaysValid,
  isPaymentAmountValid,
  isReasonFilled,
  isSubscriptionMonths,
  previewExtension,
  previewPayment,
  previewReactivation,
  previewVoidLastEntry,
} from "./subscription-entry";
import { getSubscriptionStatus } from "./subscription-status";
import { at, day, extension, facts, payment, voided } from "./test-facts";

describe("ligne annulable (CA8)", () => {
  it("rend la dernière ligne non annulée, quel que soit l'ordre reçu", () => {
    const entries = [
      extension(2, 10, "2027-01-21"),
      voided(payment(3, 1, "2027-01-22"), "2027-01-23"),
      payment(1, 1, "2027-01-20"),
    ];
    expect(findVoidableEntry(entries)?.number).toBe(2);
  });

  it("rend `null` sans ligne, ou quand toutes sont annulées", () => {
    expect(findVoidableEntry([])).toBeNull();
    expect(findVoidableEntry([voided(payment(1, 1, "2027-01-20"), "2027-01-21")])).toBeNull();
  });
});

describe("aperçus « après » (CA7)", () => {
  it("un paiement donne le même résultat que la ligne une fois notée", () => {
    const now = at("2027-02-20");
    const before = facts({ entries: [voided(payment(7, 12, "2027-02-19"), "2027-02-20")] });
    const preview = previewPayment(before, { months: 1, receivedOn: day("2027-02-20") }, now);
    expect(preview).toMatchObject({ state: "ACTIVE", dueOn: day("2027-03-20") });
    const recorded = facts({ entries: [...before.entries, payment(8, 1, "2027-02-20")] });
    expect(preview).toEqual(getSubscriptionStatus(recorded, now));
  });

  it("la nouvelle ligne passe après toutes celles du registre", () => {
    const before = facts({ entries: [extension(5, 25, "2027-01-20")] });
    const preview = previewPayment(before, { months: 1, receivedOn: day("2027-01-20") }, at("2027-01-20"));
    // 1er mars, puis + 1 mois. Dans l'ordre inverse : 4 mars + 25 jours = 29 mars.
    expect(preview.dueOn).toBe(day("2027-04-01"));
  });

  it("un paiement pendant une suspension à la main ne rouvre pas le compte", () => {
    const before = facts({ isManuallySuspended: true });
    const preview = previewPayment(before, { months: 1, receivedOn: day("2027-01-20") }, at("2027-01-20"));
    expect(preview).toMatchObject({ state: "SUSPENDED_MANUALLY", dueOn: day("2027-03-04") });
  });

  it("une prolongation rouvre un compte impayé en essai", () => {
    expect(previewExtension(facts(), 10, at("2027-02-20"))).toMatchObject({
      state: "TRIAL",
      dueOn: day("2027-03-02"),
    });
  });

  it("l'annulation retire la dernière ligne valable et peut suspendre aussitôt", () => {
    const before = facts({ entries: [payment(1, 1, "2027-02-09"), payment(2, 1, "2027-02-10")] });
    expect(previewVoidLastEntry(before, at("2027-02-20"))).toMatchObject({
      state: "ACTIVE",
      dueOn: day("2027-03-04"),
    });
    const single = facts({ entries: [payment(1, 1, "2027-02-09")] });
    expect(previewVoidLastEntry(single, at("2027-02-20"))).toMatchObject({
      state: "SUSPENDED_UNPAID",
      dueOn: day("2027-02-04"),
      hasValidPayment: false,
    });
  });

  it("rend `null` quand il n'y a rien à annuler", () => {
    expect(previewVoidLastEntry(facts(), at("2027-01-20"))).toBeNull();
  });

  it("la réactivation rend l'état des dates, sans jour en plus", () => {
    const suspended = facts({ isManuallySuspended: true });
    const dueOn = day("2027-02-04");
    expect(previewReactivation(suspended, at("2027-01-20"))).toMatchObject({ state: "TRIAL", dueOn });
    expect(previewReactivation(suspended, at("2027-02-12"))).toMatchObject({
      state: "SUSPENDED_UNPAID",
      dueOn,
    });
    expect(previewReactivation({ ...suspended, startsOn: null }, at("2027-01-20")).state).toBe("NOT_OPEN");
  });
});

describe("contrôles des saisies (CA9)", () => {
  it("durée : 1 ou 12 mois seulement", () => {
    expect([1, 12].every(isSubscriptionMonths)).toBe(true);
    expect([0, 2, 3, 13, 1.5, -1, Number.NaN].some(isSubscriptionMonths)).toBe(false);
  });

  it("montant : entier positif", () => {
    expect([1, 100].every(isPaymentAmountValid)).toBe(true);
    expect([0, -1, 0.5, Number.NaN, Number.POSITIVE_INFINITY].some(isPaymentAmountValid)).toBe(false);
  });

  it("prolongation : 1 à 365 jours entiers", () => {
    expect([1, 365].every(isExtensionDaysValid)).toBe(true);
    expect([0, 366, -1, 1.5, Number.NaN].some(isExtensionDaysValid)).toBe(false);
  });

  it("motif : pas vide, ni fait d'espaces", () => {
    expect(isReasonFilled("Erreur de saisie")).toBe(true);
    expect(["", "  ", "\n\t"].some(isReasonFilled)).toBe(false);
  });

  it("date de réception : du jour de création du compte à aujourd'hui, compris", () => {
    const createdAt = at("2027-01-05", "23:59");
    const now = at("2027-01-20", "00:00");
    const check = (isoDate: string) => checkReceivedOn(day(isoDate), createdAt, now);
    expect(check("2027-01-05")).toBeNull();
    expect(check("2027-01-20")).toBeNull();
    expect(check("2027-01-04")).toBe("dateBeforeAccount");
    expect(check("2027-01-21")).toBe("dateInFuture");
  });

  it("date de réception absente ou illisible", () => {
    const check = (value: number | null) => checkReceivedOn(value, at("2027-01-05"), at("2027-01-20"));
    expect([null, Number.NaN, at("2027-01-10").getTime()].map(check)).toEqual([
      "dateInvalid",
      "dateInvalid",
      "dateInvalid",
    ]);
  });
});
