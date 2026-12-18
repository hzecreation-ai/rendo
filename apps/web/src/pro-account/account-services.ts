import { type DbClient, forProfessional } from "@rdv/db";
import type { AccountServices } from "./account-flow";

export interface AccountServiceDependencies {
  db: DbClient;
  /** Professionnel de la session (jamais une valeur envoyée par le navigateur). */
  professionalId: string;
  log?: (message: string, details: Record<string, string>) => void;
}

/**
 * Services réels de P11 (ticket 034) : la base, par l'accès limité à **un** professionnel (`forProfessional`,
 * ticket 002), qui n'accepte ni de changer le lien ni de toucher un autre compte ; et le journal du serveur.
 */
export function createAccountServices(deps: AccountServiceDependencies): AccountServices {
  return {
    async saveProfile({ displayName, profession }) {
      await forProfessional(deps.db, deps.professionalId).updateProfile({ displayName, profession });
    },
    logError: deps.log ?? ((message, details) => console.error(message, details)),
  };
}
