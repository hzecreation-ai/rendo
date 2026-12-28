import type { AdminActionEffect, AdminProfessionalRecord } from "@rdv/db";
import type { SubscriptionStatus } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import { toProfessionalRecordView } from "./professional-record-view";

type Entry = AdminProfessionalRecord["entries"][number];

const day = (text: string) => Date.parse(`${text}T00:00:00Z`);
const at = (text: string) => new Date(`${text}Z`);

/** Montant de test, choisi pour ne ressembler à aucun prix. */
const PAYMENT: Entry = {
  id: "paiement",
  number: 1,
  kind: "PAYMENT",
  recordedAt: at("2027-02-02T16:44"),
  plan: "WITH_VIDEO",
  months: 1,
  amountCentimes: 123_400,
  currency: "MAD",
  method: "BANK_TRANSFER",
  receivedOn: day("2027-02-01"),
  note: null,
  days: null,
  reason: null,
  voidedAt: null,
  voidReason: null,
  recordedEffect: null,
  voidedEffect: null,
};
const EXTENSION: Entry = {
  ...PAYMENT,
  id: "prolongation",
  kind: "EXTENSION",
  plan: null,
  months: null,
  amountCentimes: null,
  currency: null,
  method: null,
  receivedOn: null,
  days: 7,
  reason: "Virement annoncé",
};

function effect(dueBefore: string | null, dueAfter: string | null): AdminActionEffect {
  return {
    occurredAt: at("2027-02-02T16:44"),
    dueBefore: dueBefore === null ? null : day(dueBefore),
    dueAfter: dueAfter === null ? null : day(dueAfter),
    statusBefore: "TRIAL",
    statusAfter: "ACTIVE",
  };
}

function record(overrides: Partial<AdminProfessionalRecord> = {}): AdminProfessionalRecord {
  return {
    id: "id-1",
    displayName: "Nadia Tazi",
    email: "nadia@example.com",
    isEmailProven: true,
    phone: { e164: "+212612345678", isProven: true },
    status: {
      state: "ACTIVE",
      dueOn: day("2027-03-04"),
      graceEndsOn: day("2027-03-11"),
      hasValidPayment: true,
      plan: "WITH_VIDEO",
      isVideoIncluded: true,
      nextVideoChange: null,
    },
    shownPlan: "WITH_VIDEO",
    profession: "Coach",
    locale: "ar",
    // 23 h 30 UTC : encore le 12 au Maroc.
    createdAt: at("2026-11-12T23:30"),
    facts: {} as AdminProfessionalRecord["facts"],
    entries: [],
    voidableEntryId: null,
    suspensions: [],
    unsentNotices: [],
    usage: {
      thisMonth: { whatsAppMessages: 34, videoParticipantMinutes: 480 },
      allTime: { whatsAppMessages: 212, videoParticipantMinutes: 12_760 },
    },
    ...overrides,
  };
}

const withState = (state: AdminProfessionalRecord["status"]["state"], isDated = true) =>
  record({
    status: { ...record().status, state, ...(isDated ? {} : { dueOn: null, graceEndsOn: null }) },
  });

describe("fiche d'un professionnel (059-l)", () => {
  it("coordonnées et compteurs (CA1, CA3)", () => {
    const { details, counters } = toProfessionalRecordView(record());
    expect(details).toEqual([
      { label: "Métier", value: "Coach", note: null },
      { label: "Adresse e-mail", value: "nadia@example.com", note: null },
      { label: "Numéro WhatsApp", value: "+212 6 12 34 56 78", note: null },
      { label: "Langue", value: "Arabe", note: null },
      { label: "Compte créé le", value: "12 novembre 2026", note: null },
    ]);
    expect(counters).toEqual([
      { label: "Messages WhatsApp", thisMonth: "34", allTime: "212" },
      { label: "Minutes de visio (par participant)", thisMonth: "480", allTime: "12\u202F760" },
    ]);
  });

  it("numéro déclaré mais pas prouvé : « Pas encore vérifié » à côté, et seulement là ; langue en français", () => {
    const { details } = toProfessionalRecordView(
      record({ phone: { e164: "+212612345678", isProven: false }, locale: "fr" }),
    );
    expect(details.filter(({ note }) => note !== null)).toEqual([
      { label: "Numéro WhatsApp", value: "+212 6 12 34 56 78", note: "Pas encore vérifié" },
    ]);
    expect(details).toContainEqual({ label: "Langue", value: "Français", note: null });
  });

  it("compte ancien sans numéro : la ligne manque, rien d'autre", () => {
    const { details } = toProfessionalRecordView(record({ phone: null }));
    expect(details.map(({ label }) => label)).not.toContain("Numéro WhatsApp");
    expect(details).toHaveLength(4);
  });

  it("en grâce : échéance et suspension ; ailleurs, pas de date de suspension (CA2)", () => {
    expect(toProfessionalRecordView(withState("GRACE")).situation).toMatchObject({
      statusText: "En grâce",
      dueText: "Échéance\u00A0: 4 mars 2027",
      suspensionText: "Suspension le 12 mars 2027 à 0\u00A0h",
    });
    const { situation, notice } = toProfessionalRecordView(withState("SUSPENDED_UNPAID"));
    expect(situation.suspensionText).toBeNull();
    expect(notice).toBeNull();
  });

  it("pas encore ouvert, même suspendu à la main ; en suppression (CA2, CA6)", () => {
    const notOpen = "L'abonnement n'est pas encore ouvert\u00A0: aucun essai ne court.";
    expect(toProfessionalRecordView(withState("NOT_OPEN", false)).notice).toBe(notOpen);
    expect(toProfessionalRecordView(withState("SUSPENDED_MANUALLY", false)).notice).toBe(notOpen);
    for (const isDated of [true, false]) {
      expect(toProfessionalRecordView(withState("DELETING", isDated))).toMatchObject({
        notice: "Compte en cours de suppression\u00A0: aucune action possible.",
        situation: { statusText: "En suppression", dueText: null },
      });
    }
  });

  it("e-mails : échec et résultat inconnu séparés, nom court, jour du dernier essai au Maroc (CA5)", () => {
    const notice = { eventKey: "2027-02-11", attempts: 1, outcome: "FAILED" as const };
    const { failedEmails, unconfirmedEmails } = toProfessionalRecordView(
      record({
        unsentNotices: [
          { ...notice, id: "a", kind: "GRACE", lastAttemptAt: at("2027-02-12T09:00") },
          {
            ...notice,
            id: "b",
            kind: "REMINDER_1",
            outcome: "OUTCOME_UNKNOWN",
            lastAttemptAt: at("2027-02-10T09:00"),
          },
          { ...notice, id: "c", kind: "OPENED", lastAttemptAt: null },
          { ...notice, id: "d", kind: "PAYMENT_RECEIVED", outcome: "OUTCOME_UNKNOWN", lastAttemptAt: null },
        ],
      }),
    );
    expect(failedEmails.map(({ text }) => text)).toEqual([
      "E-mail non envoyé le 12 février 2027\u00A0: début de la grâce.",
      "E-mail non envoyé\u00A0: abonnement ouvert.",
    ]);
    expect(unconfirmedEmails.map(({ text }) => text)).toEqual([
      "Envoi d'e-mail non confirmé le 10 février 2027\u00A0: relance la veille de l'échéance. Il est peut-être parti.",
      "Envoi d'e-mail non confirmé\u00A0: paiement reçu. Il est peut-être parti.",
    ]);
  });
});

describe("formule de la situation (CA10)", () => {
  const planTextOf = (status: Partial<AdminProfessionalRecord["status"]>) =>
    toProfessionalRecordView(record({ status: { ...record().status, ...status } })).situation.planText;

  it("formule du jour, puis changement à venir : le dernier jour d'avant, compris", () => {
    expect(planTextOf({})).toBe("Formule\u00A0: Avec visio");
    expect(planTextOf({ plan: "WITHOUT_VIDEO", isVideoIncluded: false })).toBe("Formule\u00A0: Sans visio");
    // Essai déjà suivi d'un paiement : `plan` est vide, la formule se lit quand même.
    expect(
      planTextOf({ plan: null, nextVideoChange: { startsOn: day("2027-02-05"), isVideoIncluded: false } }),
    ).toBe("Formule\u00A0: Avec visio jusqu'au 4 février 2027, puis Sans visio");
    expect(
      planTextOf({
        plan: "WITHOUT_VIDEO",
        isVideoIncluded: false,
        nextVideoChange: { startsOn: day("2027-03-05"), isVideoIncluded: true },
      }),
    ).toBe("Formule\u00A0: Sans visio jusqu'au 4 mars 2027, puis Avec visio");
  });

  it("essai sans paiement : visio comprise ; sans paiement ailleurs, pas ouvert ou en suppression : rien", () => {
    const unpaid = { plan: null, hasValidPayment: false };
    expect(planTextOf({ ...unpaid, state: "TRIAL" })).toBe("Visio comprise pendant l'essai");
    for (const state of ["GRACE", "SUSPENDED_UNPAID", "SUSPENDED_MANUALLY"] as const) {
      expect(planTextOf({ ...unpaid, state }), state).toBeNull();
    }
    expect(planTextOf({ ...unpaid, state: "NOT_OPEN", dueOn: null })).toBeNull();
    expect(planTextOf({ state: "DELETING" })).toBeNull();
  });
});

describe("actions possibles (059-m, CA8 et CA11)", () => {
  it("« Noter un paiement » : jamais avant l'ouverture ni en suppression ; suspendu à la main, oui", () => {
    const canRecord = (state: SubscriptionStatus["state"], dueOn: number | null) =>
      toProfessionalRecordView(record({ status: { ...record().status, state, dueOn } })).canRecordPayment;
    expect(canRecord("NOT_OPEN", null)).toBe(false);
    expect(canRecord("SUSPENDED_MANUALLY", null)).toBe(false);
    expect(canRecord("DELETING", day("2027-02-04"))).toBe(false);
    for (const state of ["TRIAL", "ACTIVE", "GRACE", "SUSPENDED_UNPAID", "SUSPENDED_MANUALLY"] as const) {
      expect(canRecord(state, day("2027-02-04"))).toBe(true);
    }
  });

  it("actions secondaires, dans l'ordre de l'écran ; « Suspendre » ou « Réactiver », jamais les deux (059-n)", () => {
    const actionsOf = (status: Partial<SubscriptionStatus>, isManuallySuspended = false) =>
      toProfessionalRecordView(
        record({
          status: { ...record().status, ...status },
          facts: { isManuallySuspended } as AdminProfessionalRecord["facts"],
        }),
      ).secondaryActions;
    const closed = { plan: "WITHOUT_VIDEO", isVideoIncluded: false } as const;
    const closing = { nextVideoChange: { startsOn: day("2027-02-05"), isVideoIncluded: false } };
    expect(actionsOf(closed)).toEqual(["ACTIVATE_VIDEO", "EXTEND", "SUSPEND"]);
    // Essai déjà suivi d'un paiement « Sans visio » : `plan` est vide, la visio va fermer.
    expect(actionsOf({ plan: null, ...closing })).toEqual(["ACTIVATE_VIDEO", "EXTEND", "SUSPEND"]);
    expect(actionsOf({})).toEqual(["EXTEND", "SUSPEND"]);
    for (const state of ["TRIAL", "GRACE", "SUSPENDED_UNPAID"] as const) {
      expect(actionsOf({ ...closed, state }), state).toEqual(["EXTEND", "SUSPEND"]);
    }
    expect(actionsOf({ state: "NOT_OPEN", dueOn: null })).toEqual(["SUSPEND"]);
    expect(actionsOf({ ...closed, state: "SUSPENDED_MANUALLY" }, true)).toEqual(["REACTIVATE"]);
    expect(actionsOf({ state: "SUSPENDED_MANUALLY", dueOn: null }, true)).toEqual(["REACTIVATE"]);
    expect(actionsOf({ state: "DELETING" }, true)).toEqual([]);
    expect(actionsOf({ state: "DELETING" })).toEqual([]);
  });

  it("« Annuler cette ligne » sur la seule ligne désignée par la base", () => {
    const entries = [EXTENSION, PAYMENT];
    const voidable = (voidableEntryId: string | null) =>
      toProfessionalRecordView(record({ entries, voidableEntryId }))
        .history.filter(({ isVoidable }) => isVoidable)
        .map(({ key }) => key);
    expect(voidable(EXTENSION.id)).toEqual([EXTENSION.id]);
    expect(voidable(null)).toEqual([]);
  });
});

describe("historique (CA4)", () => {
  it("le plus récent d'abord, suspensions et réactivations à leur date", () => {
    const { history } = toProfessionalRecordView(
      record({
        entries: [
          { ...PAYMENT, id: "2", number: 2, months: 12, recordedAt: at("2027-02-05T10:00") },
          { ...EXTENSION, id: "1", days: 1, recordedAt: at("2027-02-01T10:00") },
        ],
        suspensions: [
          {
            id: "s",
            suspendedAt: at("2027-02-03T10:00"),
            liftedAt: at("2027-02-03T10:00"),
            reason: "Litige",
            suspendedEffect: effect("2027-03-04", "2027-03-04"),
            liftedEffect: null,
          },
        ],
      }),
    );
    expect(history.map(({ dateText, title, quote }) => [dateText, title, quote])).toEqual([
      ["5 février 2027", "Paiement · 1\u00A0an · avec visio", null],
      ["3 février 2027", "Réactivation", null],
      ["3 février 2027", "Suspension", "Litige"],
      ["1er février 2027", "Prolongation · 1\u00A0jour", "Virement annoncé"],
    ]);
    // Suspendre ne change pas l'échéance : une seule date.
    expect(history[2]!.dueText).toBe("Échéance\u00A0: 4 mars 2027");
  });

  it("paiement : montant à deux décimales, moyen, réception, note, échéance avant et après", () => {
    const { history } = toProfessionalRecordView(
      record({
        entries: [
          { ...PAYMENT, note: "Reçu en main propre", recordedEffect: effect("2027-02-04", "2027-03-04") },
        ],
      }),
    );
    expect(history).toEqual([
      {
        key: "paiement",
        dateText: "2 février 2027",
        title: "Paiement · 1\u00A0mois · avec visio",
        lines: ["1\u202F234,00\u00A0DH · Virement", "Reçu le 1er février 2027"],
        dueText: "Échéance\u00A0: 4 février 2027 → 4 mars 2027",
        quote: "Reçu en main propre",
        voided: null,
        isVoidable: false,
      },
    ]);
  });

  it("ligne annulée : à sa place, avec la date, le motif et l'effet de l'annulation", () => {
    const { history } = toProfessionalRecordView(
      record({
        entries: [
          {
            ...EXTENSION,
            voidedAt: at("2027-02-06T10:00"),
            voidReason: "Durée fausse",
            recordedEffect: effect("2027-02-04", "2027-02-11"),
            voidedEffect: effect("2027-02-11", "2027-02-04"),
          },
        ],
      }),
    );
    expect(history).toMatchObject([
      {
        dateText: "Noté le 2 février 2027",
        dueText: "Échéance\u00A0: 4 février 2027 → 11 février 2027",
        quote: "Virement annoncé",
        voided: {
          dateText: "Annulé le 6 février 2027",
          dueText: "Échéance\u00A0: 11 février 2027 → 4 février 2027",
          quote: "Durée fausse",
        },
      },
    ]);
  });

  it("visio activée : effet et motif ; annulée, l'effet inverse ; effet absent du journal, l'écran tient (CA10)", () => {
    const activation: Entry = { ...EXTENSION, kind: "VIDEO_ACTIVATED", days: null, reason: "Complément" };
    const { history } = toProfessionalRecordView(
      record({
        entries: [
          activation,
          { ...activation, id: "annulée", voidedAt: at("2027-02-06T10:00"), voidReason: "Erreur" },
        ],
      }),
    );
    const line = {
      title: "Visio activée",
      lines: ["Sans visio → Avec visio"],
      quote: "Complément",
      dueText: null,
    };
    expect(history).toMatchObject([
      { ...line, voided: null },
      { ...line, voided: { lines: ["Avec visio → Sans visio"], quote: "Erreur" } },
    ]);
  });
});
