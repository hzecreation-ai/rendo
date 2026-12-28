import { type DbClient, createDbClient } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
  testPaymentData,
  unreachableDatabaseUrl,
  withoutSubscriptionTables,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readShownSubscription, readSubscriptionPage } from "./pro-subscription";

// Ticket 059-j, CA2, CA3, CA6 et CA8 : ce que l'espace du professionnel lit de son abonnement, dans une vraie base.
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

/** Réglages fictifs, reconnaissables s'ils passaient dans ce qui est lu. */
const OPEN = {
  SUBSCRIPTION_STARTS_ON: "2026-12-01",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "770001",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "770002",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "770003",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "770004",
  SUBSCRIPTION_INSTRUCTIONS_FR: "Consignes fictives",
  SUBSCRIPTION_INSTRUCTIONS_AR: "تعليمات وهمية",
};
const CREATED_AT = new Date("2027-01-05T12:00:00Z");
const NOW = new Date("2027-02-01T12:00:00Z");

async function newProfessional(): Promise<string> {
  const { id } = await createTestProfessional(db);
  await db.professional.update({ where: { id }, data: { createdAt: CREATED_AT } });
  return id;
}

describe("abonnement montré au professionnel", () => {
  it("pas ouvert : caché, sauf suspendu à la main", async () => {
    const id = await newProfessional();
    const options = { db, environment: {} };
    expect(await readShownSubscription(id, NOW, options)).toEqual({ kind: "HIDDEN" });
    expect(await readSubscriptionPage(id, NOW, options)).toEqual({ kind: "HIDDEN" });

    await suspendTestProfessional(db, id);
    expect(await readSubscriptionPage(id, NOW, options)).toMatchObject({
      kind: "SHOWN",
      status: { state: "SUSPENDED_MANUALLY", dueOn: null },
      hasSentInstructions: false,
    });
  });

  it("un réglage illisible : caché", async () => {
    const environment = { ...OPEN, SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "12,50" };
    const id = await newProfessional();
    expect(await readShownSubscription(id, NOW, { db, environment })).toEqual({ kind: "HIDDEN" });
  });

  it("ouvert : son état seulement ; ni prix, ni consignes, ni motif", async () => {
    const id = await newProfessional();
    const other = await newProfessional();
    await db.subscriptionEntry.create({ data: testPaymentData(other) });
    await suspendTestProfessional(db, other);
    const options = { db, environment: OPEN };
    const own = await readSubscriptionPage(id, NOW, options);
    expect(own).toMatchObject({
      kind: "SHOWN",
      status: { state: "TRIAL", dueOn: Date.UTC(2027, 1, 4) },
      hasSentInstructions: false,
    });
    expect(JSON.stringify([own, await readSubscriptionPage(other, NOW, options)])).not.toMatch(
      /77000|Consignes|تعليمات|reason|note|amount/i,
    );
  });

  it("consignes parties pour cette échéance, puis échéance repoussée : plus annoncées", async () => {
    const id = await newProfessional();
    await db.subscriptionNotice.create({
      data: { professionalId: id, kind: "REMINDER_7", eventKey: "2027-02-04", status: "SENT", attempts: 1 },
    });
    const options = { db, environment: OPEN };
    expect(await readSubscriptionPage(id, NOW, options)).toMatchObject({ hasSentInstructions: true });
    await db.subscriptionEntry.create({
      data: { ...testPaymentData(id), recordedAt: NOW, receivedOn: new Date("2027-02-01") },
    });
    expect(await readSubscriptionPage(id, NOW, options)).toMatchObject({
      status: { state: "ACTIVE" },
      hasSentInstructions: false,
    });
  });

  it("lecture impossible : dite si l'abonnement est ouvert, cachée sinon ; rien de la base au journal (CA8)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await newProfessional();
    await withoutSubscriptionTables(db, async () => {
      expect(await readShownSubscription(id, NOW, { db, environment: OPEN })).toEqual({ kind: "FAILED" });
      expect(await readSubscriptionPage(id, NOW, { db, environment: OPEN })).toEqual({ kind: "FAILED" });
      expect(await readSubscriptionPage(id, NOW, { db, environment: {} })).toEqual({ kind: "HIDDEN" });
    });
    const unreachable = createDbClient(unreachableDatabaseUrl);
    expect(await readShownSubscription(id, NOW, { db: unreachable, environment: OPEN })).toEqual({
      kind: "FAILED",
    });
    await unreachable.$disconnect();
    expect(log).toHaveBeenCalledTimes(4);
    expect(JSON.stringify(log.mock.calls)).not.toContain(id);
    log.mockRestore();
  });

  it("suivi des envois illisible : la page le dit, elle n'invente pas « pas encore envoyé »", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await newProfessional();
    const broken = new Proxy(db, {
      get: (target, key) =>
        key === "subscriptionNotice"
          ? { findFirst: () => Promise.reject(new Error("panne")) }
          : Reflect.get(target, key),
    });
    expect(await readSubscriptionPage(id, NOW, { db: broken, environment: OPEN })).toEqual({
      kind: "FAILED",
    });
    log.mockRestore();
  });
});
