import { findBookingReceiptPhone, getDb } from "@rdv/db";
import { cookies } from "next/headers";
import { LOGIN_PREFILL, LOGIN_PREFILL_COOKIE, readSignedReceipt } from "../booking/booking-receipt-cookie";
import { rateLimitHashKey } from "../server/rate-limit";

/**
 * Numéro à écrire d'avance dans le champ de C6 (ticket 027-x, CA5), ou `null` : témoin `rdv_login_prefill` absent,
 * faux ou expiré, rendez-vous annulé ou supprimé, base injoignable (C6 s'ouvre alors comme d'habitude, avec « +212 »).
 *
 * Le numéro n'est montré qu'au navigateur qui vient de réserver, et ne prouve rien : aucun code ne part sans l'appui
 * du client, et aucun rendez-vous n'est relié au compte avant la preuve du numéro.
 */
export async function readLoginPrefillPhone(): Promise<string | null> {
  const cookieStore = await cookies();
  const appointmentId = readSignedReceipt(
    LOGIN_PREFILL,
    cookieStore.get(LOGIN_PREFILL_COOKIE)?.value,
    new Date(),
    rateLimitHashKey(process.env),
  );
  if (!appointmentId) return null;
  try {
    return await findBookingReceiptPhone(getDb(), appointmentId);
  } catch (error) {
    console.error("Écran C6 : numéro de la réservation illisible", { name: (error as Error | null)?.name });
    return null;
  }
}
