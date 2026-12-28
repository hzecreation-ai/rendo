import { randomUUID } from "node:crypto";
import { getDb, type PublicProfessional } from "@rdv/db";
import {
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_PHONE_INITIAL_VALUE,
  calendarDateOf,
  formatSlotParam,
  parseSlotParam,
} from "@rdv/domain";
import { type AppLocale, DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  AppointmentSummaryLines,
  buildAppointmentSummaryTexts,
} from "../../../../booking/appointment-summary";
import type { BookingFormState } from "../../../../booking/booking-flow";
import { BookingForm } from "../../../../booking/booking-form";
import {
  BOOKING_COLUMN_CLASSES,
  BookingHeader,
  TEXT_MARKER,
  withElement,
} from "../../../../booking/booking-header";
import { bookingDayPath, bookingDonePath } from "../../../../booking/booking-paths";
import { readCurrentBookingReceipt } from "../../../../booking/booking-receipt";
import { checkSlotAt } from "../../../../booking/free-slots-loader";
import { privacyPathOf } from "../../../../privacy/privacy-links";
import { getVisibleProfessionalOfSlug } from "../../../../server/request-professional";
import { readSubscriptionConfig } from "../../../../server/subscription-config";
import { bookAction } from "./actions";

type PageParams = Promise<{ slug: string }>;
type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

async function professionalOf(params: PageParams): Promise<PublicProfessional> {
  const professional = await getVisibleProfessionalOfSlug((await params).slug);
  if (!professional) notFound();
  return professional;
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const professional = await professionalOf(params);
  const t = await getTranslations("booking.details");
  return { title: t("pageTitle", { name: professional.displayName }) };
}

const INITIAL_STATE: BookingFormState = {
  values: { name: "", phone: CLIENT_PHONE_INITIAL_VALUE },
  errors: {},
  formError: null,
};

/**
 * Écran C2 « Vos coordonnées » (ticket 015 ; maquette `c2-vos-coordonnees.md`, validée le 2026-12-15, décision 40),
 * dans le thème du professionnel (mise en page `[slug]`).
 *
 * Adresse : `/{slug}/reserver?creneau=2026-12-16T09:00Z` (instant de début en UTC, seul paramètre). Le serveur
 * recalcule les créneaux libres : créneau absent, mal formé ou plus proposé → C1 sans message, sur le jour du
 * créneau si la date se lit. Le mode n'est pas dans l'adresse : il vient de la plage. « Retour » du navigateur
 * depuis C3 (même créneau, réservation de cette visite) → C3, sans second rendez-vous.
 */
export default async function BookingDetailsPage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  const professional = await professionalOf(params);
  const { slug, displayName, profession, timeZone } = professional;
  const startsAt = parseSlotParam((await searchParams).creneau);
  if (!startsAt) redirect(`/${slug}`);

  const receipt = await readCurrentBookingReceipt(professional.id);
  if (receipt && receipt.startsAt.getTime() === startsAt.getTime()) redirect(bookingDonePath(slug));

  const slotCheck = await checkSlotAt(getDb(), professional, startsAt, readSubscriptionConfig(), new Date());
  if (slotCheck.status !== "FREE") redirect(bookingDayPath(slug, calendarDateOf(startsAt, timeZone).isoDate));
  const { slot } = slotCheck;

  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const [t, tCommon, tTime] = await Promise.all([
    getTranslations("booking"),
    getTranslations("common"),
    getTranslations("time"),
  ]);
  const summary = buildAppointmentSummaryTexts({
    startsAt: slot.startsAt,
    mode: slot.mode,
    timeZone,
    locale,
    oneZone: (time) => tTime("oneZone", { time }),
    modeLabels: { VIDEO: t("chooseSlot.mode.video"), IN_PERSON: t("chooseSlot.mode.inPerson") },
  });
  const proName = <bdi>{displayName}</bdi>;

  return (
    <div className="flex flex-1 flex-col">
      <BookingHeader displayName={displayName} profession={profession} />
      <main className={BOOKING_COLUMN_CLASSES}>
        <div className="flex flex-col gap-5 px-4 pt-5 pb-5 min-[56em]:px-6 min-[56em]:pt-10">
          <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere]">
            {t("details.title")}
          </h1>
          <section
            aria-labelledby="c2-slot-heading"
            className="@container flex flex-col gap-1.5 rounded-card border border-border bg-surface px-4.5 py-4 shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <h2 id="c2-slot-heading" className="text-small font-semibold text-text-muted">
                {t("details.slotHeading")}
              </h2>
              <a
                href={bookingDayPath(slug, calendarDateOf(slot.startsAt, timeZone).isoDate)}
                aria-label={t("details.changeLabel")}
                className="inline-flex min-h-12 min-w-12 items-center justify-center px-1 font-semibold text-primary-text underline underline-offset-3"
              >
                {t("details.change")}
              </a>
            </div>
            <AppointmentSummaryLines texts={summary} />
          </section>
        </div>
        <BookingForm
          slug={slug}
          action={bookAction.bind(null, slug)}
          initialState={INITIAL_STATE}
          hidden={{ startsAt: formatSlotParam(slot.startsAt), mode: slot.mode, bookingKey: randomUUID() }}
          notice={
            <>
              {withElement(t("details.remindersNotice", { name: TEXT_MARKER }), TEXT_MARKER, proName)}{" "}
              {/* Ticket 037 (CA3) : la mention se termine par le lien vers la page « Confidentialité ». */}
              <a
                href={privacyPathOf(locale)}
                className="font-semibold text-primary-text underline underline-offset-3"
              >
                {tCommon("privacy")}
              </a>
            </>
          }
          labels={{
            nameLabel: t("details.nameLabel"),
            nameHelp: t("details.nameHelp", { name: displayName }),
            phoneLabel: t("details.phoneLabel"),
            phoneHelp: t("details.phoneHelp"),
            submit: t("details.submit"),
            submitting: t("details.submitting"),
            offline: tCommon("offline"),
            errors: {
              nameRequired: t("error.nameRequired"),
              nameTooLong: t("error.nameTooLong", { max: CLIENT_NAME_MAX_LENGTH }),
              invalidPhone: t("error.invalidPhone"),
            },
            formErrors: { failed: t("error.failed"), tooManyAttempts: t("error.tooManyAttempts") },
          }}
        />
      </main>
    </div>
  );
}
