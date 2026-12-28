import type { AdminProfessionalRow } from "@rdv/db";
import {
  SUBSCRIPTION_SETTING_NAMES,
  type SubscriptionPrices,
  type SubscriptionSettings,
  type SubscriptionState,
} from "@rdv/domain";
import { describe, expect, it } from "vitest";
import { formatAdminDate, formatAdminPrice } from "./admin-format";
import { toOpeningView, toProfessionalListItem } from "./professional-list-view";

/** Montants de test, choisis pour ne ressembler à aucun prix. */
const PRICES: SubscriptionPrices = {
  WITHOUT_VIDEO: { 1: 123, 12: 4_567 },
  WITH_VIDEO: { 1: 7, 12: 1_234_500 },
};
const STARTS_ON = Date.UTC(2027, 0, 5);
const OPEN: SubscriptionSettings = {
  isOpen: true,
  startsOn: STARTS_ON,
  pricesCentimes: PRICES,
  instructions: { fr: "CONSIGNES-FR", ar: "CONSIGNES-AR" },
};

function row(state: SubscriptionState, isDated = true): AdminProfessionalRow {
  return {
    id: "id-1",
    displayName: "Nadia Tazi",
    email: "nadia@example.com",
    phone: { e164: "+212612345678", isProven: true },
    status: {
      state,
      dueOn: isDated ? Date.UTC(2027, 1, 11) : null,
      graceEndsOn: isDated ? Date.UTC(2027, 1, 18) : null,
      hasValidPayment: false,
      plan: null,
      isVideoIncluded: true,
      nextVideoChange: null,
    },
    shownPlan: null,
  };
}

describe("ligne de la liste (CA2)", () => {
  it.each([
    ["TRIAL", "Essai"],
    ["ACTIVE", "Actif"],
    ["SUSPENDED_UNPAID", "Suspendu (impayé)"],
    ["SUSPENDED_MANUALLY", "Suspendu à la main"],
  ] as const)("%s : le mot et l'échéance, sans date de suspension", (state, statusText) => {
    expect(toProfessionalListItem(row(state))).toMatchObject({
      statusText,
      dueText: "Échéance\u00A0: 11 février 2027",
      suspensionText: null,
    });
  });

  it("en grâce : suspension le lendemain du dernier jour de grâce", () => {
    expect(toProfessionalListItem(row("GRACE"))).toMatchObject({
      statusText: "En grâce",
      dueText: "Échéance\u00A0: 11 février 2027",
      suspensionText: "Suspension le 19 février 2027 à 0\u00A0h",
    });
  });

  it("avant l'ouverture et en suppression : aucune date, même connue", () => {
    expect(toProfessionalListItem(row("NOT_OPEN", false))).toMatchObject({
      statusText: "Pas encore ouvert",
      dueText: null,
      suspensionText: null,
    });
    expect(toProfessionalListItem(row("DELETING"))).toMatchObject({
      statusText: "En suppression",
      dueText: null,
      suspensionText: null,
    });
  });

  // `plan` reste `null` dans chaque ligne : la formule affichée vient de `shownPlan` seul. D'où vient `shownPlan`, sur de
  // vraies lignes du registre : `professional-history.int.test.ts`.
  it.each([
    ["aucun paiement, essai", "TRIAL", null, null],
    ["aucun paiement, grâce", "GRACE", null, null],
    ["essai déjà suivi d'un paiement", "ACTIVE", "WITH_VIDEO", "Avec visio"],
    ["sans visio", "ACTIVE", "WITHOUT_VIDEO", "Sans visio"],
    ["seul paiement annulé", "TRIAL", null, null],
    ["payé, en grâce", "GRACE", "WITHOUT_VIDEO", "Sans visio"],
    ["payé, suspendu pour impayé", "SUSPENDED_UNPAID", "WITH_VIDEO", "Avec visio"],
    ["payé, suspendu à la main", "SUSPENDED_MANUALLY", "WITHOUT_VIDEO", "Sans visio"],
    ["suspendu à la main sans paiement", "SUSPENDED_MANUALLY", null, null],
    ["payé, en suppression", "DELETING", "WITH_VIDEO", null],
  ] as const)("formule (CA13), %s", (_case, state, shownPlan, planText) => {
    expect(toProfessionalListItem({ ...row(state), shownPlan }).planText).toBe(planText);
  });

  it("formule (CA13), changement à venir : celle du jour seulement", () => {
    const paid = row("ACTIVE");
    const nextVideoChange = { startsOn: Date.UTC(2027, 1, 5), isVideoIncluded: false };
    const status = { ...paid.status, hasValidPayment: true, nextVideoChange };
    expect(toProfessionalListItem({ ...paid, status, shownPlan: "WITH_VIDEO" }).planText).toBe("Avec visio");
  });

  it("seuls ces champs partent au navigateur (CA9)", () => {
    expect(Object.keys(toProfessionalListItem(row("ACTIVE"))).sort()).toEqual(
      [
        "dueText",
        "email",
        "id",
        "name",
        "phoneE164",
        "planText",
        "state",
        "statusText",
        "suspensionText",
      ].sort(),
    );
    expect(toProfessionalListItem({ ...row("ACTIVE"), phone: null }).phoneE164).toBeNull();
  });
});

describe("tête de la liste (CA4, CA11, CA12)", () => {
  const PRICE_LINES = [
    "Sans visio\u00A0: 1,23\u00A0DH par mois, 45,67\u00A0DH par an",
    "Avec visio\u00A0: 0,07\u00A0DH par mois, 12\u202F345,00\u00A0DH par an",
  ];

  it("ouvert : la date et les quatre prix ; jamais les consignes", () => {
    const view = toOpeningView(OPEN, ["ACTIVE"]);
    expect(view).toEqual({
      isOpen: true,
      lines: ["Abonnement ouvert depuis le 5 janvier 2027."],
      suspendedText: null,
      priceLines: PRICE_LINES,
    });
    expect(JSON.stringify(view)).not.toContain("CONSIGNES");
  });

  it("tout est réglé, date à venir : ouverture prévue, prix déjà montrés", () => {
    expect(
      toOpeningView({ isOpen: false, problems: [], startsOn: STARTS_ON, pricesCentimes: PRICES }, []),
    ).toEqual({
      isOpen: false,
      lines: [
        "L'abonnement n'est pas encore ouvert\u00A0: aucun essai ne court.",
        "Ouverture prévue le 5 janvier 2027.",
      ],
      suspendedText: null,
      priceLines: PRICE_LINES,
    });
  });

  it("rien n'est réglé : les sept noms, dans l'ordre du PO, et quatre prix à corriger", () => {
    const view = toOpeningView(
      {
        isOpen: false,
        problems: [...SUBSCRIPTION_SETTING_NAMES]
          .reverse()
          .map((setting) => ({ setting, problem: "MISSING" })),
        startsOn: null,
        pricesCentimes: { WITHOUT_VIDEO: { 1: null, 12: null }, WITH_VIDEO: { 1: null, 12: null } },
      },
      [],
    );
    expect(view.lines[1]).toBe(
      "Pour l'ouvrir, il manque\u00A0: la date d'ouverture, le prix au mois sans visio, le prix à l'année sans visio, " +
        "le prix au mois avec visio, le prix à l'année avec visio, les consignes en français, les consignes en arabe.",
    );
    expect(view.priceLines).toEqual([
      "Sans visio\u00A0: [absent ou illisible] par mois, [absent ou illisible] par an",
      "Avec visio\u00A0: [absent ou illisible] par mois, [absent ou illisible] par an",
    ]);
  });

  it("un prix illisible : nommé et à corriger, les trois autres montrés ; la date réglée n'annonce rien", () => {
    const view = toOpeningView(
      {
        isOpen: false,
        problems: [{ setting: "SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES", problem: "UNREADABLE" }],
        startsOn: STARTS_ON,
        pricesCentimes: { ...PRICES, WITHOUT_VIDEO: { 1: 123, 12: null } },
      },
      [],
    );
    expect(view.lines).toEqual([
      "L'abonnement n'est pas encore ouvert\u00A0: aucun essai ne court.",
      "Pour l'ouvrir, il manque\u00A0: le prix à l'année sans visio.",
    ]);
    expect(view.priceLines).toEqual([
      "Sans visio\u00A0: 1,23\u00A0DH par mois, [absent ou illisible] par an",
      PRICE_LINES[1],
    ]);
  });

  it("suspendus par la date : comptés, au singulier et au pluriel, sans les suspensions à la main", () => {
    const after =
      "Si ce nombre vous surprend, vérifiez la date d'ouverture dans les réglages de l'hébergeur.";
    const textFor = (states: SubscriptionState[] | null) => toOpeningView(OPEN, states).suspendedText;
    expect(textFor(["SUSPENDED_UNPAID", "SUSPENDED_MANUALLY", "GRACE", "DELETING"])).toBe(
      `1 compte est suspendu pour impayé. ${after}`,
    );
    expect(textFor(["SUSPENDED_UNPAID", "SUSPENDED_UNPAID", "SUSPENDED_MANUALLY"])).toBe(
      `2 comptes sont suspendus pour impayé. ${after}`,
    );
    expect(textFor(["SUSPENDED_MANUALLY"])).toBeNull();
    expect(textFor(null)).toBeNull();
  });
});

describe("dates et prix", () => {
  it("premier du mois en toutes lettres ; toujours deux décimales", () => {
    expect(formatAdminDate(Date.UTC(2027, 2, 1))).toBe("1er mars 2027");
    expect([1, 10, 100, 99_999, 100_000, 10_000_000].map(formatAdminPrice)).toEqual([
      "0,01\u00A0DH",
      "0,10\u00A0DH",
      "1,00\u00A0DH",
      "999,99\u00A0DH",
      "1\u202F000,00\u00A0DH",
      "100\u202F000,00\u00A0DH",
    ]);
  });
});
