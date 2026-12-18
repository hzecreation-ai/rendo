import type { ClientAppointment } from "@rdv/db";
import {
  type AgendaStatus,
  CLIENT_HISTORY_PAGE_SIZE,
  type Locale,
  agendaStatusOf,
  capitalizeFirst,
  formatClientDay,
  formatClientPhone,
  formatTimeOfDay,
  getCalendarDay,
  isCancelledAgendaStatus,
  isPastAppointment,
} from "@rdv/domain";
import type { Metadata } from "next";
import { ProgressLink } from "../../../../../../navigation/progress-link";
import { notFound, unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { type ComponentType, type SVGProps, cache } from "react";
import { PRO_CLIENTS_PATH } from "../../../../../../auth/paths";
import { buttonClassName } from "../../../../../../components/ui/button";
import {
  BackIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  CrossIcon,
  DotsIcon,
  NextIcon,
  PersonIcon,
  PinIcon,
  TrashIcon,
  VideoIcon,
} from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
import { proAppointmentPath, withParam } from "../../../../../../pro-appointment/pro-appointment-flow";
import { clientHref, firstParam } from "../../../../../../pro-clients/clients-flow";
import { DeleteClientControls } from "../../../../../../pro-clients/delete-client-controls";
import {
  DELETE_CONFIRM_PARAM,
  deleteConfirmContent,
  isDeleteChangedAnnounced,
  isDeleteConfirmRequested,
} from "../../../../../../pro-clients/delete-client-flow";
import { FocusAddedRow, OfflineNotice } from "../../../../../../pro-clients/list-helpers";
import { agendaScopeOf, requestLocale } from "../../../../../../server/agenda/agenda-request-context";
import { type ClientSheet, loadClientSheet } from "../../../../../../server/clients/load-clients";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { ProMenuFrame } from "../../menu-frame";
import { deleteClientAction } from "./actions";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Screen =
  | { kind: "found"; sheet: ClientSheet; timeZone: string; now: Date }
  | { kind: "notFound" }
  | { kind: "failed" };

/**
 * Lecture de la fiche, une fois par requête (titre de l'onglet et page). Le professionnel vient de la session ; une
 * fiche d'un autre professionnel est « introuvable », comme une fiche supprimée (CA4).
 */
const readScreen = cache(async (id: string, shown: string): Promise<Screen> => {
  // Garde hors du `try` : ses renvois (P1, P2) sont laissés à Next.js.
  const { professional } = await requireReadyPro();
  const now = new Date();
  try {
    const sheet = await loadClientSheet({ scope: agendaScopeOf(professional), clientId: id, now, shown });
    return sheet ? { kind: "found", sheet, timeZone: professional.timeZone, now } : { kind: "notFound" };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Écran P8 : lecture de la fiche impossible", { name: (error as Error | null)?.name });
    return { kind: "failed" };
  }
});

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const [{ id }, query, t] = await Promise.all([params, searchParams, getTranslations("proClient")]);
  const screen = await readScreen(id, firstParam(query.n));
  if (screen.kind === "found") return { title: t("pageTitle", { client: screen.sheet.client.displayName }) };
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

const MAIN_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pt-4 pb-6 [overflow-wrap:anywhere] " +
  "@min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10";
const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto @min-[56em]/frame:text-title-lg";
/** « Vos clients » : sur ordinateur seulement (sur téléphone, la flèche de la barre du haut). */
const BACK_LINK_CLASSES =
  "hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline " +
  "underline-offset-[3px] @min-[56em]/frame:inline-flex";
const CARD_CLASSES = "rounded-card border border-border bg-surface shadow-card";
const SECTION_TITLE_CLASSES = "font-heading text-subtitle font-semibold";
const TAG_CLASSES =
  "inline-flex items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold " +
  "whitespace-nowrap @max-[21em]/frame:whitespace-normal";
/*
 * Une ligne par rendez-vous, entièrement cliquable (action principale : voir le rendez-vous, P6). Jour et heures,
 * étiquettes à côté (en dessous sous 21 em), mode, « Nom donné » s'il y a lieu ; chevron au bout.
 */
const ROW_CLASSES =
  "grid grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-x-3 gap-y-1 px-4 py-3 text-text no-underline " +
  "hover:bg-primary-soft @max-[21em]/frame:grid-cols-[minmax(0,1fr)]";

const LIST_SEPARATOR: Record<Locale, string> = { fr: ", ", ar: "، " };
const HISTORY_LIST_ID = "p8-history";
/** Lignes de l'encadré de suppression : icône au début, texte à côté (maquette P8, planche 3a). */
const CONFIRM_LINE_CLASSES = "flex items-start gap-2.5";
const CONFIRM_ICON_CLASSES = "mt-[0.15em] flex-none text-text-muted @max-[20em]/frame:hidden";

/**
 * Écran P8 « Fiche d'un client » (ticket 019 ; maquette `p8-fiche-client.md`, validée le 2026-12-18, décision 50) :
 * le nom de la fiche (`Client.displayName`, qui ne change pas quand le client réserve sous un autre nom), le numéro
 * WhatsApp, trois nombres (à venir, passés, annulés), puis « À venir » (en entier, le plus proche d'abord) et
 * « Historique » (passés et annulés, du plus récent au plus ancien, 20 par 20). Chaque ligne ouvre P6, dont le retour
 * ramène ici (`?depuis=client`). Sur ordinateur, deux colonnes ; sur téléphone, écran secondaire comme P6 (flèche
 * retour vers « Vos clients », pas de menu du bas). Heures du Maroc, sans mention (décision 26).
 *
 * « Supprimer ce client » (ticket 035) : tout en bas, séparé par un trait ; sur ordinateur, en bas de la carte de
 * gauche (par la grille), mais après les rendez-vous dans l'ordre du clavier (maquette P8, partie 6).
 */
export default async function ProClientPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ id }, query, locale, t, tAgenda, tMode, tCommon] = await Promise.all([
    params,
    searchParams,
    requestLocale(),
    getTranslations("proClient"),
    getTranslations("proAgenda"),
    getTranslations("proSlots.mode"),
    getTranslations("common"),
  ]);
  const screen = await readScreen(id, firstParam(query.n));
  if (screen.kind === "notFound") notFound();

  const secondary = { backHref: PRO_CLIENTS_PATH, backLabel: t("backLabel"), title: t("title") };
  const backLink = (
    <a href={PRO_CLIENTS_PATH} className={BACK_LINK_CLASSES}>
      <BackIcon className="rtl:-scale-x-100" />
      {t("back")}
    </a>
  );

  if (screen.kind === "failed") {
    // « Réessayer » plein : un simple lien vers la même adresse (marche sans JavaScript).
    return (
      <ProMenuFrame current="clients" secondary={secondary}>
        <main className={MAIN_CLASSES}>
          {backLink}
          <Message variant="error">{t("loadFailed")}</Message>
          <a href={clientHref(id)} className={`${buttonClassName()} self-start`}>
            {tCommon("retry")}
          </a>
        </main>
      </ProMenuFrame>
    );
  }

  const { sheet, timeZone, now } = screen;
  const { client, counts } = sheet;
  const today = getCalendarDay(now, timeZone);
  const time = (instant: Date) => formatTimeOfDay(instant, timeZone, locale);
  const lower = (text: string) => (locale === "fr" ? text.toLocaleLowerCase("fr") : text);

  function row(appointment: ClientAppointment) {
    const status = agendaStatusOf(appointment.status, appointment.cancelledBy);
    const tag = STATUS_TAGS[status];
    const isCancelled = isCancelledAgendaStatus(status);
    const isPast = !isCancelled && isPastAppointment(appointment, now);
    const day = capitalizeFirst(
      formatClientDay(getCalendarDay(appointment.startsAt, timeZone), today, locale),
    );
    const start = time(appointment.startsAt);
    const end = time(appointment.endsAt);
    const statusLabel = tAgenda(`status.${tag.key}`);
    const modeLabel = tMode(appointment.mode === "VIDEO" ? "video" : "inPerson");
    // Nom tapé pour ce rendez-vous, seulement s'il diffère du nom de la fiche (décision du PO du 2026-12-15).
    const bookedName =
      appointment.bookedName !== client.displayName
        ? t("bookedName", { name: appointment.bookedName })
        : null;
    const label = [
      t("appointmentLabel", { day, start, end, status: lower(statusLabel), mode: lower(modeLabel) }),
      isPast ? tAgenda("a11y.past") : null,
      bookedName,
    ]
      .filter((part) => part !== null)
      .join(LIST_SEPARATOR[locale]);
    const ModeIcon = appointment.mode === "VIDEO" ? VideoIcon : PinIcon;
    return (
      <li key={appointment.id} className="border-t border-border first:border-t-0">
        <ProgressLink
          href={proAppointmentPath(appointment.id, true)}
          data-list-row=""
          data-appointment-id={appointment.id}
          className={ROW_CLASSES}
        >
          {/*
           * Nom lu : la phrase entière (« Mercredi 16 décembre, 16 h 00 à 17 h 00, confirmé, visio »). Le texte
           * visible est caché au lecteur d'écran plutôt que doublé par un `aria-label`.
           */}
          <span className="sr-only">{label}</span>
          <span
            aria-hidden="true"
            className={`col-start-1 row-start-1 font-semibold ${isCancelled || isPast ? "text-text-muted" : ""}`}
          >
            {`${day}${LIST_SEPARATOR[locale]}`}
            {/*
             * Arabe : la plage reste écrite de gauche à droite, début à gauche (comme l'agenda). D'un bloc ; sous
             * 21 em (320 px et police à 200 %), si elle ne tient pas sur une ligne, elle passe à la ligne autour du
             * tiret, chaque heure restant entière (espaces insécables), sans sortir de la carte (BUG-018). Le bloc
             * en ligne la garde entière quand elle tient, sur sa propre ligne au besoin.
             */}
            <bdi
              dir={locale === "ar" ? "ltr" : undefined}
              className="whitespace-nowrap @max-[21em]/frame:inline-block @max-[21em]/frame:whitespace-normal"
            >
              {tAgenda("timeRange", { start, end })}
            </bdi>
          </span>
          <span
            aria-hidden="true"
            className="col-start-2 row-start-1 flex flex-wrap justify-end gap-1.5 @max-[21em]/frame:col-start-1 @max-[21em]/frame:row-start-2 @max-[21em]/frame:justify-start"
          >
            <span className={`${TAG_CLASSES} ${tag.classes}`}>
              <tag.Icon className="size-[1em] @max-[20em]/frame:hidden" strokeWidth={2.25} />
              {statusLabel}
            </span>
            {isPast ? (
              <span className={`${TAG_CLASSES} bg-cancelled-bg text-cancelled`}>{tAgenda("past")}</span>
            ) : null}
          </span>
          <span
            aria-hidden="true"
            className="col-start-1 row-start-2 inline-flex items-center gap-1.5 text-message text-text-muted @max-[21em]/frame:row-start-3"
          >
            <ModeIcon className="@max-[20em]/frame:hidden" />
            {modeLabel}
          </span>
          {bookedName ? (
            <span
              aria-hidden="true"
              data-booked-name=""
              className="col-start-1 row-start-3 inline-flex items-start gap-1.5 text-message text-text-muted @max-[21em]/frame:row-start-4"
            >
              <PersonIcon className="mt-[0.1em] @max-[20em]/frame:hidden" />
              <span>{bookedName}</span>
            </span>
          ) : null}
          <NextIcon className="col-start-3 row-span-3 row-start-1 self-center text-text-muted rtl:-scale-x-100 @max-[21em]/frame:hidden" />
        </ProgressLink>
      </li>
    );
  }

  const historyShown = sheet.history.length;
  const hasMoreHistory = historyShown < sheet.historyTotal;
  const pagePath = clientHref(client.id, historyShown);
  const deletion = deleteConfirmContent(counts);
  // Lignes de l'encadré (ticket 035, textes du PO) : ce qui est effacé ; puis, seulement s'il y a des rendez-vous à
  // venir, leurs créneaux libérés et « aucun message » (décision 50) ; enfin « définitive ».
  const deleteBody = (
    <>
      <ul className="flex flex-col gap-2.5">
        <li className={CONFIRM_LINE_CLASSES}>
          <TrashIcon className={CONFIRM_ICON_CLASSES} />
          <span>{t("deleteConfirm.effect", { n: deletion.totalCount })}</span>
        </li>
        {deletion.hasUpcoming ? (
          <>
            <li className={CONFIRM_LINE_CLASSES}>
              <CalendarIcon className={CONFIRM_ICON_CLASSES} />
              <span>{t("deleteConfirm.upcoming", { n: deletion.upcomingCount })}</span>
            </li>
            <li className={CONFIRM_LINE_CLASSES} data-no-message="">
              <ChatIcon className={CONFIRM_ICON_CLASSES} />
              <span>{t("deleteConfirm.noMessage", { client: client.displayName })}</span>
            </li>
          </>
        ) : null}
      </ul>
      <p>
        <strong className="font-semibold">{t("deleteConfirm.final")}</strong>
      </p>
    </>
  );
  const countItems: { key: "upcoming" | "past" | "cancelled"; value: number }[] = [
    { key: "upcoming", value: counts.upcoming },
    { key: "past", value: counts.past },
    { key: "cancelled", value: counts.cancelled },
  ];

  return (
    <ProMenuFrame current="clients" secondary={secondary}>
      <main className={MAIN_CLASSES}>
        {backLink}
        <OfflineNotice text={tCommon("offline")} />
        {/*
         * Ordinateur : grille à deux colonnes ; à gauche le nom et la carte (ligne 1), puis la suppression collée en
         * bas de la carte (ligne 2) ; à droite les rendez-vous, sur les deux lignes. La ligne 2 prend le reste de la
         * hauteur : la carte n'est jamais étirée par la colonne de droite.
         */}
        <div className="flex flex-col gap-5 @min-[56em]/frame:grid @min-[56em]/frame:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] @min-[56em]/frame:grid-rows-[auto_1fr] @min-[56em]/frame:items-start @min-[56em]/frame:gap-x-6 @min-[56em]/frame:gap-y-0">
          <div className="flex flex-col gap-4 @min-[56em]/frame:col-start-1 @min-[56em]/frame:row-start-1">
            <h1 className={TITLE_CLASSES}>
              <bdi>{client.displayName}</bdi>
            </h1>
            <div className="flex flex-col gap-4 @min-[56em]/frame:rounded-t-card @min-[56em]/frame:border @min-[56em]/frame:border-b-0 @min-[56em]/frame:border-border @min-[56em]/frame:bg-surface @min-[56em]/frame:p-5 @min-[56em]/frame:pb-0">
              <p className="flex items-start gap-2.5">
                <ChatIcon className="mt-[0.1em] text-text-muted @max-[20em]/frame:hidden" />
                <span>
                  <span className="sr-only">{`${t("phoneLabel")} `}</span>
                  {/* Numéro entier, de gauche à droite aussi en arabe. */}
                  <span dir="ltr" data-client-phone="" className="font-semibold [unicode-bidi:isolate]">
                    {formatClientPhone(client.phoneE164)}
                  </span>
                </span>
              </p>
              <section aria-labelledby="p8-counts" className="flex flex-col gap-2">
                <h2 id="p8-counts" className="text-small font-semibold text-text-muted">
                  {t("counts.title")}
                </h2>
                {/* Mot avant le nombre dans le code (lu « À venir, 2 »), nombre au-dessus à l'écran. */}
                <dl className="grid grid-cols-3 gap-2 @max-[21em]/frame:grid-cols-1">
                  {countItems.map(({ key, value }) => (
                    <div
                      key={key}
                      data-count={key}
                      className="flex min-w-0 flex-col-reverse justify-end rounded-control border border-border bg-bg px-3 py-2"
                    >
                      <dt className="text-small leading-snug text-text-muted">{t(`counts.${key}`)}</dt>
                      <dd className="font-heading text-title leading-tight font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          </div>

          <div className="flex flex-col gap-5 @min-[56em]/frame:col-start-2 @min-[56em]/frame:row-span-2 @min-[56em]/frame:row-start-1 @min-[56em]/frame:pt-1">
            <section aria-labelledby="p8-upcoming" className="flex flex-col gap-2">
              <h2 id="p8-upcoming" className={SECTION_TITLE_CLASSES}>
                {t("upcoming.title")}
              </h2>
              {sheet.upcoming.length > 0 ? (
                <ul className={`${CARD_CLASSES} overflow-hidden`}>{sheet.upcoming.map(row)}</ul>
              ) : (
                <p className={`${CARD_CLASSES} px-4 py-3 text-text-muted`}>{t("upcoming.empty")}</p>
              )}
            </section>

            <section aria-labelledby="p8-history-title" className="flex flex-col gap-2">
              <h2 id="p8-history-title" className={SECTION_TITLE_CLASSES}>
                {t("history.title")}
              </h2>
              {sheet.history.length > 0 ? (
                <ul id={HISTORY_LIST_ID} className={`${CARD_CLASSES} overflow-hidden`}>
                  {sheet.history.map(row)}
                </ul>
              ) : (
                <p className={`${CARD_CLASSES} px-4 py-3 text-text-muted`}>{t("history.empty")}</p>
              )}
              <FocusAddedRow listId={HISTORY_LIST_ID} rowCount={historyShown} />
              {hasMoreHistory ? (
                <div className="flex flex-col items-center gap-2 pt-1">
                  <p className="text-small text-text-muted">
                    {t("shown", { shown: historyShown, total: sheet.historyTotal })}
                  </p>
                  <ProgressLink
                    href={clientHref(client.id, historyShown + CLIENT_HISTORY_PAGE_SIZE)}
                    replace
                    scroll={false}
                    className={`${buttonClassName({ variant: "secondary", isBlock: true })} @min-[48em]/frame:inline-flex @min-[48em]/frame:w-auto`}
                  >
                    {t("showMore")}
                  </ProgressLink>
                </div>
              ) : null}
            </section>
          </div>

          <div className="pt-1 @min-[56em]/frame:col-start-1 @min-[56em]/frame:row-start-2 @min-[56em]/frame:rounded-b-card @min-[56em]/frame:border @min-[56em]/frame:border-t-0 @min-[56em]/frame:border-border @min-[56em]/frame:bg-surface @min-[56em]/frame:px-5 @min-[56em]/frame:pt-4 @min-[56em]/frame:pb-5">
            <div className="flex flex-col border-t border-border pt-5 @min-[56em]/frame:pt-4">
              {/*
               * Clé avec le nombre à venir (ticket 048) : après un refus, l'encadré est refait avec les nouveaux
               * nombres et le nouveau « Oui ».
               */}
              <DeleteClientControls
                key={`${client.id}-${deletion.upcomingCount}`}
                labels={{
                  action: t("delete.action"),
                  help: t("delete.help"),
                  question: t("deleteConfirm.question", { client: client.displayName }),
                  yes: t("deleteConfirm.yes"),
                  no: t("deleteConfirm.no"),
                  deleting: t("deleting"),
                  deleteFailed: t("error.deleteFailed"),
                  changed: t("deleteConfirm.changed"),
                }}
                initialOpen={isDeleteConfirmRequested(query)}
                isChanged={isDeleteConfirmRequested(query) && isDeleteChangedAnnounced(query)}
                openHref={withParam(pagePath, DELETE_CONFIRM_PARAM)}
                closeHref={pagePath}
                action={deleteClientAction.bind(null, client.id, deletion.upcomingCount)}
              >
                {deleteBody}
              </DeleteClientControls>
            </div>
          </div>
        </div>
      </main>
    </ProMenuFrame>
  );
}
