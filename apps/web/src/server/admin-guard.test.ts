import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminAccount } from "../admin/admin-account";

const { findAdminAccount } = vi.hoisted(() => ({ findAdminAccount: vi.fn() }));
vi.mock("../admin/admin-account", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../admin/admin-account")>()),
  findAdminAccount,
}));
vi.mock("../auth/server", () => ({ getAuth: () => ({}) }));
vi.mock("@rdv/db", () => ({ getDb: () => ({}) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const { findAdminForWriting, requireAdmin, requireAdminAccount } = await import("./admin-guard");

const NOW = new Date("2026-12-28T12:00:00Z");
const accountVerified = (minutesAgo: number | null): AdminAccount => ({
  userId: "u",
  sessionId: "s",
  secondFactor: "ACTIVE",
  secondFactorId: "f",
  adminVerifiedAt: minutesAgo === null ? null : new Date(NOW.getTime() - minutesAgo * 60_000),
});

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("garde de l'administration (ticket 059-g)", () => {
  it("toute autre personne : « introuvable », par les trois gardes, jamais un renvoi vers la vérification", async () => {
    findAdminAccount.mockResolvedValue(null);
    await expect(requireAdmin("READ")).rejects.toThrow("NOT_FOUND");
    await expect(requireAdmin("WRITE")).rejects.toThrow("NOT_FOUND");
    await expect(requireAdminAccount()).rejects.toThrow("NOT_FOUND");
    await expect(findAdminForWriting()).rejects.toThrow("NOT_FOUND");
  });

  it("administrateur sans code sur cette session : renvoi vers la vérification", async () => {
    findAdminAccount.mockResolvedValue(accountVerified(null));
    await expect(requireAdmin("READ")).rejects.toThrow("REDIRECT /admin/verification");
    await expect(requireAdminAccount()).resolves.toMatchObject({ userId: "u" });
  });

  it("code de 20 minutes : lecture permise, écriture renvoyée vers la vérification", async () => {
    findAdminAccount.mockResolvedValue(accountVerified(20));
    await expect(requireAdmin("READ")).resolves.toMatchObject({ userId: "u" });
    await expect(requireAdmin("WRITE")).rejects.toThrow("REDIRECT /admin/verification");
    await expect(findAdminForWriting()).resolves.toBeNull();
  });

  it("code de 5 minutes : écriture permise", async () => {
    findAdminAccount.mockResolvedValue(accountVerified(5));
    await expect(requireAdmin("WRITE")).resolves.toMatchObject({ userId: "u" });
    await expect(findAdminForWriting()).resolves.toMatchObject({ userId: "u" });
  });

  it("code de plus de 2 heures : renvoi vers la vérification", async () => {
    findAdminAccount.mockResolvedValue(accountVerified(121));
    await expect(requireAdmin("READ")).rejects.toThrow("REDIRECT /admin/verification");
  });
});
