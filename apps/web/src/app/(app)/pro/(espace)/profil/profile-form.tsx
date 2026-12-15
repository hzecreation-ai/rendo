"use client";

import {
  DISPLAY_NAME_MAX_LENGTH,
  PROFESSION_MAX_LENGTH,
  checkDisplayName,
  checkProfession,
  getDisplayInitials,
  groupMoroccanMobileInput,
  isProfileCounterShown,
  normalizeProfileText,
} from "@rdv/domain";
import { type FormEvent, useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "../../../../../components/ui/button";
import { AlertIcon, EyeOffIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { TextField } from "../../../../../components/ui/text-field";
import { fillCounter } from "../../../../../pro-profile/counter-template";
// Types seulement : `profile-flow.ts` est la logique du serveur.
import type {
  PhoneFieldError,
  ProfileFormErrors,
  ProfileFormState,
} from "../../../../../pro-profile/profile-flow";
import { saveProfileAction } from "./actions";

/** Textes de l'écran, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface ProfileLabels {
  title: string;
  intro: string;
  nameLabel: string;
  nameHint: string;
  professionLabel: string;
  optional: string;
  professionHint: string;
  phoneLabel: string;
  phoneHint: string;
  /** « {n} caractères sur {max} », avec des repères à la place des nombres (`counter-template.ts`). */
  counterTemplate: string;
  previewTitle: string;
  previewNote: string;
  continue: string;
  saving: string;
  offline: string;
  saveFailed: string;
  errors: Record<
    NonNullable<ProfileFormErrors["displayName"] | ProfileFormErrors["profession"]> | PhoneFieldError,
    string
  >;
}

/** Longueur de saisie du numéro (maquette P2, partie 5). */
const PHONE_INPUT_MAX_LENGTH = 20;

const FIELD_IDS = {
  displayName: "pro-profile-name",
  profession: "pro-profile-profession",
  phone: "pro-profile-phone",
};

/** Hauteur d'écran, en tailles de texte, à partir de laquelle la barre du bas reste fixée (maquette P2, partie 6). */
const STICKY_BAR_MIN_HEIGHT_EM = 30;

/**
 * Suivi de la hauteur de l'écran et de la taille du texte. Une requête `@media (min-height: 30em)` ne suffit pas :
 * ses `em` valent la taille de texte par défaut du navigateur, pas celle choisie par la personne (police à 200 %).
 */
function subscribeToViewport(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  const observer = new ResizeObserver(onChange);
  observer.observe(document.documentElement);
  return () => {
    window.removeEventListener("resize", onChange);
    observer.disconnect();
  };
}

/** L'écran fait-il au moins 30 em de haut, avec la taille de texte réelle de la page ? */
function isTallEnoughForStickyBar(): boolean {
  const rootFontPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return window.innerHeight / rootFontPx >= STICKY_BAR_MIN_HEIGHT_EM;
}

/** Le navigateur se croit-il en ligne ? (suivi des événements `online` / `offline`). */
function subscribeToNetwork(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/**
 * Vérifications faites avant l'envoi (aucune requête si elles échouent) : le nom et le métier en entier (mêmes
 * règles que le serveur, `@rdv/domain`), le numéro seulement s'il est vide. La forme du numéro n'est vérifiée que
 * par le serveur.
 */
function checkBeforeSending(values: {
  displayName: string;
  profession: string;
  phone: string;
}): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  const nameError = checkDisplayName(normalizeProfileText(values.displayName));
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(normalizeProfileText(values.profession));
  if (professionError) errors.profession = professionError;
  if (values.phone.trim() === "") errors.phone = "phoneRequired";
  return errors;
}

/**
 * Formulaire de l'écran P2 (ticket 009 ; maquette `p2-votre-profil.md`) : trois champs, une action « Continuer »,
 * et sur ordinateur l'aperçu de ce que verront les clients (nom et métier, jamais le numéro). Tout passe par
 * l'action serveur `saveProfileAction` ; ce composant fait l'affichage, l'aperçu, le compteur, la remise en groupes
 * du numéro, le focus, l'état « hors ligne » et l'état « envoi en cours ».
 */
export function ProfileForm({
  labels,
  initialState,
}: {
  labels: ProfileLabels;
  initialState: ProfileFormState;
}) {
  const [state, formAction, isPending] = useActionState(saveProfileAction, initialState);

  // Champs **non pilotés** (`defaultValue`, comme P1) : sur réseau lent, ce qui est tapé avant le chargement des
  // scripts reste dans les champs quand React prend la main (revue + QA du 15/12/2026). Les copies ci-dessous ne
  // servent qu'à l'aperçu et au compteur ; elles sont lues dans les champs.
  const [displayName, setDisplayName] = useState(state.values.displayName);
  const [profession, setProfession] = useState(state.values.profession);
  const nameRef = useRef<HTMLInputElement>(null);
  const professionRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  // Chaque réponse du serveur est un nouvel état : on compte les réponses pour remettre les champs à neuf avec les
  // valeurs renvoyées (React vide un formulaire non piloté après son action) et placer le focus (méthode « état
  // dérivé » de React).
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  const [clientErrors, setClientErrors] = useState<ProfileFormErrors | null>(null);
  const [clientErrorCount, setClientErrorCount] = useState(0);
  if (shownState !== state) {
    setShownState(state);
    setResponseCount((count) => count + 1);
    setClientErrors(null);
    setDisplayName(state.values.displayName);
    setProfession(state.values.profession);
  }

  // Sans JavaScript (ou avant qu'il ne tourne) : barre à la fin du contenu, jamais par-dessus.
  const isBarSticky = useSyncExternalStore(subscribeToViewport, isTallEnoughForStickyBar, () => false);

  const isOnline = useSyncExternalStore(
    subscribeToNetwork,
    () => navigator.onLine,
    () => true,
  );

  const titleRef = useRef<HTMLHeadingElement>(null);
  const errors = clientErrors ?? state.errors;
  const firstErrorField = (["displayName", "profession", "phone"] as const).find((field) => errors[field]);

  // À l'arrivée : focus sur le titre (le clavier du téléphone ne cache pas l'écran d'emblée, maquette partie 7),
  // et aperçu remis d'accord avec ce qui a déjà été tapé avant le chargement des scripts.
  // Sur réseau lent, si le professionnel tape déjà dans un champ, le focus y reste (sa frappe n'est pas coupée).
  useEffect(() => {
    if (!(document.activeElement instanceof HTMLInputElement)) titleRef.current?.focus();
    syncPreview();
  }, []);

  function syncPreview() {
    setDisplayName(nameRef.current?.value ?? "");
    setProfession(professionRef.current?.value ?? "");
  }

  // Après une réponse du serveur ou un refus avant l'envoi : focus dans le premier champ en erreur.
  useEffect(() => {
    if (responseCount === 0 && clientErrorCount === 0) return;
    if (firstErrorField) document.getElementById(FIELD_IDS[firstErrorField])?.focus();
  }, [responseCount, clientErrorCount, firstErrorField]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne ou envoi déjà en cours : rien ne part (le message « hors ligne » est déjà affiché).
    if (isPending || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    const found = checkBeforeSending({
      displayName: nameRef.current?.value ?? "",
      profession: professionRef.current?.value ?? "",
      phone: phoneRef.current?.value ?? "",
    });
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setClientErrors(found);
      setClientErrorCount((count) => count + 1);
      return;
    }
    setClientErrors(null);
  };

  const counterFor = (value: string, max: number) =>
    isProfileCounterShown(value.length, max)
      ? fillCounter(labels.counterTemplate, value.length, max)
      : undefined;

  const phoneErrorId = errors.phone ? `${FIELD_IDS.phone}-error` : undefined;
  const phoneHintId = `${FIELD_IDS.phone}-hint`;
  const previewName = normalizeProfileText(displayName);
  const previewProfession = normalizeProfileText(profession);
  const initials = getDisplayInitials(previewName);

  return (
    <div className="flex flex-1 flex-col min-[56em]:grid min-[56em]:grid-cols-[minmax(0,32.5rem)_20rem] min-[56em]:items-start min-[56em]:justify-center min-[56em]:gap-14 min-[56em]:px-10 min-[56em]:pt-10 min-[56em]:pb-14">
      <main className="flex min-w-0 flex-1 flex-col">
        <form
          action={formAction}
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isPending || undefined}
          className="flex flex-1 flex-col"
        >
          <div className="flex flex-1 flex-col gap-6 px-4 pt-4 pb-6 min-[56em]:px-0 min-[56em]:pt-0">
            <div className="flex flex-col gap-2">
              <h1
                ref={titleRef}
                tabIndex={-1}
                className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] focus:outline-none focus-visible:outline-2 min-[56em]:text-title-lg"
              >
                {labels.title}
              </h1>
              <p className="text-text-muted">{labels.intro}</p>
            </div>
            {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
            {state.isSaveFailed && !clientErrors ? (
              <Message variant="error">{labels.saveFailed}</Message>
            ) : null}
            <TextField
              id={FIELD_IDS.displayName}
              name="displayName"
              label={labels.nameLabel}
              hint={labels.nameHint}
              error={errors.displayName ? labels.errors[errors.displayName] : undefined}
              counter={counterFor(displayName, DISPLAY_NAME_MAX_LENGTH)}
              key={`name-${responseCount}`}
              ref={nameRef}
              defaultValue={state.values.displayName}
              onInput={syncPreview}
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              autoComplete="name"
              readOnly={isPending}
            />
            <TextField
              id={FIELD_IDS.profession}
              name="profession"
              label={
                <>
                  {labels.professionLabel}{" "}
                  <span className="font-normal text-text-muted">{labels.optional}</span>
                </>
              }
              hint={labels.professionHint}
              error={errors.profession ? labels.errors[errors.profession] : undefined}
              counter={counterFor(profession, PROFESSION_MAX_LENGTH)}
              key={`profession-${responseCount}`}
              ref={professionRef}
              defaultValue={state.values.profession}
              onInput={syncPreview}
              maxLength={PROFESSION_MAX_LENGTH}
              autoComplete="organization-title"
              readOnly={isPending}
            />
            {/* Ce qui sert à se connecter, sous un trait : jamais montré aux clients. */}
            <div className="flex flex-col gap-1.5 border-t border-border pt-5">
              <label htmlFor={FIELD_IDS.phone} className="font-semibold">
                {labels.phoneLabel}
              </label>
              {/* Toujours de gauche à droite, même en arabe : « +212 » à gauche, puis le numéro. */}
              <div
                dir="ltr"
                className={[
                  "flex min-h-13 items-stretch rounded-control bg-surface",
                  "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
                  errors.phone ? "border-2 border-danger" : "border-[1.5px] border-border-input",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className="flex shrink-0 items-center border-e border-border ps-3.5 pe-2.5 font-semibold text-text-muted tabular-nums"
                >
                  +212
                </span>
                <input
                  key={`phone-${responseCount}`}
                  ref={phoneRef}
                  id={FIELD_IDS.phone}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  dir="ltr"
                  maxLength={PHONE_INPUT_MAX_LENGTH}
                  defaultValue={state.values.phone}
                  onBlur={(event) => {
                    // Écrit directement dans le champ (non piloté).
                    const input = event.currentTarget;
                    const grouped = groupMoroccanMobileInput(input.value);
                    if (grouped !== input.value) input.value = grouped;
                  }}
                  readOnly={isPending}
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={[phoneErrorId, phoneHintId].filter(Boolean).join(" ")}
                  className="min-w-0 flex-1 rounded-e-control bg-transparent px-3.5 py-2 text-start tracking-[0.02em] text-text tabular-nums focus-visible:outline-none"
                />
              </div>
              {errors.phone ? (
                <p
                  id={phoneErrorId}
                  className="flex items-start gap-1.5 text-message font-semibold text-danger"
                >
                  <AlertIcon className="mt-[0.15em]" />
                  <span>{labels.errors[errors.phone]}</span>
                </p>
              ) : null}
              <p id={phoneHintId} className="flex items-start gap-1.5 text-small text-text-muted">
                <EyeOffIcon className="mt-[0.1em] size-[1.15em]" />
                <span>{labels.phoneHint}</span>
              </p>
            </div>
          </div>
          {/* Sur téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur (30 em). Sur ordinateur :
              à la fin du formulaire, alignée à la fin de la ligne. */}
          <div
            className={[
              "border-t border-border bg-surface px-4 pt-3 pb-4",
              isBarSticky ? "sticky bottom-0" : "",
              "min-[56em]:static! min-[56em]:flex min-[56em]:justify-end min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:px-0",
            ].join(" ")}
          >
            <Button
              type="submit"
              isLoading={isPending}
              loadingLabel={labels.saving}
              className="flex w-full min-[56em]:inline-flex min-[56em]:w-auto"
            >
              {labels.continue}
            </Button>
          </div>
        </form>
      </main>
      {/* Aperçu (ordinateur) : après le bouton dans l'ordre du code ; ne s'annonce pas à chaque frappe. */}
      <aside aria-labelledby="pro-profile-preview-title" className="hidden flex-col gap-3 min-[56em]:flex">
        <h2 id="pro-profile-preview-title" className="text-small font-semibold text-text-muted">
          {labels.previewTitle}
        </h2>
        <div className="flex items-center gap-3.5 rounded-card border border-border bg-surface p-5 shadow-card">
          {previewName !== "" && initials !== "" ? (
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-avatar bg-avatar-bg font-semibold text-avatar-text"
            >
              {initials}
            </span>
          ) : null}
          <span className="flex min-w-0 flex-col">
            {previewName === "" ? (
              <span className="text-subtitle leading-snug font-semibold text-text-muted">
                {labels.nameLabel}
              </span>
            ) : (
              <span dir="auto" className="text-subtitle leading-snug font-semibold [overflow-wrap:anywhere]">
                {previewName}
              </span>
            )}
            {previewProfession !== "" ? (
              <span dir="auto" className="text-message text-text-muted [overflow-wrap:anywhere]">
                {previewProfession}
              </span>
            ) : null}
          </span>
        </div>
        <p className="text-small text-text-muted">{labels.previewNote}</p>
      </aside>
    </div>
  );
}
