import {
  BookingClosedError,
  BookingKeyTakenError,
  type DbClient,
  forProfessional,
  type PublicProfessional,
  SlotTakenError,
  type SubscriptionOpening,
  VideoBookingClosedError,
} from "@rdv/db";
import { notifyProfessionalAfterResponse } from "../server/push/pro-push-notifier";
import { consumeRateLimit } from "../server/rate-limit";
import type { BookingServices } from "./booking-flow";
import { checkSlotAt } from "./free-slots-loader";

export interface BookingServiceDependencies {
  db: DbClient;
  professional: Pick<PublicProfessional, "id" | "timeZone" | "appointmentDurationMin">;
  /** Ouverture de l'abonnement, lue dans les réglages pour cette requête (`readSubscriptionConfig`). */
  subscriptionOpening: SubscriptionOpening;
  rateLimitHashKey: string;
}

/** Services réels de l'envoi de C2 : la base (couche « par professionnel »), la limitation de débit, le journal. */
export function createBookingServices(deps: BookingServiceDependencies): BookingServices {
  const scope = forProfessional(deps.db, deps.professional.id);
  return {
    now: () => new Date(),

    findByBookingKey: (bookingKey) => scope.findAppointmentByBookingKey(bookingKey),

    consumeRateLimit: (rule, subject) => consumeRateLimit(deps.db, deps.rateLimitHashKey, rule, subject),

    checkSlot: (startsAt) =>
      checkSlotAt(deps.db, deps.professional, startsAt, deps.subscriptionOpening, new Date()),

    async book(booking) {
      try {
        return { appointmentId: await scope.bookAppointment(booking, deps.subscriptionOpening, new Date()) };
      } catch (error) {
        if (error instanceof SlotTakenError) return { conflict: "SLOT_TAKEN" };
        // Ticket 059-e : pour le client, un créneau qui n'est plus disponible, sans la raison.
        if (error instanceof BookingClosedError || error instanceof VideoBookingClosedError) {
          return { conflict: "SLOT_UNAVAILABLE" };
        }
        if (error instanceof BookingKeyTakenError) return { conflict: "BOOKING_KEY_TAKEN" };
        throw error;
      }
    },

    // Ticket 024 : notification au professionnel, envoyée après la réponse (jamais un frein à la réservation).
    onBooked(appointmentId) {
      notifyProfessionalAfterResponse({
        event: "BOOKED",
        professionalId: deps.professional.id,
        appointmentId,
      });
    },

    log(level, message, details) {
      if (level === "error") console.error(message, details);
      else console.warn(message, details);
    },
  };
}
