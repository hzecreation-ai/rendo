import { formatTimeOfDay, getVideoJoinState, isVideoOpeningDayBefore } from "@rdv/domain";
import { type AppLocale, DEFAULT_LOCALE, findBrowserLocale, isLocale, LOCALE_COOKIE } from "@rdv/i18n";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import {
  AppointmentSummaryLines,
  buildAppointmentSummaryTexts,
} from "../../../../booking/appointment-summary";
import {
  BOOKING_COLUMN_CLASSES,
  BookingHeader,
  TEXT_MARKER,
  withElement,
} from "../../../../booking/booking-header";
import { AppointmentStatusTag } from "../../../../client-appointment/appointment-status-tag";
import { ArrivalMessage } from "../../../../client-appointment/arrival-message";
import { ClientAppointmentActions } from "../../../../client-appointment/client-appointment-actions";
import {
  buildClientAppointmentView,
  cancelConfirmPath,
  clientAppointmentPath,
  isCancelConfirmParam,
  parseNoticeParams,
} from "../../../../client-appointment/client-appointment-view";
import { LinkExpiredView } from "../../../../client-appointment/link-expired-view";
import { LanguageSwitcher } from "../../../../components/ui/language-switcher";
import { Message } from "../../../../components/ui/message";
import { isVideoVisible } from "../../../../server/feature-flags";
import { getManagedAppointment } from "../../../../server/managed-appointment";
import { VideoJoinLine } from "../../../../video/video-join-line";
import { joinVideoAction, replyAction } from "./actions";

type PageParams = Promise<{ token: string }>;
type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Page jamais indexée (CA6), quel que soit le cas. */
const NOT_INDEXED: Metadata["robots"] = { index: false, follow: false };

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const managed = await getManagedAppointment((await params).token);
  const t = await getTranslations("clientAppointment");
  return {
    title: managed ? t("pageTitle", { name: managed.professional.displayName }) : t("linkExpired.pageTitle"),
    robots: NOT_INDEXED,
  };
}

/**
 * Langues de la page « lien plus valable » : le rendez-vous n'est pas connu, donc le cookie, sinon le navigateur,
 * sinon le français puis l'arabe (maquette, partie 5).
 */
async function linkExpiredLocales(): Promise<[AppLocale, ...AppLocale[]]> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return [cookieLocale];
  const browserLocale = findBrowserLocale(headerStore.get("accept-language"));
  return browserLocale ? [browserLocale] : ["fr", "ar"];
}

/**
 * Écran C4 « Votre rendez-vous » (ticket 021-e ; maquette `c4-votre-rendez-vous.md`, validée le 2026-12-16,
 * décision 45), ouvert par le lien personnel du rappel, sans se connecter. Thème du professionnel du rendez-vous
 * (mise en page `rdv/[token]`).
 *
 * Rendu en entier par le serveur, à chaque requête (`Cache-Control: private, no-store`, rendu dynamique de Next.js),
 * jamais indexé. Jour et heure du Maroc (`time.oneZone`), sans lire le fuseau du navigateur (CA4, décision 25).
 * Langue : cookie, sinon langue du rendez-vous (relais `proxy.ts`), sinon navigateur (S-044).
 *
 * Adresse : `/rdv/{jeton}` ; `?annuler` ouvre la confirmation d'annulation sans JavaScript ; `?fait=…` ou
 * `?erreur=…` au retour d'un envoi (`actions.ts`).
 *
 * Visio (ticket 022-d ; maquette `c5-visio.md`, partie 2.5 ; décision 46), seulement avec l'interrupteur
 * `VIDEO_VISIBLE` allumé : avant l'ouverture, une phrase sous la carte dit l'heure d'ouverture (heure du Maroc) ;
 * pendant la fenêtre, « Rejoindre la visio » est le seul bouton plein (« Je confirme » disparaît, le statut ne change
 * pas) ; la page restée ouverte se met à jour seule à l'heure d'ouverture.
 */
export default async function ClientAppointmentPage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  const { token } = await params;
  const managed = await getManagedAppointment(token);
  if (!managed) return <LinkExpiredView locales={await linkExpiredLocales()} />;

  const query = await searchParams;
  const now = new Date();
  const video = isVideoVisible() ? getVideoJoinState(managed, now) : null;
  const view = buildClientAppointmentView(managed, now, parseNoticeParams(query), video);
  const requestLocale = await getLocale();
  const locale: AppLocale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
  const [t, tBooking, tTime, tAppointment] = await Promise.all([
    getTranslations("clientAppointment"),
    getTranslations("booking"),
    getTranslations("time"),
    getTranslations("appointment"),
  ]);
  const { displayName, profession, slug, timeZone } = managed.professional;

  const summary = buildAppointmentSummaryTexts({
    startsAt: managed.startsAt,
    mode: managed.mode,
    timeZone,
    locale,
    oneZone: (time) => tTime("oneZone", { time }),
    modeLabels: { VIDEO: tBooking("chooseSlot.mode.video"), IN_PERSON: tBooking("chooseSlot.mode.inPerson") },
  });
  const proName = <bdi>{displayName}</bdi>;
  /** Texte traduit avec le nom du professionnel entier et isolé (`<bdi>`, CA8 de la maquette). */
  const withName = (text: string) => withElement(text, TEXT_MARKER, proName);
  // « À l'adresse convenue avec {nom}. » seulement pour un rendez-vous sur place à venir ; rien sur la visio (022-d).
  const isActive = view.phase === "BOOKED" || view.phase === "CONFIRMED" || view.phase === "STARTED";
  const modeNote =
    managed.mode === "IN_PERSON" && isActive
      ? withName(tBooking("done.modeInPerson", { name: TEXT_MARKER }))
      : undefined;

  const notice =
    view.notice === "confirmed" ? (
      <ArrivalMessage variant="success">{t("confirmed")}</ArrivalMessage>
    ) : view.notice === "cancelled" ? (
      <ArrivalMessage variant="success">{withName(t("cancelled", { name: TEXT_MARKER }))}</ArrivalMessage>
    ) : view.notice === "errorStarted" ? (
      <ArrivalMessage variant="error">{t("error.started")}</ArrivalMessage>
    ) : view.notice === "errorCancelledByPro" ? (
      <ArrivalMessage variant="error">
        {withName(t("error.alreadyCancelledByPro", { name: TEXT_MARKER }))}
      </ArrivalMessage>
    ) : view.notice === "errorFailed" ? (
      <ArrivalMessage variant="error">{t("error.actionFailed")}</ArrivalMessage>
    ) : null;

  const info =
    view.info === "started"
      ? withName(t("started", { name: TEXT_MARKER }))
      : view.info === "cancelledByPro"
        ? withName(t("cancelledByPro", { name: TEXT_MARKER }))
        : null;

  // « La visio ouvrira à 15 h 45 (heure du Maroc, GMT), sur cette page. Rien à installer. » ou « La visio est
  // ouverte. Rien à installer. » (maquette, planches 6a à 6c).
  const videoLine = view.video
    ? `${
        view.video.kind === "OPEN"
          ? tAppointment("videoOpenNow")
          : tAppointment(
              isVideoOpeningDayBefore(managed, view.video.opensAt, timeZone)
                ? "videoOpensAtDayBefore"
                : "videoOpensAt",
              {
                time: tTime("oneZone", { time: formatTimeOfDay(view.video.opensAt, timeZone, locale) }),
              },
            )
      } ${t("videoNoInstall")}`
    : null;

  return (
    <div className="flex flex-1 flex-col">
      <BookingHeader
        displayName={displayName}
        profession={profession}
        aside={<LanguageSwitcher returnTo={clientAppointmentPath(token)} />}
      />
      <main className={BOOKING_COLUMN_CLASSES}>
        <div className="@container flex flex-1 flex-col gap-5 px-4 pt-6 pb-6 min-[56em]:px-6 min-[56em]:pt-10">
          {notice}
          <h1 className="font-heading text-title leading-tight font-semibold">{t("title")}</h1>
          <section
            aria-label={t("title")}
            className="@container flex flex-col gap-2.5 rounded-card border border-border bg-surface px-4.5 py-4 shadow-card"
          >
            <AppointmentStatusTag tag={view.tag} label={t(`status.${view.tag}`)} />
            <AppointmentSummaryLines
              texts={summary}
              modeNote={modeNote}
              isStruckThrough={view.isStruckThrough}
            />
          </section>
          {videoLine && view.video ? (
            <VideoJoinLine
              msUntilOpen={view.video.kind === "OPENS_LATER" ? view.video.msUntilOpen : null}
              msUntilClose={view.video.kind === "OPENS_LATER" ? view.video.msUntilClose : null}
            >
              {videoLine}
            </VideoJoinLine>
          ) : null}
          {info ? <Message variant="info">{info}</Message> : null}
          {/* Masquée quand la confirmation d'annulation est ouverte (maquette, planche 1d). */}
          {view.hasQuestion ? (
            <p className="[main:has(#c4-cancel-question)_&]:hidden">{t("question")}</p>
          ) : null}
        </div>
        <ClientAppointmentActions
          // Un nouvel état (confirmé, annulé…) repart de zéro : confirmation fermée, aucune erreur.
          key={view.phase}
          canConfirm={view.canConfirm}
          canCancel={view.canCancel}
          canJoinVideo={view.canJoinVideo}
          rebookHref={view.canRebook ? `/${slug}` : null}
          isConfirmInitiallyOpen={view.canCancel && isCancelConfirmParam(query.annuler)}
          cancelConfirmHref={cancelConfirmPath(token)}
          closeHref={clientAppointmentPath(token)}
          confirmAction={replyAction.bind(null, token, "CONFIRM")}
          cancelAction={replyAction.bind(null, token, "CANCEL")}
          joinVideoAction={joinVideoAction.bind(null, token)}
          labels={{
            confirm: t("confirm"),
            cancel: t("cancel"),
            sending: t("sending"),
            actionFailed: t("error.actionFailed"),
            rebook: t("rebook"),
            cancelQuestion: t("cancelConfirm.question"),
            cancelText: withName(t("cancelConfirm.text", { name: TEXT_MARKER })),
            cancelYes: t("cancelConfirm.yes"),
            cancelNo: t("cancelConfirm.no"),
            joinVideo: t("joinVideo"),
          }}
        />
      </main>
    </div>
  );
}
