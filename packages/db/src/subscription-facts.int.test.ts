import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { loadSubscriptionFacts } from "./subscription-facts";
import {
  createTestProfessional,
  testExtensionData,
  testPaymentData,
  testVideoActivationData,
} from "./testing";

// Ticket 059-b, CA4 : faits d'abonnement lus par le calcul de l'état.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

describe("loadSubscriptionFacts (ticket 059-b, CA4)", () => {
  it("sans ligne ni suspension : la date de création seule", async () => {
    const pro = await createTestProfessional(db);
    expect(await loadSubscriptionFacts(db, pro.id)).toEqual({
      createdAt: pro.createdAt,
      deletionRequestedAt: null,
      entries: [],
      openSuspension: null,
    });
  });

  it("rend toutes les lignes dans l'ordre noté, la suspension ouverte et la demande de suppression, sans texte libre ni montant", async () => {
    const pro = await createTestProfessional(db);
    const other = await createTestProfessional(db);
    const deletionRequestedAt = new Date("2030-05-20T10:00:00Z");
    const voidedAt = new Date("2030-05-04T10:00:00Z");
    // `recordedAt` va à rebours : c'est `number` qui donne l'ordre.
    const payment = await db.subscriptionEntry.create({
      data: testPaymentData(pro.id, {
        plan: "WITHOUT_VIDEO",
        months: 12,
        note: "Note",
        recordedAt: new Date("2030-05-03T10:00:00Z"),
        voidedAt,
        voidReason: "Erreur",
      }),
    });
    await db.subscriptionEntry.create({ data: testPaymentData(other.id) });
    const extension = await db.subscriptionEntry.create({
      data: testExtensionData(pro.id, { recordedAt: new Date("2030-05-01T10:00:00Z") }),
    });
    const activation = await db.subscriptionEntry.create({ data: testVideoActivationData(pro.id) });
    await db.subscriptionSuspension.create({
      data: {
        professionalId: pro.id,
        reason: "Première",
        suspendedAt: new Date("2030-05-05T10:00:00Z"),
        liftedAt: new Date("2030-05-06T10:00:00Z"),
      },
    });
    const open = await db.subscriptionSuspension.create({
      data: { professionalId: pro.id, reason: "Seconde", suspendedAt: new Date("2030-05-07T10:00:00Z") },
    });
    await db.professional.update({ where: { id: pro.id }, data: { deletionRequestedAt } });

    // Égalité stricte : ni montant, ni moyen, ni note, ni motif.
    expect(await loadSubscriptionFacts(db, pro.id)).toStrictEqual({
      createdAt: pro.createdAt,
      deletionRequestedAt,
      entries: [
        {
          id: payment.id,
          number: payment.number,
          recordedAt: payment.recordedAt,
          voidedAt,
          kind: "PAYMENT",
          plan: "WITHOUT_VIDEO",
          months: 12,
          receivedOn: Date.UTC(2030, 4, 2),
        },
        {
          id: extension.id,
          number: extension.number,
          recordedAt: extension.recordedAt,
          voidedAt: null,
          kind: "EXTENSION",
          days: 10,
        },
        {
          id: activation.id,
          number: activation.number,
          recordedAt: activation.recordedAt,
          voidedAt: null,
          kind: "VIDEO_ACTIVATED",
        },
      ],
      openSuspension: { id: open.id, suspendedAt: open.suspendedAt },
    });
  });

  it("lit dans une transaction ce qu'elle vient d'écrire", async () => {
    const pro = await createTestProfessional(db);
    const kinds = await db.$transaction(async (tx) => {
      await tx.subscriptionEntry.create({ data: testPaymentData(pro.id) });
      return (await loadSubscriptionFacts(tx, pro.id))?.entries.map((entry) => entry.kind);
    });
    expect(kinds).toEqual(["PAYMENT"]);
  });

  it.each([
    ["inconnu", randomUUID()],
    ["mal formé", "pas-un-identifiant"],
  ])("identifiant %s : rien", async (_label, professionalId) => {
    expect(await loadSubscriptionFacts(db, professionalId)).toBeNull();
  });
});
