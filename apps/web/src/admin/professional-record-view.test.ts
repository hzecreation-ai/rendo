import type { AdminActionEffect, AdminProfessionalRecord } from "@rdv/db";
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
      { label: "Métier", value: "Coach" },
      { label: "Adresse e-mail", value: "nadia@example.com" },
      { label: "Numéro WhatsApp", value: "+212 6 12 34 56 78" },
      { label: "Langue", value: "العربية" },
      { label: "Compte créé le", value: "12 novembre 2026" },
    ]);
    expect(counters).toEqual([
      { label: "Messages WhatsApp", thisMonth: "34", allTime: "212" },
      { label: "Minutes de visio (par participant)", thisMonth: "480", allTime: "12\u202F760" },
    ]);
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

  it("e-mails non partis : nom court et jour du dernier essai, au Maroc (CA5)", () => {
    const notice = { eventKey: "2027-02-11", attempts: 1, outcome: "FAILED" as const };
    const { failedEmails } = toProfessionalRecordView(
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
        ],
      }),
    );
    expect(failedEmails.map(({ text }) => text)).toEqual([
      "E-mail non envoyé le 12 février 2027\u00A0: début de la grâce.",
      "E-mail non envoyé le 10 février 2027\u00A0: relance la veille de l'échéance.",
      "E-mail non envoyé\u00A0: abonnement ouvert.",
    ]);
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
      ["5 février 2027", "Paiement · 1\u00A0an", null],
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
        title: "Paiement · 1\u00A0mois",
        lines: ["1\u202F234,00\u00A0DH · Virement", "Reçu le 1er février 2027"],
        dueText: "Échéance\u00A0: 4 février 2027 → 4 mars 2027",
        quote: "Reçu en main propre",
        voided: null,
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
        dateText: "2 février 2027",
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

  it("visio activée et effet absent du journal : l'écran tient", () => {
    const { history } = toProfessionalRecordView(
      record({ entries: [{ ...EXTENSION, kind: "VIDEO_ACTIVATED", days: null }] }),
    );
    expect(history).toMatchObject([{ title: "Visio activée", lines: [], dueText: null }]);
  });
});
