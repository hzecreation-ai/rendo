import { describe, expect, it, vi } from "vitest";
import type { DbClient } from "./client";
import { forProfessional } from "./professional-scope";

// BUG-001 : la relecture de `findOrCreateClient` ne se déclenche que sur une violation d'unicité.
// Sans base : un faux client Prisma qui n'expose que `client.upsert` et `client.findUnique` (et `user.findFirst`, lu
// par le rattachement au compte client du ticket 027-a : aucun compte n'a prouvé ce numéro).
const PROFESSIONAL_ID = "11111111-1111-4111-8111-111111111111";
const IDENTITY = { displayName: "Client", phoneE164: "+212610000300" };
const EXISTING = { id: "22222222-2222-4222-8222-222222222222", professionalId: PROFESSIONAL_ID };

function fakeDb(upsertError: Error, found: unknown = EXISTING) {
  const findUnique = vi.fn().mockResolvedValue(found);
  const db = {
    client: { upsert: vi.fn().mockRejectedValue(upsertError), findUnique },
    user: { findFirst: vi.fn().mockResolvedValue(null) },
  };
  return { db: db as unknown as DbClient, findUnique };
}

/** Forme d'une erreur Prisma 7 (adaptateur `pg`) portant un code PostgreSQL. */
function prismaLikeError(prismaCode: string, postgresCode: string): Error {
  return Object.assign(new Error("Prisma"), {
    code: prismaCode,
    meta: { driverAdapterError: { cause: { originalCode: postgresCode } } },
  });
}

describe("findOrCreateClient, relecture après une erreur (BUG-001)", () => {
  it("sur une violation d'unicité, relit la fiche chez ce professionnel et la renvoie", async () => {
    const { db, findUnique } = fakeDb(prismaLikeError("P2002", "23505"));
    await expect(forProfessional(db, PROFESSIONAL_ID).findOrCreateClient(IDENTITY)).resolves.toBe(EXISTING);
    expect(findUnique).toHaveBeenCalledWith({
      where: { professionalId_phoneE164: { professionalId: PROFESSIONAL_ID, phoneE164: IDENTITY.phoneE164 } },
    });
  });

  it("sur une violation d'unicité sans fiche à relire, laisse remonter l'erreur d'origine", async () => {
    const error = prismaLikeError("P2002", "23505");
    const { db } = fakeDb(error, null);
    await expect(forProfessional(db, PROFESSIONAL_ID).findOrCreateClient(IDENTITY)).rejects.toBe(error);
  });

  it.each([
    ["une contrainte de vérification (numéro mal écrit)", prismaLikeError("P2004", "23514")],
    ["une clé étrangère", prismaLikeError("P2003", "23503")],
    ["une erreur quelconque", new Error("connexion perdue")],
  ])("laisse remonter %s sans relire, même si la fiche existe", async (_label, error) => {
    const { db, findUnique } = fakeDb(error);
    await expect(forProfessional(db, PROFESSIONAL_ID).findOrCreateClient(IDENTITY)).rejects.toBe(error);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
