import { randomUUID } from "node:crypto";
import { type DbClient, forAdmin, createDbClient } from "@rdv/db";
import {
  SUBSCRIPTION_OPEN,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { toJournalView } from "./journal-view";
import { toProfessionalRecordView } from "./professional-record-view";

// Ticket 059-l (revue + QA) : trois comptes suivis par les vraies actions, puis relus par la fiche et le journal. Chaque
// date attendue est calculée à la main d'après les règles de `docs/besoins.md`, partie 10.3.

let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

const on = (date: string) => ({
  actorUserId: "00000000-0000-4000-8000-000000000001",
  opening: SUBSCRIPTION_OPEN,
  now: new Date(`${date}T12:00:00Z`),
});
const plain = (text: string | null) => text?.replace(/[\u00A0\u202F]/g, " ") ?? null;

/** Profil enregistré le 5 janvier 2027 : essai jusqu'au 4 février, grâce jusqu'au 11, suspendu le 12. */
async function createPro(displayName: string): Promise<string> {
  const { id } = await createTestProfessional(db, { displayName });
  await db.professional.update({ where: { id }, data: { createdAt: new Date("2027-01-05T09:00:00Z") } });
  return id;
}

const pay = (id: string, date: string, months: 1 | 12, receivedOn = date) =>
  forAdmin(db).recordPayment(on(date), id, {
    submissionKey: randomUUID(),
    plan: "WITHOUT_VIDEO",
    months,
    amountCentimes: 100,
    method: "CASH",
    receivedOn: Date.parse(`${receivedOn}T00:00:00Z`),
    note: null,
  });
const extend = (id: string, date: string, days: number) =>
  forAdmin(db).grantExtension(on(date), id, { submissionKey: randomUUID(), days, reason: "Geste" });
const cancel = (id: string, date: string, entryId: string) =>
  forAdmin(db).voidLastEntry(on(date), id, { entryId, reason: "Erreur" });

/** Historique réduit à ce qui se calcule : jour, titre, échéance ; puis l'annulation. */
async function readHistory(id: string, date: string) {
  const record = await forAdmin(db).findProfessional(id, on(date));
  const view = toProfessionalRecordView(record!);
  return {
    due: plain(view.situation.dueText),
    plan: plain(view.situation.planText),
    status: view.situation.statusText,
    history: view.history.map(({ dateText, title, dueText, voided }) => [
      dateText,
      plain(title),
      plain(dueText),
      ...(voided ? [voided.dateText, plain(voided.dueText)] : []),
    ]),
  };
}

describe("historique et journal comparés à un calcul à la main", () => {
  it("durée fausse annulée, bonne durée, deux suspensions levées, dont une le même jour", async () => {
    const admin = forAdmin(db);
    const id = await createPro("Compte A");
    const wrong = await pay(id, "2027-01-20", 12);
    await cancel(id, "2027-01-21", wrong.targetId);
    await pay(id, "2027-01-22", 1);
    await admin.suspend(on("2027-01-23"), id, { reason: "Litige 1" });
    await admin.reactivate(on("2027-01-24"), id);
    await admin.suspend(on("2027-01-25"), id, { reason: "Litige 2" });
    await admin.reactivate(on("2027-01-25"), id);

    expect(await readHistory(id, "2027-01-26")).toEqual({
      due: "Échéance : 4 mars 2027",
      plan: "Formule : Avec visio jusqu'au 4 février 2027, puis Sans visio",
      status: "Actif",
      history: [
        ["25 janvier 2027", "Réactivation", "Échéance : 4 mars 2027"],
        ["25 janvier 2027", "Suspension", "Échéance : 4 mars 2027"],
        ["24 janvier 2027", "Réactivation", "Échéance : 4 mars 2027"],
        ["23 janvier 2027", "Suspension", "Échéance : 4 mars 2027"],
        ["22 janvier 2027", "Paiement · 1 mois · sans visio", "Échéance : 4 février 2027 → 4 mars 2027"],
        [
          "Noté le 20 janvier 2027",
          "Paiement · 1 an · sans visio",
          "Échéance : 4 février 2027 → 4 février 2028",
          "Annulé le 21 janvier 2027",
          "Échéance : 4 février 2028 → 4 février 2027",
        ],
      ],
    });
  });

  it("prolongé pendant la grâce, puis suspendu pour impayé et prolongé de ce jour, puis annulé", async () => {
    const id = await createPro("Compte B");
    await extend(id, "2027-02-09", 10);
    const late = await extend(id, "2027-02-25", 1);
    await cancel(id, "2027-02-26", late.targetId);

    expect(await readHistory(id, "2027-02-26")).toEqual({
      due: "Échéance : 14 février 2027",
      plan: null,
      status: "Suspendu (impayé)",
      history: [
        [
          "Noté le 25 février 2027",
          "Prolongation · 1 jour",
          "Échéance : 14 février 2027 → 26 février 2027",
          "Annulé le 26 février 2027",
          "Échéance : 26 février 2027 → 14 février 2027",
        ],
        ["9 février 2027", "Prolongation · 10 jours", "Échéance : 4 février 2027 → 14 février 2027"],
      ],
    });
  });

  it("payé après la suspension, visio activée, puis un an d'avance ; le journal dit la même chose", async () => {
    const admin = forAdmin(db);
    const id = await createPro("Compte C");
    await pay(id, "2027-02-20", 1);
    await admin.activateVideo(on("2027-03-01"), id, { submissionKey: randomUUID(), reason: "Complément" });
    await pay(id, "2027-03-02", 12, "2027-03-01");

    expect(await readHistory(id, "2027-03-03")).toEqual({
      due: "Échéance : 20 mars 2028",
      // Visio activée jusqu'au 20 mars ; l'année payée ensuite est sans visio.
      plan: "Formule : Avec visio jusqu'au 20 mars 2027, puis Sans visio",
      status: "Actif",
      history: [
        ["2 mars 2027", "Paiement · 1 an · sans visio", "Échéance : 20 mars 2027 → 20 mars 2028"],
        ["1er mars 2027", "Visio activée", "Échéance : 20 mars 2027"],
        ["20 février 2027", "Paiement · 1 mois · sans visio", "Échéance : 4 février 2027 → 20 mars 2027"],
      ],
    });
    const journal = toJournalView(await admin.listActions());
    expect(
      journal.items
        .filter(({ professional }) => professional?.name === "Compte C")
        .map(({ title, changes, quote }) => [plain(title), changes.map(plain), quote]),
    ).toEqual([
      ["Paiement · 1 an · sans visio", ["Échéance : 20 mars 2027 → 20 mars 2028"], null],
      ["Visio activée", ["Sans visio → Avec visio"], "Complément"],
      [
        "Paiement · 1 mois · sans visio",
        ["Échéance : 4 février 2027 → 20 mars 2027", "Suspendu (impayé) → Actif"],
        null,
      ],
    ]);
  });
});
