import { describe, expect, it } from "vitest";
import {
  type SubscriptionEntry,
  type SubscriptionState,
  getPlanSummary,
  getSubscriptionStatus,
  isBookingOpen,
  isVideoBookingOpen,
} from "./subscription-status";
import {
  at,
  day,
  extension,
  facts,
  iso,
  payment,
  paymentWithoutVideo,
  videoActivated,
  voided,
} from "./test-facts";

const statusOn = (input: ReturnType<typeof facts>, today: string, time?: string) =>
  getSubscriptionStatus(input, at(today, time));
const dueOn = (input: ReturnType<typeof facts>, today: string) => iso(statusOn(input, today).dueOn);

describe("réponse complète (CA1)", () => {
  it("rend l'état, l'échéance, le dernier jour de grâce et l'existence d'un paiement", () => {
    expect(statusOn(facts(), "2027-01-10")).toEqual({
      state: "TRIAL",
      dueOn: day("2027-02-04"),
      graceEndsOn: day("2027-02-11"),
      hasValidPayment: false,
      plan: null,
      isVideoIncluded: true,
      nextVideoChange: null,
    });
    expect(statusOn(facts({ entries: [payment(1, 1, "2027-01-10")] }), "2027-01-10")).toEqual({
      state: "ACTIVE",
      dueOn: day("2027-03-04"),
      graceEndsOn: day("2027-03-11"),
      hasValidPayment: true,
      plan: null, // Encore l'essai : la formule payée commence le 5 février.
      isVideoIncluded: true,
      nextVideoChange: null,
    });
  });

  it("ne compte pas un paiement annulé comme un paiement", () => {
    const input = facts({ entries: [voided(payment(1, 1, "2027-01-10"), "2027-01-11")] });
    expect(statusOn(input, "2027-01-12")).toMatchObject({ state: "TRIAL", hasValidPayment: false });
  });
});

describe("ouverture de l'abonnement", () => {
  it("n'a pas d'échéance tant que la date d'ouverture n'est pas réglée", () => {
    expect(statusOn(facts({ startsOn: null }), "2027-06-01")).toEqual({
      state: "NOT_OPEN",
      dueOn: null,
      graceEndsOn: null,
      hasValidPayment: false,
      plan: null,
      isVideoIncluded: true,
      nextVideoChange: null,
    });
  });

  it("date d'ouverture illisible : pas ouvert, personne n'est suspendu (ADR 010, partie 7)", () => {
    expect(statusOn(facts({ startsOn: Number.NaN }), "2027-06-01")).toMatchObject({
      state: "NOT_OPEN",
      dueOn: null,
    });
  });

  it("ouvre le jour dit à 0 h, pas la veille", () => {
    const input = facts({ startsOn: day("2027-03-01") });
    expect(statusOn(input, "2027-02-28", "23:59")).toMatchObject({ state: "NOT_OPEN", dueOn: null });
    expect(statusOn(input, "2027-03-01", "00:00")).toMatchObject({
      state: "TRIAL",
      dueOn: day("2027-03-31"),
    });
  });

  it("donne 30 jours à partir de l'ouverture à un compte plus ancien", () => {
    const input = facts({ profileCreatedAt: at("2026-12-14"), startsOn: day("2027-03-01") });
    expect(dueOn(input, "2027-03-02")).toBe("2027-03-31");
  });
});

describe("limites des états (CA4)", () => {
  const paid = facts({ entries: [payment(1, 1, "2027-01-20")] });
  it.each<[string, string, string, SubscriptionState]>([
    ["essai, veille de l'échéance", "2027-02-03", "12:00", "TRIAL"],
    ["essai, jour de l'échéance", "2027-02-04", "00:00", "TRIAL"],
    ["essai, dernière minute de l'échéance", "2027-02-04", "23:59", "TRIAL"],
    ["essai, lendemain de l'échéance à 0 h", "2027-02-05", "00:00", "GRACE"],
    ["essai, veille du dernier jour de grâce", "2027-02-10", "12:00", "GRACE"],
    ["essai, dernier jour de grâce", "2027-02-11", "00:00", "GRACE"],
    ["essai, dernière minute de la grâce", "2027-02-11", "23:59", "GRACE"],
    ["essai, lendemain de la grâce à 0 h", "2027-02-12", "00:00", "SUSPENDED_UNPAID"],
  ])("%s (%s à %s) : %s", (_label, date, time, expected) => {
    expect(statusOn(facts(), date, time).state).toBe(expected);
  });

  it.each<[string, string, string, SubscriptionState]>([
    ["abonnement, veille de l'échéance", "2027-03-03", "12:00", "ACTIVE"],
    ["abonnement, dernière minute de l'échéance", "2027-03-04", "23:59", "ACTIVE"],
    ["abonnement, lendemain de l'échéance à 0 h", "2027-03-05", "00:00", "GRACE"],
    ["abonnement, veille du dernier jour de grâce", "2027-03-10", "12:00", "GRACE"],
    ["abonnement, dernière minute de la grâce", "2027-03-11", "23:59", "GRACE"],
    ["abonnement, lendemain de la grâce à 0 h", "2027-03-12", "00:00", "SUSPENDED_UNPAID"],
  ])("%s (%s à %s) : %s", (_label, date, time, expected) => {
    expect(statusOn(paid, date, time).state).toBe(expected);
  });
});

describe("limites des lignes du registre (CA2)", () => {
  it("paiement reçu le dernier jour de grâce : à temps ; le lendemain : après suspension", () => {
    expect(dueOn(facts({ entries: [payment(1, 1, "2027-02-11")] }), "2027-02-12")).toBe("2027-03-04");
    expect(dueOn(facts({ entries: [payment(1, 1, "2027-02-12")] }), "2027-02-12")).toBe("2027-03-12");
  });

  it("paiement reçu et noté après la grâce, à des jours différents : part du jour où il est noté", () => {
    const input = facts({ entries: [payment(1, 1, "2027-02-15", "2027-02-20")] });
    expect(dueOn(input, "2027-02-20")).toBe("2027-03-20");
    // Reçu en février, noté en mars : c'est bien le mois où il est noté qui compte.
    const nextMonth = facts({ entries: [payment(1, 1, "2027-02-28", "2027-03-03")] });
    expect(dueOn(nextMonth, "2027-03-03")).toBe("2027-04-03");
  });

  it("prolongation notée le dernier jour de grâce : depuis l'échéance ; le lendemain : depuis ce jour-là", () => {
    expect(dueOn(facts({ entries: [extension(1, 10, "2027-02-11")] }), "2027-02-12")).toBe("2027-02-14");
    expect(dueOn(facts({ entries: [extension(1, 10, "2027-02-12")] }), "2027-02-12")).toBe("2027-02-22");
  });

  it("jour où une ligne est notée pris à minuit, heure du Maroc", () => {
    const late = { ...extension(1, 10, "2027-02-11"), recordedAt: at("2027-02-11", "23:59") };
    const next = { ...extension(1, 10, "2027-02-12"), recordedAt: at("2027-02-12", "00:00") };
    expect(dueOn(facts({ entries: [late] }), "2027-02-12")).toBe("2027-02-14");
    expect(dueOn(facts({ entries: [next] }), "2027-02-12")).toBe("2027-02-22");
  });

  it("applique les lignes par numéro, quel que soit l'ordre reçu, sans changer le tableau reçu", () => {
    const entries = [payment(2, 1, "2027-01-20"), extension(1, 25, "2027-01-20")];
    // + 25 jours d'abord (1er mars), puis deux fois un mois. L'ordre reçu donnerait le 29 avril.
    const input = facts({ entries: [payment(3, 1, "2027-01-20"), ...entries] });
    expect(dueOn(input, "2027-01-20")).toBe("2027-05-01");
    expect(input.entries.map((entry) => entry.number)).toEqual([3, 2, 1]);
  });

  it("mois noté le 31 janvier après suspension : 28 février, puis 31 mars", () => {
    const base = facts({ profileCreatedAt: at("2026-12-01") }); // Échéance le 31 décembre, grâce jusqu'au 7 janvier.
    const first = payment(1, 1, "2027-01-31");
    expect(dueOn({ ...base, entries: [first] }, "2027-01-31")).toBe("2027-02-28");
    const both = [first, payment(2, 1, "2027-02-20")];
    expect(dueOn({ ...base, entries: both }, "2027-02-20")).toBe("2027-03-31");
  });

  it("ligne annulée puis renotée : seule la nouvelle compte", () => {
    const entries = [
      voided(payment(1, 12, "2027-02-09"), "2027-02-10"),
      payment(2, 1, "2027-02-09", "2027-02-10"),
    ];
    expect(dueOn(facts({ entries }), "2027-02-10")).toBe("2027-03-04");
  });

  it("annuler une prolongation rend aussi le jour de référence d'avant (US-A5, CA2)", () => {
    const base = facts({ profileCreatedAt: at("2027-01-01") }); // Échéance le 31 janvier, jour de référence 31.
    const cancelled = voided(extension(1, 10, "2027-01-20"), "2027-01-21");
    const entries = [cancelled, payment(2, 1, "2027-01-21"), payment(3, 1, "2027-01-21")];
    expect(dueOn({ ...base, entries: entries.slice(0, 2) }, "2027-01-21")).toBe("2027-02-28");
    expect(dueOn({ ...base, entries }, "2027-01-21")).toBe("2027-03-31");
  });

  it("prolongation d'un compte qui a déjà payé, suspendu pour impayé : redevient actif, pas en essai", () => {
    const input = facts({ entries: [payment(1, 1, "2027-01-20"), extension(2, 10, "2027-03-20")] });
    expect(statusOn(input, "2027-03-20")).toMatchObject({ state: "ACTIVE", dueOn: day("2027-03-30") });
  });

  it("paiement reçu à temps mais noté si tard que l'échéance est déjà dépassée : reste suspendu", () => {
    const input = facts({ entries: [payment(1, 1, "2027-02-10", "2027-03-20")] });
    expect(statusOn(input, "2027-03-20")).toMatchObject({
      state: "SUSPENDED_UNPAID",
      dueOn: day("2027-03-04"),
      hasValidPayment: true,
    });
  });
});

describe("ordre de priorité (CA5)", () => {
  it("la suppression l'emporte sur tout, même avant l'ouverture", () => {
    const flags = { isDeletionRequested: true, isManuallySuspended: true };
    expect(statusOn(facts(flags), "2027-01-10").state).toBe("DELETING");
    expect(statusOn(facts({ ...flags, startsOn: null }), "2027-01-10")).toMatchObject({
      state: "DELETING",
      dueOn: null,
    });
  });

  it("la suspension à la main l'emporte sur « pas ouvert » et n'a alors pas d'échéance", () => {
    expect(statusOn(facts({ isManuallySuspended: true, startsOn: null }), "2027-01-10")).toMatchObject({
      state: "SUSPENDED_MANUALLY",
      dueOn: null,
      graceEndsOn: null,
    });
  });

  it.each(["2027-01-10", "2027-02-08", "2027-02-20"])(
    "la suspension à la main l'emporte sur les dates et garde l'échéance (%s)",
    (today) => {
      expect(statusOn(facts({ isManuallySuspended: true }), today)).toMatchObject({
        state: "SUSPENDED_MANUALLY",
        dueOn: day("2027-02-04"),
      });
    },
  );

  it("paiement noté pendant une suspension à la main : l'échéance avance, l'état ne change pas", () => {
    const input = facts({ isManuallySuspended: true, entries: [payment(1, 1, "2027-01-20")] });
    expect(statusOn(input, "2027-01-20")).toMatchObject({
      state: "SUSPENDED_MANUALLY",
      dueOn: day("2027-03-04"),
    });
  });
});

describe("réservations ouvertes (CA6)", () => {
  it.each<[SubscriptionState, boolean]>([
    ["NOT_OPEN", true],
    ["TRIAL", true],
    ["ACTIVE", true],
    ["GRACE", true],
    ["SUSPENDED_UNPAID", false],
    ["SUSPENDED_MANUALLY", false],
    ["DELETING", false],
  ])("%s : %s", (state, expected) => {
    expect(isBookingOpen(state)).toBe(expected);
  });
});

describe("formule du jour (059-q, CA1 et CA2)", () => {
  const without = paymentWithoutVideo(1, 1, "2027-01-20"); // Sans visio du 5 février au 4 mars.

  it("pas ouvert : tout est ouvert, quelle que soit la formule déjà payée", () => {
    expect(statusOn(facts({ startsOn: null, entries: [without] }), "2027-02-20")).toMatchObject({
      state: "NOT_OPEN",
      plan: null,
      isVideoIncluded: true,
      nextVideoChange: null,
    });
  });

  it("payé en avance pendant l'essai : actif, mais visio encore comprise", () => {
    expect(statusOn(facts({ entries: [without] }), "2027-01-20")).toMatchObject({
      state: "ACTIVE",
      plan: null,
      isVideoIncluded: true,
      nextVideoChange: { startsOn: day("2027-02-05"), isVideoIncluded: false },
    });
  });

  it("grâce et suspension après un essai sans paiement : aucune formule, visio comprise", () => {
    expect(statusOn(facts(), "2027-02-08")).toMatchObject({
      state: "GRACE",
      plan: null,
      isVideoIncluded: true,
    });
    expect(statusOn(facts(), "2027-02-20")).toMatchObject({ state: "SUSPENDED_UNPAID", plan: null });
  });

  it("prochain changement : passe par-dessus une période de même formule", () => {
    const entries = [
      without,
      paymentWithoutVideo(2, 1, "2027-02-10"),
      payment(3, 1, "2027-02-10"),
      paymentWithoutVideo(4, 1, "2027-02-10"),
    ];
    // Sans visio jusqu'au 4 avril (deux périodes), avec jusqu'au 4 mai, puis sans. Seul le premier est rendu.
    expect(statusOn(facts({ entries }), "2027-02-10").nextVideoChange).toEqual({
      startsOn: day("2027-04-05"),
      isVideoIncluded: true,
    });
    expect(statusOn(facts({ entries }), "2027-04-05").nextVideoChange).toEqual({
      startsOn: day("2027-05-05"),
      isVideoIncluded: false,
    });
  });

  it("passage de l'essai à « Avec visio » : la visio ne change pas, rien à annoncer", () => {
    const input = facts({ entries: [payment(1, 1, "2027-01-20")] });
    expect(statusOn(input, "2027-02-04")).toMatchObject({ plan: null, nextVideoChange: null });
    expect(statusOn(input, "2027-02-05")).toMatchObject({ plan: "WITH_VIDEO", isVideoIncluded: true });
  });

  it("prolongation sur un compte suspendu pour impayé : même formule qu'avant", () => {
    const entries = [without, extension(2, 10, "2027-03-20")];
    expect(statusOn(facts({ entries }), "2027-03-20")).toMatchObject({
      state: "ACTIVE",
      plan: "WITHOUT_VIDEO",
      isVideoIncluded: false,
    });
  });

  it("suspension à la main puis réactivation : la formule suit les dates, sans être touchée", () => {
    const suspended = statusOn(facts({ isManuallySuspended: true, entries: [without] }), "2027-02-10");
    expect(suspended).toMatchObject({ state: "SUSPENDED_MANUALLY", plan: "WITHOUT_VIDEO" });
    expect(isVideoBookingOpen(suspended)).toBe(false);
    const lifted = statusOn(facts({ entries: [without] }), "2027-02-10");
    expect(lifted).toEqual({ ...suspended, state: "ACTIVE" });
  });

  it("changement à minuit, heure du Maroc", () => {
    const input = facts({ entries: [without] });
    const lastMoment = new Date("2027-02-04T23:59:59.999Z");
    expect(getSubscriptionStatus(input, lastMoment).isVideoIncluded).toBe(true);
    expect(getSubscriptionStatus(input, new Date(lastMoment.getTime() + 1)).isVideoIncluded).toBe(false);
  });

  it("activation pendant l'essai déjà suivi d'un paiement : l'essai reste l'essai, la suite passe avec visio", () => {
    const input = facts({ entries: [without, videoActivated(2, "2027-01-25")] });
    expect(statusOn(input, "2027-01-25")).toMatchObject({ plan: null, nextVideoChange: null });
    expect(statusOn(input, "2027-02-05")).toMatchObject({ plan: "WITH_VIDEO", isVideoIncluded: true });
  });

  it("activation le premier jour sans visio, et le jour de l'échéance", () => {
    const firstDay = facts({ entries: [without, videoActivated(2, "2027-02-05")] });
    expect(statusOn(firstDay, "2027-02-05")).toMatchObject({ plan: "WITH_VIDEO", nextVideoChange: null });
    const lastDay = facts({ entries: [without, videoActivated(2, "2027-03-04")] });
    expect(statusOn(lastDay, "2027-03-04").isVideoIncluded).toBe(true);
    expect(statusOn(lastDay, "2027-03-05")).toMatchObject({ state: "GRACE", isVideoIncluded: true });
  });

  it("activation notée après l'échéance : aucun effet", () => {
    const input = facts({ entries: [without, videoActivated(2, "2027-03-05")] });
    expect(statusOn(input, "2027-03-05")).toMatchObject({ state: "GRACE", isVideoIncluded: false });
  });

  it("ni la formule ni une activation ne changent l'état, l'échéance ou le jour de référence", () => {
    const registers: [SubscriptionEntry[], string][] = [
      [[payment(1, 1, "2027-01-20"), payment(3, 12, "2027-03-01")], "2027-02-15"],
      [[payment(1, 1, "2027-02-20"), extension(3, 10, "2027-03-01")], "2027-02-25"],
      [[payment(1, 1, "2027-02-10", "2027-02-14"), payment(3, 1, "2027-04-20")], "2027-02-15"],
    ];
    for (const [entries, activatedOn] of registers) {
      const switched = entries.map((entry) =>
        entry.kind === "PAYMENT" ? { ...entry, plan: "WITHOUT_VIDEO" as const } : entry,
      );
      const variants = [switched, [...switched, videoActivated(2, activatedOn)]];
      for (const today of ["2027-04-20", "2027-04-28", "2027-06-01"]) {
        const { state, dueOn: due, graceEndsOn } = statusOn(facts({ entries }), today);
        for (const variant of variants) {
          expect(statusOn(facts({ entries: variant }), today)).toMatchObject({
            state,
            dueOn: due,
            graceEndsOn,
          });
        }
      }
    }
  });
});

describe("réservations en visio (059-q, CA4)", () => {
  it.each<[SubscriptionState, boolean]>([
    ["NOT_OPEN", true],
    ["TRIAL", true],
    ["ACTIVE", true],
    ["GRACE", true],
    ["SUSPENDED_UNPAID", false],
    ["SUSPENDED_MANUALLY", false],
    ["DELETING", false],
  ])("%s, visio comprise : %s ; visio non comprise : jamais", (state, expected) => {
    expect(isVideoBookingOpen({ state, isVideoIncluded: true })).toBe(expected);
    expect(isVideoBookingOpen({ state, isVideoIncluded: false })).toBe(false);
  });

  it("pas ouvert : vrai, sauf suspension à la main", () => {
    expect(isVideoBookingOpen(statusOn(facts({ startsOn: null }), "2027-01-10"))).toBe(true);
    const suspended = facts({ startsOn: null, isManuallySuspended: true });
    expect(isVideoBookingOpen(statusOn(suspended, "2027-01-10"))).toBe(false);
  });
});

describe("formule à montrer (059-l, CA10)", () => {
  const summaryOn = (input: ReturnType<typeof facts>, today: string) =>
    getPlanSummary(statusOn(input, today));
  const without = paymentWithoutVideo(1, 1, "2027-01-20");

  it("sans paiement valable : visio comprise pendant l'essai, puis rien ; rien avant l'ouverture", () => {
    expect(summaryOn(facts(), "2027-02-04")).toEqual({ kind: "TRIAL" });
    expect(summaryOn(facts({ entries: [voided(without, "2027-01-21")] }), "2027-01-22")).toEqual({
      kind: "TRIAL",
    });
    expect(summaryOn(facts(), "2027-02-05")).toBeNull();
    expect(summaryOn(facts(), "2027-02-12")).toBeNull();
    expect(summaryOn(facts({ isManuallySuspended: true }), "2027-01-10")).toBeNull();
    expect(summaryOn(facts({ startsOn: null, entries: [without] }), "2027-01-22")).toBeNull();
  });

  it("payé sans visio pendant l'essai : avec visio jusqu'au dernier jour de l'essai, puis sans visio", () => {
    const input = facts({ entries: [without] });
    const next = { plan: "WITHOUT_VIDEO", planEndsOn: day("2027-02-04") };
    for (const today of ["2027-01-20", "2027-02-04"]) {
      expect(summaryOn(input, today), today).toEqual({ kind: "PLAN", plan: "WITH_VIDEO", next });
    }
    // De la bascule à la grâce, puis suspendu : la formule payée, sans suite connue.
    for (const today of ["2027-02-05", "2027-03-04", "2027-03-05", "2027-03-12"]) {
      expect(summaryOn(input, today), today).toEqual({ kind: "PLAN", plan: "WITHOUT_VIDEO", next: null });
    }
  });

  it("payé avec visio pendant l'essai, ou visio activée : aucun changement à annoncer", () => {
    const expected = { kind: "PLAN", plan: "WITH_VIDEO", next: null };
    expect(summaryOn(facts({ entries: [payment(1, 1, "2027-01-20")] }), "2027-01-20")).toEqual(expected);
    const activated = facts({ entries: [without, videoActivated(2, "2027-02-10")] });
    expect(summaryOn(activated, "2027-02-10")).toEqual(expected);
  });

  it("sans visio, puis avec visio déjà payé : le dernier jour sans visio", () => {
    const input = facts({ entries: [without, payment(2, 1, "2027-02-20")] });
    expect(summaryOn(input, "2027-02-20")).toEqual({
      kind: "PLAN",
      plan: "WITHOUT_VIDEO",
      next: { plan: "WITH_VIDEO", planEndsOn: day("2027-03-04") },
    });
  });
});
