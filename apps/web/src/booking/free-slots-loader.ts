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

/** État d'une heure au moment de C2 ou de l'envoi de « Réserver » (ticket 015, CA2). */
export type SlotCheck =
  | { status: "FREE"; slot: FreeSlot }
  /** L'heure est proposée par les plages, mais un rendez-vous non annulé la prend déjà. */
  | { status: "TAKEN" }
  /** L'heure n'est pas (ou plus) proposée : trop proche, hors horizon, plage retirée ou changée. */
  | { status: "UNAVAILABLE" };

/**
 * L'heure qui commence à `startsAt` est-elle libre chez ce professionnel, maintenant ? Recalculée sur le serveur à
 * chaque fois (CA2) ; le mode vient de la plage (le mode de l'adresse ou du formulaire n'est jamais cru). Une heure
 * proposée par les plages mais déjà prise est distinguée d'une heure qui n'est plus proposée : le client lit alors
 * « Ce créneau vient d'être pris » plutôt que « n'est plus disponible ».
 */
export async function checkSlotAt(
  db: DbClient,
  professional: SlotOwner,
  startsAt: Date,
  now: Date,
): Promise<SlotCheck> {
  const freeSlots = await loadFreeSlots(db, professional, now);
  const slot = freeSlots.find((candidate) => candidate.startsAt.getTime() === startsAt.getTime());
  if (slot) return { status: "FREE", slot };
  const availabilities = await forProfessional(db, professional.id).listWeeklyAvailabilities();
  const offered = computeFreeSlots({
    timeZone: professional.timeZone,
    durationMin: professional.appointmentDurationMin,
    weeklyAvailability: availabilities.map(({ weekday, startLocal, endLocal, mode }) => ({
      weekday,
      startLocal,
      endLocal,
      mode,
    })),
    appointments: [],
    now,
  });
  const isOffered = offered.some((candidate) => candidate.startsAt.getTime() === startsAt.getTime());
  return { status: isOffered ? "TAKEN" : "UNAVAILABLE" };
}
