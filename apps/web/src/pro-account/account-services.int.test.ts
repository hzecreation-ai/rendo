import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runAccountSave } from "./account-flow";
import { createAccountServices } from "./account-services";

// Ticket 034 (CA2, CA4) : l'enregistrement de P11 branché sur une vraie base jetable.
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

/** Un professionnel prêt, avec son lien. */
async function createProfessional(displayName: string) {
  const user = await db.user.create({
    data: { name: "", email: `pro-${randomUUID()}@example.com`, emailVerified: true },
  });
  return db.professional.create({
    data: { userId: user.id, displayName, profession: "Coach", slug: `pro-${randomUUID()}` },
  });
}

describe("P11 de bout en bout côté serveur", () => {
  it("A corrige son nom et son métier : son lien ne change pas, B n'est pas touché (CA2, CA4)", async () => {
    const a = await createProfessional("Nadia Tazi");
    const b = await createProfessional("Omar Kettani");
    const outcome = await runAccountSave(
      { displayName: "Nadia El Tazi", profession: "" },
      { displayName: a.displayName, profession: a.profession },
      createAccountServices({ db, professionalId: a.id, log: () => {} }),
    );
    expect(outcome).toEqual({ kind: "saved" });

    const savedA = await db.professional.findUniqueOrThrow({ where: { id: a.id } });
    expect(savedA.displayName).toBe("Nadia El Tazi");
    expect(savedA.profession).toBe("");
    expect(savedA.slug).toBe(a.slug);
    expect(savedA.theme).toBe(a.theme);
    expect(savedA.locale).toBe(a.locale);
    expect(await db.professional.findUniqueOrThrow({ where: { id: b.id } })).toEqual(b);
  });

  it("un même envoi rejoué (double clic) a un seul effet", async () => {
    const a = await createProfessional("Salma Idrissi");
    const services = createAccountServices({ db, professionalId: a.id, log: () => {} });
    const values = { displayName: "Salma Idrissi Alami", profession: "Traductrice" };
    const current = { displayName: a.displayName, profession: a.profession };
    const outcomes = await Promise.all([
      runAccountSave(values, current, services),
      runAccountSave(values, current, services),
    ]);
    expect(outcomes).toEqual([{ kind: "saved" }, { kind: "saved" }]);
    const saved = await db.professional.findUniqueOrThrow({ where: { id: a.id } });
    expect(saved).toMatchObject({
      displayName: "Salma Idrissi Alami",
      profession: "Traductrice",
      slug: a.slug,
    });
  });

  it("professionnel disparu entre-temps : échec signalé, rien n'est créé", async () => {
    const services = createAccountServices({ db, professionalId: randomUUID(), log: () => {} });
    const outcome = await runAccountSave(
      { displayName: "Fantôme", profession: "" },
      { displayName: "Autre", profession: "" },
      services,
    );
    expect(outcome).toMatchObject({ kind: "state", state: { isSaveFailed: true } });
    expect(await db.professional.count({ where: { displayName: "Fantôme" } })).toBe(0);
  });
});
