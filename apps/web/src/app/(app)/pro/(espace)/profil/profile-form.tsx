"use client";

import {
  DISPLAY_NAME_MAX_LENGTH,
  EMAIL_ADDRESS_MAX_LENGTH,
  PROFESSION_MAX_LENGTH,
  checkDisplayName,
  checkProfession,
  groupMoroccanMobileInput,
  initialsOf,
  isProfileCounterShown,
  normalizeProfileText,
} from "@rdv/domain";
import { type FormEvent, useActionState, useEffect, useRef, useState } from "react";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import { type EmailCodeLabels, EmailCodeFormView } from "../../../../../auth-code/email-code-form";
import { type WhatsAppCodeLabels, WhatsAppCodeFormView } from "../../../../../auth-code/whatsapp-code-form";
import type { WhatsAppCodeBoxError } from "../../../../../auth-code/whatsapp-code-state";
import type { AddEmailError } from "../../../../../client-account/add-email-state";
import { useIsBarSticky, useIsOnline } from "../../../../../components/browser-state";
import { sentText, useSendFailureSafeAction } from "../../../../../components/send-failure";
import { Button, buttonClassName } from "../../../../../components/ui/button";
import { AlertIcon, EyeOffIcon, SuccessIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { TextField } from "../../../../../components/ui/text-field";
import { WrappingTextField } from "../../../../../components/ui/wrapping-text-field";
import { fillCounter } from "../../../../../pro-profile/counter-template";
// Types seulement : `profile-flow.ts` est la logique du serveur.
import type {
  EmailFieldError,
  PhoneFieldError,
  ProfileFormErrors,
  ProfileFormState,
} from "../../../../../pro-profile/profile-flow";
import { profilePhoneDeliveryAction, saveProfileAction } from "./actions";

/** Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : l'encadré d'échec, la saisie gardée. */
function toProfileFailed(previous: ProfileFormState, formData: FormData): ProfileFormState {
  // Second temps « adresse » (ticket 040-b) : on y reste, avec l'encadré d'erreur de l'écran du code.
  if (previous.emailProof) {
    return {
      ...previous,
      emailProof: {
        step: "code",
        code: { ...previous.emailProof.code, error: "generic", notice: undefined },
      },
    };
  }
  // Second temps (ticket 040-a) : on y reste, avec l'encadré d'erreur de l'écran du code.
  if (previous.phoneProof?.step === "code") {
    return {
      ...previous,
      phoneProof: {
        ...previous.phoneProof,
        code: { ...previous.phoneProof.code, error: "generic", notice: undefined },
      },
    };
  }
  const sent = (name: keyof ProfileFormState["values"]) =>
    formData.has(name) ? sentText(formData, name) : (previous.values[name] ?? "");
  return {
    values: {
      displayName: sent("displayName"),
      profession: sent("profession"),
      phone: sent("phone"),
      ...(formData.has("email") ? { email: sent("email") } : {}),
    },
    errors: {},
    isSaveFailed: true,
  };
}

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
  /** Ticket 040-a : textes de la preuve du numéro, quand l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé. */
  phoneProof?: PhoneProofLabels;
  /** Ticket 040-b : textes de l'adresse e-mail, pour un compte entré par WhatsApp (interrupteur allumé). */
  emailProof?: EmailProofLabels;
}

/** Textes de l'adresse e-mail sur P2 (ticket 040-b ; jeu commun `authCode.*` et `proProfile.emailHint`). */
export interface EmailProofLabels {
  emailLabel: string;
  /** « Elle sert à vous connecter. Vos clients ne la voient pas. » */
  emailHint: string;
  emailErrors: Record<EmailFieldError, string>;
  code: EmailCodeLabels<AddEmailError>;
}

/** Textes de la preuve du numéro sur P2 (ticket 040-a ; jeu commun `authCode.*` et clés `proProfile.*`). */
export interface PhoneProofLabels {
  code: WhatsAppCodeLabels;
  /** « Le code n'arrive pas ? Vérifiez que ce numéro a WhatsApp… », après un premier nouveau code. */
  notReceived: string;
  /** Encadrés du premier temps quand l'envoi est refusé (trop de demandes, envoi impossible…). */
  sendErrors: Record<WhatsAppCodeBoxError, string>;
  /** « Vérifié », à côté du numéro prouvé. */
  verified: string;
  /** « Pour en changer : Réglages, puis « Connexion par WhatsApp ». » */
  proven: string;
  /** « Confirmez votre numéro WhatsApp avec un code. Cela ne se fait qu'une fois. » */
  proveOnce: string;
  /** « L'envoi des codes WhatsApp est suspendu pour le moment. Continuez : … » */
  codesPausedContinue: string;
}

/** Longueur de saisie du numéro (maquette P2, partie 5). */
const PHONE_INPUT_MAX_LENGTH = 20;

const FIELD_IDS = {
  displayName: "pro-profile-name",
  profession: "pro-profile-profession",
  phone: "pro-profile-phone",
  email: "pro-profile-email",
};

/**
 * Vérifications faites avant l'envoi (aucune requête si elles échouent) : le nom et le métier en entier (mêmes
 * règles que le serveur, `@rdv/domain`), le numéro seulement s'il est vide. La forme du numéro n'est vérifiée que
 * par le serveur.
 */
function checkBeforeSending(values: {
  displayName: string;
  profession: string;
  phone: string;
  /** Ticket 040-b : adresse demandée (compte entré par WhatsApp) ; le numéro, déjà prouvé, n'est alors pas vérifié. */
  email?: string;
}): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  const nameError = checkDisplayName(normalizeProfileText(values.displayName));
  if (nameError) errors.displayName = nameError;
  const professionError = checkProfession(normalizeProfileText(values.profession));
  if (professionError) errors.profession = professionError;
  if (values.email !== undefined) {
    if (values.email.trim() === "") errors.email = "emptyEmail";
  } else if (values.phone.trim() === "") errors.phone = "phoneRequired";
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
  isBackFromSlots = false,
  provenPhone,
  isProveOnce = false,
  isEmailRequired = false,
  returnField,
}: {
  labels: ProfileLabels;
  initialState: ProfileFormState;
  /** P2 rouvert par « Retour » de P3 (ticket 010) : dit au serveur d'accepter un profil déjà complet. */
  isBackFromSlots?: boolean;
  /** Ticket 040-a, CA6 : numéro déjà prouvé (« +212 6 12 34 56 78 »), montré en lecture seule, sans champ. */
  provenPhone?: string;
  /** Ticket 040-a, CA5 : compte qui n'a qu'un numéro déclaré, à prouver une fois (encadré `proveOnce`). */
  isProveOnce?: boolean;
  /**
   * Ticket 040-b, CA5 : compte entré par WhatsApp, sans adresse prouvée : le champ de l'adresse remplace celui du
   * numéro (montré en lecture seule, `provenPhone`), et l'adresse est prouvée par un code e-mail au second temps.
   */
  isEmailRequired?: boolean;
  /**
   * Ticket 040-a, CA5 : page demandée au départ, rouverte après la preuve (champ caché ; nom et valeur donnés par la
   * page, le module des adresses de retour lisant la base).
   */
  returnField?: { name: string; value: string };
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(saveProfileAction, toProfileFailed),
    initialState,
  );

  // Champs **non pilotés** (`defaultValue`, comme P1) : sur réseau lent, ce qui est tapé avant le chargement des
  // scripts reste dans les champs quand React prend la main (revue + QA du 15/12/2026). Les copies ci-dessous ne
  // servent qu'à l'aperçu et au compteur ; elles sont lues dans les champs.
  const [displayName, setDisplayName] = useState(state.values.displayName);
  const [profession, setProfession] = useState(state.values.profession);
  const nameRef = useRef<HTMLTextAreaElement>(null);
  const professionRef = useRef<HTMLTextAreaElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const isEmailMode = isEmailRequired && labels.emailProof !== undefined;

  // Chaque réponse du serveur est un nouvel état : on compte les réponses pour remettre les champs à neuf avec les
  // valeurs renvoyées (React vide un formulaire non piloté après son action) et placer le focus (méthode « état
  // dérivé » de React).
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  const [clientErrors, setClientErrors] = useState<ProfileFormErrors | null>(null);
  const [clientErrorCount, setClientErrorCount] = useState(0);
  // Ticket 040-a : retour du second temps au premier sans erreur (« Changer de numéro ») : focus dans le numéro,
  // valeur sélectionnée (maquette, partie 6).
  const [isPhoneSelectRequested, setIsPhoneSelectRequested] = useState(false);
  if (shownState !== state) {
    setIsPhoneSelectRequested(
      (shownState.phoneProof?.step === "code" || shownState.emailProof !== undefined) &&
        !state.phoneProof &&
        !state.emailProof &&
        !state.errors.phone &&
        !state.errors.email &&
        !state.sendError,
    );
    setShownState(state);
    setResponseCount((count) => count + 1);
    setClientErrors(null);
    setDisplayName(state.values.displayName);
    setProfession(state.values.profession);
  }

  // Sans JavaScript (ou avant qu'il ne tourne) : barre à la fin du contenu, jamais par-dessus.
  const isBarSticky = useIsBarSticky();
  const isOnline = useIsOnline();

  const titleRef = useRef<HTMLHeadingElement>(null);
  const errors = clientErrors ?? state.errors;
  const firstErrorField = (["displayName", "profession", "phone", "email"] as const).find(
    (field) => errors[field],
  );

  // À l'arrivée : focus sur le titre (le clavier du téléphone ne cache pas l'écran d'emblée, maquette partie 7),
  // et aperçu remis d'accord avec ce qui a déjà été tapé avant le chargement des scripts.
  // Sur réseau lent, si le professionnel tape déjà dans un champ, le focus y reste (sa frappe n'est pas coupée).
  useEffect(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement))
      titleRef.current?.focus();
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
    else if (state.sendError) sendErrorRef.current?.focus();
    else if (isPhoneSelectRequested) (isEmailMode ? emailRef : phoneRef).current?.select();
  }, [
    responseCount,
    clientErrorCount,
    firstErrorField,
    state.sendError,
    isPhoneSelectRequested,
    isEmailMode,
  ]);

  // Ticket 040-a, CA7 bis : « codes suspendus » reçoit le focus et est lu.
  const pausedRef = useRef<HTMLDivElement>(null);
  const sendErrorRef = useRef<HTMLDivElement>(null);
  const isPaused = state.phoneProof?.step === "paused";
  useEffect(() => {
    if (isPaused) pausedRef.current?.focus();
  }, [isPaused]);

  // Un envoi est parti et sa réponse n'est pas revenue : bloque un double appui très rapide, avant même que
  // `isPending` ne soit vrai (ticket 040-a : « Continuer » appuyé deux fois, un seul code).
  const isSubmittingRef = useRef(false);
  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne ou envoi déjà en cours : rien ne part (le message « hors ligne » est déjà affiché).
    if (isPending || isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    const found = checkBeforeSending({
      displayName: nameRef.current?.value ?? "",
      profession: professionRef.current?.value ?? "",
      phone: provenPhone ?? phoneRef.current?.value ?? "",
      ...(isEmailMode ? { email: emailRef.current?.value ?? "" } : {}),
    });
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setClientErrors(found);
      setClientErrorCount((count) => count + 1);
      return;
    }
    isSubmittingRef.current = true;
    setClientErrors(null);
  };

  const counterFor = (value: string, max: number) =>
    isProfileCounterShown(value.length, max)
      ? fillCounter(labels.counterTemplate, value.length, max)
      : undefined;

  // Champs cachés communs aux deux temps : retour depuis P3 (ticket 010), page demandée (ticket 040-a, CA5).
  const hiddenFields: Record<string, string> = {
    ...(isBackFromSlots ? { [BACK_FROM_SLOTS_PARAM]: BACK_FROM_SLOTS_VALUE } : {}),
    ...(returnField ? { [returnField.name]: returnField.value } : {}),
  };

  const phoneErrorId = errors.phone ? `${FIELD_IDS.phone}-error` : undefined;
  const phoneHintId = `${FIELD_IDS.phone}-hint`;
  const previewName = normalizeProfileText(displayName);
  const previewProfession = normalizeProfileText(profession);
  // Même règle que la page du client et l'aperçu du lien (S-039, BUG-006).
  const initials = initialsOf(previewName);

  return (
    <div className="flex flex-1 flex-col min-[56em]:grid min-[56em]:grid-cols-[minmax(0,32.5rem)_20rem] min-[56em]:items-start min-[56em]:justify-center min-[56em]:gap-14 min-[56em]:px-10 min-[56em]:pt-10 min-[56em]:pb-14">
      <main className="flex min-w-0 flex-1 flex-col">
        {state.emailProof && labels.emailProof ? (
          <div className="flex flex-1 flex-col px-[min(1rem,16px)] pt-4 pb-6 min-[56em]:px-0 min-[56em]:pt-0">
            {/* Second temps « adresse » sur la vue commune du code e-mail (ticket 056, CA6), avec l'action de P2. */}
            <EmailCodeFormView
              state={state.emailProof.code}
              formAction={formAction}
              isPending={isPending}
              labels={labels.emailProof.code}
              idPrefix="pro-profile"
              isTitleFocusedOnMount
              codeTitleClassName="min-[56em]:text-title-lg"
              // Nom et métier ne sont enregistrés qu'au bon code (ticket 040-b, décision du 2026-12-19) : le
              // formulaire les garde jusque-là, avec ou sans JavaScript.
              hiddenFields={{
                ...hiddenFields,
                displayName: state.values.displayName,
                profession: state.values.profession,
              }}
            />
          </div>
        ) : state.phoneProof?.step === "code" && labels.phoneProof ? (
          <div className="flex flex-1 flex-col px-[min(1rem,16px)] pt-4 pb-6 min-[56em]:px-0 min-[56em]:pt-0">
            <WhatsAppCodeFormView
              state={state.phoneProof.code}
              formAction={formAction}
              isPending={isPending}
              checkDelivery={profilePhoneDeliveryAction}
              labels={labels.phoneProof.code}
              idPrefix="pro-profile"
              phoneStepHeading={null}
              hiddenFields={hiddenFields}
              isTitleFocusedOnMount
              codeStepFooter={
                state.phoneProof.hasResent ? (
                  <p className="px-1 pt-2 text-small text-text-muted">{labels.phoneProof.notReceived}</p>
                ) : null
              }
            />
          </div>
        ) : state.phoneProof?.step === "paused" && labels.phoneProof ? (
          <>
            <div className="flex flex-1 flex-col gap-6 px-[min(1rem,16px)] pt-4 pb-6 min-[56em]:px-0 min-[56em]:pt-0">
              <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] min-[56em]:text-title-lg">
                {labels.title}
              </h1>
              <Message variant="info" role="status" ref={pausedRef}>
                {labels.phoneProof.codesPausedContinue}
              </Message>
              <div className="flex flex-col gap-1.5 border-t border-border pt-5">
                <p className="font-semibold">{labels.phoneLabel}</p>
                <p dir="ltr" className="self-start text-start font-semibold tabular-nums">
                  {state.phoneProof.phone}
                </p>
              </div>
            </div>
            <div
              className={[
                "border-t border-border bg-surface px-[min(1rem,16px)] pt-3 pb-4",
                isBarSticky ? "sticky bottom-0" : "",
                "min-[56em]:static! min-[56em]:flex min-[56em]:justify-end min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:px-0",
              ].join(" ")}
            >
              <a
                href={state.phoneProof.nextPath}
                className={`${buttonClassName({ isBlock: true })} min-[56em]:inline-flex min-[56em]:w-auto`}
              >
                {labels.continue}
              </a>
            </div>
          </>
        ) : (
          <form
            action={formAction}
            onSubmit={handleSubmit}
            noValidate
            aria-busy={isPending || undefined}
            className="flex flex-1 flex-col"
          >
            {Object.entries(hiddenFields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <div className="flex flex-1 flex-col gap-6 px-[min(1rem,16px)] pt-4 pb-6 min-[56em]:px-0 min-[56em]:pt-0">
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
              {isProveOnce && labels.phoneProof ? (
                <Message variant="info" role="status">
                  {labels.phoneProof.proveOnce}
                </Message>
              ) : null}
              {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
              {state.isSaveFailed && !clientErrors ? (
                <Message variant="error">{labels.saveFailed}</Message>
              ) : null}
              {state.sendError && !clientErrors && labels.phoneProof ? (
                <Message variant="error" ref={sendErrorRef}>
                  {labels.phoneProof.sendErrors[state.sendError]}
                </Message>
              ) : null}
              <WrappingTextField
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
              <WrappingTextField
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
              {isEmailMode && labels.emailProof ? (
                // Ticket 040-b, CA5 : à la même place que le numéro, l'adresse demandée ; le numéro prouvé dessous.
                <div className="flex flex-col gap-5 border-t border-border pt-5">
                  <TextField
                    key={`email-${responseCount}`}
                    ref={emailRef}
                    id={FIELD_IDS.email}
                    name="email"
                    label={labels.emailProof.emailLabel}
                    // Même icône que l'aide du numéro (ticket 040-y, CA3) : les clients ne voient pas l'adresse.
                    hint={
                      <span className="flex items-start gap-1.5">
                        <EyeOffIcon className="mt-[0.1em] size-[1.15em]" />
                        <span>{labels.emailProof.emailHint}</span>
                      </span>
                    }
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="off"
                    spellCheck={false}
                    textDirection="ltr"
                    maxLength={EMAIL_ADDRESS_MAX_LENGTH + 10}
                    defaultValue={state.values.email ?? ""}
                    readOnly={isPending}
                    error={errors.email ? labels.emailProof.emailErrors[errors.email] : undefined}
                  />
                  {provenPhone && labels.phoneProof ? (
                    <div className="flex flex-col gap-1.5">
                      <p className="font-semibold">{labels.phoneLabel}</p>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <bdi dir="ltr" className="font-semibold tabular-nums">
                          {provenPhone}
                        </bdi>
                        <span className="inline-flex items-center gap-1 text-small font-semibold text-success">
                          <SuccessIcon className="size-[1.15em]" />
                          {labels.phoneProof.verified}
                        </span>
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : provenPhone && labels.phoneProof ? (
                // Ticket 040-a, CA6 : numéro prouvé, du texte (lu en entier, pas un champ grisé) ; changer de numéro
                // passe par les Réglages (040-c).
                <div className="flex flex-col gap-1.5 border-t border-border pt-5">
                  <p className="font-semibold">{labels.phoneLabel}</p>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <bdi dir="ltr" className="font-semibold tabular-nums">
                      {provenPhone}
                    </bdi>
                    <span className="inline-flex items-center gap-1 text-small font-semibold text-success">
                      <SuccessIcon className="size-[1.15em]" />
                      {labels.phoneProof.verified}
                    </span>
                  </p>
                  <p className="text-small text-text-muted">{labels.phoneProof.proven}</p>
                </div>
              ) : (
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
              )}
            </div>
            {/* Sur téléphone : barre du bas, fixée seulement si l'écran a assez de hauteur (30 em). Sur ordinateur :
              à la fin du formulaire, alignée à la fin de la ligne. */}
            <div
              className={[
                "border-t border-border bg-surface px-[min(1rem,16px)] pt-3 pb-4",
                isBarSticky ? "sticky bottom-0" : "",
                "min-[56em]:static! min-[56em]:flex min-[56em]:justify-end min-[56em]:border-0 min-[56em]:bg-transparent min-[56em]:px-0",
              ].join(" ")}
            >
              <Button
                type="submit"
                name="intent"
                value="save"
                isLoading={isPending}
                loadingLabel={labels.saving}
                className="flex w-full min-[56em]:inline-flex min-[56em]:w-auto"
              >
                {labels.continue}
              </Button>
            </div>
          </form>
        )}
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
              dir="auto"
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
