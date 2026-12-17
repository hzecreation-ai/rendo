"use server";

import { createManageLinkForBookedAppointment, getDb } from "@rdv/db";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { bookingDonePath } from "../../../../booking/booking-paths";
import { BOOKING_RECEIPT_COOKIE, readBookingReceipt } from "../../../../booking/booking-receipt-cookie";
import { clientAppointmentPath } from "../../../../client-appointment/client-appointment-view";
import { isStagingManageLinkEnabled } from "../../../../server/feature-flags";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { getVisibleProfessionalOfSlug } from "../../../../server/request-professional";

/**
 * **Recette seulement** (ticket 044, décision 49) : lien « Ouvrir la page de votre rendez-vous » de l'écran C3.
 * Crée un nouveau lien `MANAGE` pour le rendez-vous du témoin de réservation, puis ouvre l'écran C4 `/rdv/{jeton}`
 * (redirection 303 d'une action serveur), comme le ferait le lien du rappel WhatsApp.
 *
 * - Interrupteur éteint ou refusé (`isStagingManageLinkEnabled`, revérifié ici, pas seulement dans la page) :
 *   « introuvable », comme une adresse inconnue.
 * - Professionnel inconnu, témoin absent, faux ou expiré, rendez-vous annulé ou d'un autre professionnel : retour
 *   à C1, comme C3.
 * - Erreur de la base : retour à C3 ; seul le nom de l'erreur est journalisé.
 *
 * Le jeton en clair n'existe que dans la redirection : il n'est écrit ni en base (hash seulement), ni dans un
 * témoin, ni dans l'adresse de C3, ni dans un journal.
 */
export async function openStagingManagePageAction(slug: string): Promise<never> {
  if (!isStagingManageLinkEnabled() || typeof slug !== "string") notFound();
  const professional = await getVisibleProfessionalOfSlug(slug);
  if (!professional) redirect(`/${encodeURIComponent(slug)}`);
  const professionalPath = `/${professional.slug}`;

  const cookieStore = await cookies();
  const appointmentId = readBookingReceipt(
    cookieStore.get(BOOKING_RECEIPT_COOKIE)?.value,
    new Date(),
    rateLimitHashKey(process.env),
  );
  if (!appointmentId) redirect(professionalPath);

  let token: string | null = null;
  try {
    const created = await createManageLinkForBookedAppointment(getDb(), professional.id, appointmentId);
    token = created?.token ?? null;
  } catch (error) {
    console.error("Écran C3 : lien de la page du rendez-vous non créé", {
      name: (error as Error | null)?.name,
    });
    redirect(bookingDonePath(professional.slug));
  }
  if (!token) redirect(professionalPath);
  redirect(clientAppointmentPath(token));
}
