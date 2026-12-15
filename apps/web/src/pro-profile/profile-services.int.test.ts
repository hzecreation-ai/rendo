import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runProfileStep } from "./profile-flow";
import { createProfileServices } from "./profile-services";

// Ticket 009 (CA4, CA5, CA6 ter, CA6 quater) : l'action de P2 branchée sur une vraie base jetable.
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

const createUser = () =>
  db.user.create({ data: { name: "", email: `pro-${randomUUID()}@example.com`, emailVerified: true } });

/** Mobile fictif (préfixe 061, toujours valide), différent à chaque appel, écrit comme on le taperait. */
const typedMobile = () => `061${String(randomInt(1_000_000, 9_999_999))}`.replace(/(\d\d)(?=\d)/g, "$1 ");

describe("P2 de bout en bout côté serveur", () => {
  it("enregistre le profil et le numéro déclaré ; User.phoneNumber reste vide", async () => {
    const user = await createUser();
    const phone = typedMobile();
    const services = createProfileServices({ db, userId: user.id, locale: "fr", log: () => {} });
    const outcome = await runProfileStep({ displayName: "Salma Idrissi", profession: "", phone }, services);
    expect(outcome).toEqual({ kind: "saved" });

    const saved = await db.professional.findUniqueOrThrow({
      where: { userId: user.id },
      include: { user: true },
    });
    expect(saved.declaredPhoneE164).toBe(`+212${phone.replace(/\s/g, "").slice(1)}`);
    expect(saved.profession).toBe("");
    expect(saved.slug).toMatch(/^salma-idrissi(-\d+)?$/);
    expect(saved.locale).toBe("fr");
    expect(saved.theme).toBe("CLAY");
    expect(saved.timeZone).toBe("Africa/Casablanca");
    expect(saved.user.phoneNumber).toBeNull();
  });

  it("numéro déjà déclaré par un autre professionnel : phoneTaken, rien n'est créé", async () => {
    const phone = typedMobile();
    const first = await createUser();
    await runProfileStep(
      { displayName: "Premier", profession: "", phone },
      createProfileServices({ db, userId: first.id, locale: "fr", log: () => {} }),
    );
    const second = await createUser();
    const outcome = await runProfileStep(
      { displayName: "Second", profession: "", phone },
      createProfileServices({ db, userId: second.id, locale: "ar", log: () => {} }),
    );
    expect(outcome).toMatchObject({ kind: "state", state: { errors: { phone: "phoneTaken" } } });
    expect(await db.professional.count({ where: { userId: second.id } })).toBe(0);
  });
});
