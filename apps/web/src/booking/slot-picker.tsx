"use client";

import { useRouter } from "next/navigation";
import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useIsHydrated, useIsOnline } from "../components/browser-state";
import { BackIcon, NextIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";
import { DayHeading } from "./day-heading";
import { SLOT_GRID_CLASSES } from "./day-slots";
import type { DayView } from "./slot-picker-view";

/** Délai au-delà duquel un changement de jour montre des cases en squelette (ticket 014, CA7). */
const SKELETON_DELAY_MS = 300;
const SKELETON_CELLS = 4;

export interface SlotPickerLabels {
  daysLabel: string;
  previousDays: string;
  nextDays: string;
  loading: string;
  offline: string;
}

export interface SlotPickerProps {
  days: DayView[];
  selectedIsoDate: string;
  timeZoneNote: string | null;
  labels: SlotPickerLabels;
  /** Heures du jour choisi, rendues par le serveur (titre, mention de l'heure, moments de la journée). */
  children: ReactNode;
}

const ARROW_CLASSES =
  "grid size-12 shrink-0 cursor-pointer place-items-center rounded-control border-[1.5px] border-border-input " +
  "bg-surface text-text aria-disabled:cursor-default aria-disabled:border-border " +
  "aria-disabled:bg-disabled-bg aria-disabled:text-disabled-text";

// `relative` : le nom lu (texte caché, placé en absolu) reste dans sa case, donc dans la bande qui défile ; sans
// cela, les cases hors de l'écran élargiraient toute la page.
const DAY_BASE_CLASSES =
  "relative flex min-h-[4.5em] flex-col items-center justify-center gap-[0.1em] rounded-control border-[1.5px] " +
  "px-0 py-1.5 leading-tight no-underline";

const DAY_STATE_CLASSES = {
  selected: "border-primary bg-primary text-on-primary",
  available: "border-border-input bg-surface text-text hover:border-primary hover:bg-primary-soft",
  unavailable: "border-dashed border-border bg-transparent text-disabled-text",
} as const;

const DOT_CLASSES = {
  selected: "bg-on-primary",
  available: "bg-primary-text",
  unavailable: "invisible",
} as const;

function dayState(day: DayView, isSelected: boolean): keyof typeof DAY_STATE_CLASSES {
  if (isSelected) return "selected";
  return day.href ? "available" : "unavailable";
}

/** Contenu visible d'une case de jour ; le nom complet est lu à la place (« mercredi 16 décembre »). */
function DayCell({ day, isSelected }: { day: DayView; isSelected: boolean }) {
  const state = dayState(day, isSelected);
  return (
    <>
      <span aria-hidden="true" className="text-[0.8125em]">
        {day.shortName}
      </span>
      <span aria-hidden="true" className="text-[1.125em] font-semibold">
        {day.dayOfMonth}
      </span>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT_CLASSES[state]}`} />
      <span className="sr-only">{day.spokenName}</span>
    </>
  );
}

/** La bande est-elle au début ou à la fin de son défilement ? (`scrollLeft` est négatif de droite à gauche.) */
function stripEdges(list: HTMLElement): { isAtStart: boolean; isAtEnd: boolean } {
  const scrolled = Math.abs(list.scrollLeft);
  return { isAtStart: scrolled <= 1, isAtEnd: scrolled >= list.scrollWidth - list.clientWidth - 1 };
}

/** Sens du défilement vers « la suite » : vers la droite en français, vers la gauche en arabe. */
function forwardSign(element: HTMLElement): number {
  return getComputedStyle(element).direction === "rtl" ? -1 : 1;
}

/**
 * Choix du jour de l'écran C1 (ticket 014, CA1 ter, CA5, CA7, CA11) : flèches, mois, bande de jours, puis les heures
 * du jour choisi (`children`, rendues par le serveur).
 *
 * Sans JavaScript, chaque jour libre et chaque heure sont de simples liens : la page marche avant la fin du
 * chargement. Avec JavaScript :
 * - un jour choisi recharge seulement le contenu (`router.push`), le focus reste sur la case, la zone `status` lit
 *   l'annonce du jour ; au-delà de 300 ms, les heures passent en squelette et « Chargement… » est lu ;
 * - les flèches font glisser la bande et gardent le focus ; elles ne sont visibles qu'une fois le script prêt ;
 * - à l'ouverture, la bande glisse jusqu'au jour choisi ;
 * - un appui (jour ou heure) qui échoue faute de réseau affiche « hors ligne » sans rien effacer.
 */
export function SlotPicker({ days, selectedIsoDate, timeZoneNote, labels, children }: SlotPickerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [chosenIsoDate, setChosenIsoDate] = useState<string | null>(null);
  const [isDelayElapsed, setDelayElapsed] = useState(false);
  const [hasFailedOffline, setFailedOffline] = useState(false);
  const [edges, setEdges] = useState({ isAtStart: true, isAtEnd: false });
  const isOnline = useIsOnline();
  const isHydrated = useIsHydrated();
  const listRef = useRef<HTMLUListElement>(null);

  const selectedDay = days.find((day) => day.isoDate === selectedIsoDate) ?? days[0];
  const pendingDay = days.find((day) => day.isoDate === chosenIsoDate);
  const isSkeletonShown = isPending && isDelayElapsed;
  const shownMonth = (isPending ? pendingDay : selectedDay)?.monthYear ?? "";
  // Jour mis en avant dans la bande : celui qu'on vient de toucher, dès l'appui et pendant son chargement (recette
  // PO du 16/12/2026, R1) ; sinon le jour rendu par le serveur.
  const highlightedIsoDate = isPending && pendingDay ? pendingDay.isoDate : selectedIsoDate;
  let statusText = "";
  if (isSkeletonShown) statusText = labels.loading;
  else if (!isPending && chosenIsoDate === selectedIsoDate) statusText = selectedDay?.announcement ?? "";

  const updateEdges = useCallback(() => {
    if (listRef.current) setEdges(stripEdges(listRef.current));
  }, []);

  // À l'ouverture : si le jour choisi n'est pas déjà visible, la bande glisse jusqu'à lui (il passe au début), sans
  // faire défiler la page ; puis l'état des flèches.
  useLayoutEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-current="date"]');
    if (list && selected) {
      const listBox = list.getBoundingClientRect();
      const dayBox = selected.getBoundingClientRect();
      const isVisible = dayBox.left >= listBox.left - 1 && dayBox.right <= listBox.right + 1;
      if (!isVisible) {
        const sign = forwardSign(list);
        const distance = sign > 0 ? dayBox.left - listBox.left : listBox.right - dayBox.right;
        list.scrollLeft += sign * distance;
      }
    }
    const frame = requestAnimationFrame(updateEdges);
    return () => cancelAnimationFrame(frame);
    // Une seule fois, à l'ouverture : ensuite, c'est la personne qui fait glisser la bande.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      list.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [updateEdges]);

  // Squelette seulement si la réponse tarde : le minuteur part avec le changement de jour.
  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setDelayElapsed(true), SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isPending]);

  function moveStrip(direction: 1 | -1) {
    const list = listRef.current;
    if (!list) return;
    const firstDay = list.querySelector("li");
    const step = Math.max(list.clientWidth - (firstDay?.getBoundingClientRect().width ?? 0), 1);
    // Glissement doux par la classe `motion-safe:scroll-smooth` de la bande (mouvement réduit respecté).
    list.scrollBy(direction * forwardSign(list) * step, 0);
  }

  // Appuis sur un jour ou une heure (délégués) : hors ligne, rien ne part et le message s'affiche ; un jour libre
  // se charge sans recharger la page. Clic avec une touche (nouvel onglet…) : laissé au navigateur.
  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!link) return;
    if (!navigator.onLine) {
      event.preventDefault();
      setFailedOffline(true);
      return;
    }
    const isoDate = link.dataset.day;
    if (!isoDate) return;
    event.preventDefault();
    if (isoDate === selectedIsoDate && !isPending) return;
    setChosenIsoDate(isoDate);
    setDelayElapsed(false);
    startTransition(() => router.push(link.getAttribute("href") ?? "", { scroll: false }));
  }

  return (
    // Les liens restent des liens : ce conteneur ne fait qu'écouter leurs appuis (délégation ; Entrée sur un lien
    // déclenche aussi un `click`).
    <div className="flex flex-col gap-5" onClick={handleClick}>
      {hasFailedOffline && !isOnline ? <Message variant="offline">{labels.offline}</Message> : null}

      {/* Ordre du clavier : « Jours précédents », les jours, « Jours suivants » (maquette, partie 7) ; à l'écran, les
          deux flèches encadrent le mois au-dessus de la bande (`order`). Police très grande (bande de moins de
          16 em) : le mois passe sur sa propre ligne, les deux flèches dessous, aux deux bouts. Sans JavaScript, les flèches ne font rien : elles restent cachées, la bande
          glisse au doigt. */}
      <section
        aria-label={labels.daysLabel}
        className="@container flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2.5 min-[56em]:max-w-[35rem]"
      >
        <button
          type="button"
          aria-label={labels.previousDays}
          aria-disabled={edges.isAtStart || undefined}
          onClick={() => !edges.isAtStart && moveStrip(-1)}
          className={`order-1 ${ARROW_CLASSES} ${isHydrated ? "" : "invisible"}`}
        >
          <BackIcon className="rtl:-scale-x-100" />
        </button>
        <p className="order-2 min-w-0 grow basis-auto text-center leading-snug font-semibold @max-[16em]:order-0 @max-[16em]:basis-full">
          {shownMonth}
        </p>
        <ul
          ref={listRef}
          id="c1-days"
          className={`order-4 -mx-1 flex min-w-0 basis-full snap-x snap-mandatory scroll-px-1 gap-2 overflow-x-auto p-1 [scrollbar-width:none] ${isHydrated ? "motion-safe:scroll-smooth" : ""}`}
        >
          {days.map((day) => {
            const isSelected = day.isoDate === highlightedIsoDate;
            return (
              <li key={day.isoDate} className="shrink-0 grow-0 basis-[3.5em] snap-start">
                {day.href ? (
                  <a
                    href={day.href}
                    data-day={day.isoDate}
                    aria-current={isSelected ? "date" : undefined}
                    className={`${DAY_BASE_CLASSES} ${DAY_STATE_CLASSES[dayState(day, isSelected)]}`}
                  >
                    <DayCell day={day} isSelected={isSelected} />
                  </a>
                ) : (
                  <span
                    aria-disabled="true"
                    aria-current={isSelected ? "date" : undefined}
                    className={`${DAY_BASE_CLASSES} ${DAY_STATE_CLASSES[dayState(day, isSelected)]}`}
                  >
                    <DayCell day={day} isSelected={isSelected} />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          aria-label={labels.nextDays}
          aria-disabled={edges.isAtEnd || undefined}
          onClick={() => !edges.isAtEnd && moveStrip(1)}
          className={`order-3 ms-auto ${ARROW_CLASSES} ${isHydrated ? "" : "invisible"}`}
        >
          <NextIcon className="rtl:-scale-x-100" />
        </button>
      </section>

      <p role="status" className="sr-only">
        {statusText}
      </p>

      {isSkeletonShown && pendingDay ? (
        <section aria-busy="true" className="flex flex-col gap-4">
          <DayHeading title={pendingDay.title} timeZoneNote={timeZoneNote} />
          <ul aria-hidden="true" className={SLOT_GRID_CLASSES}>
            {Array.from({ length: SKELETON_CELLS }, (_, index) => (
              <li key={index} className="block h-[3.75em] rounded-slot bg-border" />
            ))}
          </ul>
        </section>
      ) : (
        children
      )}
    </div>
  );
}
