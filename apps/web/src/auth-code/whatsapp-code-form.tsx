"use client";

import {
  type AuthCodeDelivery,
  CLIENT_PHONE_INPUT_MAX_LENGTH,
  LOGIN_CODE_LENGTH,
  groupMoroccanMobileInput,
} from "@rdv/domain";
import {
  type FormEvent,
  type FormEventHandler,
  type ReactNode,
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "../components/ui/button";
import { Message } from "../components/ui/message";
import { FieldFrame, TextField, describedByFor } from "../components/ui/text-field";
import { CodeField } from "./code-field";
import { startDeliveryPolling } from "./delivery-polling";
import {
  WHATSAPP_CODE_BOX_ERRORS,
  type WhatsAppCodeBoxError,
  type WhatsAppCodeError,
  type WhatsAppCodeFormState,
  type WhatsAppCodeIntent,
  type WhatsAppCodeScreenError,
  initialWhatsAppCodeState,
} from "./whatsapp-code-state";

/**
 * Textes de l'écran du code, déjà traduits par la page (espace `authCode.*`, sauf l'aide du numéro propre à
 * l'écran). Aucun fichier de traduction n'est envoyé au navigateur.
 */
export interface WhatsAppCodeLabels {
  phoneLabel: string;
  phoneHint: string;
  send: string;
  sending: string;
  codeTitle: string;
  /** Phrase « Nous avons envoyé un code … au {phone}. » coupée autour du numéro. */
  sentToBefore: string;
  sentToAfter: string;
  codeHint: string;
  codeLabel: string;
  submit: string;
  signingIn: string;
  resend: string;
  resent: string;
  changePhone: string;
  offline: string;
  /** Les erreurs propres à un écran (`WhatsAppCodeScreenError`) sont facultatives : à défaut, `invalidPhone`. */
  errors: Record<Exclude<WhatsAppCodeError, WhatsAppCodeScreenError>, string> &
    Partial<Record<WhatsAppCodeScreenError, string>>;
}

export type WhatsAppCodeAction = (
  previous: WhatsAppCodeFormState,
  formData: FormData,
) => Promise<WhatsAppCodeFormState>;

/**
 * Action serveur qui rend l'état d'un envoi (ticket 027-f, CA3) à partir de son identifiant opaque : un état,
 * jamais le numéro. Propre à chaque écran (elle relit son interrupteur).
 */
export type WhatsAppCodeDeliveryAction = (deliveryId: string) => Promise<AuthCodeDelivery>;

/** Encadré à montrer après un échec signalé par Meta après coup (maquette C6 : 4g ou 4h). */
function deliveryErrorOf(delivery: AuthCodeDelivery): WhatsAppCodeBoxError | undefined {
  if (delivery === "NO_WHATSAPP") return "noWhatsApp";
  if (delivery === "FAILED") return "sendFailed";
  return undefined;
}

/**
 * Ticket 027-f, CA3 : au second temps, demande l'état de l'envoi toutes les 3 s pendant 30 s au plus, et s'arrête dès
 * une réponse définitive (remis, lu, échec, inconnu). Réseau coupé ou erreur : arrêt sans message (le lien vers
 * l'e-mail et « Recevoir un nouveau code » restent les sorties). Rend l'encadré à montrer pour cet envoi.
 */
function useDeliveryError(
  deliveryId: string | undefined,
  checkDelivery: WhatsAppCodeDeliveryAction | undefined,
): WhatsAppCodeBoxError | undefined {
  const [found, setFound] = useState<{ deliveryId: string; error: WhatsAppCodeBoxError } | null>(null);
  useEffect(() => {
    if (!deliveryId || !checkDelivery) return;
    return startDeliveryPolling({
      check: () => checkDelivery(deliveryId),
      onFinal: (delivery) => {
        const error = deliveryErrorOf(delivery);
        if (error) setFound({ deliveryId, error });
      },
      isOnline: () => navigator.onLine,
      now: () => Date.now(),
      schedule: (run, delayMs) => window.setTimeout(run, delayMs),
      cancel: (handle) => window.clearTimeout(handle as number),
    });
  }, [deliveryId, checkDelivery]);
  return found && found.deliveryId === deliveryId ? found.error : undefined;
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

const LINK_BUTTON_CLASSES =
  "inline-flex min-h-12 items-center px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] cursor-pointer [overflow-wrap:anywhere] aria-disabled:cursor-progress";

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "focus-visible:outline-offset-4";

const SUBTITLE_CLASSES =
  "font-heading text-subtitle leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "focus-visible:outline-offset-4";

/**
 * Écran du code reçu sur WhatsApp (ticket 027-a ; maquette `c6-compte-client.md`, états 1a, 1b, 4a à 4i), commun à
 * C6 et aux écrans qui le reprendront (027-d, fiche 040) : premier temps, le numéro ; second temps, le code. Tout
 * passe par l'action serveur reçue (`action`) ; ce composant ne fait que l'affichage, le focus, l'état « hors
 * ligne » et l'état « envoi en cours » (un second appui n'envoie rien).
 *
 * `phoneStepHeading` : titre et phrase du premier temps, propres à l'écran (le second temps a le titre commun).
 * Ticket 027-d : `phoneStepFooter` (sous le bouton du premier temps) et `codeStepFooter` (après les liens du second
 * temps) reçoivent ce qui est propre à l'écran, par exemple le passage à l'e-mail de C6 ; `codeTitleLevel` vaut 2
 * quand l'écran a déjà son titre (`h1` de la barre d'un sous-écran de C7).
 * `checkDelivery` : action qui rend l'état de l'envoi (ticket 027-f) ; sans elle, l'écran ne le demande pas.
 */
export function WhatsAppCodeForm({
  action,
  initialPhone,
  ...viewProps
}: {
  action: WhatsAppCodeAction;
  initialPhone: string;
} & Omit<WhatsAppCodeFormViewProps, "state" | "formAction" | "isPending" | "isTitleFocusedOnMount">) {
  const [state, formAction, isPending] = useActionState(action, initialWhatsAppCodeState(initialPhone));
  return <WhatsAppCodeFormView state={state} formAction={formAction} isPending={isPending} {...viewProps} />;
}

export interface WhatsAppCodeFormViewProps {
  /** État rendu par l'action serveur de l'écran. */
  state: WhatsAppCodeFormState;
  formAction: (formData: FormData) => void;
  isPending: boolean;
  /** Action qui rend l'état de l'envoi (ticket 027-f) ; sans elle, l'écran ne le demande pas. */
  checkDelivery?: WhatsAppCodeDeliveryAction;
  labels: WhatsAppCodeLabels;
  phoneStepHeading: ReactNode;
  idPrefix: string;
  hiddenFields?: Record<string, string>;
  phoneStepFooter?: ReactNode;
  /**
   * Ticket 013 : bloc placé au premier temps entre le titre et le champ, **hors** du formulaire du code (le bouton
   * « Continuer avec Google » de P1 et son séparateur « ou », qui ont leur propre formulaire). Avec lui, le bouton
   * d'envoi passe à contour : Google reste le seul bouton mis en avant (maquette `p1-connexion-whatsapp.md`).
   */
  phoneStepLead?: ReactNode;
  /**
   * Ticket 027-g : bloc placé au premier temps **après** le formulaire du code, hors de lui (« ou » et « Continuer avec
   * Google » de C6, qui a son propre formulaire). Absent au second temps : une seule action, entrer le code.
   */
  phoneStepTrail?: ReactNode;
  codeStepFooter?: ReactNode;
  codeTitleLevel?: 1 | 2;
  /** Formulaire caché par l'écran (l'autre moyen de C6 est montré) : pas d'annonce « hors ligne » en double. */
  isHidden?: boolean;
  /**
   * Le formulaire apparaît déjà au second temps, en réponse à l'écran qui l'affiche (P2, ticket 040-a) : le titre
   * reçoit le focus à son arrivée, comme au passage du premier temps au second.
   */
  isTitleFocusedOnMount?: boolean;
  /**
   * Indicatif affiché devant le champ du numéro, hors du champ, fixe et caché au lecteur d'écran (« +212 » de P2,
   * repris par « Changer de numéro » de P9, ticket 040-c, et par P1). Avec lui, un mobile marocain complet se regroupe
   * par paires à la sortie du champ (ticket 040-y). Sans lui, le champ simple (C6, C7), jamais modifié : le numéro
   * peut être étranger.
   */
  phonePrefix?: string;
}

/**
 * Affichage de l'écran du code, sans son action (ticket 040-a) : `WhatsAppCodeForm` le branche sur sa propre action ;
 * P2 l'affiche au second temps, avec l'action de tout l'écran (le premier temps de P2 est le sien : nom, métier,
 * numéro).
 */
export function WhatsAppCodeFormView({
  state,
  formAction,
  isPending,
  labels,
  phoneStepHeading,
  idPrefix,
  hiddenFields = {},
  phoneStepFooter = null,
  phoneStepLead = null,
  phoneStepTrail = null,
  codeStepFooter = null,
  codeTitleLevel = 1,
  isHidden = false,
  isTitleFocusedOnMount = false,
  checkDelivery,
  phonePrefix,
}: WhatsAppCodeFormViewProps) {
  const [pendingIntent, setPendingIntent] = useState<WhatsAppCodeIntent>("send");

  // Chaque réponse du serveur est un nouvel état : on compte les réponses pour remettre les champs à neuf et placer
  // le focus (méthode « état dérivé » de React). `isArrivingOnCode` : on vient de passer au second temps.
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  const [isArrivingOnCode, setIsArrivingOnCode] = useState(false);
  if (shownState !== state) {
    setIsArrivingOnCode(shownState.step === "phone" && state.step === "code");
    setShownState(state);
    setResponseCount((count) => count + 1);
  }

  const isOnline = useSyncExternalStore(
    subscribeToNetwork,
    () => navigator.onLine,
    () => true,
  );

  const phoneRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  // Un envoi est parti et sa réponse n'est pas revenue : bloque un double appui très rapide, avant même que
  // `isPending` ne soit vrai (un seul code part).
  const isSubmittingRef = useRef(false);

  // Après chaque réponse : au second temps, le titre quand on y arrive (maquette C6, critère 4), sinon le champ du
  // code (ou « Recevoir un nouveau code » si le code ne sert plus) ; au premier temps, le champ du numéro en cas
  // d'erreur. Rien à l'arrivée sur la page.
  // Fin d'un envoi (réponse, ou erreur réseau) : un nouvel appui est de nouveau permis.
  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  useEffect(() => {
    // À l'arrivée seulement : la valeur ne change pas pendant la vie du formulaire.
    if (isTitleFocusedOnMount) titleRef.current?.focus();
  }, [isTitleFocusedOnMount]);

  useEffect(() => {
    if (responseCount === 0) return;
    if (state.step === "code") {
      if (isArrivingOnCode) titleRef.current?.focus();
      else (state.isCodeBlocked ? primaryRef : codeRef).current?.focus();
    } else if (state.error) {
      phoneRef.current?.focus();
    }
  }, [responseCount, state, isArrivingOnCode]);

  const handleSubmit: FormEventHandler<HTMLFormElement> = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne ou envoi déjà en cours : rien ne part (le message « hors ligne » est déjà affiché).
    if (isPending || isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    isSubmittingRef.current = true;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const intent = submitter instanceof HTMLButtonElement ? submitter.value : "send";
    setPendingIntent(intent as WhatsAppCodeIntent);
  };

  const deliveryError = useDeliveryError(state.step === "code" ? state.deliveryId : undefined, checkDelivery);
  const stateBoxError =
    state.error && WHATSAPP_CODE_BOX_ERRORS.includes(state.error as WhatsAppCodeBoxError)
      ? state.error
      : undefined;
  // Un seul encadré : la dernière réponse du serveur l'emporte sur l'état demandé après coup.
  const boxError = stateBoxError ?? deliveryError;
  const fieldError =
    state.error && !stateBoxError ? (labels.errors[state.error] ?? labels.errors.invalidPhone) : undefined;
  const isSending = isPending && (pendingIntent === "send" || pendingIntent === "resend");
  const isSigningIn = isPending && pendingIntent === "verify";
  const ids = {
    phone: `${idPrefix}-phone`,
    code: `${idPrefix}-code`,
    title: `${idPrefix}-code-title`,
    sentTo: `${idPrefix}-sent-to`,
  };

  const hiddenInputs = Object.entries(hiddenFields).map(([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));
  const offlineMessage = isOnline || isHidden ? null : <Message variant="offline">{labels.offline}</Message>;
  // Ticket 013 : avec un bloc avant le champ, le titre et ce bloc sont hors du formulaire du code.
  const hasLead = state.step === "phone" && phoneStepLead !== null;
  // Ticket 027-g : avec un bloc après le formulaire, ce bloc est hors du formulaire du code ; même enveloppe aux deux
  // temps (le formulaire n'est pas recréé au passage au code), le bloc au premier seulement.
  const hasTrail = phoneStepTrail !== null;

  const form = (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {hiddenInputs}
      {state.step === "phone" ? (
        <>
          {hasLead ? null : phoneStepHeading}
          {hasLead ? null : offlineMessage}
          {boxError ? <Message variant="error">{labels.errors[boxError]}</Message> : null}
          {phonePrefix ? (
            <FieldFrame id={ids.phone} label={labels.phoneLabel} hint={labels.phoneHint} error={fieldError}>
              {/* Comme P2 : toujours de gauche à droite, même en arabe ; le contour de focus entoure tout le bloc. */}
              <div
                dir="ltr"
                className={[
                  "flex min-h-13 items-stretch rounded-control bg-surface",
                  "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
                  fieldError ? "border-2 border-danger" : "border-[1.5px] border-border-input",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className="flex shrink-0 items-center border-e border-border ps-3.5 pe-2.5 font-semibold text-text-muted tabular-nums"
                >
                  {phonePrefix}
                </span>
                <input
                  key={`phone-${responseCount}`}
                  ref={phoneRef}
                  id={ids.phone}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  enterKeyHint="send"
                  dir="ltr"
                  maxLength={CLIENT_PHONE_INPUT_MAX_LENGTH}
                  defaultValue={state.phone}
                  onBlur={(event) => {
                    // Ticket 040-y, comme P2 : écrit directement dans le champ (non piloté).
                    const input = event.currentTarget;
                    const grouped = groupMoroccanMobileInput(input.value);
                    if (grouped !== input.value) input.value = grouped;
                  }}
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={describedByFor({
                    id: ids.phone,
                    hint: labels.phoneHint,
                    error: fieldError,
                  })}
                  className="min-w-0 flex-1 rounded-e-control bg-transparent px-3.5 py-2 text-start text-text tabular-nums focus-visible:outline-none"
                />
              </div>
            </FieldFrame>
          ) : (
            <TextField
              key={`phone-${responseCount}`}
              ref={phoneRef}
              id={ids.phone}
              name="phone"
              label={labels.phoneLabel}
              hint={labels.phoneHint}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              enterKeyHint="send"
              textDirection="ltr"
              maxLength={CLIENT_PHONE_INPUT_MAX_LENGTH}
              defaultValue={state.phone}
              error={fieldError}
              inputClassName="tabular-nums"
            />
          )}
          <Button
            ref={primaryRef}
            type="submit"
            name="intent"
            value="send"
            variant={hasLead ? "secondary" : "primary"}
            isBlock
            isLoading={isSending}
            loadingLabel={labels.sending}
          >
            {labels.send}
          </Button>
          {phoneStepFooter}
        </>
      ) : (
        <>
          {codeTitleLevel === 1 ? (
            <h1 ref={titleRef} id={ids.title} tabIndex={-1} className={TITLE_CLASSES}>
              {labels.codeTitle}
            </h1>
          ) : (
            <h2 ref={titleRef} id={ids.title} tabIndex={-1} className={SUBTITLE_CLASSES}>
              {labels.codeTitle}
            </h2>
          )}
          <p id={ids.sentTo} className="text-text-muted">
            {labels.sentToBefore}
            {/* Numéro et ponctuation finale d'un seul tenant : le point ne part jamais seul à la ligne (QA 027-a). */}
            <span className="inline-block max-w-full">
              <bdi dir="ltr" className="tabular-nums">
                {state.sentTo}
              </bdi>
              {labels.sentToAfter}
            </span>
          </p>
          <input type="hidden" name="phone" value={state.phone} />
          {isOnline || isHidden ? null : <Message variant="offline">{labels.offline}</Message>}
          {state.notice === "resent" ? <Message variant="success">{labels.resent}</Message> : null}
          {boxError ? <Message variant="error">{labels.errors[boxError]}</Message> : null}
          {state.isCodeBlocked ? (
            <Button
              ref={primaryRef}
              type="submit"
              name="intent"
              value="resend"
              isBlock
              isLoading={isSending}
              loadingLabel={labels.sending}
            >
              {labels.resend}
            </Button>
          ) : (
            <>
              <CodeField
                key={`code-${responseCount}`}
                ref={codeRef}
                id={ids.code}
                name="code"
                label={labels.codeLabel}
                hint={labels.codeHint}
                enterKeyHint="go"
                maxLength={LOGIN_CODE_LENGTH}
                defaultValue={state.code}
                error={fieldError}
              />
              <Button
                ref={primaryRef}
                type="submit"
                name="intent"
                value="verify"
                isBlock
                isLoading={isSigningIn}
                loadingLabel={labels.signingIn}
              >
                {labels.submit}
              </Button>
            </>
          )}
          <div className="flex flex-col items-start">
            {state.isCodeBlocked ? null : (
              <button
                type="submit"
                name="intent"
                value="resend"
                aria-disabled={isPending || undefined}
                className={LINK_BUTTON_CLASSES}
              >
                {labels.resend}
              </button>
            )}
            <button
              type="submit"
              name="intent"
              value="change-phone"
              aria-disabled={isPending || undefined}
              className={LINK_BUTTON_CLASSES}
            >
              {labels.changePhone}
            </button>
            {codeStepFooter}
          </div>
        </>
      )}
    </form>
  );

  if (!hasLead && !hasTrail) return form;
  return (
    <div className="flex flex-col gap-5">
      {hasLead ? (
        <>
          {phoneStepHeading}
          {offlineMessage}
          {phoneStepLead}
        </>
      ) : null}
      {form}
      {state.step === "phone" ? phoneStepTrail : null}
    </div>
  );
}
