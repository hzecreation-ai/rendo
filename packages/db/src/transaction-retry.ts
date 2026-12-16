// Rejeu borné d'une transaction annulée par la base pour cause de conflit avec une autre (BUG-004).
import { isTransactionConflictError } from "./errors";

/** Nombre total d'essais (le premier compris) avant de laisser remonter l'erreur. */
export const MAX_TRANSACTION_ATTEMPTS = 3;

/** Attente avant un nouvel essai : courte, un peu aléatoire pour que deux transactions ne se recroisent pas. */
function retryDelayMs(attempt: number): number {
  return 10 * attempt + Math.floor(Math.random() * 20);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Lance `run` et le relance si la base a annulé la transaction pour conflit (`isTransactionConflictError`), au plus
 * `MAX_TRANSACTION_ATTEMPTS` fois en tout. Toute autre erreur remonte aussitôt. `run` doit être une transaction
 * entière : annulée par la base, elle n'a rien écrit, et la rejouer ne crée pas de doublon.
 */
export async function retryOnTransactionConflict<T>(
  run: () => Promise<T>,
  wait: (ms: number) => Promise<void> = sleep,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= MAX_TRANSACTION_ATTEMPTS || !isTransactionConflictError(error)) throw error;
      await wait(retryDelayMs(attempt));
    }
  }
}
