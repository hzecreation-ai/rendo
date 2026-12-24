import { type BookingReceipt, findBookingReceipt, getDb } from "@rdv/db";
import { cookies } from "next/headers";
import { rateLimitHashKey } from "../server/rate-limit";
import { BOOKING_RECEIPT, BOOKING_RECEIPT_COOKIE, readSignedReceipt } from "./booking-receipt-cookie";

/** Rendez-vous désigné par le témoin de cette visite, ou `null` (absent, faux, expiré). Ne lit pas la base. */
export async function readCurrentBookingAppointmentId(): Promise<string | null> {
  const cookieStore = await cookies();
  return readSignedReceipt(
    BOOKING_RECEIPT,
    cookieStore.get(BOOKING_RECEIPT_COOKIE)?.value,
    new Date(),
    rateLimitHashKey(process.env),
  );
}

/**
 * Réservation désignée par le témoin de cette visite chez ce professionnel (C3, et C2 pour « Retour » depuis C3),
 * ou `null` : témoin absent, faux, expiré, d'un autre professionnel, ou rendez-vous annulé ou supprimé.
 * Ne lit rien d'autre et n'écrit rien.
 */
export async function readCurrentBookingReceipt(professionalId: string): Promise<BookingReceipt | null> {
  const appointmentId = await readCurrentBookingAppointmentId();
  return appointmentId ? findBookingReceipt(getDb(), professionalId, appointmentId) : null;
}
