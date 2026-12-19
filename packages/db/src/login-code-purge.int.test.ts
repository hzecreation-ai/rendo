import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { deleteExpiredVerifications } from "./login-code-purge";

// Ticket 037 : la purge quotidienne efface les codes de connexion expirés (« effacée dans les 24 heures »).
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

describe("purge des codes de connexion expirés", () => {
  it("efface les codes dont l'échéance est passée ou atteinte, et garde les codes encore valables", async () => {
    // Date du passé : les codes des autres tests (valables maintenant) ne sont jamais touchés.
    const now = new Date("2020-01-02T03:00:00Z");
    const tag = randomUUID();
    await db.verification.createMany({
      data: [
        {
          identifier: `sign-in-otp-passe-${tag}`,
          value: "empreinte",
          expiresAt: new Date("2020-01-01T10:05:00Z"),
        },
        { identifier: `sign-in-otp-pile-${tag}`, value: "empreinte", expiresAt: now },
        {
          identifier: `sign-in-otp-valable-${tag}`,
          value: "empreinte",
          expiresAt: new Date("2020-01-02T03:04:00Z"),
        },
      ],
    });

    expect(await deleteExpiredVerifications(db, now)).toBeGreaterThanOrEqual(2);

    expect(await db.verification.count({ where: { identifier: { endsWith: tag } } })).toBe(1);
    expect(await db.verification.count({ where: { identifier: `sign-in-otp-valable-${tag}` } })).toBe(1);
    await db.verification.deleteMany({ where: { identifier: { endsWith: tag } } });
  });
});
