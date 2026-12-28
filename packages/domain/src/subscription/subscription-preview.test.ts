import { describe, expect, it } from "vitest";
import {
  checkPaymentAmount,
  cleanSubscriptionText,
  doesCloseBookings,
  doesCloseVideoOnly,
  getReactivationEffectKey,
  getShownEffectKey,
  parseAmountCentimes,
  parseExtensionDays,
  previewPayment,
  previewReactivation,
  previewSuspension,
  previewVoidLastEntry,
} from "./subscription-entry";
import { mayDatedNoticeFollow } from "./subscription-notice";
import { MAX_SUBSCRIPTION_AMOUNT_CENTIMES } from "./subscription-settings";
import { getPaidPlanLine, getSubscriptionStatus } from "./subscription-status";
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

// Ticket 059-m : ce que l'écran montre avant d'enregistrer, et ce que dit l'e-mail « paiement reçu ».

describe("montant saisi (CA2, CA10)", () => {
  it.each([
    ["149", 14_900],
    ["149,5", 14_950],
    ["149.05", 14_905],
    ["149,", 14_900],
    [" 1 234,50 ", 123_450],
    ["1\u202f234\u00a0,50", 123_450],
    ["٢٥٠٫٥", 25_050],
    ["0,01", 1],
    ["100000", MAX_SUBSCRIPTION_AMOUNT_CENTIMES],
  ])("« %s » : %i centimes", (typed, centimes) => {
    expect(parseAmountCentimes(typed)).toBe(centimes);
    expect(checkPaymentAmount(typed)).toBeNull();
  });

  it.each(["", "  ", "\u00a0\u200b", "0", "0,00"])("« %s » : vide ou nul", (typed) => {
    expect(checkPaymentAmount(typed)).toBe("amountInvalid");
  });

  it.each(["-5", "-0", "abc", "12,345", "0,001", "1.234,50", "12DH", "1e3", ",5", "+5"])(
    "« %s » : illisible",
    (typed) => {
      expect(parseAmountCentimes(typed)).toBeNull();
      expect(checkPaymentAmount(typed)).toBe("amountUnreadable");
    },
  );

  it.each(["100000,01", "999999999999", "9".repeat(400)])("« %.20s » : trop haut", (typed) => {
    expect(checkPaymentAmount(typed)).toBe("amountTooHigh");
  });
});

describe("textes libres (CA19)", () => {
  it("nettoie les bords et les espaces ; rien de visible : `null`", () => {
    expect(cleanSubscriptionText(" \u00a0Reçu  au bureau ")).toBe("Reçu au bureau");
    expect(cleanSubscriptionText(" \u200b\u00a0")).toBeNull();
  });
});

describe("empreinte de l'effet montré (CA9)", () => {
  const draft = { plan: "WITH_VIDEO", months: 1, receivedOn: day("2027-02-20") } as const;
  const keyAt = (now: Date, input = facts(), sent: Parameters<typeof previewPayment>[1] = draft) =>
    getShownEffectKey(getSubscriptionStatus(input, now), previewPayment(input, sent, now));
  const now = at("2027-02-20");

  it("identique tant que rien ne change", () => {
    expect(keyAt(at("2027-02-20", "23:59"))).toBe(keyAt(at("2027-02-20", "00:00")));
  });

  it("autre jour, autre ligne, autre formule ou suspension à la main : différente", () => {
    const keys = [
      keyAt(now),
      keyAt(at("2027-02-21")),
      keyAt(now, facts({ entries: [extension(1, 5, "2027-01-20")] })),
      keyAt(now, facts(), { ...draft, plan: "WITHOUT_VIDEO" }),
      keyAt(now, facts({ isManuallySuspended: true })),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("ce que l'action ferme (CA15, CA18)", () => {
  const effect = (entries: Parameters<typeof facts>[0], now: Date) => {
    const input = facts(entries);
    return [getSubscriptionStatus(input, now), previewVoidLastEntry(input, now)!] as const;
  };

  it("annuler le paiement d'un compte sans autre ligne après la grâce ferme tout, pas « la visio seule »", () => {
    const [before, after] = effect({ entries: [payment(1, 1, "2027-02-08")] }, at("2027-02-15"));
    expect(doesCloseBookings(before, after)).toBe(true);
    expect(doesCloseVideoOnly(before, after)).toBe(false);
  });

  it("annuler l'activation de la visio la ferme seule", () => {
    const [before, after] = effect(
      { entries: [paymentWithoutVideo(1, 1, "2027-01-20"), videoActivated(2, "2027-02-15")] },
      at("2027-02-16"),
    );
    expect(doesCloseVideoOnly(before, after)).toBe(true);
    expect(doesCloseBookings(before, after)).toBe(false);
  });

  it("paiement « Sans visio » : ferme la visio en grâce, pas pendant l'essai", () => {
    const closes = (date: string) => {
      const draft = { plan: "WITHOUT_VIDEO", months: 1, receivedOn: day(date) } as const;
      return doesCloseVideoOnly(
        getSubscriptionStatus(facts(), at(date)),
        previewPayment(facts(), draft, at(date)),
      );
    };
    expect(closes("2027-02-08")).toBe(true);
    expect(closes("2027-01-20")).toBe(false);
  });

  it("compte déjà suspendu : l'annulation ne ferme rien de plus", () => {
    const [before, after] = effect(
      { entries: [payment(1, 1, "2027-02-08")], isManuallySuspended: true },
      at("2027-02-15"),
    );
    expect(doesCloseBookings(before, after)).toBe(false);
    expect(doesCloseVideoOnly(before, after)).toBe(false);
  });
});

describe("un e-mail peut suivre (CA18)", () => {
  it.each([
    ["2027-01-27", false], // 8 jours avant l'échéance du 4 février.
    ["2027-01-28", true],
    ["2027-02-04", true],
    ["2027-02-05", true], // Grâce.
    ["2027-02-15", true], // Impayé.
  ])("essai créé le 5 janvier, le %s : %s", (date, expected) => {
    expect(mayDatedNoticeFollow(getSubscriptionStatus(facts(), at(date)), at(date))).toBe(expected);
  });

  it("jamais à la main, en suppression ou avant l'ouverture", () => {
    const now = at("2027-02-15");
    for (const input of [{ isManuallySuspended: true }, { isDeletionRequested: true }, { startsOn: null }]) {
      expect(mayDatedNoticeFollow(getSubscriptionStatus(facts(input), now), now)).toBe(false);
    }
  });
});

describe("phrase de formule de l'e-mail « paiement reçu » (CA14)", () => {
  const line = (
    entries: NonNullable<Parameters<typeof facts>[0]>["entries"],
    now: string,
    entryId = `entry-${entries!.length}`,
  ) => getPaidPlanLine(facts({ entries }), entryId, at(now));

  it("« Avec visio » : comprise", () => {
    expect(line([payment(1, 1, "2027-01-20")], "2027-01-20")).toEqual({ kind: "VIDEO" });
    expect(line([payment(1, 1, "2027-01-20"), payment(2, 1, "2027-02-20")], "2027-02-20")).toEqual({
      kind: "VIDEO",
    });
  });

  it("« Avec visio » payé pendant une période « Sans visio » : ouverte au début de la suivante", () => {
    const entries = [paymentWithoutVideo(1, 1, "2027-01-20"), payment(2, 1, "2027-02-10")];
    expect(line(entries, "2027-02-10")).toEqual({ kind: "VIDEO_LATER", videoStartsOn: day("2027-03-05") });
    // Encore pendant l'essai : la visio ferme avec lui, puis rouvre. La date utile est la réouverture.
    const early = [paymentWithoutVideo(1, 1, "2027-01-20"), payment(2, 1, "2027-01-21")];
    expect(line(early, "2027-01-21")).toEqual({ kind: "VIDEO_LATER", videoStartsOn: day("2027-03-05") });
  });

  it("« Avec visio » après une période « Sans visio » finie : comprise", () => {
    const entries = [paymentWithoutVideo(1, 1, "2027-01-20"), payment(2, 1, "2027-03-08")];
    expect(line(entries, "2027-03-08")).toEqual({ kind: "VIDEO" });
  });

  it("« Sans visio » : jusqu'à la fin de l'essai ou de la période, sinon tout de suite", () => {
    expect(line([paymentWithoutVideo(1, 1, "2027-01-20")], "2027-01-20")).toEqual({
      kind: "BASIC_LATER",
      videoEndsOn: day("2027-02-04"),
    });
    expect(line([paymentWithoutVideo(1, 1, "2027-02-08")], "2027-02-08")).toEqual({ kind: "BASIC_NOW" });
    const afterVideo = [payment(1, 1, "2027-01-20"), paymentWithoutVideo(2, 1, "2027-02-20")];
    expect(line(afterVideo, "2027-02-20")).toEqual({ kind: "BASIC_LATER", videoEndsOn: day("2027-03-04") });
  });

  it("une ligne notée depuis n'y change rien", () => {
    const entries = [paymentWithoutVideo(1, 1, "2027-01-20"), payment(2, 1, "2027-01-20")];
    expect(line(entries, "2027-01-20", "entry-1")).toEqual({
      kind: "BASIC_LATER",
      videoEndsOn: day("2027-02-04"),
    });
  });

  it("paiement annulé, autre ligne, ligne inconnue ou abonnement fermé : rien", () => {
    const cancelled = voided(payment(1, 1, "2027-01-20"), "2027-01-20");
    expect(line([cancelled], "2027-01-20")).toBeNull();
    expect(line([extension(1, 5, "2027-01-20")], "2027-01-20")).toBeNull();
    expect(line([payment(1, 1, "2027-01-20")], "2027-01-20", "autre")).toBeNull();
    const closed = facts({ entries: [payment(1, 1, "2027-01-20")], startsOn: null });
    expect(getPaidPlanLine(closed, "entry-1", at("2027-01-20"))).toBeNull();
  });
});

describe("nombre de jours d'une prolongation (059-n, CA1)", () => {
  it.each([
    ["1", 1],
    ["365", 365],
    [" 10 ", 10],
    ["007", 7],
    ["١٠", 10],
  ])("« %s » : %d", (typed, days) => {
    expect(parseExtensionDays(typed)).toBe(days);
  });

  it.each(["", " ", "0", "366", "-1", "+5", "1,5", "1.5", "1e2", "dix", "10 jours", "9".repeat(400)])(
    "« %.20s » : refusé",
    (typed) => {
      expect(parseExtensionDays(typed)).toBeNull();
    },
  );
});

describe("suspension à la main (059-n, CA2 et CA3)", () => {
  it("l'état seul change, ni l'échéance ni la formule ; avant l'ouverture aussi", () => {
    const now = at("2027-02-20");
    const input = facts({ entries: [paymentWithoutVideo(1, 1, "2027-01-20")] });
    expect(previewSuspension(input, now)).toEqual({
      ...getSubscriptionStatus(input, now),
      state: "SUSPENDED_MANUALLY",
    });
    expect(previewSuspension(facts({ startsOn: null }), now)).toMatchObject({
      state: "SUSPENDED_MANUALLY",
      dueOn: null,
    });
  });
});

describe("empreinte d'une réactivation (059-n, recette du PO)", () => {
  const input = facts({ isManuallySuspended: true });
  const keyAt = (now: Date) =>
    getReactivationEffectKey(getSubscriptionStatus(input, now), previewReactivation(input, now), now);

  it("change quand l'échéance passe de 8 à 7 jours, et pas dans la journée", () => {
    // Essai jusqu'au 4 février 2027.
    expect(keyAt(at("2027-01-27", "00:00"))).toBe(keyAt(at("2027-01-27", "23:59")));
    expect(keyAt(at("2027-01-28", "00:00"))).not.toBe(keyAt(at("2027-01-27", "23:59")));
    expect(keyAt(at("2027-01-28", "00:00"))).toBe(keyAt(at("2027-02-04", "23:59")));
  });
});
