import {
  type DbClient,
  forProfessional,
  getProfessionalSubscription,
  type PublicProfessional,
  type SubscriptionOpening,
} from "@rdv/db";
import {
  BOOKING_HORIZON_DAYS,
  computeFreeSlots,
  type FreeSlot,
  type FreeSlotsInput,
  isBookingOpen,
  isBookingPageClosed,
  isVideoBookingOpen,
} from "@rdv/domain";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Ce que le calcul des créneaux lit du professionnel du lien. */
export type SlotOwner = Pick<PublicProfessional, "id" | "timeZone" | "appointmentDurationMin">;

/** Ce qu'un client peut réserver chez un professionnel. */
export interface FreeSlots {
  slots: FreeSlot[];
  /**
   * Il ne prend pas de nouveau rendez-vous en ligne : réservations fermées, ou visio fermée sans aucune plage sur
   * place. À distinguer de « aucun créneau libre » : revenir plus tard n'y changera rien (US-C3, CA2 ; ticket 059-i).
   */
  isBookingClosed: boolean;
}

/**
 * Plages ouvertes à la réservation et rendez-vous sur la période utile. La même décision que `bookAppointment`
 * (`@rdv/db`), seul à refuser : ici elle évite de montrer ce qui serait refusé.
 */
async function loadSlotsInput(
  db: DbClient,
  professional: SlotOwner,
  opening: SubscriptionOpening,
  now: Date,
): Promise<{ input: FreeSlotsInput; isBookingClosed: boolean }> {
  const scope = forProfessional(db, professional.id);
  // Un jour de marge de chaque côté : un rendez-vous commencé avant `now` peut encore chevaucher un créneau.
  const [availabilities, appointments, subscription] = await Promise.all([
    scope.listWeeklyAvailabilities(),
    scope.listAppointments({
      from: new Date(now.getTime() - DAY_MS),
      to: new Date(now.getTime() + (BOOKING_HORIZON_DAYS + 1) * DAY_MS),
    }),
    getProfessionalSubscription(db, professional.id, opening, now),
  ]);
  const isOpen = subscription !== null && isBookingOpen(subscription.state);
  const isVideoOpen = subscription !== null && isVideoBookingOpen(subscription);
  const openAvailabilities = isOpen
    ? availabilities.filter(({ mode }) => mode !== "VIDEO" || isVideoOpen)
    : [];
  return {
    input: {
      timeZone: professional.timeZone,
      durationMin: professional.appointmentDurationMin,
      weeklyAvailability: openAvailabilities.map(({ weekday, startLocal, endLocal, mode }) => ({
        weekday,
        startLocal,
        endLocal,
        mode,
      })),
      appointments: appointments.map(({ startsAt, endsAt, status }) => ({ startsAt, endsAt, status })),
      now,
    },
    isBookingClosed: subscription === null || isBookingPageClosed(subscription, availabilities),
  };
}

/**
 * Créneaux libres du professionnel d'un lien (écran C1, ticket 014, CA2) : ses plages hebdomadaires et ses
 * rendez-vous sur la période utile, lus dans la base par la couche « par professionnel » (identifiant venu du lien),
 * puis le calcul pur du ticket 003. Seuls les instants et les statuts des rendez-vous servent : aucune donnée de
 * client ne sort d'ici. Réservations fermées, ou fermées en visio : ces plages n'y sont pas (ticket 059-e).
 */
export async function loadFreeSlots(
  db: DbClient,
  professional: SlotOwner,
  opening: SubscriptionOpening,
  now: Date,
): Promise<FreeSlots> {
  const { input, isBookingClosed } = await loadSlotsInput(db, professional, opening, now);
  return { slots: computeFreeSlots(input), isBookingClosed };
}

/** État d'une heure au moment de C2 ou de l'envoi de « Réserver » (ticket 015, CA2). */
export type SlotCheck =
  | { status: "FREE"; slot: FreeSlot }
  /** L'heure est proposée par les plages, mais un rendez-vous non annulé la prend déjà. */
  | { status: "TAKEN" }
  /** L'heure n'est pas (ou plus) proposée : trop proche, hors horizon, plage retirée, changée ou fermée. */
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
  opening: SubscriptionOpening,
  now: Date,
): Promise<SlotCheck> {
  const { input } = await loadSlotsInput(db, professional, opening, now);
  const startsAtRequested = (candidate: FreeSlot) => candidate.startsAt.getTime() === startsAt.getTime();
  const slot = computeFreeSlots(input).find(startsAtRequested);
  if (slot) return { status: "FREE", slot };
  // Une plage fermée n'est pas proposée : « plus disponible », jamais « pris » (ticket 059-e, CA5).
  const isOffered = computeFreeSlots({ ...input, appointments: [] }).some(startsAtRequested);
  return { status: isOffered ? "TAKEN" : "UNAVAILABLE" };
}
