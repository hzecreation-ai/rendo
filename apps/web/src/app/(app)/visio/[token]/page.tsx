import { type AppLocale, DEFAULT_LOCALE, findBrowserLocale, isLocale, LOCALE_COOKIE } from "@rdv/i18n";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { buildAppointmentSummaryTexts } from "../../../../booking/appointment-summary";
import { BookingHeader } from "../../../../booking/booking-header";
import { LinkExpiredView } from "../../../../client-appointment/link-expired-view";
import { LanguageSwitcher } from "../../../../components/ui/language-switcher";
import { isVideoVisible } from "../../../../server/feature-flags";
import { getVideoLinkAppointment } from "../../../../server/managed-appointment";
import { buildVideoCallLabels } from "../../../../server/video/video-call-labels";
import { buildVideoInitialState } from "../../../../server/video/video-initial-state";
import { VideoCall } from "../../../../video/video-call";
import { VideoWhen } from "../../../../video/video-when";

type PageParams = Promise<{ token: string }>;

/** Page jamais indexée (maquette C5, critère 20), quel que soit le cas. */
const NOT_INDEXED: Metadata["robots"] = { index: false, follow: false };

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  if (!isVideoVisible()) return { robots: NOT_INDEXED };
  const appointment = await getVideoLinkAppointment((await params).token);
  if (!appointment) {
    const t = await getTranslations("clientAppointment");
    return { title: t("linkExpired.pageTitle"), robots: NOT_INDEXED };
  }
  const t = await getTranslations("video");
  return { title: t("pageTitle", { name: appointment.professional.displayName }), robots: NOT_INDEXED };
}

/** Langues de la page « lien plus valable » : cookie, sinon navigateur, sinon les deux (comme C4). */
async function linkExpiredLocales(): Promise<[AppLocale, ...AppLocale[]]> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return [cookieLocale];
  const browserLocale = findBrowserLocale(headerStore.get("accept-language"));
  return browserLocale ? [browserLocale] : ["fr", "ar"];
}

/**
 * Écran C5 « Visio » du client (ticket 022-c ; maquette `c5-visio.md`, validée le 2026-12-17, décision 46), ouvert
 * par le bouton « Rejoindre la visio » du rappel, sans compte. Thème du professionnel du rendez-vous (mise en page
 * `visio/[token]`). Le jour et l'heure sont ceux du Maroc, avec « (heure du Maroc, GMT) » (décisions 25 et 26).
 *
 * Interrupteur `VIDEO_VISIBLE` éteint (défaut) : « introuvable » (fiche 022). Lien inconnu, expiré ou d'un autre
 * usage, ou rendez-vous sur place : page « lien plus valable » de C4. Trop tôt, terminé, annulé, navigateur qui ne
 * convient pas : page à part, calculée ici (ticket 022-e).
 */
export default async function ClientVideoPage({ params }: { params: PageParams }) {
  if (!isVideoVisible()) notFound();
  const { token } = await params;
  const appointment = await getVideoLinkAppointment(token);
  if (!appointment) return <LinkExpiredView locales={await linkExpiredLocales()} />;

  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const { displayName, profession, timeZone, slug } = appointment.professional;
  const [tTime, tBooking, labels, initialState] = await Promise.all([
    getTranslations("time"),
    getTranslations("booking"),
    buildVideoCallLabels("client"),
    buildVideoInitialState({ appointment, timeZone, locale, role: "client" }),
  ]);
  if (!initialState) return <LinkExpiredView locales={await linkExpiredLocales()} />;
  const summary = buildAppointmentSummaryTexts({
    startsAt: appointment.startsAt,
    mode: appointment.mode,
    timeZone,
    locale,
    oneZone: (time) => tTime("oneZone", { time }),
    modeLabels: { VIDEO: tBooking("chooseSlot.mode.video"), IN_PERSON: tBooking("chooseSlot.mode.inPerson") },
  });

  return (
    <VideoCall
      entry={{ token }}
      otherName={displayName}
      header={
        <BookingHeader
          displayName={displayName}
          profession={profession}
          aside={<LanguageSwitcher returnTo={`/visio/${token}`} />}
        />
      }
      when={<VideoWhen day={summary.dayTitle} time={summary.time} timeLine={summary.timeWithZone} />}
      rebookHref={`/${slug}`}
      initialState={initialState}
      labels={labels}
    />
  );
}
