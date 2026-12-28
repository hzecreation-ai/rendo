import { randomUUID } from "node:crypto";
import { type DbClient, createDbClient, eraseDueAccountsForJob, forAdmin } from "@rdv/db";
import {
  SUBSCRIPTION_NOT_OPEN,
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

const pay = (
  id: string,
  date: string,
  months: 1 | 12,
  receivedOn = date,
  plan: "WITHOUT_VIDEO" | "WITH_VIDEO" = "WITHOUT_VIDEO",
) =>
  forAdmin(db).recordPayment(on(date), id, {
    submissionKey: randomUUID(),
    plan,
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

const activate = (id: string, date: string) =>
  forAdmin(db).activateVideo(on(date), id, { submissionKey: randomUUID(), reason: "Complément" });

/**
 * Situation d'un jour, à sa première et à sa dernière milliseconde (le Maroc est à l'heure GMT) : état, échéance,
 * formule. La liste, qui lit `shownPlan`, doit donner la même formule du jour.
 */
async function readSituation(id: string, date: string, opening = SUBSCRIPTION_OPEN) {
  const [first, last] = await Promise.all(
    ["00:00:00.000", "23:59:59.999"].map(async (time) => {
      const context = { opening, now: new Date(`${date}T${time}Z`) };
      const record = (await forAdmin(db).findProfessional(id, context))!;
      const { statusText, dueText, planText } = toProfessionalRecordView(record).situation;
      const row = (await forAdmin(db).listProfessionals(context)).find((line) => line.id === id)!;
      const shown = { WITH_VIDEO: "Avec visio", WITHOUT_VIDEO: "Sans visio" };
      if (planText?.startsWith("Formule")) {
        expect(plain(planText)).toContain(`Formule : ${shown[row.shownPlan!]}`);
      } else if (record.status.state !== "DELETING") {
        expect(row.shownPlan).toBeNull();
      }
      return [statusText, plain(dueText), plain(planText)];
    }),
  );
  expect(last, `${date}, fin du jour`).toEqual(first);
  return first;
}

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

describe("formule de la situation, comparée à un calcul à la main (CA10)", () => {
  const TRIAL_PLAN = "Visio comprise pendant l'essai";
  const WITH = "Formule : Avec visio";
  const WITHOUT = "Formule : Sans visio";
  const until = (date: string) => `Formule : Avec visio jusqu'au ${date}, puis Sans visio`;
  const due = (date: string) => `Échéance : ${date}`;

  async function expectSituations(id: string, expected: [string, string, string, string | null][]) {
    for (const [date, ...situation] of expected) {
      expect(await readSituation(id, date), date).toEqual(situation);
    }
  }

  it("essai seul, puis prolongé ; après la grâce, la prolongation reprend l'essai", async () => {
    const id = await createPro("Formule essai");
    await expectSituations(id, [
      ["2027-01-05", "Essai", due("4 février 2027"), TRIAL_PLAN],
      ["2027-02-04", "Essai", due("4 février 2027"), TRIAL_PLAN],
      ["2027-02-05", "En grâce", due("4 février 2027"), null],
      ["2027-02-11", "En grâce", due("4 février 2027"), null],
      ["2027-02-12", "Suspendu (impayé)", due("4 février 2027"), null],
    ]);
    await extend(id, "2027-02-20", 10);
    await expectSituations(id, [
      ["2027-02-20", "Essai", due("2 mars 2027"), TRIAL_PLAN],
      ["2027-03-02", "Essai", due("2 mars 2027"), TRIAL_PLAN],
      ["2027-03-03", "En grâce", due("2 mars 2027"), null],
    ]);
  });

  it("payé sans visio pendant l'essai, prolongé, jusqu'à la suspension pour impayé", async () => {
    const id = await createPro("Formule essai payé");
    await pay(id, "2027-01-20", 1);
    await extend(id, "2027-01-25", 10);
    const dueText = due("14 mars 2027");
    await expectSituations(id, [
      ["2027-01-25", "Actif", dueText, until("4 février 2027")],
      ["2027-02-04", "Actif", dueText, until("4 février 2027")],
      ["2027-02-05", "Actif", dueText, WITHOUT],
      ["2027-03-14", "Actif", dueText, WITHOUT],
      ["2027-03-15", "En grâce", dueText, WITHOUT],
      ["2027-03-21", "En grâce", dueText, WITHOUT],
      ["2027-03-22", "Suspendu (impayé)", dueText, WITHOUT],
    ]);
  });

  it("renouvellements qui changent la formule deux fois : seul le prochain changement est dit", async () => {
    const id = await createPro("Formule renouvelée");
    await pay(id, "2027-01-20", 1, "2027-01-20", "WITH_VIDEO"); // jusqu'au 4 mars
    await expectSituations(id, [["2027-02-04", "Actif", due("4 mars 2027"), WITH]]);
    await pay(id, "2027-03-01", 1); // sans visio du 5 mars au 4 avril
    await pay(id, "2027-03-02", 1, "2027-03-02", "WITH_VIDEO"); // avec visio du 5 avril au 4 mai
    const dueText = due("4 mai 2027");
    const back = "Formule : Sans visio jusqu'au 4 avril 2027, puis Avec visio";
    await expectSituations(id, [
      ["2027-03-02", "Actif", dueText, until("4 mars 2027")],
      ["2027-03-04", "Actif", dueText, until("4 mars 2027")],
      ["2027-03-05", "Actif", dueText, back],
      ["2027-04-04", "Actif", dueText, back],
      ["2027-04-05", "Actif", dueText, WITH],
      ["2027-05-05", "En grâce", dueText, WITH],
      ["2027-05-12", "Suspendu (impayé)", dueText, WITH],
    ]);
  });

  it("visio activée puis annulée, après l'essai et pendant un essai déjà payé", async () => {
    const id = await createPro("Formule activée");
    await pay(id, "2027-01-20", 1);
    const during = await activate(id, "2027-01-25");
    await expectSituations(id, [["2027-01-25", "Actif", due("4 mars 2027"), WITH]]);
    await cancel(id, "2027-01-26", during.targetId);
    await expectSituations(id, [
      ["2027-01-26", "Actif", due("4 mars 2027"), until("4 février 2027")],
      ["2027-02-14", "Actif", due("4 mars 2027"), WITHOUT],
    ]);
    const after = await activate(id, "2027-02-15");
    await expectSituations(id, [
      ["2027-02-15", "Actif", due("4 mars 2027"), WITH],
      ["2027-03-05", "En grâce", due("4 mars 2027"), WITH],
    ]);
    await cancel(id, "2027-02-16", after.targetId);
    await expectSituations(id, [["2027-02-16", "Actif", due("4 mars 2027"), WITHOUT]]);
  });

  it("paiement annulé, puis payé sans visio pendant la grâce : la visio ferme le jour même", async () => {
    const id = await createPro("Formule paiement annulé");
    const wrong = await pay(id, "2027-01-20", 12, "2027-01-20", "WITH_VIDEO");
    await cancel(id, "2027-01-21", wrong.targetId);
    await expectSituations(id, [
      ["2027-01-21", "Essai", due("4 février 2027"), TRIAL_PLAN],
      ["2027-02-09", "En grâce", due("4 février 2027"), null],
    ]);
    await pay(id, "2027-02-09", 1);
    await expectSituations(id, [["2027-02-09", "Actif", due("4 mars 2027"), WITHOUT]]);
  });

  it("suspendu à la main, avec et sans paiement ; en suppression ; avant l'ouverture", async () => {
    const admin = forAdmin(db);
    const paid = await createPro("Formule suspendu payé");
    await pay(paid, "2027-01-20", 1);
    await admin.suspend(on("2027-01-22"), paid, { reason: "Litige" });
    await expectSituations(paid, [
      ["2027-02-04", "Suspendu à la main", due("4 mars 2027"), until("4 février 2027")],
      ["2027-02-05", "Suspendu à la main", due("4 mars 2027"), WITHOUT],
    ]);
    const unpaid = await createPro("Formule suspendu essai");
    await admin.suspend(on("2027-01-22"), unpaid, { reason: "Litige" });
    await expectSituations(unpaid, [["2027-01-22", "Suspendu à la main", due("4 février 2027"), null]]);

    expect(await readSituation(unpaid, "2027-01-22", SUBSCRIPTION_NOT_OPEN)).toEqual([
      "Suspendu à la main",
      null,
      null,
    ]);
    const { id: notOpen } = await createTestProfessional(db, { displayName: "Formule pas ouvert" });
    expect(await readSituation(notOpen, "2027-01-22", SUBSCRIPTION_NOT_OPEN)).toEqual([
      "Pas encore ouvert",
      null,
      null,
    ]);
    await db.professional.update({
      where: { id: paid },
      data: { deletionRequestedAt: new Date("2027-01-23T09:00:00Z") },
    });
    expect(await readSituation(paid, "2027-01-24")).toEqual(["En suppression", null, null]);
  });

  it("compte effacé : le journal garde la formule des paiements ; ni nom ni motif", async () => {
    const id = await createPro("Formule compte effacé");
    const voidedPayment = await pay(id, "2027-01-18", 12, "2027-01-18", "WITH_VIDEO");
    await cancel(id, "2027-01-19", voidedPayment.targetId);
    await pay(id, "2027-01-20", 1);
    const activation = await activate(id, "2027-01-25");
    await cancel(id, "2027-01-26", activation.targetId);
    const actions = await db.adminAction.findMany({ where: { professionalId: id }, select: { id: true } });
    const ids = new Set(actions.map((action) => action.id));
    await db.professional.update({
      where: { id },
      data: { deletionRequestedAt: new Date("2027-01-27T09:00:00Z") },
    });
    await eraseDueAccountsForJob(db, new Date("2027-03-27T09:00:00Z"), (identifier) =>
      Promise.resolve(identifier),
    );
    expect(await db.professional.findUnique({ where: { id } })).toBeNull();

    const { items } = toJournalView(await forAdmin(db).listActions());
    expect(
      items
        .filter(({ key }) => ids.has(key))
        .map(({ title, professional, changes, quote }) => [
          plain(title),
          professional,
          changes.filter((text) => text.includes("visio")),
          quote,
        ]),
    ).toEqual(
      [
        ["Ligne annulée", []],
        ["Visio activée", ["Sans visio → Avec visio"]],
        ["Paiement · 1 mois · sans visio", []],
        ["Ligne annulée", []],
        ["Paiement · 1 an · avec visio", []],
      ].map(([title, changes]) => [title, { name: "Compte effacé", href: null }, changes, null]),
    );
  });
});
