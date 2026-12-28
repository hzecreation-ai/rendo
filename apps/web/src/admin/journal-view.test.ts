import type { AdminJournalAction } from "@rdv/db";
import { describe, expect, it } from "vitest";
import { readJournalCursor, toJournalView } from "./journal-view";

const day = (text: string) => Date.parse(`${text}T00:00:00Z`);

const PAYMENT: AdminJournalAction = {
  id: "action-1",
  occurredAt: new Date("2027-02-16T10:05:00Z"),
  kind: "PAYMENT_RECORDED",
  professional: { id: "pro-1", displayName: "Nadia Tazi" },
  isAccountErased: false,
  entry: { kind: "PAYMENT", plan: "WITHOUT_VIDEO", months: 1, days: null },
  reason: null,
  dueBefore: day("2027-02-04"),
  dueAfter: day("2027-03-04"),
  statusBefore: "GRACE",
  statusAfter: "ACTIVE",
};
const ACCESS: AdminJournalAction = {
  ...PAYMENT,
  kind: "ACCESS_GRANTED",
  professional: null,
  entry: null,
  dueBefore: null,
  dueAfter: null,
  statusBefore: null,
  statusAfter: null,
};

const itemOf = (action: AdminJournalAction) =>
  toJournalView({ actions: [action], hasNewer: false, hasOlder: false }).items[0]!;

describe("journal (059-l, CA7)", () => {
  it("date et heure du Maroc, action, professionnel, valeurs avant et après", () => {
    expect(itemOf(PAYMENT)).toEqual({
      key: "action-1",
      momentText: "16 février 2027, 10\u00A0h\u00A005",
      title: "Paiement · 1\u00A0mois · sans visio",
      professional: { name: "Nadia Tazi", href: "/admin/professionnels/pro-1" },
      changes: ["Échéance\u00A0: 4 février 2027 → 4 mars 2027", "En grâce → Actif"],
      quote: null,
    });
  });

  it("suspension : l'état change, pas l'échéance ; motif cité", () => {
    const suspension: AdminJournalAction = {
      ...PAYMENT,
      kind: "SUSPENDED",
      entry: null,
      reason: "Page trompeuse",
      dueBefore: PAYMENT.dueAfter,
      statusBefore: "ACTIVE",
      statusAfter: "SUSPENDED_MANUALLY",
    };
    expect(itemOf(suspension)).toMatchObject({
      title: "Suspension",
      changes: ["Actif → Suspendu à la main"],
      quote: "Page trompeuse",
    });
  });

  it.each([
    ["ACCESS_GRANTED", "Accès ouvert"],
    ["CODE_REFUSED", "Code refusé"],
    ["SECOND_FACTOR_SET_UP", "Second facteur mis en place"],
  ] as const)("accès %s : ni professionnel, ni valeur", (kind, title) => {
    expect(itemOf({ ...ACCESS, kind })).toMatchObject({
      title,
      professional: null,
      changes: [],
      quote: null,
    });
  });

  it.each([
    ["ENTRY_VOIDED", "Ligne annulée"],
    ["REACTIVATED", "Réactivation"],
    ["VIDEO_ACTIVATED", "Visio activée"],
  ] as const)("%s : « %s »", (kind, title) => {
    expect(itemOf({ ...PAYMENT, kind }).title).toBe(title);
  });

  it("visio activée, puis annulée : la formule avant et après, avec le motif (CA10)", () => {
    const activation: AdminJournalAction = {
      ...PAYMENT,
      kind: "VIDEO_ACTIVATED",
      entry: { kind: "VIDEO_ACTIVATED", plan: null, months: null, days: null },
      reason: "Complément",
      dueBefore: PAYMENT.dueAfter,
      statusBefore: "ACTIVE",
    };
    expect(itemOf(activation)).toMatchObject({
      title: "Visio activée",
      changes: ["Sans visio → Avec visio"],
      quote: "Complément",
    });
    expect(itemOf({ ...activation, kind: "ENTRY_VOIDED", reason: "Erreur" })).toMatchObject({
      title: "Ligne annulée",
      changes: ["Avec visio → Sans visio"],
      quote: "Erreur",
    });
    // Annuler un paiement ne dit rien de la formule.
    expect(itemOf({ ...PAYMENT, kind: "ENTRY_VOIDED" }).changes).toEqual([
      "Échéance\u00A0: 4 février 2027 → 4 mars 2027",
      "En grâce → Actif",
    ]);
  });

  it("compte effacé : ni lien ni motif ; la durée effacée avec la ligne n'est pas inventée", () => {
    const erased: AdminJournalAction = {
      ...PAYMENT,
      kind: "EXTENSION_GRANTED",
      professional: null,
      isAccountErased: true,
      entry: null,
      reason: "Ne doit pas sortir",
    };
    expect(itemOf(erased)).toMatchObject({
      title: "Prolongation",
      professional: { name: "Compte effacé", href: null },
      quote: null,
    });
    const entry = { kind: "EXTENSION" as const, plan: null, months: null, days: 7 };
    expect(itemOf({ ...erased, entry }).title).toBe("Prolongation · 7\u00A0jours");
  });

  it("liens entre les pages : repérés par la première et la dernière action montrées", () => {
    const actions = [PAYMENT, { ...ACCESS, id: "action-2" }];
    expect(toJournalView({ actions, hasNewer: true, hasOlder: true })).toMatchObject({
      newerHref: "/admin/journal?apres=action-1",
      olderHref: "/admin/journal?avant=action-2",
    });
    expect(toJournalView({ actions, hasNewer: false, hasOlder: false })).toMatchObject({
      newerHref: null,
      olderHref: null,
    });
    expect(toJournalView({ actions: [], hasNewer: false, hasOlder: false }).items).toEqual([]);
  });

  it("page demandée : lue dans l'adresse ; paramètre répété ou absent, la première", () => {
    expect(readJournalCursor({ avant: "x" })).toEqual({ olderThan: "x" });
    expect(readJournalCursor({ apres: "x" })).toEqual({ newerThan: "x" });
    expect(readJournalCursor({ avant: ["x", "y"] })).toBeNull();
    expect(readJournalCursor({})).toBeNull();
  });
});
