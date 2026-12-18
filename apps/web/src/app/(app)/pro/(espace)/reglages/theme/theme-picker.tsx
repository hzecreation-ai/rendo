"use client";

import { type FormEvent, startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useIsBarSticky, useIsOnline } from "../../../../../../components/browser-state";
import { ThemePreviewScope } from "../../../../../../components/theme-preview-scope";
import { Button } from "../../../../../../components/ui/button";
import { BackIcon, CheckIcon } from "../../../../../../components/ui/icons";
import { Message } from "../../../../../../components/ui/message";
// Types et constantes seulement : `theme-flow.ts` ne lit ni base ni réseau.
import {
  INITIAL_THEME_APPLY_STATE,
  PROFESSIONAL_THEMES,
  type ProfessionalTheme,
  THEME_FIELD,
  type ThemeApplyState,
} from "../../../../../../pro-theme/theme-flow";
import { professionalThemeSet } from "../../../../../../styles/themes/theme-sets";
import { applyThemeAction } from "./actions";
import { ClientPagePreview, type ClientPagePreviewContent } from "./client-page-preview";

/** Textes de l'écran, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface ThemePickerLabels {
  title: string;
  intro: string;
  /** Lien « Réglages » au-dessus du titre, sur ordinateur. */
  back: string;
  legend: string;
  current: string;
  names: Record<ProfessionalTheme, string>;
  descriptions: Record<ProfessionalTheme, string>;
  previewTitle: string;
  previewNote: string;
  /** `proTheme.preview.alt` par thème (le nom y est déjà placé). */
  previewAlts: Record<ProfessionalTheme, string>;
  apply: string;
  applyHelp: string;
  applying: string;
  /** `proTheme.applied` par thème (le nom y est déjà placé). */
  applied: Record<ProfessionalTheme, string>;
  alreadyCurrent: string;
  error: string;
  offline: string;
}

const PREVIEW_TITLE_ID = "pro-theme-preview-title";

/**
 * Envoi de l'action serveur, qui ne lève jamais : une coupure du réseau pendant l'envoi (réponse perdue, serveur
 * injoignable) devient l'état « échec » (`proTheme.error`), le choix reste coché, au lieu d'une page d'erreur.
 */
async function applyThemeSafely(previous: ThemeApplyState, formData: FormData): Promise<ThemeApplyState> {
  try {
    return await applyThemeAction(previous, formData);
  } catch {
    return { kind: "failed", count: previous.kind === "idle" ? 1 : previous.count + 1 };
  }
}

/**
 * Écran P10 « Thème » (ticket 032-z ; maquette `p10-theme.md`, validée le 2026-12-18, décision 50).
 *
 * - Trois cartes, un groupe de boutons radio (`fieldset` et `legend` cachée, CA5) : miniature de la page des
 *   clients dans le thème de la carte (`ThemePreviewScope`, CA1), nom écrit, phrase, et « Thème actuel ». La carte
 *   choisie a un bord épais et une coche pleine : le choix ne repose pas sur la couleur seule.
 * - Cocher une carte ne change que l'aperçu ; rien n'est enregistré tant qu'on n'appuie pas sur « Appliquer ce
 *   thème », qui n'apparaît que si la carte cochée n'est pas le thème actuel (sinon « C'est votre thème actuel. »).
 * - Appliquer : l'action serveur enregistre puis renvoie l'espace déjà recalculé ; la mise en page change de
 *   thème sans rechargement, le message vert reçoit le focus ; il s'efface dès que le choix change (ticket 050).
 *   Échec ou hors ligne : le choix reste coché.
 *
 * Mise en page : téléphone, une colonne et le bouton dans la barre du bas ; ordinateur, les cartes à gauche et le
 * grand aperçu à droite (sous la liste quand la police est très grande : largeurs mesurées en em).
 */
export function ThemePicker({
  labels,
  currentTheme,
  preview,
  backHref,
}: {
  labels: ThemePickerLabels;
  /** Thème enregistré, relu par la page à chaque réponse du serveur. */
  currentTheme: ProfessionalTheme;
  preview: ClientPagePreviewContent;
  backHref: string;
}) {
  const [state, formAction, isPending] = useActionState(applyThemeSafely, INITIAL_THEME_APPLY_STATE);
  const [selected, setSelected] = useState<ProfessionalTheme>(currentTheme);
  const isOnline = useIsOnline();
  const isBarSticky = useIsBarSticky();
  const noticeRef = useRef<HTMLDivElement>(null);

  const answerCount = state.kind === "idle" ? 0 : state.count;
  // Réponse dont le message de réussite a été effacé parce que le choix a changé ensuite (ticket 050) : il ne
  // revient pas quand on recoche le thème actuel ; seule une nouvelle réponse du serveur en affiche un autre.
  const [dismissedAnswer, setDismissedAnswer] = useState(0);
  // Chaque réponse du serveur : le message (réussite ou erreur) reçoit le focus et est lu.
  useEffect(() => {
    if (answerCount > 0) noticeRef.current?.focus();
  }, [answerCount]);

  // Cocher une autre carte : l'aperçu change et le message « Thème … appliqué » disparaît, sans déplacer le focus
  // (il est sur la carte cochée) ni rien annoncer (une zone retirée n'est pas lue).
  const selectTheme = (theme: ProfessionalTheme) => {
    setSelected(theme);
    if (state.kind === "applied") setDismissedAnswer(answerCount);
  };

  const isChangePending = selected !== currentTheme;

  // Envoi par le script plutôt que par `<form action>` : React remettrait le formulaire à zéro après l'action,
  // ce qui décocherait les boutons radio pilotés par l'état (la carte choisie doit rester cochée).
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Hors ligne ou envoi déjà en cours : rien ne part (le message « hors ligne » est déjà affiché).
    if (isPending || !navigator.onLine) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };

  let notice = null;
  if (!isPending && state.kind === "applied" && answerCount !== dismissedAnswer) {
    notice = (
      <Message variant="success" ref={noticeRef} key={answerCount}>
        {labels.applied[state.theme]}
      </Message>
    );
  } else if (!isPending && state.kind === "failed") {
    notice = (
      <Message variant="error" ref={noticeRef} key={answerCount}>
        {labels.error}
      </Message>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-6 px-4 pt-4 pb-0 @min-[56em]/frame:mx-0 @min-[56em]/frame:max-w-[62em] @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10">
      <div className="flex flex-col gap-2">
        <a
          href={backHref}
          className="hidden min-h-12 items-center gap-1.5 self-start px-1 font-semibold text-primary-text underline underline-offset-[3px] @min-[56em]/frame:inline-flex"
        >
          <BackIcon className="rtl:-scale-x-100" />
          {labels.back}
        </a>
        <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] @min-[56em]/frame:text-title-lg">
          {labels.title}
        </h1>
        <p className="text-text-muted">{labels.intro}</p>
      </div>

      {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
      {notice}

      <div className="@container/theme-zone -mx-4 flex flex-1 flex-col @min-[56em]/frame:mx-0 @min-[56em]/frame:flex-none">
        <div className="flex flex-1 flex-col gap-8 @min-[56em]/frame:@min-[42em]/theme-zone:grid @min-[56em]/frame:@min-[42em]/theme-zone:grid-cols-[minmax(0,1fr)_20em] @min-[56em]/frame:@min-[42em]/theme-zone:items-start">
          <form
            onSubmit={handleSubmit}
            aria-busy={isPending || undefined}
            className="flex flex-1 flex-col gap-6"
          >
            <fieldset className="@container/themes mx-4 flex min-w-0 flex-col gap-3 @min-[56em]/frame:mx-0">
              <legend className="sr-only">{labels.legend}</legend>
              {PROFESSIONAL_THEMES.map((theme) => (
                <ThemeCard
                  key={theme}
                  theme={theme}
                  isChecked={selected === theme}
                  isCurrent={currentTheme === theme}
                  isDisabled={isPending}
                  onSelect={() => selectTheme(theme)}
                  labels={labels}
                  preview={preview}
                />
              ))}
            </fieldset>

            {/* Téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur ; ordinateur : sous les cartes. */}
            <div
              className={[
                "mt-auto flex flex-col gap-2 border-t border-border bg-surface px-4 pt-3 pb-4",
                isBarSticky ? "sticky bottom-0" : "",
                "@min-[56em]/frame:static! @min-[56em]/frame:mt-0 @min-[56em]/frame:items-start @min-[56em]/frame:border-0 @min-[56em]/frame:bg-transparent @min-[56em]/frame:p-0",
              ].join(" ")}
            >
              {isChangePending ? (
                <>
                  <Button
                    type="submit"
                    isLoading={isPending}
                    loadingLabel={labels.applying}
                    className="flex w-full @min-[56em]/frame:inline-flex @min-[56em]/frame:w-auto"
                  >
                    {labels.apply}
                  </Button>
                  <p className="text-center text-small text-text-muted @min-[56em]/frame:text-start">
                    {labels.applyHelp}
                  </p>
                </>
              ) : (
                <p className="flex min-h-13 items-center justify-center font-semibold text-text-muted @min-[56em]/frame:justify-start">
                  {labels.alreadyCurrent}
                </p>
              )}
            </div>
          </form>

          {/* Grand aperçu : ordinateur seulement (sur téléphone, les miniatures suffisent). */}
          <section
            aria-labelledby={PREVIEW_TITLE_ID}
            className="hidden flex-col gap-2 @min-[56em]/frame:flex @min-[42em]/theme-zone:sticky @min-[42em]/theme-zone:top-8"
          >
            <h2 id={PREVIEW_TITLE_ID} className="text-subtitle leading-snug font-semibold">
              {labels.previewTitle}
            </h2>
            <p className="text-small text-text-muted">{labels.previewNote}</p>
            {/* Mis à jour sans annonce (pas d'`aria-live`) : le nom lu change avec la carte cochée. */}
            <ThemePreviewScope
              theme={professionalThemeSet(selected)}
              role="img"
              aria-label={labels.previewAlts[selected]}
              className="overflow-hidden rounded-[1.75rem] border-8 border-text"
            >
              <ClientPagePreview content={preview} size="large" />
            </ThemePreviewScope>
          </section>
        </div>
      </div>
    </main>
  );
}

/** Une carte du groupe : un bouton radio caché, toute la carte se touche. */
function ThemeCard({
  theme,
  isChecked,
  isCurrent,
  isDisabled,
  onSelect,
  labels,
  preview,
}: {
  theme: ProfessionalTheme;
  isChecked: boolean;
  isCurrent: boolean;
  isDisabled: boolean;
  onSelect: () => void;
  labels: ThemePickerLabels;
  preview: ClientPagePreviewContent;
}) {
  const id = `pro-theme-${theme.toLowerCase()}`;
  return (
    <label
      htmlFor={id}
      className={[
        "relative grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-card",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
        "@max-[20em]/themes:grid-cols-[minmax(0,1fr)_auto] @max-[20em]/themes:gap-3",
        isChecked
          ? "border-3 border-primary bg-primary-soft p-[calc(0.75rem-1.5px)]"
          : "border-[1.5px] border-border-input bg-surface p-3",
      ].join(" ")}
    >
      <input
        type="radio"
        id={id}
        name={THEME_FIELD}
        value={theme}
        checked={isChecked}
        onChange={onSelect}
        disabled={isDisabled && !isChecked}
        aria-labelledby={isCurrent ? `${id}-name ${id}-current` : `${id}-name`}
        aria-describedby={`${id}-description`}
        className="sr-only"
      />
      <ThemePreviewScope
        theme={professionalThemeSet(theme)}
        aria-hidden="true"
        className="w-[7.5em] overflow-hidden rounded-[0.625rem] border border-border @max-[20em]/themes:col-span-full @max-[20em]/themes:w-full"
      >
        <ClientPagePreview content={preview} size="thumb" />
      </ThemePreviewScope>
      <span className="flex min-w-0 flex-col">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[1.0625em] font-semibold">
          <span id={`${id}-name`} className="hyphens-auto [overflow-wrap:anywhere]">
            {labels.names[theme]}
          </span>
          {isCurrent ? (
            <span
              id={`${id}-current`}
              className="inline-flex items-center rounded-tag bg-success-bg px-2.5 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap text-success"
            >
              {labels.current}
            </span>
          ) : null}
        </span>
        <span id={`${id}-description`} className="text-message text-text-muted">
          {labels.descriptions[theme]}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={[
          "grid size-7 place-items-center rounded-full border-2",
          isChecked
            ? "border-primary bg-primary text-on-primary"
            : "border-border-input bg-surface text-transparent",
        ].join(" ")}
      >
        <CheckIcon className="size-[1.1em] stroke-[2.5]" />
      </span>
    </label>
  );
}
