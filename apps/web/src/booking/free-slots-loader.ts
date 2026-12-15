import { type DbClient, forProfessional, type PublicProfessional } from "@rdv/db";
import { BOOKING_HORIZON_DAYS, computeFreeSlots, type FreeSlot } from "@rdv/domain";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Ce que le calcul des créneaux lit du professionnel du lien. */
export type SlotOwner = Pick<PublicProfessional, "id" | "timeZone" | "appointmentDurationMin">;

/**
 * Créneaux libres du professionnel d'un lien (écran C1, ticket 014, CA2) : ses plages hebdomadaires et ses
 * rendez-vous sur la période utile, lus dans la base par la couche « par professionnel » (identifiant venu du lien),
 * puis le calcul pur du ticket 003. Seuls les instants et les statuts des rendez-vous servent : aucune donnée de
 * client ne sort d'ici.
 */
export async function loadFreeSlots(db: DbClient, professional: SlotOwner, now: Date): Promise<FreeSlot[]> {
  const scope = forProfessional(db, professional.id);
  // Un jour de marge de chaque côté : un rendez-vous commencé avant `now` peut encore chevaucher un créneau.
  const [availabilities, appointments] = await Promise.all([
    scope.listWeeklyAvailabilities(),
    scope.listAppointments({
      from: new Date(now.getTime() - DAY_MS),
      to: new Date(now.getTime() + (BOOKING_HORIZON_DAYS + 1) * DAY_MS),
    }),
  ]);
  return computeFreeSlots({
    timeZone: professional.timeZone,
    durationMin: professional.appointmentDurationMin,
    weeklyAvailability: availabilities.map(({ weekday, startLocal, endLocal, mode }) => ({
      weekday,
      startLocal,
      endLocal,
      mode,
    })),
    appointments: appointments.map(({ startsAt, endsAt, status }) => ({ startsAt, endsAt, status })),
    now,
  });
}
