"use server";

import { getDb } from "@rdv/db";
import { calendarDateOf, parseSlotParam } from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { resolveBaseURL } from "../../../../auth/auth";
import {
  BOOKING_FIELD_LIMITS,
  type BookingFormState,
  type BookingFormValues,
  runBooking,
} from "../../../../booking/booking-flow";
import { bookingDonePath, bookingReturnPath } from "../../../../booking/booking-paths";
import {
  BOOKING_RECEIPT,
  BOOKING_RECEIPT_COOKIE,
  bookingReceiptCookieOptions,
  createSignedReceipt,
} from "../../../../booking/booking-receipt-cookie";
import { createBookingServices } from "../../../../booking/booking-services";
import { clientIpFrom } from "../../../../server/client-ip";
import { rateLimitHashKey } from "../../../../server/rate-limit";
import { getVisibleProfessionalOfSlug } from "../../../../server/request-professional";
import { readSubscriptionConfig } from "../../../../server/subscription-config";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: keyof typeof BOOKING_FIELD_LIMITS): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, BOOKING_FIELD_LIMITS[name]) : "";
}

/**
 * Action de l'écran C2 « Vos coordonnées » (ticket 015) : vérifie le nom, le numéro et le créneau, enregistre la
 * réservation, pose le témoin de réservation et ouvre C3 (`/{slug}/merci`, redirection 303). Créneau pris ou plus
 * disponible : retour à C1 sur le jour du créneau, avec le message. Sinon, la page est renvoyée avec les erreurs et
 * la saisie. Marche aussi sans JavaScript (formulaire HTML ordinaire).
 *
 * Le professionnel vient du lien (`slug`, lié par la page), jamais d'un champ du formulaire.
 */
export async function bookAction(
  slug: string,
  _previous: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const professional = await getVisibleProfessionalOfSlug(slug);
  if (!professional) redirect(`/${slug}`);

  const values: BookingFormValues = { name: formText(formData, "name"), phone: formText(formData, "phone") };
  const startsAt = parseSlotParam(formText(formData, "startsAt"));
  // Champ caché abîmé : rien à réserver ; retour à C1, sans message (comme une adresse de C2 fausse).
  if (!startsAt) redirect(`/${slug}`);

  const requestLocale = await getLocale();
  const requestHeaders = await headers();
  const secret = rateLimitHashKey(process.env);
  const outcome = await runBooking(
    {
      values,
      startsAt,
      mode: formText(formData, "mode"),
      bookingKey: formText(formData, "bookingKey"),
      locale: isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE,
      professionalId: professional.id,
      ip: clientIpFrom(requestHeaders),
    },
    createBookingServices({
      db: getDb(),
      professional,
      subscriptionOpening: readSubscriptionConfig(),
      rateLimitHashKey: secret,
    }),
  );

  if (outcome.kind === "state") return outcome.state;
  if (outcome.kind === "backToSlots") {
    const isoDate = calendarDateOf(startsAt, professional.timeZone).isoDate;
    redirect(bookingReturnPath(slug, isoDate, outcome.reason));
  }
  const cookieStore = await cookies();
  cookieStore.set(
    BOOKING_RECEIPT_COOKIE,
    createSignedReceipt(BOOKING_RECEIPT, outcome.appointmentId, new Date(), secret),
    bookingReceiptCookieOptions(slug, resolveBaseURL(process.env).startsWith("https://")),
  );
  redirect(bookingDonePath(slug));
}
