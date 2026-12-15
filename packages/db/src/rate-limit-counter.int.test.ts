import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { deleteExpiredRateLimitCounters, incrementRateLimitCounter } from "./rate-limit-counter";

// Ticket 008, CA6 : compteurs de la limitation de débit, sur la base jetable migrée.
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

const windowStart = new Date("2026-12-15T10:00:00Z");
const expiresAt = new Date("2026-12-15T10:15:00Z");

describe("compteur de limitation de débit", () => {
  it("compte 1, 2, 3 dans la même fenêtre", async () => {
    const key = `test:${randomUUID()}`;
    const counts = [];
    for (let i = 0; i < 3; i += 1) {
      counts.push(await incrementRateLimitCounter(db, { key, windowStart, expiresAt }));
    }
    expect(counts).toEqual([1, 2, 3]);
  });

  it("repart de 1 dans une nouvelle fenêtre, et pour une autre clé", async () => {
    const key = `test:${randomUUID()}`;
    await incrementRateLimitCounter(db, { key, windowStart, expiresAt });
    const nextWindow = new Date("2026-12-15T10:15:00Z");
    expect(
      await incrementRateLimitCounter(db, {
        key,
        windowStart: nextWindow,
        expiresAt: new Date("2026-12-15T10:30:00Z"),
      }),
    ).toBe(1);
    expect(await incrementRateLimitCounter(db, { key: `${key}-autre`, windowStart, expiresAt })).toBe(1);
  });

  it("ne perd aucun comptage quand 20 demandes arrivent en même temps", async () => {
    const key = `test:${randomUUID()}`;
    const counts = await Promise.all(
      Array.from({ length: 20 }, () => incrementRateLimitCounter(db, { key, windowStart, expiresAt })),
    );
    expect([...counts].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("efface les compteurs dont la fenêtre est finie, et garde les autres", async () => {
    const oldKey = `test:${randomUUID()}`;
    const currentKey = `test:${randomUUID()}`;
    await incrementRateLimitCounter(db, {
      key: oldKey,
      windowStart: new Date("2020-01-01T00:00:00Z"),
      expiresAt: new Date("2020-01-01T00:15:00Z"),
    });
    await incrementRateLimitCounter(db, {
      key: currentKey,
      windowStart: new Date("2099-01-01T00:00:00Z"),
      expiresAt: new Date("2099-01-01T00:15:00Z"),
    });
    expect(await deleteExpiredRateLimitCounters(db, new Date("2026-12-15T10:00:00Z"))).toBeGreaterThan(0);
    expect(await db.rateLimitCounter.count({ where: { key: oldKey } })).toBe(0);
    expect(await db.rateLimitCounter.count({ where: { key: currentKey } })).toBe(1);
  });
});
