"use client";

import {
  type AgendaView,
  type Locale,
  buildAgendaHref,
  capitalizeFirst,
  formatAgendaDate,
  formatAgendaDay,
  formatMonthTitle,
  formatWeekRange,
  getAgendaPeriod,
  isAgendaView,
  parseAgendaDate,
  shiftAgendaDay,
} from "@rdv/domain";
import { useLocale, useTranslations } from "next-intl";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { AgendaPayload } from "../../../../../agenda/agenda-payload";
import { useIsOnline } from "../../../../../components/browser-state";
import { Button, buttonClassName } from "../../../../../components/ui/button";
import { BackIcon, BellIcon, CalendarIcon, LinkIcon, NextIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { navigationProgress } from "../../../../../navigation/navigation-progress-store";
import { AgendaDayList } from "./agenda-day-list";
import { AgendaMonth } from "./agenda-month";
import { AgendaViewSelector } from "./agenda-view-selector";
import { AgendaWeek } from "./agenda-week";

/** Mise à jour automatique (S-036). */
const POLL_INTERVAL_MS = 30_000;
/** Attente avant de montrer le squelette (4f) : une réponse rapide ne fait rien clignoter. */
const SKELETON_DELAY_MS = 400;
/** Échecs de suite avant d'afficher `updateFailed` (CA13). */
const FAILURES_BEFORE_NOTICE = 3;
/** Adresse des données de l'agenda (ADR 008, point 4). */
const AGENDA_API_PATH = "/api/pro/agenda";

/** Période montrée : celle des données, ou celle demandée pendant qu'elle se charge. */
interface Period {
  view: AgendaView;
  date: string;
}

type PeriodStatus = "idle" | "pending" | "slow" | "failed";

/** Session finie ou mise en route pas finie : la page est rechargée, sa garde fait le renvoi. */
class AccessRefused extends Error {}

export interface AgendaScreenProps {
  /** Données du premier affichage, préparées par le serveur. */
  initial: AgendaPayload;
  /** Interrupteur `AGENDA_VIEWS_VISIBLE` (lu par le serveur). */
  viewsVisible: boolean;
  /** Écran P4 « Votre lien ». */
  linkPath: string;
  /** Écran P3 « Vos créneaux ». */
  slotsPath: string;
  /** Agenda vide : inviter à envoyer le lien. Faux quand il ne sert à aucun client (ticket 059-j). */
  isLinkInvited: boolean;
  /** Bandeau d'abonnement, rendu par le serveur (ticket 059-j) ; le même dans les trois affichages. */
  subscriptionBanner?: ReactNode;
  /** Le bandeau dit qu'il n'y a aucune plage sur place : la carte « sans créneaux » le dit déjà (ticket 059-r). */
  isBannerAboutMissingSlots?: boolean;
}

/** Clic ordinaire (pas d'ouverture dans un nouvel onglet) : la navigation peut être faite sans recharger. */
function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Retient l'affichage choisi (cookie `agendaView`). Requête simple et non action serveur : une action qui pose un
 * cookie fait relire toute la page par Next.js ; sur Safari, quitter l'agenda pendant cette lecture ramenait dessus
 * (BUG-060). `keepalive` : le choix est retenu même si on quitte la page aussitôt. Un échec est sans suite : seule
 * la mémoire de l'affichage manque.
 */
function rememberAgendaView(view: AgendaView): void {
  fetch(`${AGENDA_API_PATH}/affichage?view=${view}`, { method: "POST", keepalive: true }).catch(() => {});
}

/**
 * Agenda du professionnel dans le navigateur (écran P5, ticket 016-a ; ADR 008, points 3 et 5). Affiche ce que le
 * serveur a préparé ; tous les liens sont de vraies adresses (`<a>`), qui marchent sans JavaScript. Avec
 * JavaScript : changement de jour sans recharger (le haut reste en place, le focus reste sur le bouton appuyé),
 * adresse mise à jour, « retour » du navigateur suivi, mise à jour toutes les 30 s et au retour sur l'onglet,
 * nouveaux rendez-vous annoncés une fois, encadré pour ceux hors du jour affiché.
 */
export function AgendaScreen({
  initial,
  viewsVisible,
  linkPath,
  slotsPath,
  isLinkInvited,
  subscriptionBanner,
  isBannerAboutMissingSlots = false,
}: AgendaScreenProps) {
  const t = useTranslations("proAgenda");
  const tCommon = useTranslations("common");
  const locale = useLocale() as Locale;
  const isOnline = useIsOnline();

  const [data, setData] = useState(initial);
  const [shown, setShown] = useState<Period>({ view: initial.view, date: initial.date });
  const [status, setStatus] = useState<PeriodStatus>("idle");
  const [failures, setFailures] = useState(0);
  // Nouveaux rendez-vous dont le jour a été ouvert : ils sortent de l'encadré pour de bon (S-036).
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState("");

  const announcedRef = useRef<Set<string>>(new Set());
  const periodRequestRef = useRef<AbortController | null>(null);
  const pollRequestRef = useRef<AbortController | null>(null);
  const shownRef = useRef(shown);
  const todayRef = useRef(data.today);
  const isFocusToRestoreRef = useRef(false);
  const periodHeadingRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const periodHeadingId = useId();

  useEffect(() => {
    shownRef.current = shown;
    todayRef.current = data.today;
  }, [shown, data.today]);

  const fetchAgenda = useCallback(
    async (period: Period, signal: AbortSignal): Promise<AgendaPayload> => {
      const params = new URLSearchParams({ date: period.date, since: initial.since });
      if (viewsVisible) params.set("view", period.view);
      const response = await fetch(`${AGENDA_API_PATH}?${params.toString()}`, {
        signal,
        cache: "no-store",
        headers: { accept: "application/json" },
      });
      if (response.status === 401 || response.status === 403) {
        window.location.reload();
        throw new AccessRefused();
      }
      if (!response.ok) throw new Error(`Agenda : réponse ${response.status}`);
      return (await response.json()) as AgendaPayload;
    },
    [initial.since, viewsVisible],
  );

  /** Nouvelles données : remplacées par identifiant, sans toucher au défilement ni au focus ; annonces. */
  const applyPayload = useCallback(
    (payload: AgendaPayload) => {
      setData(payload);
      setFailures(0);
      // Nouveaux rendez-vous de la période : « Nouveau » sur la ligne ou le bloc (Jour, Semaine) ; en Mois, le
      // nombre du jour change, sans étiquette dans la case (CA6 du 016-c). Annoncés une fois dans les deux cas.
      const newInPeriod = [
        ...payload.appointments
          .filter((appointment) => appointment.isNew)
          .map((appointment) => ({
            id: appointment.id,
            name: appointment.name,
            dayLabel: appointment.dayLabel,
            time: appointment.startTime,
          })),
        ...(payload.month?.newInPeriod ?? []),
      ];
      if (newInPeriod.length > 0) {
        setDismissed(
          (previous) => new Set([...previous, ...newInPeriod.map((appointment) => appointment.id)]),
        );
      }
      const fresh = [...newInPeriod, ...payload.newElsewhere].filter(
        (item) => !announcedRef.current.has(item.id),
      );
      for (const item of fresh) announcedRef.current.add(item.id);
      if (fresh.length === 1) {
        const [only] = fresh;
        setAnnouncement(
          t("newAppointmentAnnounce", { client: only!.name, day: only!.dayLabel, time: only!.time }),
        );
      } else if (fresh.length > 1) {
        setAnnouncement(t("newAppointmentsAnnounce", { n: fresh.length }));
      }
    },
    [t],
  );

  /** Changement de période (flèches, « Aujourd'hui », « Voir ce jour », sélecteur, « retour » du navigateur). */
  const navigate = useCallback(
    (target: Period, href: string | null) => {
      periodRequestRef.current?.abort();
      pollRequestRef.current?.abort();
      const controller = new AbortController();
      periodRequestRef.current = controller;
      // Barre de chargement commune de l'espace (ticket 046) : elle court en plus de l'état 4f de l'agenda.
      const endProgress = navigationProgress.beginWork();
      shownRef.current = target;
      setShown(target);
      setStatus("pending");
      if (href) window.history.pushState(null, "", href);
      const slowTimer = window.setTimeout(
        () => setStatus((current) => (current === "pending" ? "slow" : current)),
        SKELETON_DELAY_MS,
      );
      fetchAgenda(target, controller.signal)
        .then((payload) => {
          if (controller.signal.aborted) return;
          applyPayload(payload);
          setShown({ view: payload.view, date: payload.date });
          setStatus("idle");
          isFocusToRestoreRef.current = true;
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || error instanceof AccessRefused) return;
          setStatus("failed");
        })
        .finally(() => {
          window.clearTimeout(slowTimer);
          endProgress();
        });
    },
    [applyPayload, fetchAgenda],
  );

  // Un lien qui disparaît après le changement (« Voir ce jour ») ne laisse pas le focus perdu : il va au titre.
  useEffect(() => {
    if (!isFocusToRestoreRef.current) return;
    isFocusToRestoreRef.current = false;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    (periodHeadingRef.current ?? titleRef.current)?.focus();
  }, [data]);

  // « Retour » et « Suivant » du navigateur : la période de l'adresse est chargée (rechargement : la page serveur).
  useEffect(() => {
    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get("view");
      const view = viewsVisible && isAgendaView(viewParam) ? viewParam : shownRef.current.view;
      const day = parseAgendaDate(params.get("date"));
      const date = day === null ? todayRef.current : formatAgendaDate(day);
      if (date !== shownRef.current.date || view !== shownRef.current.view) navigate({ view, date }, null);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [navigate, viewsVisible]);

  // Mise à jour toutes les 30 s (minuterie relancée après chaque réponse : jamais deux requêtes à la fois), en
  // pause quand la page est cachée, tout de suite au retour sur l'onglet et au retour du réseau.
  const isUpdating = status === "idle";
  useEffect(() => {
    if (!isUpdating) return;
    const period: Period = { view: data.view, date: data.date };
    let timer: number | undefined;
    let isStopped = false;

    function run() {
      if (isStopped || document.visibilityState === "hidden") return;
      pollRequestRef.current?.abort();
      const controller = new AbortController();
      pollRequestRef.current = controller;
      fetchAgenda(period, controller.signal)
        .then((payload) => {
          if (!controller.signal.aborted) applyPayload(payload);
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted && !(error instanceof AccessRefused))
            setFailures((count) => count + 1);
        })
        .finally(() => {
          if (!controller.signal.aborted && !isStopped) timer = window.setTimeout(run, POLL_INTERVAL_MS);
        });
    }
    function runNow() {
      window.clearTimeout(timer);
      run();
    }
    function handleVisibility() {
      if (document.visibilityState === "visible") runNow();
    }

    timer = window.setTimeout(run, POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", runNow);
    return () => {
      isStopped = true;
      window.clearTimeout(timer);
      pollRequestRef.current?.abort();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", runNow);
    };
  }, [isUpdating, data.view, data.date, fetchAgenda, applyPayload]);

  // Plus rien en cours en quittant l'agenda.
  useEffect(() => () => periodRequestRef.current?.abort(), []);

  function linkHandler(target: Period, href: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      navigate(target, href);
    };
  }

  function chooseView(view: AgendaView, href: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      rememberAgendaView(view);
      navigate({ view, date: shownRef.current.date }, href);
    };
  }

  // --- Ce qui est montré ------------------------------------------------------------------------------

  const shownDay = parseAgendaDate(shown.date) ?? parseAgendaDate(data.today)!;
  const isDataShown = shown.date === data.date && shown.view === data.view;
  const dayLabel = isDataShown ? data.dayLabel : formatAgendaDay(shownDay, locale);
  const periodTitle =
    shown.view === "month"
      ? t("monthTitle", formatMonthTitle(shownDay, locale))
      : shown.view === "week"
        ? t("weekRange", formatWeekRange(shownDay, locale))
        : shown.date === data.today
          ? t("todayDay", { day: capitalizeFirst(dayLabel) })
          : shown.date === formatAgendaDate(shiftAgendaDay("day", parseAgendaDate(data.today)!, 1))
            ? t("tomorrowDay", { day: dayLabel })
            : capitalizeFirst(dayLabel);

  const isListShown = status === "idle" || status === "pending";
  // En Mois, la réponse ne porte que des nombres : période vide = aucun rendez-vous non annulé (CA5 du 016-c).
  const isPeriodEmpty = data.month ? data.activeCount === 0 : data.appointments.length === 0;
  const contentKind =
    status === "failed"
      ? "failed"
      : status === "slow"
        ? "loading"
        : isPeriodEmpty && data.isAgendaEmpty
          ? data.hasSlots
            ? "agendaEmpty"
            : "noSlots"
          : isPeriodEmpty
            ? "emptyPeriod"
            : "list";
  const isCardWithLink = contentKind === "agendaEmpty" || contentKind === "noSlots";
  const shownBanner = isBannerAboutMissingSlots && contentKind === "noSlots" ? null : subscriptionBanner;
  const isNavigationShown = contentKind !== "noSlots";

  const hrefOf = (view: AgendaView, day: number | null) => buildAgendaHref({ view, day, viewsVisible });
  const previousDay = shiftAgendaDay(shown.view, shownDay, -1);
  const nextDay = shiftAgendaDay(shown.view, shownDay, 1);
  const todayTarget: Period = { view: shown.view, date: data.today };
  const shownPeriod = getAgendaPeriod(shown.view, shownDay);
  const isInShownPeriod = (date: string) => {
    const day = parseAgendaDate(date);
    return day !== null && day >= shownPeriod.first && day < shownPeriod.end;
  };
  const banner = data.newElsewhere.filter(
    (notice) => !dismissed.has(notice.id) && !isInShownPeriod(notice.date),
  );
  // « Voir ce jour » (encadré, prochain rendez-vous) ouvre l'affichage Jour à cette date, sans changer le choix
  // retenu sur l'appareil (maquette P5, partie 2.2) ; interrupteur éteint, c'est déjà l'affichage Jour.
  const showDayTarget = (date: string): { target: Period; href: string } => ({
    target: { view: "day", date },
    href: hrefOf("day", parseAgendaDate(date)),
  });
  // Noms des flèches selon l'affichage (« Jour précédent », « Semaine suivante », « Mois précédent »).
  const prevLabel = t(`prev.${shown.view}`);
  const nextLabel = t(`next.${shown.view}`);

  /** Période sans rendez-vous (4c, 4d, 4e) : la phrase, puis le prochain rendez-vous et « Voir ce jour ». */
  const emptyPeriodCard = (text: string) => {
    const next = data.nextAppointment;
    const show = next ? showDayTarget(next.date) : null;
    return (
      <div
        data-empty-period
        className="flex flex-col items-start gap-2 rounded-card border border-border bg-surface p-5 shadow-card"
      >
        <p className="font-semibold">{text}</p>
        {next && show ? (
          <>
            <p className="text-text-muted">{t("nextAppointment", { day: next.dayLabel, time: next.time })}</p>
            <a
              href={show.href}
              onClick={linkHandler(show.target, show.href)}
              className="-ms-1 inline-flex min-h-12 items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]"
            >
              {t("showDay")}
              <NextIcon className="rtl:-scale-x-100" />
            </a>
          </>
        ) : null}
      </div>
    );
  };

  const linkButton = (variant: "primary" | "secondary", className = "") => (
    <a href={linkPath} className={`${buttonClassName({ variant })} ${className}`}>
      <LinkIcon className="shrink-0 @max-[21em]/frame:hidden" />
      {t("openLink")}
    </a>
  );
  const smallSecondary =
    "inline-flex min-h-12 items-center justify-center rounded-button border-[1.5px] border-border-input bg-surface " +
    "text-text font-semibold hover:border-primary hover:bg-primary-soft";
  const arrowClasses = `${smallSecondary} size-12 shrink-0`;

  return (
    <div className="@container/agenda flex flex-col gap-4">
      <div
        className={TOP_GRID_CLASSES}
        style={topGridAreas({
          viewsVisible,
          hasBanner: Boolean(shownBanner),
          hasLink: !isCardWithLink,
        })}
      >
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="font-heading text-title leading-tight font-semibold [grid-area:title] @min-[48em]/frame:text-title-lg"
        >
          {t("title")}
        </h1>
        {shownBanner ? <div className="min-w-0 [grid-area:banner]">{shownBanner}</div> : null}
        {isCardWithLink
          ? null
          : linkButton(
              data.isAgendaEmpty && isLinkInvited ? "primary" : "secondary",
              "w-full [grid-area:link] @min-[48em]/frame:w-auto",
            )}
        {viewsVisible ? (
          <AgendaViewSelector
            label={t("view.label")}
            current={shown.view}
            className="[grid-area:views]"
            items={(["day", "week", "month"] as const).map((view) => {
              const href = `${AGENDA_API_PATH}/affichage?view=${view}&date=${shown.date}`;
              return {
                view,
                label: t(`view.${view}`),
                href,
                onClick: chooseView(view, hrefOf(view, shownDay)),
              };
            })}
          />
        ) : null}
        {isNavigationShown ? (
          <>
            <a
              href={hrefOf(shown.view, null)}
              onClick={linkHandler(todayTarget, hrefOf(shown.view, null))}
              className={`${smallSecondary} justify-self-start px-4 [grid-area:today] @min-[21em]/frame:justify-self-auto`}
            >
              {t("goToToday")}
            </a>
            <a
              href={hrefOf(shown.view, previousDay)}
              onClick={linkHandler(
                { view: shown.view, date: formatAgendaDate(previousDay) },
                hrefOf(shown.view, previousDay),
              )}
              aria-label={prevLabel}
              className={`${arrowClasses} [grid-area:prev]`}
            >
              <BackIcon className="rtl:-scale-x-100" />
            </a>
            <a
              href={hrefOf(shown.view, nextDay)}
              onClick={linkHandler(
                { view: shown.view, date: formatAgendaDate(nextDay) },
                hrefOf(shown.view, nextDay),
              )}
              aria-label={nextLabel}
              className={`${arrowClasses} justify-self-end [grid-area:next] @min-[48em]/frame:justify-self-start`}
            >
              <NextIcon className="rtl:-scale-x-100" />
            </a>
            <h2
              id={periodHeadingId}
              ref={periodHeadingRef}
              tabIndex={-1}
              aria-live="polite"
              className="flex min-w-0 flex-wrap items-center justify-center gap-x-2.5 text-center font-heading text-subtitle leading-snug font-semibold [grid-area:period] @max-[21em]/frame:justify-start @max-[21em]/frame:text-start @min-[48em]/frame:justify-start @min-[48em]/frame:text-start @min-[48em]/frame:text-[1.25rem]"
            >
              <span className="[overflow-wrap:anywhere]">{periodTitle}</span>
              {isDataShown && shown.view === "day" ? (
                <span className="hidden text-small font-normal text-text-muted @min-[48em]/frame:inline">
                  {t("dayCount", { n: data.activeCount })}
                </span>
              ) : null}
            </h2>
          </>
        ) : null}
      </div>

      {banner.length > 0 && isListShown ? (
        <div
          data-new-appointments
          className="flex items-start gap-2.5 rounded-lg border-s-4 border-primary-text bg-primary-soft px-3.5 py-3 text-message text-text"
        >
          <BellIcon className="mt-[0.15em] text-primary-text" />
          <p className="min-w-0">
            {banner.length === 1
              ? t("newAppointmentBanner", {
                  client: banner[0]!.name,
                  day: banner[0]!.dayLabel,
                  time: banner[0]!.time,
                })
              : t("newAppointmentsBanner", {
                  n: banner.length,
                  day: banner[0]!.dayLabel,
                  time: banner[0]!.time,
                })}{" "}
            <a
              href={showDayTarget(banner[0]!.date).href}
              onClick={linkHandler(
                showDayTarget(banner[0]!.date).target,
                showDayTarget(banner[0]!.date).href,
              )}
              className="font-semibold text-primary-text underline underline-offset-[3px]"
            >
              {t("showDay")}
            </a>
          </p>
        </div>
      ) : null}

      {!isOnline ? (
        <Message variant="offline">
          <p>{t("offline")}</p>
          <p className="text-small text-text-muted">{t("lastUpdate", { time: data.updatedAt })}</p>
        </Message>
      ) : failures >= FAILURES_BEFORE_NOTICE ? (
        <Message variant="error">{t("updateFailed")}</Message>
      ) : null}

      {contentKind === "failed" ? (
        <div className="flex flex-col items-start gap-3">
          {/* BUG-021 : `Message` est un conteneur de requête (inline-size) ; dans cette colonne `items-start`
              il serait réduit à ses marges sans cette pleine largeur. */}
          <div className="w-full">
            <Message variant="error">{t("periodLoadFailed")}</Message>
          </div>
          <Button variant="secondary" onClick={() => navigate(shownRef.current, null)}>
            {tCommon("retry")}
          </Button>
        </div>
      ) : contentKind === "loading" ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <p role="status" className="sr-only">
            {tCommon("loading")}
          </p>
          <span aria-hidden="true" className="h-4 w-1/2 rounded-lg bg-border" />
          <span aria-hidden="true" className="h-15 rounded-card bg-border" />
          <span aria-hidden="true" className="h-15 rounded-card bg-border" />
        </div>
      ) : contentKind === "agendaEmpty" ? (
        <EmptyCard title={t("empty")} text={isLinkInvited ? t("linkHint") : undefined}>
          {linkButton(isLinkInvited ? "primary" : "secondary", CARD_BUTTON_CLASSES)}
        </EmptyCard>
      ) : contentKind === "noSlots" ? (
        <EmptyCard title={t("noSlots.title")} text={t("noSlots.text")}>
          <a href={slotsPath} className={`${buttonClassName()} ${CARD_BUTTON_CLASSES}`}>
            {t("noSlots.action")}
          </a>
          {linkButton("secondary", CARD_BUTTON_CLASSES)}
        </EmptyCard>
      ) : data.view === "week" && data.week ? (
        <AgendaWeek
          appointments={data.appointments}
          week={data.week}
          today={data.today}
          locale={locale}
          emptyCard={contentKind === "emptyPeriod" ? emptyPeriodCard(t("emptyWeek")) : null}
        />
      ) : data.view === "month" && data.month ? (
        <AgendaMonth
          month={data.month}
          today={data.today}
          headingId={periodHeadingId}
          dayLink={(date) => {
            const show = showDayTarget(date);
            return { href: show.href, onClick: linkHandler(show.target, show.href) };
          }}
          emptyCard={contentKind === "emptyPeriod" ? emptyPeriodCard(t("emptyMonth")) : null}
        />
      ) : contentKind === "emptyPeriod" ? (
        emptyPeriodCard(t("emptyDay"))
      ) : (
        <AgendaDayList appointments={data.appointments} locale={locale} />
      )}

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

/**
 * Boutons des cartes vides : pleine largeur sur téléphone, largeur de leur texte sur ordinateur. Les marges de la carte
 * et du bouton ne grandissent pas avec la police, et se réduisent sous 13 em de large : à 320 px et police à 200 %,
 * « réservation » se coupait au milieu (BUG-059). À taille normale, ce sont celles du bouton de base.
 */
const CARD_BUTTON_CLASSES =
  "w-full px-[clamp(12px,5vw,1.5rem)]! @max-[13em]/frame:px-[12px]! @min-[48em]/frame:w-auto";

/** Carte des agendas vides (4a, 4b) : icône, phrase, texte, puis les boutons. */
function EmptyCard({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-card border border-border bg-surface px-[min(1.5rem,24px)] py-8 shadow-card @max-[13em]/frame:px-[16px]">
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text"
      >
        <CalendarIcon className="size-7" />
      </span>
      <h3 className="text-subtitle font-semibold">{title}</h3>
      {text ? <p className="text-text-muted">{text}</p> : null}
      {children}
    </div>
  );
}

/**
 * Haut de l'agenda : une seule grille, dans l'ordre de lecture du ticket (CA14 : titre, lien, sélecteur,
 * « Aujourd'hui », flèches, période), placée selon la largeur du cadre (`@container/frame`, qui suit la taille de
 * texte) :
 * - ordinateur (48 em et plus) : titre et lien, puis sélecteur, « Aujourd'hui », flèches et période sur une ligne ;
 * - téléphone : titre et « Aujourd'hui », le lien, le sélecteur, puis la période entre les deux flèches ;
 * - très petit écran ou police agrandie (moins de 21 em) : « Aujourd'hui » seul, les flèches, puis la période dessous.
 * Le bandeau d'abonnement (ticket 059-j) prend la ligne sous le titre ; sans lui, cette ligne n'existe pas.
 */
const TOP_GRID_CLASSES =
  "grid items-center gap-x-2 gap-y-3 " +
  // Très petit écran : une colonne de flèches de chaque côté.
  "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:var(--agenda-top-small)] " +
  "@min-[21em]/frame:[grid-template-areas:var(--agenda-top-phone)] " +
  "@min-[48em]/frame:grid-cols-[auto_auto_auto_auto_minmax(0,1fr)_auto] " +
  "@min-[48em]/frame:[grid-template-areas:var(--agenda-top-wide)]";

/** Places de la grille du haut, une chaîne par ligne, pour les trois largeurs. */
function topGridAreas({
  viewsVisible,
  hasBanner,
  hasLink,
}: {
  viewsVisible: boolean;
  hasBanner: boolean;
  hasLink: boolean;
}): CSSProperties {
  const areas = (...rows: (string | false)[]) =>
    rows
      .filter((row) => row !== false)
      .map((row) => `"${row}"`)
      .join(" ");
  const views = viewsVisible && "views views views";
  const banner = hasBanner && "banner banner banner";
  // Bouton du lien dans la carte de l'agenda vide : sous un bandeau, sa ligne vide doublerait l'espace.
  const link = (hasLink || !hasBanner) && "link link link";
  return {
    "--agenda-top-small": areas(
      "title title title",
      banner,
      link,
      views,
      "today today today",
      "prev . next",
      "period period period",
    ),
    "--agenda-top-phone": areas("title title today", banner, link, views, "prev period next"),
    "--agenda-top-wide": areas(
      "title title title title title link",
      hasBanner && "banner banner banner banner banner banner",
      viewsVisible ? "views today prev next period period" : "today prev next period period period",
    ),
  } as CSSProperties;
}
