import {
  CLIENTS_PAGE_SIZE,
  type ClientActivity,
  type Locale,
  type PeriodTotals,
  clientLineMomentOf,
  formatClientDay,
  formatTimeOfDay,
  getCalendarDay,
  isCancelledOnlyClient,
  relativeDayOf,
} from "@rdv/domain";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ProgressLink } from "../../../../../navigation/progress-link";
import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PRO_LINK_PATH } from "../../../../../auth/paths";
import { buttonClassName } from "../../../../../components/ui/button";
import { CalendarIcon, ClockIcon, CrossIcon, NextIcon, PeopleIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { clientHref, clientsHref, searchTextOf } from "../../../../../pro-clients/clients-flow";
import { ClientSearchField } from "../../../../../pro-clients/client-search-field";
import { DeletedNotice } from "../../../../../pro-clients/delete-client-controls";
import {
  DELETED_CLIENT_COOKIE,
  isDeletionAnnounced,
  readDeletedClientName,
} from "../../../../../pro-clients/delete-client-flow";
import { ClearSearchLink, FocusAddedRow, OfflineNotice } from "../../../../../pro-clients/list-helpers";
import { agendaScopeOf, requestLocale } from "../../../../../server/agenda/agenda-request-context";
import { type ClientsScreen, loadClients } from "../../../../../server/clients/load-clients";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { ProMenuFrame } from "../menu-frame";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("proClients");
  return { title: t("pageTitle") };
}

const MAIN_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-4 pb-6 [overflow-wrap:anywhere] " +
  "@min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10";
const TITLE_CLASSES = "font-heading text-title leading-tight font-semibold @min-[56em]/frame:text-title-lg";
const CARD_CLASSES = "rounded-card border border-border bg-surface shadow-card";
const TEXT_LINK_CLASSES =
  "inline-flex min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline " +
  "underline-offset-[3px]";
const TAG_CLASSES =
  "inline-flex items-center gap-1 rounded-tag px-2.5 py-0.5 text-small leading-normal font-semibold";
/*
 * Une ligne par client, entièrement cliquable (action principale de l'écran). Ordinateur (48 em et plus) : nom ·
 * nombre · prochain ou dernier · chevron, sur une ligne ; téléphone : trois lignes, chevron au bout ; moins de 21 em
 * (320 px, police à 200 %) : chevron masqué, icônes masquées sous 20 em.
 */
const ROW_CLASSES =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3 text-text no-underline " +
  "hover:bg-primary-soft @max-[21em]/frame:grid-cols-[minmax(0,1fr)] " +
  "@min-[48em]/frame:grid-cols-[minmax(0,1fr)_10em_minmax(0,1.3fr)_1.25em] @min-[48em]/frame:gap-x-4 " +
  "@min-[48em]/frame:min-h-15 @min-[48em]/frame:px-5 @min-[48em]/frame:py-2.5";

/** Séparateur des morceaux d'un texte lu (« Ce mois-ci, 18 rendez-vous, dont 7 à venir »). */
const LIST_SEPARATOR: Record<Locale, string> = { fr: ", ", ar: "، " };

const SEARCH_INPUT_ID = "p7-search";
const LIST_ID = "p7-list";

type Loaded = { screen: ClientsScreen; timeZone: string } | null;

/** Lecture des données ; `null` si elles n'ont pas pu être lues (état « erreur »). */
async function readScreen(query: unknown, shown: unknown): Promise<Loaded> {
  // Garde hors du `try` : ses renvois (P1, P2) sont laissés à Next.js.
  const { professional } = await requireReadyPro();
  try {
    const screen = await loadClients({
      scope: agendaScopeOf(professional),
      now: new Date(),
      timeZone: professional.timeZone,
      query,
      shown,
    });
    return { screen, timeZone: professional.timeZone };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Écran P7 : lecture des clients impossible", { name: (error as Error | null)?.name });
    return null;
  }
}

/**
 * Écran P7 « Vos clients » (ticket 019 ; maquette `p7-clients.md`, validée le 2026-12-18, décision 50) : en haut,
 * « Vos rendez-vous » (ce mois-ci, le mois dernier, depuis le début ; annulés à part) ; puis « Chercher un client » ;
 * puis la liste, une ligne par client vers sa fiche (P8), 50 par 50. Nombres calculés par requête (architecture
 * 5.2) ; seuls les clients du professionnel connecté. Heures du Maroc, sans mention (décision 26).
 *
 * Après la suppression d'une fiche depuis P8 (ticket 035, CA5) : « La fiche de {client} est supprimée. » en haut,
 * annoncé au lecteur d'écran et focalisé ; le nom vient d'un témoin d'une minute (jamais de l'adresse).
 */
export default async function ProClientsPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const [loaded, locale, t, tCommon, tClient, cookieStore] = await Promise.all([
    readScreen(query.q, query.n),
    requestLocale(),
    getTranslations("proClients"),
    getTranslations("common"),
    getTranslations("proClient"),
    cookies(),
  ]);
  const deletedName = readDeletedClientName(
    isDeletionAnnounced(query),
    cookieStore.get(DELETED_CLIENT_COOKIE)?.value,
  );
  const deletedNotice = deletedName ? (
    <DeletedNotice>{tClient("deleted", { client: deletedName })}</DeletedNotice>
  ) : null;
  const searchText = searchTextOf(query.q);
  const join = (parts: (string | null)[]) =>
    parts.filter((part) => part !== null).join(LIST_SEPARATOR[locale]);

  if (!loaded) {
    // « Réessayer » plein : un simple lien vers la même adresse (marche sans JavaScript).
    return (
      <ProMenuFrame current="clients">
        <main className={MAIN_CLASSES}>
          <h1 className={TITLE_CLASSES}>{t("title")}</h1>
          <Message variant="error">{t("loadFailed")}</Message>
          <a href={clientsHref({ query: searchText })} className={`${buttonClassName()} self-start`}>
            {tCommon("retry")}
          </a>
        </main>
      </ProMenuFrame>
    );
  }

  const { screen, timeZone } = loaded;

  if (screen.clientCount === 0) {
    // Aucun client : ni cases ni recherche ; une seule action, « Partager votre lien » (P4).
    return (
      <ProMenuFrame current="clients">
        <main className={MAIN_CLASSES}>
          <h1 className={TITLE_CLASSES}>{t("title")}</h1>
          {deletedNotice}
          <OfflineNotice text={tCommon("offline")} />
          <div className={`${CARD_CLASSES} flex flex-col items-center gap-3 px-5 py-8 text-center`}>
            <span className="grid size-16 place-items-center rounded-full bg-primary-soft text-primary-text">
              <PeopleIcon className="size-8" />
            </span>
            <h2 className="font-heading text-subtitle font-semibold">{t("empty.title")}</h2>
            <p className="max-w-[28em] text-text-muted">{t("empty.text")}</p>
            <a
              href={PRO_LINK_PATH}
              className={`${buttonClassName({ isBlock: true })} mt-2 @min-[48em]/frame:inline-flex @min-[48em]/frame:w-auto`}
            >
              {t("empty.action")}
            </a>
          </div>
        </main>
      </ProMenuFrame>
    );
  }

  const now = new Date();
  const today = getCalendarDay(now, timeZone);
  const time = (instant: Date) => formatTimeOfDay(instant, timeZone, locale);
  const dayOf = (instant: Date) => formatClientDay(getCalendarDay(instant, timeZone), today, locale);

  /** « Prochain : … » ou « Dernier : … » d'une ligne (décision du PO du 2026-12-18 sur « aujourd'hui », « demain »). */
  function momentText(client: ClientActivity): string | null {
    const moment = clientLineMomentOf(client);
    if (!moment) return null;
    const relative = relativeDayOf(moment.at, now, timeZone);
    if (moment.kind === "next") {
      if (relative === "today") return t("nextToday", { time: time(moment.at) });
      if (relative === "tomorrow") return t("nextTomorrow", { time: time(moment.at) });
      return t("next", { day: dayOf(moment.at), time: time(moment.at) });
    }
    if (relative === "today") return t("lastToday", { time: time(moment.at) });
    return t("last", { day: dayOf(moment.at) });
  }

  const periods: { key: "thisMonth" | "lastMonth" | "allTime"; totals: PeriodTotals }[] = [
    { key: "thisMonth", totals: screen.totals.thisMonth },
    { key: "lastMonth", totals: screen.totals.lastMonth },
    { key: "allTime", totals: screen.totals.allTime },
  ];
  const shownCount = screen.clients.length;
  const hasMore = shownCount < screen.matchingCount;

  return (
    <ProMenuFrame current="clients">
      <main className={MAIN_CLASSES}>
        <h1 className={TITLE_CLASSES}>{t("title")}</h1>
        {deletedNotice}
        <OfflineNotice text={tCommon("offline")} />

        {screen.isSearching ? null : (
          <section
            aria-labelledby="p7-totals"
            className={`${CARD_CLASSES} flex flex-col gap-3 p-4 @min-[48em]/frame:p-5`}
          >
            <h2 id="p7-totals" className="font-heading text-subtitle font-semibold">
              {t("totals.title")}
            </h2>
            <ul className="grid grid-cols-3 gap-2 @max-[21em]/frame:grid-cols-1 @min-[48em]/frame:gap-3">
              {periods.map(({ key, totals }) => {
                const unit = t("totals.unit", { n: totals.count });
                const upcoming = totals.upcoming > 0 ? t("totals.upcoming", { n: totals.upcoming }) : null;
                const cancelled =
                  totals.cancelled > 0 ? t("totals.cancelled", { n: totals.cancelled }) : null;
                return (
                  <li
                    key={key}
                    data-period={key}
                    className="flex min-w-0 flex-col gap-0.5 rounded-control border border-border bg-bg px-3 py-2.5"
                  >
                    {/* Lu en entier : « Ce mois-ci, 18 rendez-vous, dont 7 à venir, 2 annulés en plus ». */}
                    <span className="sr-only">
                      {join([t(`totals.${key}`), `${totals.count} ${unit}`, upcoming, cancelled])}
                    </span>
                    <span aria-hidden="true" className="text-small leading-snug text-text-muted">
                      {t(`totals.${key}`)}
                    </span>
                    <span aria-hidden="true" className="flex flex-wrap items-baseline gap-x-1.5">
                      <span data-total="" className="font-heading text-title leading-tight font-semibold">
                        {totals.count}
                      </span>
                      <span className="text-small text-text-muted">{unit}</span>
                    </span>
                    {upcoming ? (
                      <span
                        aria-hidden="true"
                        className="hidden text-small text-text-muted @min-[48em]/frame:block"
                      >
                        {upcoming}
                      </span>
                    ) : null}
                    {cancelled ? (
                      <span
                        aria-hidden="true"
                        className="hidden text-small text-text-muted @min-[48em]/frame:block"
                      >
                        {cancelled}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <p className="hidden text-small text-text-muted @min-[48em]/frame:block">{t("totals.note")}</p>
            {screen.totals.allTime.cancelled > 0 ? (
              // Téléphone : les annulés en une phrase (déjà lus dans chaque case).
              <p aria-hidden="true" className="text-small text-text-muted @min-[48em]/frame:hidden">
                {t("totals.cancelledSummary", {
                  month: screen.totals.thisMonth.cancelled,
                  last: screen.totals.lastMonth.cancelled,
                  all: screen.totals.allTime.cancelled,
                })}
              </p>
            ) : null}
          </section>
        )}

        <ClientSearchField
          id={SEARCH_INPUT_ID}
          label={t("search.label")}
          hint={t("search.hint")}
          query={searchText}
        />

        <div className="flex flex-col gap-3">
          {/* Nombre de clients ou de résultats, annoncé après la frappe sans bouger le focus. */}
          <p aria-live="polite" className="text-small text-text-muted">
            {screen.isSearching
              ? t("resultCount", { n: screen.matchingCount })
              : t("count", { n: screen.clientCount })}
          </p>

          {screen.isSearching && screen.matchingCount === 0 ? (
            <p className="text-text">{t("noResult", { query: searchText })}</p>
          ) : null}

          {screen.clients.length > 0 ? (
            <ul id={LIST_ID} className={`${CARD_CLASSES} overflow-hidden`}>
              {screen.clients.map((client) => {
                const isCancelledOnly = isCancelledOnlyClient(client);
                const count = isCancelledOnly
                  ? t("cancelledOnly", { n: client.cancelledCount })
                  : t("appointmentCount", { n: client.activeCount });
                const moment = momentText(client);
                const MomentIcon = clientLineMomentOf(client)?.kind === "next" ? CalendarIcon : ClockIcon;
                return (
                  <li key={client.id} className="border-t border-border first:border-t-0">
                    <ProgressLink
                      href={clientHref(client.id)}
                      data-list-row=""
                      data-client-id={client.id}
                      className={ROW_CLASSES}
                    >
                      {/*
                       * Nom lu : la phrase entière (« Youssef El Idrissi, 11 rendez-vous, prochain : … »). Le texte
                       * visible est caché au lecteur d'écran plutôt que doublé par un `aria-label`.
                       */}
                      <span className="sr-only">{join([client.displayName, count, moment])}</span>
                      <span aria-hidden="true" className="col-start-1 row-start-1 leading-snug font-semibold">
                        <bdi>{client.displayName}</bdi>
                      </span>
                      <span
                        aria-hidden="true"
                        className="col-start-1 row-start-2 text-message text-text-muted @min-[48em]/frame:col-start-2 @min-[48em]/frame:row-start-1"
                      >
                        {isCancelledOnly ? (
                          <span className={`${TAG_CLASSES} bg-cancelled-bg text-cancelled`}>
                            <CrossIcon className="size-[1em] @max-[20em]/frame:hidden" strokeWidth={2.25} />
                            {count}
                          </span>
                        ) : (
                          count
                        )}
                      </span>
                      {moment ? (
                        <span
                          aria-hidden="true"
                          className="col-start-1 row-start-3 inline-flex items-start gap-1.5 text-message text-text-muted @min-[48em]/frame:col-start-3 @min-[48em]/frame:row-start-1"
                        >
                          <MomentIcon className="mt-[0.1em] @max-[20em]/frame:hidden" />
                          <span>{moment}</span>
                        </span>
                      ) : null}
                      <NextIcon className="col-start-2 row-span-3 row-start-1 self-center justify-self-end text-text-muted rtl:-scale-x-100 @max-[21em]/frame:hidden @min-[48em]/frame:col-start-4 @min-[48em]/frame:row-span-1" />
                    </ProgressLink>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <FocusAddedRow listId={LIST_ID} rowCount={shownCount} resetKey={searchText} />

          {screen.isSearching ? (
            <ClearSearchLink href={clientsHref()} inputId={SEARCH_INPUT_ID} className={TEXT_LINK_CLASSES}>
              <CrossIcon />
              {t("clearSearch")}
            </ClearSearchLink>
          ) : null}

          {hasMore ? (
            <div className="flex flex-col items-center gap-2 pt-1">
              <p className="text-small text-text-muted">
                {t("shown", { shown: shownCount, total: screen.matchingCount })}
              </p>
              <ProgressLink
                href={clientsHref({ query: searchText, shown: shownCount + CLIENTS_PAGE_SIZE })}
                replace
                scroll={false}
                className={`${buttonClassName({ variant: "secondary", isBlock: true })} @min-[48em]/frame:inline-flex @min-[48em]/frame:w-auto`}
              >
                {t("showMore")}
              </ProgressLink>
            </div>
          ) : null}
        </div>
      </main>
    </ProMenuFrame>
  );
}
