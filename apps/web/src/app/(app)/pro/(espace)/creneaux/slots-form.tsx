"use client";

import {
  APPOINTMENT_DURATION_CHOICES_MIN,
  type AppointmentMode,
  type DraftRange,
  type Locale,
  type RangeErrorCode,
  type RangeIssue,
  SLOT_PRESET_IDS,
  type SlotPresetId,
  WEEKDAYS_FROM_MONDAY,
  applyPreset,
  capitalizeFirst,
  checkWeeklySchedule,
  formatTimeRange,
  isRangeShorterThan,
  nextRangeTimes,
  presetTimes,
  removePreset,
  formatTimeChoice,
  setAllModes,
  sortDraftRanges,
  timeChoices,
} from "@rdv/domain";
import {
  type FormEvent,
  type ReactNode,
  type Ref,
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsBarSticky, useIsHydrated, useIsOnline } from "../../../../../components/browser-state";
import { useSendFailureSafeAction } from "../../../../../components/send-failure";
import { Button } from "../../../../../components/ui/button";
import {
  AlertIcon,
  BackIcon,
  CheckIcon,
  PinIcon,
  PlusIcon,
  TrashIcon,
  VideoIcon,
} from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { fillTemplate } from "../../../../../pro-slots/label-template";
import {
  SLOTS_FIELDS,
  type SlotsContext,
  type SlotsDraft,
  type SlotsFormState,
  newRangeMode,
  readSlotsForm,
} from "../../../../../pro-slots/slots-flow";
import { saveSlotsAction } from "./actions";

/** Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : l'encadré d'échec ; tout ce qui est réglé reste à l'écran. */
const toSlotsFailed = (previous: SlotsFormState): SlotsFormState => ({
  ...previous,
  issues: [],
  isEmpty: false,
  isSaveFailed: true,
  refusedKeys: [],
});

/** Textes de l'écran, déjà traduits par la page (repères `TEMPLATE_MARKERS` à la place des paramètres). */
export interface SlotsLabels {
  title: string;
  intro: string;
  durationLabel: string;
  durationOptions: Record<number, string>;
  presetLegend: string;
  presets: Record<SlotPresetId, { label: string; detail: string }>;
  presetKept: string;
  weekTitle: string;
  weekHelp: string;
  /** Sans visio (ticket 059-r) : à la place de `weekHelp`. */
  weekHelpInPerson: string;
  /** Visio encore ouverte, fin connue : la phrase avec sa date ; `null` sinon. */
  videoEnds: string | null;
  videoClosed: string;
  noInPerson: string;
  closedTag: string;
  toInPerson: string;
  toInPersonLabel: string;
  /** Plages en visio refusées à l'enregistrement. */
  videoRefused: string;
  /** Sous chaque plage refusée, puis son lien dans l'encadré. */
  videoRefusedRange: string;
  videoRefusedLink: string;
  /** Noms des jours, rangés comme `WeeklyAvailability.weekday` (0 = dimanche). */
  days: string[];
  rangeTo: string;
  rangeStart: string;
  rangeEnd: string;
  modeLegend: string;
  rangeRemove: string;
  rangeRemoved: string;
  dayAdd: string;
  dayEmpty: string;
  modeVideo: string;
  modeInPerson: string;
  allModesLabel: string;
  allModesVideo: string;
  allModesInPerson: string;
  allModesDoneVideo: string;
  allModesDoneInPerson: string;
  back: string;
  save: string;
  saving: string;
  offline: string;
  existingUnchanged: string;
  summaryTitle: string;
  noRange: string;
  errors: Record<RangeErrorCode, string>;
  summaryErrors: Record<RangeErrorCode, string>;
  tooShort: string;
  saveFailed: string;
}

/** Très grande police : des heures ne se coupent qu'après le tiret, jamais au milieu d'une heure. */
function breakableRange(text: string): string {
  return text.replace(/\u2060\s/, " ");
}

/** Repère d'une plage ajoutée dans le navigateur. */
function newRangeKey(): string {
  return `n-${Math.random().toString(36).slice(2, 10)}`;
}

const ids = {
  /** Premier élément à atteindre d'une plage : son heure de début, ou « Passer sur place » si elle est fermée. */
  start: (key: string) => `slot-${key}-start`,
  end: (key: string) => `slot-${key}-end`,
  error: (key: string) => `slot-${key}-error`,
  tooShort: (key: string) => `slot-${key}-short`,
  add: (weekday: number) => `slot-day-${weekday}-add`,
  dayTitle: (weekday: number) => `slot-day-${weekday}-title`,
};

/** Vérification faite avant l'envoi (aucune requête si elle échoue), mêmes règles que le serveur. */
interface CheckShown {
  issues: RangeIssue[];
  isEmpty: boolean;
}

/** Message lu par le lecteur d'écran après une action (zone `role="status"` unique, maquette partie 7). */
interface StatusMessage {
  id: number;
  text: string;
}

/** Les heures d'une plage sont-elles encore celles de la proposition qui l'a ajoutée ? */
function keepsPresetTimes(range: DraftRange): boolean {
  return (
    range.presetId !== null &&
    presetTimes(range.presetId).some((time) => time.start === range.start && time.end === range.end)
  );
}

/**
 * Formulaire de l'écran P3 (ticket 010 ; maquette `p3-vos-creneaux.md`, avec les règles du PO du 2026-12-15).
 *
 * Champs **non pilotés** (`defaultValue`, `defaultChecked`) : sur réseau lent, ce qui est réglé avant le chargement
 * des scripts reste dans la page, et le formulaire le relit à son arrivée (leçon de la revue + QA du ticket 009).
 * La semaine affichée est tenue dans `draft` ; quand un geste change une case ou un choix sans qu'on l'ait touché
 * (« Tout sur place », case décochée par une heure changée), le champ est recréé (clé de révision).
 */
export function SlotsForm({
  labels,
  initialState,
  locale,
  context,
  backHref,
  settingsBack,
}: {
  labels: SlotsLabels;
  initialState: SlotsFormState;
  locale: Locale;
  context: SlotsContext;
  /** « Retour » (premier passage : vers P2) ; absent depuis les Réglages, qui ont leur propre barre de titre. */
  backHref?: string;
  /**
   * Depuis les Réglages, sur ordinateur (ticket 020 ; maquette P9, planche 3a) : le lien « Réglages » avec sa flèche,
   * au-dessus du titre. Sur téléphone, la barre du haut du cadre porte la flèche « Retour aux réglages ».
   */
  settingsBack?: { href: string; label: string };
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(saveSlotsAction, toSlotsFailed),
    initialState,
  );
  const [draft, setDraft] = useState<SlotsDraft>(state.draft);
  const [modeRevision, setModeRevision] = useState(0);
  const [presetRevision, setPresetRevision] = useState(0);
  const [isKeptShown, setIsKeptShown] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [focusTarget, setFocusTarget] = useState<{ id: string; count: number } | null>(null);

  // Réponse du serveur (méthode « état dérivé » de React) : ses erreurs remplacent celles du navigateur.
  const [shownState, setShownState] = useState(state);
  const [clientCheck, setClientCheck] = useState<CheckShown | null>(null);
  const [errorRevision, setErrorRevision] = useState(0);
  if (shownState !== state) {
    setShownState(state);
    setClientCheck(null);
    setErrorRevision((count) => count + 1);
  }

  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const isHydrated = useIsHydrated();
  const isBarSticky = useIsBarSticky();
  const isOnline = useIsOnline();

  const check: CheckShown = clientCheck ?? { issues: state.issues, isEmpty: state.isEmpty };
  // Une plage retirée emporte son erreur.
  const presentKeys = new Set(draft.ranges.map((range) => range.key));
  const { video } = state;
  const newMode = newRangeMode(video);
  const issues = check.issues.filter((issue) => presentKeys.has(issue.key));
  const issueByKey = new Map(issues.map((issue) => [issue.key, issue]));
  const hasSummary = check.isEmpty || issues.length > 0;
  // Le message reste jusqu'au prochain envoi : rien n'est encore enregistré.
  const isVideoRefused = state.refusedKeys.length > 0 && !clientCheck;
  // Dans l'ordre de la semaine : une plage ajoutée à la main est la dernière du brouillon.
  const refusedRanges = sortDraftRanges(
    draft.ranges.filter((range) => range.mode === "VIDEO" && state.refusedKeys.includes(range.key)),
  );
  const hasClosedRow = video.isClosed && draft.ranges.some((range) => range.mode === "VIDEO");

  const announce = (text: string) => setStatus((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
  const focusLater = (id: string) =>
    setFocusTarget((previous) => ({ id, count: (previous?.count ?? 0) + 1 }));

  // À l'arrivée des scripts : la page relit ce qui a été réglé avant (durée, cases, heures, modes), puis le titre
  // prend le focus, sauf si le professionnel est déjà dans un champ (sa saisie n'est pas coupée).
  useEffect(() => {
    const form = formRef.current;
    if (form) {
      const formData = new FormData(form);
      // Lue comme un envoi du navigateur : les cases cochées avant l'arrivée des scripts sont appliquées ci-dessous.
      formData.set(SLOTS_FIELDS.enhanced, "1");
      const read = readSlotsForm(formData, newRangeKey);
      setDraft((current) => {
        let next: SlotsDraft = { ...current, durationMin: read.draft.durationMin, ranges: read.draft.ranges };
        for (const presetId of SLOT_PRESET_IDS) {
          const isChecked = read.draft.checkedPresets.includes(presetId);
          if (isChecked === next.checkedPresets.includes(presetId)) continue;
          next = isChecked
            ? {
                ...next,
                ranges: applyPreset(next.ranges, presetId, newRangeKey, newRangeMode(initialState.video))
                  .ranges,
                checkedPresets: [...next.checkedPresets, presetId],
              }
            : {
                ...next,
                ranges: removePreset(next.ranges, presetId),
                checkedPresets: next.checkedPresets.filter((id) => id !== presetId),
              };
        }
        return next;
      });
    }
    const active = document.activeElement;
    if (!(active instanceof HTMLInputElement)) titleRef.current?.focus();
    // Une seule fois, avec la formule du premier affichage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (focusTarget) document.getElementById(focusTarget.id)?.focus();
  }, [focusTarget]);

  // Après un refus (navigateur ou serveur) : l'encadré reçoit le focus et remonte à l'écran.
  useEffect(() => {
    if (errorRevision === 0) return;
    summaryRef.current?.focus();
  }, [errorRevision]);

  const updateRange = (key: string, change: Partial<DraftRange>) => {
    let uncheck: SlotPresetId | null = null;
    const ranges = draft.ranges.map((range) => {
      if (range.key !== key) return range;
      const next = { ...range, ...change };
      // Heures changées d'une plage venue d'une proposition : la case se décoche (décision PO du 2026-12-15).
      if (next.presetId !== null && !keepsPresetTimes(next)) {
        uncheck = next.presetId;
        next.presetId = null;
      }
      return next;
    });
    const unchecked: SlotPresetId | null = uncheck;
    if (unchecked === null || !draft.checkedPresets.includes(unchecked)) {
      setDraft({ ...draft, ranges });
      return;
    }
    setDraft({ ...draft, ranges, checkedPresets: draft.checkedPresets.filter((id) => id !== unchecked) });
    setPresetRevision((count) => count + 1);
  };

  const togglePreset = (presetId: SlotPresetId, isChecked: boolean) => {
    if (isChecked) {
      const applied = applyPreset(draft.ranges, presetId, newRangeKey, newMode);
      setDraft({
        ...draft,
        ranges: applied.ranges,
        checkedPresets: [...draft.checkedPresets, presetId],
      });
      setIsKeptShown(applied.isPartlySkipped);
    } else {
      setDraft({
        ...draft,
        ranges: removePreset(draft.ranges, presetId),
        checkedPresets: draft.checkedPresets.filter((id) => id !== presetId),
      });
      setIsKeptShown(false);
    }
  };

  const addRange = (weekday: number) => {
    const key = newRangeKey();
    const times = nextRangeTimes(draft.ranges, weekday);
    setDraft({
      ...draft,
      ranges: [...draft.ranges, { key, weekday, ...times, mode: newMode, presetId: null }],
    });
    focusLater(ids.start(key));
  };

  const removeRange = (range: DraftRange) => {
    const ranges = draft.ranges.filter((item) => item.key !== range.key);
    const isUnchecked = range.presetId !== null && draft.checkedPresets.includes(range.presetId);
    setDraft({
      ...draft,
      ranges,
      checkedPresets: isUnchecked
        ? draft.checkedPresets.filter((id) => id !== range.presetId)
        : draft.checkedPresets,
    });
    if (isUnchecked) setPresetRevision((count) => count + 1);
    focusLater(ids.add(range.weekday));
    announce(labels.rangeRemoved);
  };

  /** Sans visio, une plage fermée devient ordinaire : ses heures se changent (maquette « sans visio », partie 6). */
  const moveInPerson = (key: string) => {
    updateRange(key, { mode: "IN_PERSON" });
    focusLater(ids.start(key));
  };

  const setEveryMode = (mode: AppointmentMode) => {
    // Sans visio, le bouton disparaît avec la dernière plage fermée : le focus va à la première plage changée.
    const firstClosed = video.isClosed ? draft.ranges.find((range) => range.mode === "VIDEO") : undefined;
    if (firstClosed) focusLater(ids.start(firstClosed.key));
    setDraft({ ...draft, ranges: setAllModes(draft.ranges, mode) });
    setModeRevision((count) => count + 1);
    announce(mode === "VIDEO" ? labels.allModesDoneVideo : labels.allModesDoneInPerson);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Envoi par le navigateur : la page n'est pas rechargée et rien de ce qui est réglé n'est effacé.
    event.preventDefault();
    if (isPending || !navigator.onLine) return;
    const formData = new FormData(event.currentTarget);
    const read = readSlotsForm(formData, newRangeKey);
    const found = checkWeeklySchedule(read.draft.ranges, { isVideoClosed: video.isClosed });
    if (!found.ok) {
      setClientCheck({ issues: found.issues, isEmpty: found.isEmpty });
      setErrorRevision((count) => count + 1);
      return;
    }
    setClientCheck(null);
    startTransition(() => formAction(formData));
  };

  const dayName = (weekday: number) => labels.days[weekday] ?? "";
  const rangeText = (range: Pick<DraftRange, "start" | "end">) => formatTimeRange(range, locale);
  const rangesOf = (weekday: number) => draft.ranges.filter((range) => range.weekday === weekday);
  const issueText = (issue: RangeIssue) => {
    if (issue.code !== "overlap") return labels.errors[issue.code];
    const other = draft.ranges.find((range) => range.key === issue.overlappedKey);
    return fillTemplate(labels.errors.overlap, { hours: other ? rangeText(other) : "" });
  };

  const backLink = (className: string) =>
    backHref ? (
      <a
        href={backHref}
        className={`min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] ${className}`}
      >
        <BackIcon className="rtl:-scale-x-100" />
        {labels.back}
      </a>
    ) : null;

  return (
    <main className="flex flex-1 flex-col">
      <form
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isPending || undefined}
        className="flex flex-1 flex-col"
      >
        {isHydrated ? <input type="hidden" name={SLOTS_FIELDS.enhanced} value="1" /> : null}
        <input type="hidden" name={SLOTS_FIELDS.context} value={context} />
        <div className="mx-auto flex w-full max-w-[56.25rem] flex-1 flex-col gap-7 px-4 pt-4 pb-6 min-[56em]:px-10 min-[56em]:pt-8">
          <div className="flex flex-col gap-2">
            {settingsBack ? (
              <a
                href={settingsBack.href}
                className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
              >
                <BackIcon className="rtl:-scale-x-100" />
                {settingsBack.label}
              </a>
            ) : null}
            <h1
              ref={titleRef}
              tabIndex={-1}
              className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] focus:outline-none focus-visible:outline-2 min-[56em]:text-title-lg"
            >
              {labels.title}
            </h1>
            <p className="text-text-muted">{labels.intro}</p>
          </div>

          {video.hasClosedRanges ? <Message variant="info">{labels.videoClosed}</Message> : null}
          {video.isMissingInPerson ? <Message variant="warning">{labels.noInPerson}</Message> : null}
          {labels.videoEnds !== null && !video.isClosed ? (
            <Message variant="info">{labels.videoEnds}</Message>
          ) : null}
          {context === "settings" ? <Message variant="info">{labels.existingUnchanged}</Message> : null}
          {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
          {state.isSaveFailed && !clientCheck ? <Message variant="error">{labels.saveFailed}</Message> : null}
          {hasSummary || isVideoRefused ? (
            <ErrorSummary ref={summaryRef}>
              {isVideoRefused ? (
                <>
                  <p>{labels.videoRefused}</p>
                  {refusedRanges.length > 0 ? (
                    <ul className="flex flex-col">
                      {refusedRanges.map((range) => (
                        <SummaryLink key={range.key} targetId={ids.start(range.key)}>
                          {fillTemplate(labels.videoRefusedLink, {
                            day: capitalizeFirst(dayName(range.weekday)),
                            hours: breakableRange(rangeText(range)),
                          })}
                        </SummaryLink>
                      ))}
                    </ul>
                  ) : null}
                </>
              ) : check.isEmpty ? (
                <p>{labels.noRange}</p>
              ) : (
                <>
                  <p className="font-semibold">{labels.summaryTitle}</p>
                  <ul className="flex flex-col">
                    {issues.map((issue) => (
                      <SummaryLink key={issue.key} targetId={ids.start(issue.key)}>
                        {fillTemplate(labels.summaryErrors[issue.code], { day: dayName(issue.weekday) })}
                      </SummaryLink>
                    ))}
                  </ul>
                </>
              )}
            </ErrorSummary>
          ) : null}

          <fieldset className="flex min-w-0 flex-col gap-3.5">
            <legend className="mb-3.5 text-subtitle leading-snug font-semibold">
              {labels.durationLabel}
            </legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5em,1fr))] gap-2">
              {APPOINTMENT_DURATION_CHOICES_MIN.map((minutes) => (
                <label
                  key={minutes}
                  className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-slot border-[1.5px] border-border-input bg-surface px-2 font-semibold whitespace-nowrap tabular-nums has-checked:border-primary has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus"
                >
                  <input
                    type="radio"
                    name={SLOTS_FIELDS.durationMin}
                    value={minutes}
                    defaultChecked={minutes === state.draft.durationMin}
                    onChange={() => setDraft((current) => ({ ...current, durationMin: minutes }))}
                    className="absolute inset-0 m-0 cursor-pointer opacity-0"
                  />
                  {labels.durationOptions[minutes]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex min-w-0 flex-col gap-3.5">
            <legend className="mb-3.5 text-subtitle leading-snug font-semibold">{labels.presetLegend}</legend>
            <div className="grid grid-cols-1 gap-3 min-[56em]:grid-cols-[repeat(auto-fill,minmax(15em,1fr))]">
              {SLOT_PRESET_IDS.map((presetId) => (
                <label
                  key={`${presetId}-${presetRevision}`}
                  className="group relative grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-[min(0.75rem,12px)] rounded-card border-[1.5px] border-border-input bg-surface px-[min(1rem,16px)] py-3.5 has-checked:border-2 has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus"
                >
                  <input
                    type="checkbox"
                    name={SLOTS_FIELDS.preset}
                    value={presetId}
                    defaultChecked={draft.checkedPresets.includes(presetId)}
                    onChange={(event) => togglePreset(presetId, event.currentTarget.checked)}
                    className="absolute inset-0 m-0 cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="mt-0.5 grid size-6 place-items-center rounded-md border-2 border-border-input bg-surface text-on-primary group-has-checked:border-primary group-has-checked:bg-primary"
                  >
                    <CheckIcon className="invisible size-4 stroke-3 group-has-checked:visible" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold wrap-anywhere">{labels.presets[presetId].label}</span>
                    <span className="@container/detail text-message text-text-muted wrap-anywhere">
                      <PresetDetail text={labels.presets[presetId].detail} />
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <p role="status" className="text-small text-text-muted empty:-mt-3.5">
              {isKeptShown ? labels.presetKept : ""}
            </p>
          </fieldset>

          <section
            aria-labelledby="slots-week-title"
            className="flex min-w-0 flex-col gap-3.5 min-[56em]:rounded-card min-[56em]:border min-[56em]:border-border min-[56em]:bg-surface min-[56em]:p-5 min-[56em]:shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 id="slots-week-title" className="text-subtitle leading-snug font-semibold">
                {labels.weekTitle}
              </h2>
              {video.isClosed && !hasClosedRow ? null : (
                <div className="flex flex-wrap items-center gap-2">
                  <span id="slots-all-modes" className="text-message text-text-muted">
                    {labels.allModesLabel}
                  </span>
                  {video.isClosed ? null : (
                    <Button
                      variant="secondary"
                      aria-describedby="slots-all-modes"
                      onClick={() => setEveryMode("VIDEO")}
                      className="min-h-12! px-4! text-message"
                    >
                      <VideoIcon />
                      {labels.allModesVideo}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    aria-describedby="slots-all-modes"
                    onClick={() => setEveryMode("IN_PERSON")}
                    className="min-h-12! px-4! text-message"
                  >
                    <PinIcon />
                    {labels.allModesInPerson}
                  </Button>
                </div>
              )}
            </div>
            <p className="text-small text-text-muted">
              {video.isClosed ? labels.weekHelpInPerson : labels.weekHelp}
            </p>
            <ul className="flex flex-col">
              {WEEKDAYS_FROM_MONDAY.map((weekday) => {
                const dayRanges = rangesOf(weekday);
                return (
                  <li
                    key={weekday}
                    className="grid grid-cols-1 gap-2 border-t border-border py-4 first:border-t-0 first:pt-1 min-[56em]:grid-cols-[8em_minmax(0,1fr)] min-[56em]:gap-x-6"
                  >
                    <h3
                      id={ids.dayTitle(weekday)}
                      className="font-semibold [overflow-wrap:anywhere] first-letter:uppercase min-[56em]:pt-2.5"
                    >
                      {dayName(weekday)}
                    </h3>
                    <div className="flex min-w-0 flex-col items-start gap-2">
                      {dayRanges.length === 0 ? (
                        <p className="text-text-muted min-[56em]:pt-2.5">{labels.dayEmpty}</p>
                      ) : (
                        <ul className="flex w-full flex-col gap-2.5">
                          {dayRanges.map((range, index) => (
                            <RangeRow
                              key={range.key}
                              range={range}
                              position={index + 1}
                              dayName={dayName(weekday)}
                              labels={labels}
                              rangeText={rangeText(range)}
                              issue={issueByKey.get(range.key)}
                              issueText={
                                issueByKey.has(range.key) ? issueText(issueByKey.get(range.key)!) : ""
                              }
                              isTooShort={isRangeShorterThan(range, draft.durationMin)}
                              tooShortText={fillTemplate(labels.tooShort, { n: draft.durationMin })}
                              modeRevision={modeRevision}
                              isVideoClosed={video.isClosed}
                              isRefused={refusedRanges.includes(range)}
                              locale={locale}
                              onMoveInPerson={() => moveInPerson(range.key)}
                              onTimeChange={(change) => updateRange(range.key, change)}
                              onModeChange={(mode) => updateRange(range.key, { mode })}
                              onRemove={() => removeRange(range)}
                            />
                          ))}
                        </ul>
                      )}
                      <button
                        id={ids.add(weekday)}
                        type="button"
                        onClick={() => addRange(weekday)}
                        aria-describedby={ids.dayTitle(weekday)}
                        className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 px-1 font-semibold text-primary-text underline underline-offset-[3px]"
                      >
                        <PlusIcon />
                        {labels.dayAdd}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {backLink("inline-flex min-[56em]:hidden")}
        </div>

        {/* Sur téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur (30 em). Sur ordinateur :
            pied de page avec « Retour » au début et « Enregistrer » à la fin. */}
        <div
          className={[
            "border-t border-border bg-surface px-4 pt-3 pb-4 shadow-[0_-6px_18px_rgba(0,0,0,0.05)]",
            isBarSticky ? "sticky bottom-0" : "",
            "min-[56em]:flex min-[56em]:items-center min-[56em]:justify-between min-[56em]:gap-4 min-[56em]:px-10 min-[56em]:py-4",
          ].join(" ")}
        >
          {backLink("hidden min-[56em]:inline-flex")}
          <Button
            type="submit"
            isLoading={isPending}
            loadingLabel={labels.saving}
            className="flex w-full min-[56em]:ms-auto min-[56em]:inline-flex min-[56em]:w-auto"
          >
            {labels.save}
          </Button>
        </div>
      </form>
      <div role="status" className="sr-only">
        {status ? <span key={status.id}>{status.text}</span> : null}
      </div>
    </main>
  );
}

/**
 * Jours et heures d'une proposition. Une plage passe entière à la ligne (recette PO du ticket 010) ; si elle est plus
 * large que la carte (320 px, police à 200 %), elle se coupe après le tiret (BUG-059) : `<wbr>` le permet sans changer
 * le texte. Seulement dans une carte étroite : isolée de la phrase arabe, une plage prend d'autres chiffres de la même
 * police (thème « Encre »). Les plages n'ont que des espaces insécables, d'où le découpage aux espaces ordinaires.
 */
function PresetDetail({ text }: { text: string }) {
  // Les mots restent dans un seul texte : coupé mot par mot, Chrome les colle dans le nom lu de la case.
  return text.split(/([^ ]*\u2060[^ ]*)/).map((part, index) => {
    const joiner = part.indexOf("\u2060");
    return joiner < 0 ? (
      part
    ) : (
      <span key={index} className="@max-[10em]/detail:inline-block">
        {part.slice(0, joiner + 2)}
        <wbr className="hidden @max-[10em]/detail:inline" />
        {part.slice(joiner + 2)}
      </span>
    );
  });
}

/** Lien de l'encadré des erreurs : il place le focus sur l'élément à corriger. */
function SummaryLink({ targetId, children }: { targetId: string; children: ReactNode }) {
  return (
    <li>
      <a
        href={`#${targetId}`}
        onClick={(event) => {
          event.preventDefault();
          document.getElementById(targetId)?.focus();
        }}
        className="inline-flex min-h-10 items-center font-semibold text-primary-text underline underline-offset-[3px]"
      >
        {children}
      </a>
    </li>
  );
}

/** Encadré des erreurs (maquette, états 3b et 3c) : lu tout de suite, reçoit le focus. */
function ErrorSummary({ children, ref }: { children: ReactNode; ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="flex scroll-mt-4 items-start gap-[min(0.625rem,10px)] rounded-lg border-s-4 border-danger bg-danger-bg px-[min(0.875rem,14px)] py-3 text-message text-text"
    >
      <AlertIcon className="mt-[0.15em] text-danger" />
      {/* BUG-007 : à 320 px et police à 200 %, un mot plus long que la colonne (« chevauchent. ») se coupe, avec
          un trait d'union si la langue le permet, plutôt que de dépasser du cadre (comme le titre de l'écran).
          L'écart et les marges intérieures du cadre ne grandissent plus au-delà de leur taille à 100 % (`min()`
          ci-dessus) : la colonne du texte garde sa place quand la police est agrandie. */}
      <div className="flex min-w-0 flex-col gap-1 hyphens-auto [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

interface RangeRowProps {
  range: DraftRange;
  /** Numéro de la plage dans son jour (1, 2…). */
  position: number;
  dayName: string;
  labels: SlotsLabels;
  rangeText: string;
  issue: RangeIssue | undefined;
  issueText: string;
  isTooShort: boolean;
  tooShortText: string;
  modeRevision: number;
  /** Formule sans visio (ticket 059-r) : pas de choix du mode, et une plage en visio est montrée fermée. */
  isVideoClosed: boolean;
  /** Plage en visio refusée au dernier enregistrement. */
  isRefused: boolean;
  locale: Locale;
  onMoveInPerson: () => void;
  onTimeChange: (change: Pick<DraftRange, "start"> | Pick<DraftRange, "end">) => void;
  onModeChange: (mode: AppointmentMode) => void;
  onRemove: () => void;
}

/**
 * Une plage : début, fin, « Visio | Sur place » et la corbeille. Sur téléphone, une petite carte (heures et
 * corbeille, puis le choix du mode) ; sur ordinateur, une ligne (le mode avant la corbeille). La corbeille existe
 * en deux exemplaires, un par disposition, pour que l'ordre du clavier suive toujours l'ordre de l'écran : un seul
 * est affiché (et lu) à la fois. Sans visio, une plage en visio est fermée : heures en texte, « Passer sur place ».
 */
function RangeRow({
  range,
  position,
  dayName,
  labels,
  rangeText,
  issue,
  issueText,
  isTooShort,
  tooShortText,
  modeRevision,
  isVideoClosed,
  isRefused,
  locale,
  onMoveInPerson,
  onTimeChange,
  onModeChange,
  onRemove,
}: RangeRowProps) {
  const { key } = range;
  const describedBy =
    [issue ? ids.error(key) : null, isTooShort ? ids.tooShort(key) : null].filter(Boolean).join(" ") ||
    undefined;
  const removeLabel = fillTemplate(labels.rangeRemove, { day: dayName, hours: rangeText });
  const timeClasses = [
    "min-h-12 w-auto min-w-[5.5em] max-w-full cursor-pointer rounded-control bg-surface px-2.5 py-1 text-text tabular-nums",
    issue ? "border-2 border-danger" : "border-[1.5px] border-border-input",
  ].join(" ");

  const trash = (className: string) => (
    <button
      type="button"
      onClick={onRemove}
      aria-label={removeLabel}
      className={`size-12 shrink-0 cursor-pointer place-items-center rounded-control border-[1.5px] border-transparent text-text-muted hover:border-border-input hover:text-text ${className}`}
    >
      <TrashIcon />
    </button>
  );

  const hiddenFields = (
    <>
      <input type="hidden" name={SLOTS_FIELDS.range} value={key} />
      <input type="hidden" name={SLOTS_FIELDS.weekday(key)} value={range.weekday} />
      <input type="hidden" name={SLOTS_FIELDS.origin(key)} value={range.presetId ?? ""} />
    </>
  );
  // Un seul texte à la fois : l'erreur de la saisie, sinon le refus de la plage en visio.
  const errorText = issue ? issueText : isRefused ? labels.videoRefusedRange : null;
  const errorLine = (className = "") =>
    errorText ? (
      <p
        id={ids.error(key)}
        className={`col-span-2 flex basis-full items-start gap-1.5 text-message font-semibold text-danger wrap-anywhere ${className}`}
      >
        <AlertIcon className="mt-[0.15em]" />
        <span>{errorText}</span>
      </p>
    ) : null;

  if (isVideoClosed && range.mode === "VIDEO") {
    // Plage fermée (ticket 059-r ; maquette « sans visio ») : heures en texte. Au téléphone, la corbeille est à côté des
    // heures (dessous en très grande police), mais se lit après « Passer sur place ».
    return (
      <li
        id={`slot-${key}`}
        data-closed-range=""
        className={[
          "@container/range rounded-card p-2.5",
          isRefused
            ? "border-2 border-danger bg-danger-bg"
            : "border-[1.5px] border-dashed border-border-input bg-bg min-[56em]:rounded-none min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:p-0",
        ].join(" ")}
      >
        {hiddenFields}
        <input type="hidden" name={SLOTS_FIELDS.start(key)} value={range.start} />
        <input type="hidden" name={SLOTS_FIELDS.end(key)} value={range.end} />
        <input type="hidden" name={SLOTS_FIELDS.mode(key)} value={range.mode} />
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 min-[56em]:flex min-[56em]:flex-wrap min-[56em]:gap-x-3">
          <p className="col-start-1 row-start-1 @max-[13em]/range:col-span-2 flex min-h-12 min-w-0 items-center gap-1.5 font-semibold text-text-muted tabular-nums wrap-anywhere min-[56em]:min-w-[10.5em] min-[56em]:ps-2.5">
            <bdi dir="ltr" className="min-w-0">
              {breakableRange(rangeText)}
            </bdi>
          </p>
          {errorLine("min-[56em]:order-last")}
          <span className="col-span-2 inline-flex max-w-full items-center gap-1 justify-self-start rounded-tag bg-cancelled-bg px-2.5 py-0.5 text-small font-semibold text-cancelled @max-[13em]/range:rounded-control">
            <VideoIcon className="size-[1.1em] stroke-2 @max-[13em]/range:hidden" />
            {labels.closedTag}
          </span>
          <Button
            id={ids.start(key)}
            variant="secondary"
            onClick={onMoveInPerson}
            aria-label={fillTemplate(labels.toInPersonLabel, { day: dayName, hours: rangeText })}
            aria-describedby={errorText ? ids.error(key) : undefined}
            className="col-span-2 min-h-12! px-4! text-message"
          >
            <PinIcon className="@max-[13em]/range:hidden" />
            {labels.toInPerson}
          </Button>
          {trash(
            "col-start-2 row-start-1 grid min-[56em]:ms-auto @max-[13em]/range:[grid-area:auto/1/auto/3] @max-[13em]/range:justify-self-end",
          )}
        </div>
      </li>
    );
  }

  return (
    <li
      id={`slot-${key}`}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-card border border-border bg-surface p-2.5 min-[56em]:flex min-[56em]:flex-wrap min-[56em]:gap-x-3 min-[56em]:rounded-none min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:p-0"
    >
      {hiddenFields}
      {/* Les heures restent de gauche à droite, aussi en arabe (début à gauche). */}
      <span dir="ltr" className="flex flex-wrap items-center gap-2 rtl:justify-end">
        <label htmlFor={ids.start(key)} className="sr-only">
          {fillTemplate(labels.rangeStart, { day: dayName, n: position })}
        </label>
        <TimeSelect
          id={ids.start(key)}
          name={SLOTS_FIELDS.start(key)}
          kind="start"
          value={range.start}
          locale={locale}
          onChange={(value) => onTimeChange({ start: value })}
          aria-invalid={issue ? true : undefined}
          aria-describedby={describedBy}
          className={timeClasses}
        />
        <span aria-hidden="true">{labels.rangeTo}</span>
        <label htmlFor={ids.end(key)} className="sr-only">
          {fillTemplate(labels.rangeEnd, { day: dayName, n: position })}
        </label>
        <TimeSelect
          id={ids.end(key)}
          name={SLOTS_FIELDS.end(key)}
          kind="end"
          value={range.end}
          locale={locale}
          onChange={(value) => onTimeChange({ end: value })}
          aria-invalid={issue ? true : undefined}
          aria-describedby={describedBy}
          className={timeClasses}
        />
      </span>
      {trash("grid min-[56em]:hidden")}
      {isVideoClosed ? (
        <input type="hidden" name={SLOTS_FIELDS.mode(key)} value={range.mode} />
      ) : (
        <fieldset
          key={`${key}-${modeRevision}`}
          className="col-span-2 flex min-w-0 flex-wrap gap-0.5 rounded-slot border-[1.5px] border-border-input bg-surface p-0.5 min-[56em]:min-w-[15em]"
        >
          <legend className="sr-only">
            {fillTemplate(labels.modeLegend, { day: dayName, hours: rangeText })}
          </legend>
          {(
            [
              ["VIDEO", labels.modeVideo, <VideoIcon key="icon" />],
              ["IN_PERSON", labels.modeInPerson, <PinIcon key="icon" />],
            ] as const
          ).map(([mode, label, icon]) => (
            <label
              key={mode}
              className="relative inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-slot px-3.5 py-1 text-center leading-tight font-semibold has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
            >
              <input
                type="radio"
                name={SLOTS_FIELDS.mode(key)}
                value={mode}
                defaultChecked={range.mode === mode}
                onChange={() => onModeChange(mode)}
                className="absolute inset-0 m-0 cursor-pointer opacity-0"
              />
              {icon}
              {label}
            </label>
          ))}
        </fieldset>
      )}
      {trash(`hidden min-[56em]:grid ${isVideoClosed ? "min-[56em]:ms-auto" : ""}`)}
      {errorLine()}
      {isTooShort ? (
        <div id={ids.tooShort(key)} className="col-span-2 basis-full">
          <Message variant="info">{tooShortText}</Message>
        </div>
      ) : null}
    </li>
  );
}

/**
 * Liste d'heures au quart d'heure (décision 37), à la place d'un champ d'heure du téléphone, dont l'allure dépendait
 * de sa langue (« AM/PM », minuit « 00:00 »). Début de 00:00 à 23:45, fin de 00:15 à « 24 h » (minuit). Les choix sont
 * calculés ici, à partir de la seule valeur : rien de plus n'est envoyé au navigateur. Liste non pilotée par React
 * (`defaultValue`) : un choix fait avant le chargement des scripts est gardé. Au clavier, taper « 14 » va à « 14 h ».
 * Une valeur hors liste (ancienne donnée) reste affichée en premier choix, pour être vue et corrigée.
 */
function TimeSelect({
  kind,
  value,
  locale,
  onChange,
  ...props
}: {
  id: string;
  name: string;
  kind: "start" | "end";
  value: string;
  locale: Locale;
  onChange: (value: string) => void;
  className: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}) {
  const choices = timeChoices(kind);
  return (
    <select {...props} defaultValue={value} onChange={(event) => onChange(event.currentTarget.value)}>
      {choices.includes(value) ? null : (
        <option value={value}>{formatTimeChoice(value, kind, locale) ?? value}</option>
      )}
      {choices.map((choice) => (
        <option key={choice} value={choice}>
          {formatTimeChoice(choice, kind, locale)}
        </option>
      ))}
    </select>
  );
}
