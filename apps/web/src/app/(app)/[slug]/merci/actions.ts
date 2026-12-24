"use server";

import { createManageLinkForBookedAppointment, findBookingReceipt, getDb } from "@rdv/db";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { resolveBaseURL } from "../../../../auth/auth";
import { clientLoginPathWithReturn } from "../../../../auth/client-return-path";
import { CLIENT_HOME_PATH } from "../../../../auth/paths";
import { bookingDonePath } from "../../../../booking/booking-paths";
import { readCurrentBookingAppointmentId } from "../../../../booking/booking-receipt";
import {
  createSignedReceipt,
  LOGIN_PREFILL,
  LOGIN_PREFILL_COOKIE,
  LOGIN_PREFILL_COOKIE_TO_DELETE,
  loginPrefillCookieOptions,
} from "../../../../booking/booking-receipt-cookie";
import { clientAppointmentPath } from "../../../../client-appointment/client-appointment-view";
import { isClientAccountVisible, isStagingManageLinkEnabled } from "../../../../server/feature-flags";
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

  const appointmentId = await readCurrentBookingAppointmentId();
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

/**
 * Rendez-vous dont le numéro sera écrit d'avance sur C6 : celui du témoin de réservation, s'il est bien chez ce
 * professionnel et non annulé (même règle que C3) ; sinon `null`. Base injoignable : `null` aussi (le client saisit
 * son numéro lui-même), seul le nom de l'erreur est journalisé.
 */
async function appointmentIdToPrefill(slug: string): Promise<string | null> {
  const appointmentId = await readCurrentBookingAppointmentId();
  if (!appointmentId) return null;
  try {
    const professional = await getVisibleProfessionalOfSlug(slug);
    if (!professional) return null;
    return (await findBookingReceipt(getDb(), professional.id, appointmentId)) ? appointmentId : null;
  } catch (error) {
    console.error("Écran C3 : numéro non transmis à la connexion du client", {
      name: (error as Error | null)?.name,
    });
    return null;
  }
}

/**
 * « Créer mon compte » de C3 (ticket 027-x, CA3) : pose le témoin `rdv_login_prefill` (10 minutes, limité à
 * `/connexion`), puis ouvre C6, avec « Mes rendez-vous » pour retour. Formulaire sans champ : marche sans JavaScript.
 *
 * - Interrupteur `CLIENT_ACCOUNT_VISIBLE` éteint (relu ici, pas seulement dans la page) : « introuvable ».
 * - Témoin de réservation absent, faux ou expiré, rendez-vous annulé : C6 sans préremplissage ; un témoin de
 *   préremplissage resté d'une réservation précédente est effacé, pour ne pas montrer un autre numéro.
 *
 * Le numéro n'est ni dans l'adresse ni dans le témoin, et aucun code ne part d'ici.
 */
export async function startClientAccountFromBookingAction(slug: string): Promise<never> {
  if (!isClientAccountVisible() || typeof slug !== "string") notFound();
  const appointmentId = await appointmentIdToPrefill(slug);
  const cookieStore = await cookies();
  if (appointmentId) {
    cookieStore.set(
      LOGIN_PREFILL_COOKIE,
      createSignedReceipt(LOGIN_PREFILL, appointmentId, new Date(), rateLimitHashKey(process.env)),
      loginPrefillCookieOptions(resolveBaseURL(process.env).startsWith("https://")),
    );
  } else {
    cookieStore.delete(LOGIN_PREFILL_COOKIE_TO_DELETE);
  }
  redirect(clientLoginPathWithReturn(CLIENT_HOME_PATH));
}
