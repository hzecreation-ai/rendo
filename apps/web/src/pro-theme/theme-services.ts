import { type DbClient, forProfessional } from "@rdv/db";
import type { ThemeServices } from "./theme-flow";

export interface ThemeServiceDependencies {
  db: DbClient;
  /** Professionnel de la session (jamais une valeur envoyée par le navigateur). */
  professionalId: string;
  /** Recalcule l'espace du professionnel et la page de ses clients (`revalidatePath` dans l'action serveur). */
  refreshPages: () => void;
  log?: (message: string, details: Record<string, string>) => void;
}

/**
 * Services réels de P10 (ticket 032-z) : la base, par l'accès limité à **un** professionnel (`forProfessional`,
 * ticket 002), qui ne touche ni un autre compte ni le lien ; l'invalidation des pages ; le journal du serveur.
 */
export function createThemeServices(deps: ThemeServiceDependencies): ThemeServices {
  return {
    async saveTheme(theme) {
      await forProfessional(deps.db, deps.professionalId).updateProfile({ theme });
    },
    refreshPages: deps.refreshPages,
    logError: deps.log ?? ((message, details) => console.error(message, details)),
  };
}
