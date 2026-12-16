import { describe, expect, it } from "vitest";
import {
  SlotTakenError,
  isSlotOverlapError,
  isTransactionConflictError,
  isUniqueViolationError,
  translateSlotOverlap,
} from "./errors";

/** Forme d'une erreur Prisma 7 (adaptateur `pg`) constatée sur une violation de contrainte. */
function prismaLikeError(postgresCode: string): Error {
  return Object.assign(new Error("Erreur de la base"), {
    code: "P2039",
    meta: {
      modelName: "Appointment",
      driverAdapterError: {
        name: "DriverAdapterError",
        cause: { kind: "postgres", originalCode: postgresCode },
      },
    },
  });
}

describe("isSlotOverlapError", () => {
  it("reconnaît la violation de la contrainte d'exclusion (23P01)", () => {
    expect(isSlotOverlapError(prismaLikeError("23P01"))).toBe(true);
  });

  it("ignore les autres erreurs", () => {
    expect(isSlotOverlapError(prismaLikeError("23505"))).toBe(false);
    expect(isSlotOverlapError(new Error("autre"))).toBe(false);
    expect(isSlotOverlapError("23P01")).toBe(false);
    expect(isSlotOverlapError(null)).toBe(false);
  });
});

describe("translateSlotOverlap", () => {
  it("traduit le chevauchement en erreur métier et laisse passer le reste", () => {
    expect(translateSlotOverlap(prismaLikeError("23P01"))).toBeInstanceOf(SlotTakenError);
    const other = prismaLikeError("23514");
    expect(translateSlotOverlap(other)).toBe(other);
  });
});

describe("isUniqueViolationError", () => {
  it("reconnaît la violation d'unicité (P2002 de Prisma ou 23505 de PostgreSQL)", () => {
    expect(isUniqueViolationError(prismaLikeError("23505"))).toBe(true);
    const prismaUnique = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    expect(isUniqueViolationError(prismaUnique)).toBe(true);
  });

  it("ignore les autres erreurs", () => {
    expect(isUniqueViolationError(prismaLikeError("23P01"))).toBe(false);
    expect(isUniqueViolationError(new Error("autre"))).toBe(false);
    expect(isUniqueViolationError({ code: "P2002" })).toBe(false);
    expect(isUniqueViolationError(null)).toBe(false);
  });
});

describe("isTransactionConflictError (BUG-004)", () => {
  it("reconnaît l'interblocage (40P01), l'échec de sérialisation (40001) et le code Prisma P2034", () => {
    expect(isTransactionConflictError(prismaLikeError("40P01"))).toBe(true);
    expect(isTransactionConflictError(prismaLikeError("40001"))).toBe(true);
    const prismaConflict = Object.assign(
      new Error("Transaction failed due to a write conflict or a deadlock"),
      {
        code: "P2034",
        meta: {
          modelName: "Appointment",
          driverAdapterError: { cause: { originalCode: "40P01", kind: "TransactionWriteConflict" } },
        },
      },
    );
    expect(isTransactionConflictError(prismaConflict)).toBe(true);
  });

  it("ignore les autres erreurs (chevauchement, unicité, objet qui n'est pas une erreur)", () => {
    expect(isTransactionConflictError(prismaLikeError("23P01"))).toBe(false);
    expect(isTransactionConflictError(prismaLikeError("23505"))).toBe(false);
    expect(isTransactionConflictError(new Error("autre"))).toBe(false);
    expect(isTransactionConflictError({ code: "P2034" })).toBe(false);
    expect(isTransactionConflictError(null)).toBe(false);
  });
});
