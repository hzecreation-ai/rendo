import { type BookingReceipt, findBookingReceipt, getDb } from "@rdv/db";
import { cookies } from "next/headers";
import { rateLimitHashKey } from "../server/rate-limit";
import { BOOKING_RECEIPT_COOKIE, readBookingReceipt } from "./booking-receipt-cookie";

/**
 * Réservation désignée par le témoin de cette visite chez ce professionnel (C3, et C2 pour « Retour » depuis C3),
 * ou `null` : témoin absent, faux, expiré, d'un autre professionnel, ou rendez-vous annulé ou supprimé.
 * Ne lit rien d'autre et n'écrit rien.
 */
export async function readCurrentBookingReceipt(professionalId: string): Promise<BookingReceipt | null> {
  const cookieStore = await cookies();
  const appointmentId = readBookingReceipt(
    cookieStore.get(BOOKING_RECEIPT_COOKIE)?.value,
    new Date(),
    rateLimitHashKey(process.env),
  );
  return appointmentId ? findBookingReceipt(getDb(), professionalId, appointmentId) : null;
}
