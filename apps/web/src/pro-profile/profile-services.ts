import { type DbClient, PhoneTakenError, saveProfessionalProfile } from "@rdv/db";
import type { AppLocale } from "@rdv/i18n";
import { randomInt } from "node:crypto";
import type { ProfileServices } from "./profile-flow";

export interface ProfileServiceDependencies {
  db: DbClient;
  /** Compte de la session (jamais une valeur envoyée par le navigateur). */
  userId: string;
  /** Langue de l'interface : celle du professionnel à la création de son profil (ticket 009, CA5). */
  locale: AppLocale;
  log?: (message: string, details: Record<string, string>) => void;
}

/** Services réels de P2 : notre base, et le journal du serveur. */
export function createProfileServices(deps: ProfileServiceDependencies): ProfileServices {
  return {
    async saveProfile(profile) {
      try {
        await saveProfessionalProfile(deps.db, deps.userId, { ...profile, locale: deps.locale }, (size) =>
          randomInt(size),
        );
        return { status: "SAVED" };
      } catch (error) {
        if (error instanceof PhoneTakenError) return { status: "PHONE_TAKEN" };
        throw error;
      }
    },
    logError: deps.log ?? ((message, details) => console.error(message, details)),
  };
}
