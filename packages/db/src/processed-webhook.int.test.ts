import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { deleteOldProcessedWebhooks } from "./processed-webhook";

// BUG-031, CA5 : la trace d'un événement de webhook est gardée 14 jours, puis effacée par la purge quotidienne.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

describe("purge des événements de webhook déjà traités (CA5)", () => {
  it.each([
    { provider: "WHATSAPP", kind: "STATUS" },
    { provider: "LIVEKIT", kind: "LIVEKIT_EVENT" },
  ] as const)("$provider : efface à 14 jours, garde à 13 jours", async ({ provider, kind }) => {
    // Dates du passé lointain : les lignes des autres tests (reçues maintenant) ne sont jamais touchées.
    const now = new Date("2020-01-20T03:00:00Z");
    const tag = randomUUID();
    await db.processedWebhook.createMany({
      data: [
        { name: "15-jours", receivedAt: new Date("2020-01-05T03:00:00Z") },
        { name: "14-jours", receivedAt: new Date("2020-01-06T03:00:00Z") },
        { name: "14-jours-moins-1-ms", receivedAt: new Date("2020-01-06T03:00:00.001Z") },
        { name: "13-jours", receivedAt: new Date("2020-01-07T03:00:00Z") },
      ].map(({ name, receivedAt }) => ({ provider, kind, externalId: `${tag}-${name}`, receivedAt })),
    });

    expect(await deleteOldProcessedWebhooks(db, now)).toBe(2);

    const left = await db.processedWebhook.findMany({
      where: { externalId: { startsWith: tag } },
      select: { externalId: true },
      orderBy: { receivedAt: "asc" },
    });
    expect(left.map((row) => row.externalId)).toEqual([`${tag}-14-jours-moins-1-ms`, `${tag}-13-jours`]);
    await db.processedWebhook.deleteMany({ where: { externalId: { startsWith: tag } } });
  });
});
