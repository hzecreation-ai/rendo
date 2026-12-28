import { describe, expect, it } from "vitest";
import {
  canActivateVideo,
  checkReceivedOn,
  findVoidableEntry,
  isExtensionDaysValid,
  isPaymentAmountValid,
  isReasonFilled,
  isSubscriptionMonths,
  previewExtension,
  previewPayment,
  previewReactivation,
  previewVideoActivation,
  previewVoidLastEntry,
} from "./subscription-entry";
import { MAX_SUBSCRIPTION_AMOUNT_CENTIMES } from "./subscription-settings";
import { getSubscriptionStatus } from "./subscription-status";
import {
  at,
  day,
  extension,
  facts,
  payment,
  paymentWithoutVideo,
  videoActivated,
  voided,
} from "./test-facts";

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

describe("ligne annulable : visio activée (059-q, CA7)", () => {
  const entries = [paymentWithoutVideo(1, 1, "2027-01-20"), videoActivated(2, "2027-02-15")];

  it("une activation de la visio est annulable quand elle est la dernière, et rien avant elle", () => {
    expect(findVoidableEntry(entries)).toMatchObject({ number: 2, kind: "VIDEO_ACTIVATED" });
    expect(findVoidableEntry([...entries, extension(3, 10, "2027-02-16")])?.number).toBe(3);
  });

  it("l'aperçu de son annulation referme la visio sans changer l'échéance", () => {
    expect(previewVoidLastEntry(facts({ entries }), at("2027-02-16"))).toMatchObject({
      state: "ACTIVE",
      dueOn: day("2027-03-04"),
      plan: "WITHOUT_VIDEO",
      isVideoIncluded: false,
    });
  });
});

describe("aperçus et activation de la visio (059-q, CA5)", () => {
  const without = paymentWithoutVideo(1, 1, "2027-01-20"); // Sans visio du 5 février au 4 mars.

  it("l'aperçu d'un paiement suit la formule reçue", () => {
    const now = at("2027-02-09");
    const draft = { months: 1, receivedOn: day("2027-02-09") } as const;
    expect(previewPayment(facts(), { ...draft, plan: "WITHOUT_VIDEO" }, now)).toMatchObject({
      dueOn: day("2027-03-04"),
      plan: "WITHOUT_VIDEO",
      isVideoIncluded: false,
    });
    expect(previewPayment(facts(), { ...draft, plan: "WITH_VIDEO" }, now)).toMatchObject({
      dueOn: day("2027-03-04"),
      plan: "WITH_VIDEO",
      isVideoIncluded: true,
    });
  });

  it("l'aperçu de l'activation donne le même résultat que la ligne une fois notée", () => {
    const now = at("2027-02-15");
    const before = facts({ entries: [without] });
    const preview = previewVideoActivation(before, now);
    expect(preview).toMatchObject({ dueOn: day("2027-03-04"), plan: "WITH_VIDEO", nextVideoChange: null });
    const recorded = facts({ entries: [without, videoActivated(2, "2027-02-15")] });
    expect(preview).toEqual(getSubscriptionStatus(recorded, now));
  });

  it.each<[string, boolean, Parameters<typeof facts>[0], string]>([
    ["sans visio, en cours de période", true, { entries: [without] }, "2027-02-15"],
    ["sans visio, le jour de l'échéance", true, { entries: [without] }, "2027-03-04"],
    ["essai déjà suivi d'un paiement sans visio", true, { entries: [without] }, "2027-01-20"],
    [
      "avec visio, puis une période sans visio payée d'avance",
      true,
      { entries: [payment(1, 1, "2027-01-20"), paymentWithoutVideo(2, 1, "2027-02-10")] },
      "2027-02-10",
    ],
    ["avec visio jusqu'à l'échéance", false, { entries: [payment(1, 1, "2027-01-20")] }, "2027-02-15"],
    ["visio déjà activée", false, { entries: [without, videoActivated(2, "2027-02-15")] }, "2027-02-15"],
    ["essai sans paiement", false, {}, "2027-01-20"],
    ["grâce, le lendemain de l'échéance", false, { entries: [without] }, "2027-03-05"],
    ["suspendu pour impayé", false, { entries: [without] }, "2027-03-12"],
    ["suspendu à la main", false, { entries: [without], isManuallySuspended: true }, "2027-02-15"],
    ["en suppression", false, { entries: [without], isDeletionRequested: true }, "2027-02-15"],
    ["pas ouvert", false, { entries: [without], startsOn: null }, "2027-02-15"],
  ])("activer la visio, %s : %s", (_label, expected, overrides, today) => {
    expect(canActivateVideo(getSubscriptionStatus(facts(overrides), at(today)))).toBe(expected);
  });
});

describe("aperçus « après » (CA7)", () => {
  it("un paiement donne le même résultat que la ligne une fois notée", () => {
    const now = at("2027-02-20");
    const before = facts({ entries: [voided(payment(7, 12, "2027-02-19"), "2027-02-20")] });
    const preview = previewPayment(
      before,
      { plan: "WITH_VIDEO", months: 1, receivedOn: day("2027-02-20") },
      now,
    );
    expect(preview).toMatchObject({ state: "ACTIVE", dueOn: day("2027-03-20") });
    const recorded = facts({ entries: [...before.entries, payment(8, 1, "2027-02-20")] });
    expect(preview).toEqual(getSubscriptionStatus(recorded, now));
  });

  it("la nouvelle ligne passe après toutes celles du registre", () => {
    const before = facts({ entries: [extension(5, 25, "2027-01-20")] });
    const preview = previewPayment(
      before,
      { plan: "WITH_VIDEO", months: 1, receivedOn: day("2027-01-20") },
      at("2027-01-20"),
    );
    // 1er mars, puis + 1 mois. Dans l'ordre inverse : 4 mars + 25 jours = 29 mars.
    expect(preview.dueOn).toBe(day("2027-04-01"));
  });

  it("un paiement pendant une suspension à la main ne rouvre pas le compte", () => {
    const before = facts({ isManuallySuspended: true });
    const preview = previewPayment(
      before,
      { plan: "WITH_VIDEO", months: 1, receivedOn: day("2027-01-20") },
      at("2027-01-20"),
    );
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

  it("montant : entier positif, 100 000 DH au plus (059-q, CA6)", () => {
    expect(isPaymentAmountValid(MAX_SUBSCRIPTION_AMOUNT_CENTIMES + 1)).toBe(false);
    expect([1, 100, MAX_SUBSCRIPTION_AMOUNT_CENTIMES].every(isPaymentAmountValid)).toBe(true);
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
