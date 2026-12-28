import { type DbClient, forProfessional } from "@rdv/db";
import { type AppointmentMode, isMissingInPersonSlots } from "@rdv/domain";
import { type ShownSubscription, readShownSubscription } from "../server/pro-subscription";
import { OPEN_VIDEO, type SlotsServices, type SlotsVideo } from "./slots-flow";

export interface SlotsServiceDependencies {
  db: DbClient;
  /** Professionnel de la session (jamais une valeur envoyée par le navigateur). */
  professionalId: string;
  log?: (message: string, details: Record<string, string>) => void;
  now?: Date;
  environment?: Readonly<Record<string, string | undefined>>;
}

/** La formule du professionnel est-elle sans visio ? Non tant que l'abonnement ne se montre pas, ou s'il est illisible. */
export function isPlanWithoutVideo(subscription: ShownSubscription): boolean {
  return subscription.kind === "SHOWN" && !subscription.status.isVideoIncluded;
}

/** Ce que P3 montre de la visio (ticket 059-r), d'après l'abonnement et les plages enregistrées. */
export function slotsVideoOf(
  subscription: ShownSubscription,
  saved: readonly { mode: AppointmentMode }[],
): SlotsVideo {
  if (subscription.kind !== "SHOWN" || !isPlanWithoutVideo(subscription)) return OPEN_VIDEO;
  return {
    isClosed: true,
    hasClosedRanges: saved.some(({ mode }) => mode === "VIDEO"),
    isMissingInPerson: isMissingInPersonSlots(subscription.status, saved),
  };
}

/** Services réels de P3 : notre base (une seule transaction), et le journal du serveur. */
export function createSlotsServices(deps: SlotsServiceDependencies): SlotsServices {
  const scope = forProfessional(deps.db, deps.professionalId);
  const logError = deps.log ?? ((message, details) => console.error(message, details));
  return {
    async readVideoAccess() {
      const { db, professionalId, now = new Date(), environment } = deps;
      const subscription = await readShownSubscription(professionalId, now, { db, environment });
      if (subscription.kind === "FAILED") return null;
      if (!isPlanWithoutVideo(subscription)) return { video: OPEN_VIDEO, saved: [] };
      try {
        const saved = await scope.listWeeklyAvailabilities();
        return { video: slotsVideoOf(subscription, saved), saved };
      } catch (error) {
        logError("P3 : plages enregistrées illisibles", {
          error: error instanceof Error ? error.name : "inconnue",
        });
        return null;
      }
    },
    async saveSchedule({ durationMin, ranges }) {
      await scope.replaceWeeklySchedule({
        appointmentDurationMin: durationMin,
        availabilities: ranges,
      });
    },
    logError,
  };
}
