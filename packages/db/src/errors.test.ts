import { describe, expect, it } from "vitest";
import { SlotTakenError, isSlotOverlapError, translateSlotOverlap } from "./errors";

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
