import { PinIcon, VideoIcon } from "../components/ui/icons";
import { DayHeading } from "./day-heading";
import type { PeriodView } from "./slot-picker-view";

/** Grille des heures : une colonne quand la police est très grande, quatre sur ordinateur (maquette C1). */
export const SLOT_GRID_CLASSES =
  "grid grid-cols-[repeat(auto-fill,minmax(min(8.5em,100%),1fr))] gap-2 " +
  "min-[56em]:grid-cols-[repeat(auto-fill,minmax(9em,1fr))]";

const SLOT_CLASSES =
  "relative flex min-h-[3.75em] flex-col items-center justify-center gap-[0.1em] rounded-slot border-[1.5px] " +
  "border-border-input bg-surface px-3 py-1.5 text-center leading-tight text-text no-underline " +
  "hover:border-primary hover:bg-primary-soft";

const DAY_TITLE_ID = "c1-day-title";

/**
 * Heures du jour choisi (ticket 014, CA1 bis, CA4, CA10) : rangées sous « Matin », « Après-midi », « Soir » (une
 * période vide n'a pas de titre). Chaque heure est un simple lien vers C2 : un appui suffit, sans bouton
 * « Continuer » (décision 40.1). Le mode est écrit en mot sous l'heure, avec son icône, même quand toutes les heures
 * ont le même ; le nom lu est « 9 h 00, Visio » : le texte visible, plus une virgule cachée (un `aria-label`
 * différent du texte visible gênerait la commande vocale, règle axe « label-content-name-mismatch »).
 */
export function DaySlots({
  title,
  timeZoneNote,
  periods,
  spokenSeparator,
}: {
  title: string;
  timeZoneNote: string | null;
  periods: PeriodView[];
  /** Virgule lue entre l'heure et le mode (« , » / « ، »), cachée à l'écran. */
  spokenSeparator: string;
}) {
  return (
    <section aria-labelledby={DAY_TITLE_ID} className="flex flex-col gap-4">
      <DayHeading id={DAY_TITLE_ID} title={title} timeZoneNote={timeZoneNote} />
      {periods.map((group) => (
        <div key={group.period}>
          <h3 className="mb-2 text-message font-semibold text-text-muted">{group.label}</h3>
          <ul className={SLOT_GRID_CLASSES}>
            {group.slots.map((slot) => (
              <li key={slot.href}>
                <a href={slot.href} className={SLOT_CLASSES}>
                  <span className="text-[1.0625em] font-semibold">
                    {slot.time}
                    <span className="sr-only">{spokenSeparator.trimEnd()}</span>
                  </span>
                  <span className="inline-flex items-center gap-[0.3em] text-small text-text-muted">
                    {slot.mode === "VIDEO" ? (
                      <VideoIcon className="size-[1.15em]!" />
                    ) : (
                      <PinIcon className="size-[1.15em]!" />
                    )}
                    {slot.modeLabel}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
