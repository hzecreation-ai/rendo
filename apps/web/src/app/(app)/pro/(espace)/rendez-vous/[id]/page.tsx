import type { ProAppointmentDetail } from "@rdv/db";
import {
  type AgendaStatus,
  type Locale,
  agendaStatusOf,
  buildAgendaHref,
  capitalizeFirst,
  formatAgendaDay,
  formatClientPhone,
  formatTimeOfDay,
  getCalendarDay,
  getProAppointmentState,
  getVideoJoinState,
  isMessageFailureShown,
  isVideoOpeningDayBefore,
} from "@rdv/domain";
import { buildCancelledByProMessage, textDirection } from "@rdv/i18n";
import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { type ComponentType, type SVGProps, cache } from "react";
import { PRO_HOME_PATH } from "../../../../../../auth/paths";
import { buttonClassName } from "../../../../../../components/ui/button";
import {
  AlertIcon,
  BackIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  ClockIcon,
  CrossIcon,
  DotsIcon,
  NextIcon,
  PersonIcon,
  PinIcon,
  VideoIcon,
} from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
import {
  CancelConfirm,
  CancelNotice,
  CancelProvider,
  ProAppointmentActions,
} from "../../../../../../pro-appointment/cancel-controls";
import { MessagesCard } from "../../../../../../pro-appointment/messages-card";
import {
  CONFIRM_PARAM,
  OUTCOME_PARAM,
  cancelConfirmContent,
  cancelDoneKey,
  isConfirmRequested,
  isOpenedFromClient,
  proAppointmentPath,
  proClientPath,
  proVideoPath,
  readCancelNotice,
  withParam,
} from "../../../../../../pro-appointment/pro-appointment-flow";
import { RefreshOnReturn } from "../../../../../../pro-appointment/refresh-on-return";
import { agendaScopeOf, requestLocale } from "../../../../../../server/agenda/agenda-request-context";
import { areRemindersVisible, isVideoVisible } from "../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { VideoJoinLine } from "../../../../../../video/video-join-line";
import { ProMenuFrame } from "../../menu-frame";
import { cancelAppointmentAction } from "./actions";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Screen =
  | {
      kind: "found";
      detail: ProAppointmentDetail;
      professional: { displayName: string; timeZone: string };
    }
  | { kind: "notFound" }
  | { kind: "failed" };

/**
 * Lecture du rendez-vous, une fois par requête (titre de l'onglet et page). Le professionnel vient de la session ;
 * un rendez-vous d'un autre professionnel est « introuvable », comme un rendez-vous supprimé (CA4).
 */
const readScreen = cache(async (id: string): Promise<Screen> => {
  // Garde hors du `try` : ses renvois (P1, P2) sont laissés à Next.js.
  const { professional } = await requireReadyPro();
  try {
    const detail = await agendaScopeOf(professional).getProAppointment(id);
    return detail ? { kind: "found", detail, professional } : { kind: "notFound" };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Écran P6 : lecture du rendez-vous impossible", { name: (error as Error | null)?.name });
    return { kind: "failed" };
  }
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [{ id }, t] = await Promise.all([params, getTranslations("proAppointment")]);
  const screen = await readScreen(id);
  if (screen.kind === "found") return { title: t("pageTitle", { client: screen.detail.displayName }) };
  return { title: screen.kind === "notFound" ? t("notFound.title") : t("title") };
}

const STATUS_TAGS: Record<
  AgendaStatus,
  {
    key: "booked" | "confirmed" | "cancelledByClient" | "cancelledByPro";
    classes: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }
> = {
  BOOKED: { key: "booked", classes: "bg-pending-bg text-pending", Icon: DotsIcon },
  CONFIRMED: { key: "confirmed", classes: "bg-success-bg text-success", Icon: CheckIcon },
  CANCELLED_BY_CLIENT: {
    key: "cancelledByClient",
    classes: "bg-cancelled-bg text-cancelled",
    Icon: CrossIcon,
  },
  CANCELLED_BY_PRO: { key: "cancelledByPro", classes: "bg-cancelled-bg text-cancelled", Icon: CrossIcon },
};

const TAG_CLASSES =
  "inline-flex items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold";
const MAIN_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pt-4 pb-6 [overflow-wrap:anywhere] " +
  "@min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10";
const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto @min-[56em]/frame:text-title-lg";
/** « Votre agenda » : sur ordinateur seulement (sur téléphone, la flèche de la barre du haut). */
const BACK_LINK_CLASSES =
  "hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline " +
  "underline-offset-[3px] @min-[56em]/frame:inline-flex";
const TEXT_LINK_CLASSES =
  "inline-flex min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline " +
  "underline-offset-[3px]";
const LINE_CLASSES = "flex items-start gap-2.5 leading-snug";
const ICON_CLASSES = "mt-[0.1em] text-text-muted @max-[20em]/frame:hidden";
/*
 * Cartes : sur téléphone, une seule carte (jour, heure, mode, numéro, « Voir la fiche du client ») ; sur ordinateur
 * (cadre de 56 em et plus), deux cartes « Rendez-vous » et « Client », chacune avec son titre (maquette P6, 2.1 et
 * 2.2). Les deux sections s'effacent (`contents`) sur téléphone : leurs lignes se rangent dans la carte commune.
 */
const CARDS_CLASSES =
  "flex flex-col gap-2.5 rounded-card border border-border bg-surface p-4 shadow-card " +
  "@min-[56em]/frame:grid @min-[56em]/frame:grid-cols-2 @min-[56em]/frame:items-start @min-[56em]/frame:gap-5 " +
  "@min-[56em]/frame:border-0 @min-[56em]/frame:bg-transparent @min-[56em]/frame:p-0 @min-[56em]/frame:shadow-none";
const CARD_CLASSES =
  "contents @min-[56em]/frame:flex @min-[56em]/frame:flex-col @min-[56em]/frame:gap-2.5 " +
  "@min-[56em]/frame:rounded-card @min-[56em]/frame:border @min-[56em]/frame:border-border " +
  "@min-[56em]/frame:bg-surface @min-[56em]/frame:p-5 @min-[56em]/frame:shadow-card";
/*
 * Interrupteur `REMINDERS_VISIBLE` allumé (ticket 021-f ; maquette P6, 2.1 et 2.2) : sur ordinateur, les cartes
 * « Rendez-vous » et « Client » s'empilent à gauche et la carte « Messages WhatsApp » prend la colonne de droite ;
 * sur téléphone, la carte commune, puis la carte « Messages WhatsApp », puis « Réservé le… » en petit.
 */
const LAYOUT_WITH_MESSAGES_CLASSES =
  "flex flex-col gap-4 @min-[56em]/frame:grid @min-[56em]/frame:grid-cols-2 @min-[56em]/frame:items-start " +
  "@min-[56em]/frame:gap-5";
const STACKED_CARDS_CLASSES =
  "flex flex-col gap-2.5 rounded-card border border-border bg-surface p-4 shadow-card " +
  "@min-[56em]/frame:gap-5 @min-[56em]/frame:border-0 @min-[56em]/frame:bg-transparent @min-[56em]/frame:p-0 " +
  "@min-[56em]/frame:shadow-none";
/** Titres des cartes : sur ordinateur seulement (ils nomment quand même leur section, par `aria-labelledby`). */
const CARD_TITLE_CLASSES = "hidden text-[1.0625em] font-semibold @min-[56em]/frame:block";

/**
 * Écran P6 « Rendez-vous » du professionnel (ticket 018 ; maquette `p6-rendez-vous.md`, validée le 2026-12-16,
 * décision 45) : le nom tapé à la réservation, le statut, le jour et l'heure du Maroc (sans mention de fuseau,
 * décision 26), le mode, le numéro WhatsApp entier, la fiche du client ; et la seule action, « Annuler le
 * rendez-vous », en deux temps sur le même écran, tant que l'heure de début n'est pas atteinte (CA2).
 *
 * Interrupteur `REMINDERS_VISIBLE` (S-046) : allumé, la confirmation montre le message WhatsApp exact que le client
 * recevra ; éteint (défaut), elle demande au professionnel de prévenir son client lui-même. La carte « Messages
 * WhatsApp » (ticket 021-f) : seulement allumé, avec l'étiquette « Message en échec » et la mise à jour au retour
 * sur l'onglet.
 *
 * Visio (ticket 022-d ; maquette `c5-visio.md`, partie 2.5, planches 6d à 6f), seulement avec l'interrupteur
 * `VIDEO_VISIBLE` allumé : avant l'ouverture, « La visio ouvrira à {heure}, sur cette page. » dans la carte
 * « Rendez-vous » (sans mention de fuseau, décision 26) ; pendant la fenêtre (15 min avant le début → fin + 30 min),
 * étiquette « Visio ouverte », « Rejoindre la visio » (plein) avant « Annuler » puis seul après le début, et « La visio
 * est ouverte. » à la place de « Ce rendez-vous a commencé… ». La page restée ouverte se met à jour seule à l'heure
 * d'ouverture.
 */
export default async function ProAppointmentPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ id }, query, locale, t, tAgenda, tMode, tCommon, tAppointment] = await Promise.all([
    params,
    searchParams,
    requestLocale(),
    getTranslations("proAppointment"),
    getTranslations("proAgenda"),
    getTranslations("proSlots.mode"),
    getTranslations("common"),
    getTranslations("appointment"),
  ]);
  const screen = await readScreen(id);
  if (screen.kind === "notFound") notFound();

  if (screen.kind === "failed") {
    // « Réessayer » plein : un simple lien vers la même adresse (marche sans JavaScript).
    return (
      <ProMenuFrame
        current="agenda"
        secondary={{ backHref: PRO_HOME_PATH, backLabel: t("backLabel"), title: t("title") }}
      >
        <main className={MAIN_CLASSES}>
          <a href={PRO_HOME_PATH} className={BACK_LINK_CLASSES}>
            <BackIcon className="rtl:-scale-x-100" />
            {t("back")}
          </a>
          <Message variant="error">{t("loadFailed")}</Message>
          <a href={proAppointmentPath(id)} className={`${buttonClassName()} self-start`}>
            {tCommon("retry")}
          </a>
        </main>
      </ProMenuFrame>
    );
  }

  const { detail, professional } = screen;
  const timeZone = professional.timeZone;
  const now = new Date();
  const state = getProAppointmentState(detail, now);
  const video = isVideoVisible() ? getVideoJoinState(detail, now) : null;
  const isVideoOpen = video?.kind === "OPEN";
  const status = agendaStatusOf(detail.status, detail.cancelledBy);
  const tag = STATUS_TAGS[status];
  const day = getCalendarDay(detail.startsAt, timeZone);
  const dayTitle = capitalizeFirst(formatAgendaDay(day, locale));
  const time = (instant: Date, inLocale: Locale = locale) => formatTimeOfDay(instant, timeZone, inLocale);
  const start = time(detail.startsAt);
  const end = time(detail.endsAt);
  const at = (instant: Date) => ({
    day: formatAgendaDay(getCalendarDay(instant, timeZone), locale),
    time: time(instant),
  });
  const client = detail.displayName;
  const remindersVisible = areRemindersVisible();
  // Ticket 021-f : étiquette « Message en échec » sous le nom, comme sur la ligne de l'agenda (CA1).
  const showMessageFailed = remindersVisible && isMessageFailureShown(detail, now);
  // Retour à l'agenda sur la période du rendez-vous ; l'affichage est celui retenu par l'appareil (cookie).
  // Ouvert depuis une fiche client (ticket 019, `?depuis=client`) : retour à cette fiche.
  const fromClient = isOpenedFromClient(query);
  const backHref = fromClient
    ? proClientPath(detail.clientId)
    : buildAgendaHref({ view: "day", day, viewsVisible: false });
  const back = fromClient
    ? { text: t("backToClient"), label: t("backToClientLabel") }
    : { text: t("back"), label: t("backLabel") };
  const pagePath = proAppointmentPath(detail.id, fromClient);

  const notice = readCancelNotice(query[OUTCOME_PARAM], {
    isCancelledByProfessional: status === "CANCELLED_BY_PRO",
    isCancelledByClient: status === "CANCELLED_BY_CLIENT",
    hasStartedWithoutCancellation: !state.canCancel && detail.status !== "CANCELLED",
  });
  const noticeText =
    notice === "done"
      ? t(cancelDoneKey(remindersVisible), { client })
      : notice === "alreadyCancelled"
        ? t("error.alreadyCancelled")
        : notice === "started"
          ? t("error.started")
          : null;

  const content = cancelConfirmContent({
    remindersVisible,
    hasFailedMessage: detail.hasFailedMessage,
    appointmentLocale: detail.locale,
    pageLocale: locale,
  });
  const preview = content.showPreview
    ? buildCancelledByProMessage(content.previewLocale, {
        proName: professional.displayName,
        date: formatAgendaDay(day, content.previewLocale),
        time: time(detail.startsAt, content.previewLocale),
      })
    : null;
  const confirmBody = (
    <>
      <p>{t(`cancelConfirm.${content.textKey}`, { day: dayTitle, start, end, client })}</p>
      {content.showFailedWarning ? (
        <Message variant="error">{t("cancelConfirm.failedWarning")}</Message>
      ) : null}
      {preview ? (
        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-1.5 text-small text-text-muted">
            <ChatIcon />
            {content.isPreviewInOtherLanguage
              ? t("cancelConfirm.previewOtherLanguage", {
                  language: t(`cancelConfirm.languageName.${content.previewLocale}`),
                })
              : t("cancelConfirm.previewLabel")}
          </p>
          <p
            lang={content.previewLocale}
            dir={textDirection(content.previewLocale)}
            data-message-preview=""
            className="max-w-[34em] rounded-[4px_14px_14px_14px] border border-bubble-border bg-bubble-bg px-3.5 py-3 @max-[13em]/frame:px-[8px] text-message leading-[1.45] whitespace-pre-line text-bubble-text [font-family:var(--font-system)] rtl:rounded-[14px_4px_14px_14px] rtl:leading-[1.7]"
          >
            {preview.body}
            <span className="mt-2 block text-[0.8125em] text-bubble-muted">{preview.footer}</span>
          </p>
        </div>
      ) : null}
    </>
  );

  const ModeIcon = detail.mode === "VIDEO" ? VideoIcon : PinIcon;
  const cancelLink = state.canCancel
    ? { label: t("cancel"), href: withParam(pagePath, CONFIRM_PARAM) }
    : null;
  const joinVideoLink = isVideoOpen ? { label: t("joinVideo"), href: proVideoPath(detail.id) } : null;
  const bookedAt = at(detail.createdAt);
  const cancelledAt = status === "CANCELLED_BY_PRO" && detail.cancelledAt ? at(detail.cancelledAt) : null;

  return (
    <ProMenuFrame
      current={fromClient ? "clients" : "agenda"}
      secondary={{ backHref, backLabel: back.label, title: t("title") }}
    >
      <main className={MAIN_CLASSES}>
        <CancelProvider
          key={`${detail.status}-${notice ?? ""}`}
          initialOpen={state.canCancel && isConfirmRequested(query)}
        >
          <a href={backHref} className={BACK_LINK_CLASSES}>
            <BackIcon className="rtl:-scale-x-100" />
            {back.text}
          </a>
          {noticeText ? (
            <CancelNotice variant={notice === "done" ? "success" : "info"}>{noticeText}</CancelNotice>
          ) : null}
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="flex min-w-0 flex-[1_1_20em] flex-col gap-1.5">
              <h1 className={TITLE_CLASSES}>
                <bdi>{client}</bdi>
              </h1>
              <p className="flex flex-wrap gap-1.5">
                <span className={`${TAG_CLASSES} ${tag.classes}`}>
                  <tag.Icon className="@max-[20em]/frame:hidden" />
                  {tAgenda(`status.${tag.key}`)}
                </span>
                {isVideoOpen ? (
                  <span className={`${TAG_CLASSES} bg-primary-soft text-primary-text`}>
                    <VideoIcon className="@max-[20em]/frame:hidden" />
                    {tAgenda("videoOpenNow")}
                  </span>
                ) : null}
                {showMessageFailed ? (
                  <span data-message-failed="" className={`${TAG_CLASSES} bg-danger-bg text-danger`}>
                    <AlertIcon className="@max-[20em]/frame:hidden" />
                    {tAgenda("messageFailed")}
                  </span>
                ) : null}
                {state.isPast ? (
                  <span className={`${TAG_CLASSES} bg-cancelled-bg text-cancelled`}>
                    <ClockIcon className="@max-[20em]/frame:hidden" />
                    {tAgenda("past")}
                  </span>
                ) : null}
              </p>
              {cancelledAt ? (
                <p className="text-small text-text-muted">{t("cancelledAt", cancelledAt)}</p>
              ) : null}
            </div>
            <ProAppointmentActions cancel={cancelLink} joinVideo={joinVideoLink} placement="inline" />
          </div>
          {state.canCancel ? (
            <CancelConfirm
              labels={{
                question: t("cancelConfirm.question"),
                yes: t("cancelConfirm.yes"),
                no: t("cancelConfirm.no"),
                cancelFailed: t("error.cancelFailed"),
              }}
              closeHref={pagePath}
              action={cancelAppointmentAction.bind(null, detail.id, fromClient)}
            >
              {confirmBody}
            </CancelConfirm>
          ) : null}
          {state.isInProgress && notice !== "started" && !isVideoOpen ? (
            <Message variant="info">{t("started")}</Message>
          ) : null}
          {/* Interrupteur éteint : disposition du ticket 018 (deux cartes côte à côte sur ordinateur). */}
          <div className={remindersVisible ? LAYOUT_WITH_MESSAGES_CLASSES : "contents"}>
            <div className={remindersVisible ? STACKED_CARDS_CLASSES : CARDS_CLASSES}>
              <section aria-labelledby="p6-appointment" className={CARD_CLASSES}>
                <h2 id="p6-appointment" className={CARD_TITLE_CLASSES}>
                  {t("section.appointment")}
                </h2>
                <p className={LINE_CLASSES}>
                  <CalendarIcon className={ICON_CLASSES} />
                  <strong className="font-semibold">{dayTitle}</strong>
                </p>
                <p className={LINE_CLASSES}>
                  <ClockIcon className={ICON_CLASSES} />
                  {/* Arabe : la plage reste écrite de gauche à droite, début à gauche (comme l'agenda). */}
                  <strong className="font-semibold">
                    <bdi dir={locale === "ar" ? "ltr" : undefined}>
                      {tAgenda("timeRange", { start, end })}
                    </bdi>
                  </strong>
                </p>
                <p className={LINE_CLASSES}>
                  <ModeIcon className={ICON_CLASSES} />
                  <strong className="font-semibold">
                    {tMode(detail.mode === "VIDEO" ? "video" : "inPerson")}
                  </strong>
                </p>
                {video ? (
                  <VideoJoinLine
                    msUntilOpen={video.kind === "OPENS_LATER" ? video.msUntilOpen : null}
                    msUntilClose={video.kind === "OPENS_LATER" ? video.msUntilClose : null}
                    iconClassName="@max-[20em]/frame:hidden"
                  >
                    {video.kind === "OPEN"
                      ? tAppointment("videoOpenNow")
                      : tAppointment(
                          isVideoOpeningDayBefore(detail, video.opensAt, timeZone)
                            ? "videoOpensAtDayBefore"
                            : "videoOpensAt",
                          { time: time(video.opensAt) },
                        )}
                  </VideoJoinLine>
                ) : null}
                <p
                  className={`order-last text-small text-text-muted @min-[56em]/frame:order-none ${remindersVisible ? "hidden @min-[56em]/frame:block" : ""}`}
                >
                  {t("bookedAt", bookedAt)}
                </p>
              </section>
              <section aria-labelledby="p6-client" className={CARD_CLASSES}>
                <h2 id="p6-client" className={CARD_TITLE_CLASSES}>
                  {t("section.client")}
                </h2>
                <p className={`${LINE_CLASSES} hidden @min-[56em]/frame:flex`}>
                  <PersonIcon className={ICON_CLASSES} />
                  <strong className="font-semibold">
                    <bdi>{client}</bdi>
                  </strong>
                </p>
                <p className={LINE_CLASSES}>
                  <ChatIcon className={ICON_CLASSES} />
                  <span>
                    <span className="sr-only">{`${t("phoneLabel")} `}</span>
                    {/* Numéro entier, de gauche à droite aussi en arabe (CA5). */}
                    <span dir="ltr" data-client-phone="" className="font-semibold [unicode-bidi:isolate]">
                      {formatClientPhone(detail.phoneE164)}
                    </span>
                  </span>
                </p>
                <a href={proClientPath(detail.clientId)} className={`${TEXT_LINK_CLASSES} -ms-1`}>
                  {t("openClient")}
                  <NextIcon className="rtl:-scale-x-100" />
                </a>
              </section>
            </div>
            {remindersVisible ? (
              <>
                <MessagesCard detail={detail} timeZone={timeZone} locale={locale} />
                {/* Téléphone : « Réservé le… » sous la carte des messages (maquette, planche 2a). */}
                <p className="text-small text-text-muted @min-[56em]/frame:hidden">
                  {t("bookedAt", bookedAt)}
                </p>
                <RefreshOnReturn />
              </>
            ) : null}
          </div>
          <ProAppointmentActions cancel={cancelLink} joinVideo={joinVideoLink} placement="bar" />
        </CancelProvider>
      </main>
    </ProMenuFrame>
  );
}
