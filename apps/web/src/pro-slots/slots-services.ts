import { type DbClient, forProfessional } from "@rdv/db";
import type { SlotsServices } from "./slots-flow";

export interface SlotsServiceDependencies {
  db: DbClient;
  /** Professionnel de la session (jamais une valeur envoyée par le navigateur). */
  professionalId: string;
  log?: (message: string, details: Record<string, string>) => void;
}

/** Services réels de P3 : notre base (une seule transaction), et le journal du serveur. */
export function createSlotsServices(deps: SlotsServiceDependencies): SlotsServices {
  return {
    async saveSchedule({ durationMin, ranges }) {
      await forProfessional(deps.db, deps.professionalId).replaceWeeklySchedule({
        appointmentDurationMin: durationMin,
        availabilities: ranges,
      });
    },
    logError: deps.log ?? ((message, details) => console.error(message, details)),
  };
}
