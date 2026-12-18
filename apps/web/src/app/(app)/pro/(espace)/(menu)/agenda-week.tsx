"use client";

import {
  type AgendaStatus,
  type Locale,
  WEEK_BLOCK_MIN_HEIGHT_EM,
  WEEK_TIME_RANGE_FROM_MIN,
  capitalizeFirst,
  formatAgendaDate,
  getWeekBlockLineCount,
  isCancelledAgendaStatus,
  parseAgendaDate,
  shiftAgendaDay,
} from "@rdv/domain";
import { useTranslations } from "next-intl";
import { type ComponentType, type CSSProperties, type ReactNode, type SVGProps, useId } from "react";
import type {
  AgendaAppointmentItem,
  AgendaWeekDay,
  AgendaWeekGrid,
} from "../../../../../agenda/agenda-payload";
import {
  AlertIcon,
  CheckIcon,
  CrossIcon,
  DotsIcon,
  PinIcon,
  VideoIcon,
} from "../../../../../components/ui/icons";
import { AgendaDayList, appointmentPath } from "./agenda-day-list";

/** Séparateur des morceaux du nom lu (« nouveau, mardi 15 décembre, … »). */
const LIST_SEPARATOR: Record<Locale, string> = { fr: ", ", ar: "، " };

/** Hauteur de l'en-tête des colonnes (jour abrégé et numéro). */
const HEADER_HEIGHT = "h-[3.75em]";

/** Écart entre un bloc et les bords de sa case (les blocs voisins ne se touchent pas). */
const BLOCK_GAP_PX = 2;

/**
 * Statut d'un bloc de la grille (CA4) : mot court (« Annulé » ; le détail est dans le nom lu), icône, couleur du mot
 * et du trait au début du bloc (le trait est décoratif : le mot est écrit).
 */
const BLOCK_STATUS: Record<
  AgendaStatus,
  {
    key: "booked" | "confirmed" | "cancelledShort";
    fullKey: "booked" | "confirmed" | "cancelledByClient" | "cancelledByPro";
    text: string;
    stroke: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }
> = {
  BOOKED: {
    key: "booked",
    fullKey: "booked",
    text: "text-pending",
    stroke: "border-pending",
    Icon: DotsIcon,
  },
  CONFIRMED: {
    key: "confirmed",
    fullKey: "confirmed",
    text: "text-success",
    stroke: "border-success",
    Icon: CheckIcon,
  },
  CANCELLED_BY_CLIENT: {
    key: "cancelledShort",
    fullKey: "cancelledByClient",
    text: "text-cancelled",
    stroke: "border-cancelled",
    Icon: CrossIcon,
  },
  CANCELLED_BY_PRO: {
    key: "cancelledShort",
    fullKey: "cancelledByPro",
    text: "text-cancelled",
    stroke: "border-cancelled",
    Icon: CrossIcon,
  },
};

const NEW_TAG_CLASSES =
  "inline-flex shrink-0 rounded-tag bg-primary px-1.5 text-[0.75rem] leading-normal font-semibold text-on-primary";

export interface AgendaWeekProps {
  appointments: AgendaAppointmentItem[];
  week: AgendaWeekGrid;
  /** Aujourd'hui, `AAAA-MM-JJ` (colonne et titre du jour en cours). */
  today: string;
  locale: Locale;
  /**
   * Semaine sans rendez-vous (CA8) : la carte « Aucun rendez-vous cette semaine-là. », seule sur téléphone (4d),
   * sous la grille vide sur ordinateur (4e).
   */
  emptyCard: ReactNode | null;
}

/**
 * Affichage Semaine (ticket 016-b ; maquette P5, parties 2.4 et 7) : **grille** de sept colonnes quand la zone de
 * contenu fait au moins 48 em (`@container/agenda`, qui suit la taille du texte), sinon **liste** des sept jours
 * l'un sous l'autre (téléphone, fenêtre étroite, police à 200 %). Les deux sont dans la page, une seule est
 * affichée : la même période et les mêmes données (le choix ne dépend que de la largeur, sans clignotement).
 */
export function AgendaWeek({ appointments, week, today, locale, emptyCard }: AgendaWeekProps) {
  return (
    <>
      <WeekGrid
        appointments={appointments}
        week={week}
        today={today}
        locale={locale}
        className="hidden @min-[48em]/agenda:grid"
      />
      {emptyCard ?? (
        <WeekList
          appointments={appointments}
          days={week.days}
          today={today}
          locale={locale}
          className="@min-[48em]/agenda:hidden"
        />
      )}
    </>
  );
}

/**
 * Grille (CA3 à CA6, CA10) : une colonne d'heures, décorative, puis une `<section>` par jour, titrée `h3`, avec ses
 * blocs dans l'ordre des heures. Une heure fait `hourHeightEm` em ; chaque bloc est placé à son heure, de la
 * hauteur de sa durée (24 px au moins), et partage la largeur avec ceux qui le chevauchent.
 */
function WeekGrid({
  appointments,
  week,
  today,
  locale,
  className,
}: {
  appointments: AgendaAppointmentItem[];
  week: AgendaWeekGrid;
  today: string;
  locale: Locale;
  className: string;
}) {
  const hourCount = (week.endMinute - week.startMinute) / 60;
  const style = { "--agenda-hour": `${week.hourHeightEm}em` } as CSSProperties;
  const bodyHeight = `calc(${hourCount} * var(--agenda-hour))`;
  return (
    <div
      data-week-grid
      style={style}
      className={`${className} grid-cols-[3.75em_repeat(7,minmax(0,1fr))] overflow-hidden rounded-card border border-border bg-surface shadow-card`}
    >
      <div aria-hidden="true" data-grid-hours className="flex min-w-0 flex-col">
        <div className={`${HEADER_HEIGHT} border-b border-border`} />
        <div className="relative" style={{ height: bodyHeight }}>
          {week.hours.map((label, index) => (
            // Placée à la taille de texte de la grille (la variable est en em), écrite en plus petit dedans.
            <span
              key={label}
              className="absolute inset-x-0 px-2 pt-0.5 text-end whitespace-nowrap"
              style={{ top: `calc(${index} * var(--agenda-hour))` }}
            >
              <span className="text-tiny text-text-muted">{label}</span>
            </span>
          ))}
        </div>
      </div>
      {week.days.map((day) => (
        <WeekColumn
          key={day.date}
          day={day}
          isToday={day.date === today}
          appointments={appointments.filter((appointment) => appointment.date === day.date)}
          week={week}
          bodyHeight={bodyHeight}
          locale={locale}
        />
      ))}
    </div>
  );
}

function WeekColumn({
  day,
  isToday,
  appointments,
  week,
  bodyHeight,
  locale,
}: {
  day: AgendaWeekDay;
  isToday: boolean;
  appointments: AgendaAppointmentItem[];
  week: AgendaWeekGrid;
  bodyHeight: string;
  locale: Locale;
}) {
  const t = useTranslations("proAgenda");
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col border-s border-border">
      {/* En-tête du jour en cours aux valeurs « jour en cours » du thème (CA6). */}
      <h3
        id={headingId}
        data-today={isToday ? "" : undefined}
        className={`${HEADER_HEIGHT} flex flex-col items-center justify-center border-b border-border leading-tight ${
          isToday ? "bg-today-bg text-today-text shadow-[inset_0_0_0_2px_var(--color-today-border)]" : ""
        }`}
      >
        <span aria-hidden="true" className={`text-small font-normal ${isToday ? "" : "text-text-muted"}`}>
          {day.weekday}
        </span>
        <span aria-hidden="true" className="text-subtitle font-semibold">
          {day.dayNumber}
        </span>
        <span className="sr-only">{isToday ? t("todayHeading", { day: day.dayLabel }) : day.dayLabel}</span>
      </h3>
      <ol
        className="relative"
        style={{
          height: bodyHeight,
          // Une ligne par heure (décorative).
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0, transparent calc(var(--agenda-hour) - 1px), " +
            "var(--color-border) calc(var(--agenda-hour) - 1px), var(--color-border) var(--agenda-hour))",
        }}
      >
        {appointments.map((appointment) => {
          const place = week.columns[appointment.id] ?? { column: 0, columnCount: 1 };
          const offsetHours = (appointment.startMinute - week.startMinute) / 60;
          const durationHours = (appointment.endMinute - appointment.startMinute) / 60;
          return (
            <li
              key={appointment.id}
              className="absolute"
              style={{
                top: `calc(${offsetHours} * var(--agenda-hour))`,
                height: `max(calc(${durationHours} * var(--agenda-hour)), calc(${WEEK_BLOCK_MIN_HEIGHT_EM}em + ${2 * BLOCK_GAP_PX}px))`,
                insetInlineStart: `calc(${place.column} * 100% / ${place.columnCount})`,
                width: `calc(100% / ${place.columnCount})`,
                padding: `${BLOCK_GAP_PX}px`,
              }}
            >
              <WeekBlock appointment={appointment} hourHeightEm={week.hourHeightEm} locale={locale} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Bloc d'un rendez-vous (CA4), lien vers le rendez-vous. Nom lu : la phrase entière, jour compris
 * (`appointmentLabelWithDay`, statut complet ; « nouveau » en tête, « passé » à la fin) ; le texte visible est
 * caché au lecteur d'écran (comme les lignes de l'affichage Jour) ; l'infobulle (`title`) reprend ce même nom. Nom
 * trop long : « … » dans le bloc seulement, entier dans l'infobulle et dans le nom lu.
 *
 * Nombre de lignes selon la durée et la hauteur d'heure (`getWeekBlockLineCount` ; maquette, partie 2.4, règle du
 * 2026-12-16), pour qu'aucune ligne ne soit coupée : le mot du statut n'est écrit que dans les blocs de 3 lignes ;
 * en 1 ou 2 lignes, l'icône du statut est en tête de la ligne de l'heure. Le nom lu ne change pas.
 */
function WeekBlock({
  appointment,
  hourHeightEm,
  locale,
}: {
  appointment: AgendaAppointmentItem;
  hourHeightEm: number;
  locale: Locale;
}) {
  const t = useTranslations("proAgenda");
  const tMode = useTranslations("proSlots.mode");
  const lower = (text: string) => (locale === "fr" ? text.toLocaleLowerCase("fr") : text);
  const status = BLOCK_STATUS[appointment.status];
  const isCancelled = isCancelledAgendaStatus(appointment.status);
  const durationMin = appointment.endMinute - appointment.startMinute;
  const lineCount = getWeekBlockLineCount(durationMin, hourHeightEm);
  const modeLabel = tMode(appointment.mode === "VIDEO" ? "video" : "inPerson");
  const label = capitalizeFirst(
    [
      appointment.isNew ? t("a11y.new") : null,
      t("appointmentLabelWithDay", {
        day: appointment.dayLabel,
        start: appointment.startTime,
        end: appointment.endTime,
        client: appointment.name,
        mode: lower(modeLabel),
        status: lower(t(`status.${status.fullKey}`)),
      }),
      appointment.isPast ? t("a11y.past") : null,
      // Ticket 022-d : « visio ouverte » ajouté au nom lu (maquette `c5-visio.md`, planche 6g).
      appointment.isVideoOpen ? lower(t("videoOpenNow")) : null,
      // Ticket 021-f : « message en échec » ajouté au nom lu (maquette `p6-rendez-vous.md`, partie 2.6).
      appointment.isMessageFailed ? lower(t("messageFailed")) : null,
    ]
      .filter((part) => part !== null)
      .join(LIST_SEPARATOR[locale]),
  );
  const time =
    durationMin >= WEEK_TIME_RANGE_FROM_MIN
      ? t("timeRange", { start: appointment.startTime, end: appointment.endTime })
      : appointment.startTime;
  // Annulé : fond gris, texte pâle ; passé : sans fond, texte pâle ; sinon fond doux.
  const surface = isCancelled
    ? "bg-cancelled-bg text-text-muted"
    : appointment.isPast
      ? "bg-surface text-text-muted ring-1 ring-border ring-inset"
      : "bg-primary-soft text-text";
  const ModeIcon = appointment.mode === "VIDEO" ? VideoIcon : PinIcon;
  const timeText = (
    <bdi dir={locale === "ar" ? "ltr" : undefined} className="whitespace-nowrap">
      {time}
    </bdi>
  );
  const newTag = appointment.isNew ? <span className={NEW_TAG_CLASSES}>{t("new")}</span> : null;
  const name = (
    <span className="min-w-0 truncate">
      <bdi>{appointment.name}</bdi>
    </span>
  );

  const statusIcon = <status.Icon className={`size-[1.05em] shrink-0 ${status.text}`} strokeWidth={2.25} />;
  // Ticket 022-d : visio dont la fenêtre est ouverte, icône caméra en tête du bloc.
  const videoOpenIcon = appointment.isVideoOpen ? (
    <VideoIcon data-video-open="" className="size-[1.05em] shrink-0 text-primary-text" strokeWidth={2.25} />
  ) : null;
  // Ticket 021-f : un message en échec, icône « ! » en tête du bloc.
  const messageFailedIcon = appointment.isMessageFailed ? (
    <AlertIcon data-message-failed="" className="size-[1.05em] shrink-0 text-danger" strokeWidth={2.25} />
  ) : null;
  // Chaque ligne est une rangée d'une seule ligne de texte (marquée `data-block-line` pour les tests).
  const lineClasses = "flex min-w-0 items-center gap-1";

  return (
    <a
      href={appointmentPath(appointment.id)}
      data-week-block={appointment.id}
      data-line-count={lineCount}
      title={label}
      className={`flex size-full min-w-0 flex-col gap-px overflow-hidden rounded-lg border-s-4 px-1.5 py-0.5 text-tiny leading-tight no-underline hover:shadow-[inset_0_0_0_2px_currentColor] ${status.stroke} ${surface}`}
    >
      <span className="sr-only">{label}</span>
      {lineCount === 1 ? (
        // Icône du statut, heure de début (et « Nouveau »), nom.
        <span aria-hidden="true" data-block-line className={lineClasses}>
          {messageFailedIcon}
          {videoOpenIcon}
          {statusIcon}
          <span className="flex shrink-0 items-center gap-1 font-semibold">
            {timeText}
            {newTag}
          </span>
          {name}
        </span>
      ) : (
        <>
          <span aria-hidden="true" data-block-line className={`${lineClasses} font-semibold`}>
            {messageFailedIcon}
            {videoOpenIcon}
            {lineCount === 2 ? statusIcon : null}
            {timeText}
            {newTag}
          </span>
          <span aria-hidden="true" data-block-line className={lineClasses}>
            <ModeIcon className="size-[1.05em] shrink-0" />
            {name}
          </span>
          {lineCount === 3 ? (
            <span
              aria-hidden="true"
              data-block-line
              className={`${lineClasses} font-semibold whitespace-nowrap ${status.text}`}
            >
              {statusIcon}
              <span className="truncate">{t(`status.${status.key}`)}</span>
            </span>
          ) : null}
        </>
      )}
    </a>
  );
}

/** Nombre de rendez-vous à partir duquel le titre d'un jour de la liste dit leur nombre (maquette, partie 5). */
const DAY_COUNT_FROM = 10;

/**
 * Semaine en liste (CA7) : les sept jours l'un sous l'autre, chacun titré `h3`, avec les lignes de l'affichage Jour
 * (statuts en mots entiers, « Passé », nom à la ligne) ; un jour sans rendez-vous tient sur une ligne pâle.
 */
function WeekList({
  appointments,
  days,
  today,
  locale,
  className,
}: {
  appointments: AgendaAppointmentItem[];
  days: AgendaWeekDay[];
  today: string;
  locale: Locale;
  className: string;
}) {
  const t = useTranslations("proAgenda");
  const todayDay = parseAgendaDate(today);
  const tomorrow = todayDay === null ? null : formatAgendaDate(shiftAgendaDay("day", todayDay, 1));
  return (
    <div data-week-list className={`flex flex-col gap-4 ${className}`}>
      {days.map((day) => {
        const items = appointments.filter((appointment) => appointment.date === day.date);
        const title =
          day.date === today
            ? t("todayDay", { day: capitalizeFirst(day.dayLabel) })
            : day.date === tomorrow
              ? t("tomorrowDay", { day: day.dayLabel })
              : capitalizeFirst(day.dayLabel);
        if (items.length === 0) {
          return (
            <section
              key={day.date}
              className="flex flex-wrap items-baseline gap-x-2.5 border-b border-border pb-3 text-text-muted"
            >
              <h3 className="font-semibold">{title}</h3>
              <p className="text-small">{t("noAppointmentShort")}</p>
            </section>
          );
        }
        const activeCount = items.filter((item) => !isCancelledAgendaStatus(item.status)).length;
        return (
          <section key={day.date} className="flex flex-col gap-2">
            <h3 className="flex flex-wrap items-baseline gap-x-2.5 font-semibold">
              <span className="[overflow-wrap:anywhere]">{title}</span>
              {activeCount >= DAY_COUNT_FROM ? (
                <span className="text-small font-normal text-text-muted">
                  {t("dayCount", { n: activeCount })}
                </span>
              ) : null}
            </h3>
            <AgendaDayList appointments={items} locale={locale} />
          </section>
        );
      })}
    </div>
  );
}
