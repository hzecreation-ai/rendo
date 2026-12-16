"use client";

import { capitalizeFirst } from "@rdv/domain";
import { useTranslations } from "next-intl";
import type { MouseEventHandler, ReactNode } from "react";
import type { AgendaMonthDay, AgendaMonthGrid } from "../../../../../agenda/agenda-payload";
import { NextIcon } from "../../../../../components/ui/icons";

/** Lien d'un jour du mois vers l'affichage Jour (adresse, et navigation sans recharger avec JavaScript). */
export interface AgendaMonthDayLink {
  href: string;
  onClick: MouseEventHandler<HTMLAnchorElement>;
}

export interface AgendaMonthProps {
  month: AgendaMonthGrid;
  /** Aujourd'hui, `AAAA-MM-JJ` (case entourée, jours passés pâles). */
  today: string;
  /** Identifiant du titre de la période (`h2`), qui titre le tableau. */
  headingId: string;
  /** Lien vers l'affichage Jour à cette date : ne change pas l'affichage retenu sur l'appareil (S-034). */
  dayLink: (date: string) => AgendaMonthDayLink;
  /** Mois sans rendez-vous (CA5) : la carte `emptyMonth` et le prochain rendez-vous, sous la grille. */
  emptyCard: ReactNode | null;
}

/**
 * Affichage Mois (ticket 016-c ; maquette P5, parties 2.5 et 7). Deux formes, choisies par la largeur du cadre
 * (`@container/frame`, qui suit la taille du texte), les deux dans la page, une seule affichée :
 * - **grille** quand sept cases de 48 px tiennent (21 em = 336 px à la taille normale) : `<table>` titré par le
 *   `h2`, un lien par jour ; sur ordinateur (zone de contenu de 48 em et plus) « 3 rendez-vous », sur téléphone
 *   « 3 », expliqué par `monthCountHint` sous la grille, qui va alors d'un bord à l'autre de l'écran ;
 * - **liste** en dessous (320 px, police agrandie) : une ligne par jour qui a des rendez-vous.
 */
export function AgendaMonth({ month, today, headingId, dayLink, emptyCard }: AgendaMonthProps) {
  const t = useTranslations("proAgenda");
  const days = month.weeks.flat().filter((cell): cell is AgendaMonthDay => cell !== null);
  const busyDays = days.filter((day) => day.count > 0);

  return (
    <>
      <div className="hidden @min-[21em]/frame:block">
        <div className="-mx-4 @min-[48em]/agenda:mx-0">
          <table
            data-month-grid
            aria-labelledby={headingId}
            className="w-full table-fixed border-separate border-spacing-0 border-y border-border bg-surface @min-[48em]/agenda:overflow-hidden @min-[48em]/agenda:rounded-card @min-[48em]/agenda:border-x @min-[48em]/agenda:shadow-card"
          >
            <thead>
              <tr>
                {month.weekdays.map((weekday) => (
                  <th
                    key={weekday.long}
                    scope="col"
                    className="border-b border-border px-0.5 py-2 text-center text-small font-semibold text-text-muted"
                  >
                    {/* Nom entier sur ordinateur ; sur téléphone, nom court écrit et nom entier lu (CA2). */}
                    <span className="hidden @min-[48em]/agenda:inline">{weekday.long}</span>
                    <span aria-hidden="true" className="@min-[48em]/agenda:hidden">
                      {weekday.short}
                    </span>
                    <span className="sr-only @min-[48em]/agenda:hidden">{weekday.long}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {month.weeks.map((week, weekIndex) => (
                <tr key={week.find((cell) => cell !== null)?.date ?? weekIndex}>
                  {week.map((cell, dayIndex) => (
                    <td
                      key={cell?.date ?? `vide-${weekIndex}-${dayIndex}`}
                      className={`border-border p-0 align-top [tr:not(:last-child)>&]:border-b [&:not(:first-child)]:border-s ${
                        cell === null ? "bg-bg" : ""
                      }`}
                    >
                      {cell === null ? null : (
                        <MonthCell day={cell} today={today} link={dayLink(cell.date)} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {busyDays.length > 0 ? (
          <p className="mt-3 text-small text-text-muted @min-[48em]/agenda:hidden">{t("monthCountHint")}</p>
        ) : null}
      </div>

      {busyDays.length > 0 ? (
        <ul data-month-list className="flex flex-col gap-2 @min-[21em]/frame:hidden">
          {busyDays.map((day) => (
            <li key={day.date}>
              <MonthListRow day={day} today={today} link={dayLink(day.date)} />
            </li>
          ))}
        </ul>
      ) : null}

      {emptyCard}
    </>
  );
}

/**
 * Case d'un jour (CA3) : lien vers l'affichage Jour. Nom lu : `monthDayLabel` (« Mardi 15 décembre, 3 rendez-vous »),
 * `monthTodayLabel` pour aujourd'hui (avec `aria-current="date"`) ; le texte visible est caché au lecteur d'écran
 * pour ne pas être lu deux fois. Aucun nombre si 0 ; numéro entouré aux valeurs « jour en cours » pour aujourd'hui,
 * pâle pour un jour passé.
 */
function MonthCell({ day, today, link }: { day: AgendaMonthDay; today: string; link: AgendaMonthDayLink }) {
  const t = useTranslations("proAgenda");
  const isToday = day.date === today;
  const isPast = day.date < today;
  const label = isToday
    ? t("monthTodayLabel", { day: day.dayLabel, n: day.count })
    : t("monthDayLabel", { day: capitalizeFirst(day.dayLabel), n: day.count });
  const numberClasses = isToday
    ? "bg-today-bg font-semibold text-today-text shadow-[inset_0_0_0_2px_var(--color-today-border)]"
    : isPast
      ? "font-normal text-text-muted"
      : "font-semibold text-text";
  return (
    <a
      href={link.href}
      onClick={link.onClick}
      data-month-day={day.date}
      aria-current={isToday ? "date" : undefined}
      className="flex min-h-[3.75em] flex-col items-center gap-0.5 px-0 py-1.5 text-text no-underline hover:bg-primary-soft @min-[48em]/agenda:min-h-[6.25em] @min-[48em]/agenda:items-start @min-[48em]/agenda:gap-1.5 @min-[48em]/agenda:px-2.5 @min-[48em]/agenda:py-2"
    >
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className={`inline-grid h-[1.9em] min-w-[1.9em] place-items-center rounded-full px-1 ${numberClasses}`}
      >
        {day.dayNumber}
      </span>
      {day.count > 0 ? (
        <span
          aria-hidden="true"
          data-month-count
          className="rounded-tag bg-primary-soft px-1.5 text-tiny leading-normal font-semibold whitespace-nowrap text-primary-text @min-[48em]/agenda:px-2"
        >
          <span className="@min-[48em]/agenda:hidden">{day.count}</span>
          <span className="hidden @min-[48em]/agenda:inline">{t("dayCount", { n: day.count })}</span>
        </span>
      ) : null}
    </a>
  );
}

/** Ligne du mois en liste (CA4) : « Mardi 15 · 3 rendez-vous » (« Aujourd'hui · … » pour aujourd'hui), vers ce jour. */
function MonthListRow({
  day,
  today,
  link,
}: {
  day: AgendaMonthDay;
  today: string;
  link: AgendaMonthDayLink;
}) {
  const t = useTranslations("proAgenda");
  const isToday = day.date === today;
  const isPast = day.date < today;
  const dayText = capitalizeFirst(day.listLabel);
  return (
    <a
      href={link.href}
      onClick={link.onClick}
      data-month-day={day.date}
      aria-current={isToday ? "date" : undefined}
      className={`flex min-h-12 items-center gap-2 rounded-card border border-border bg-surface px-4 py-2.5 no-underline hover:bg-primary-soft ${
        isPast ? "text-text-muted" : "text-text"
      } ${isToday ? "shadow-[inset_0_0_0_2px_var(--color-today-border)]" : ""}`}
    >
      <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">
        {t("monthListItem", {
          day: isToday ? t("todayDay", { day: dayText }) : dayText,
          n: day.count,
        })}
      </span>
      <NextIcon aria-hidden="true" className="shrink-0 rtl:-scale-x-100 @max-[20em]/frame:hidden" />
    </a>
  );
}
