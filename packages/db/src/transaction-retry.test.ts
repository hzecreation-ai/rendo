import { describe, expect, it, vi } from "vitest";
import { MAX_TRANSACTION_ATTEMPTS, retryOnTransactionConflict } from "./transaction-retry";

// BUG-004 : rejeu borné d'une transaction annulée par la base pour conflit.
function conflict(): Error {
  return Object.assign(new Error("deadlock detected"), { code: "P2034" });
}

const noWait = () => Promise.resolve();

describe("retryOnTransactionConflict", () => {
  it("rend le résultat du premier essai réussi, sans attendre", async () => {
    const wait = vi.fn<(ms: number) => Promise<void>>(noWait);
    const run = vi.fn().mockResolvedValue("rdv-1");
    await expect(retryOnTransactionConflict(run, wait)).resolves.toBe("rdv-1");
    expect(run).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it("rejoue après un interblocage, avec une courte attente", async () => {
    const wait = vi.fn<(ms: number) => Promise<void>>(noWait);
    const run = vi.fn().mockRejectedValueOnce(conflict()).mockResolvedValue("rdv-1");
    await expect(retryOnTransactionConflict(run, wait)).resolves.toBe("rdv-1");
    expect(run).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledTimes(1);
    const [delayMs] = wait.mock.calls[0]!;
    expect(delayMs).toBeGreaterThan(0);
    expect(delayMs).toBeLessThan(100);
  });

  it("s'arrête après trois essais et laisse remonter le conflit", async () => {
    const error = conflict();
    const run = vi.fn().mockRejectedValue(error);
    await expect(retryOnTransactionConflict(run, noWait)).rejects.toBe(error);
    expect(MAX_TRANSACTION_ATTEMPTS).toBe(3);
    expect(run).toHaveBeenCalledTimes(MAX_TRANSACTION_ATTEMPTS);
  });

  it("ne rejoue jamais une autre erreur (créneau pris, clé déjà servie…)", async () => {
    const overlap = Object.assign(new Error("exclusion"), { meta: { cause: { originalCode: "23P01" } } });
    const run = vi.fn().mockRejectedValue(overlap);
    await expect(retryOnTransactionConflict(run, noWait)).rejects.toBe(overlap);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("attend vraiment entre deux essais quand on ne lui donne pas d'attente", async () => {
    const run = vi.fn().mockRejectedValueOnce(conflict()).mockResolvedValue("ok");
    await expect(retryOnTransactionConflict(run)).resolves.toBe("ok");
    expect(run).toHaveBeenCalledTimes(2);
  });
});
