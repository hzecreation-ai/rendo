"use client";

import { LOGIN_CODE_LENGTH, normalizeLoginCode } from "@rdv/domain";
import {
  type ClipboardEvent,
  type FormEvent,
  type FormEventHandler,
  type ReactNode,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsOnline } from "../components/browser-state";
import { type FormStateAction, sentText, useSendFailureSafeAction } from "../components/send-failure";
import { Button } from "../components/ui/button";
import { Message } from "../components/ui/message";
import { TextField } from "../components/ui/text-field";

/** Erreurs que le formulaire produit lui-même quand un envoi n'aboutit pas (`toEmailCodeFailed`), sur tous les écrans. */
type SendFailureError = "sendFailed" | "generic";

/**
 * État commun des formulaires « adresse puis code e-mail » (ticket 055) : C6 (`LoginFormState`, connexion du client)
 * et l'ajout de l'adresse de C7 (`AddEmailFormState`) ont la même forme ; seules les erreurs possibles diffèrent.
 */
export interface EmailCodeFormState<Error extends string> {
  step: "email" | "code";
  /** Adresse saisie (gardée pour être corrigée, ou rappelée au second temps). */
  email: string;
  /** Code saisi, gardé à l'écran après un code faux pour être corrigé. */
  code: string;
  /** Codes faux déjà saisis pour le code en cours (affichage ; la vraie limite est tenue par le serveur). */
  failedAttempts: number;
  /** Le code en cours ne peut plus servir (expiré ou trop d'essais) : il faut en demander un nouveau. */
  isCodeBlocked: boolean;
  error?: Error | SendFailureError;
  /** « Nous vous avons envoyé un nouveau code. » */
  notice?: "resent";
}

/** Même état de départ que `INITIAL_LOGIN_STATE` (C6) et `INITIAL_ADD_EMAIL_STATE` (C7). */
const INITIAL_EMAIL_CODE_STATE: EmailCodeFormState<never> = {
  step: "email",
  email: "",
  code: "",
  failedAttempts: 0,
  isCodeBlocked: false,
};

type EmailCodeIntent = "send" | "resend" | "verify" | "change-email";

/**
 * Textes du formulaire, déjà traduits par la page (jeu commun `authCode.*`, plus les textes propres à l'écran).
 * Aucun fichier de traduction n'est envoyé au navigateur.
 */
export interface EmailCodeLabels<Error extends string> {
  emailLabel: string;
  /** Aide sous le champ de l'adresse (C6 seulement). */
  emailHint?: string;
  send: string;
  sending: string;
  codeTitle: string;
  /** Phrase « Nous avons envoyé un code à 6 chiffres à {email}. » coupée autour de l'adresse. */
  sentToBefore: string;
  sentToAfter: string;
  codeHint: string;
  codeLabel: string;
  submit: string;
  /** Bouton principal pendant la vérification du code (`authCode.signingIn` sur C6, `authCode.checking` sur C7). */
  signingIn: string;
  resend: string;
  resent: string;
  changeEmail: string;
  offline: string;
  /** Un texte par erreur de l'écran, y compris celles d'un envoi qui n'aboutit pas. */
  errors: Record<Error | SendFailureError, string>;
}

/**
 * Erreurs affichées en encadré, pour tous les écrans (les autres s'affichent sous le champ). `deletionInProgress`
 * n'arrive que sur C6 (ticket 036).
 */
const BOX_ERRORS: readonly string[] = [
  "expiredCode",
  "tooManyAttempts",
  "tooManyRequests",
  "sendFailed",
  "generic",
  "deletionInProgress",
];

/**
 * Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : même temps, saisie gardée ; « le code n'a pas pu être
 * envoyé » pour une demande de code, l'erreur générale pour la vérification du code.
 */
function toEmailCodeFailed<Error extends string>(
  previous: EmailCodeFormState<Error>,
  formData: FormData,
): EmailCodeFormState<Error> {
  const intent = sentText(formData, "intent");
  if (previous.step === "email") {
    return { ...previous, email: sentText(formData, "email"), error: "sendFailed", notice: undefined };
  }
  return {
    ...previous,
    code: intent === "verify" ? sentText(formData, "code") : previous.code,
    error: intent === "resend" ? "sendFailed" : "generic",
    notice: undefined,
  };
}

const LINK_BUTTON_CLASSES =
  "inline-flex min-h-12 items-center px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] cursor-pointer [overflow-wrap:anywhere] aria-disabled:cursor-progress";

/** Titre du second temps quand il est le titre de la page (C6). */
const PAGE_TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] " +
  "focus-visible:outline-offset-4";

/** Titre du second temps sous le titre de la page, qui est dans la barre du haut (C7). */
const SECTION_TITLE_CLASSES =
  "text-subtitle leading-tight font-semibold [overflow-wrap:anywhere] focus-visible:outline-offset-4";

/**
 * Formulaire « adresse puis code e-mail », commun à C6 (connexion du client par e-mail, ticket 027-d ; maquette
 * `c6-compte-client.md`, états 1c, 1d, 4j, 4k) et au sous-écran « Ajouter votre adresse e-mail » de C7 (ticket 027-e ;
 * maquette `c7-mes-rendez-vous.md`, planches 3a, 3b et 3d), mis en commun au ticket 055. Premier temps, l'adresse ;
 * second temps, le code reçu à cette adresse. Tout passe par l'action serveur reçue ; ce composant ne fait que
 * l'affichage, le focus, l'état « hors ligne » et l'état « envoi en cours » (un second appui n'envoie rien).
 *
 * Ce qui diffère d'un écran à l'autre passe par les props : textes, action (l'adresse d'arrivée est décidée par le
 * serveur), champs cachés (retour accepté de C6), titre et phrase du premier temps (`emailStepHeading`), ce qui suit
 * son bouton (`emailStepFooter`), icône du bouton d'envoi, longueur maximale de l'adresse, niveau du titre du second
 * temps (`h1` sur C6 ; `h2` sur C7, dont le `h1` est dans la barre du haut).
 */
export function EmailCodeForm<Error extends string>({
  action,
  labels,
  emailStepHeading,
  idPrefix,
  hiddenFields = {},
  emailStepFooter = null,
  sendIcon = null,
  emailMaxLength,
  codeTitleLevel = 1,
  isHidden = false,
}: {
  action: FormStateAction<EmailCodeFormState<Error>>;
  labels: EmailCodeLabels<Error>;
  emailStepHeading: ReactNode;
  /** Préfixe des `id` : `{idPrefix}-email`, `{idPrefix}-email-code`, `{idPrefix}-email-sent-to`… */
  idPrefix: string;
  hiddenFields?: Record<string, string>;
  emailStepFooter?: ReactNode;
  /** Icône devant « Recevoir un code par e-mail » (C7). */
  sendIcon?: ReactNode;
  /** Longueur maximale du champ de l'adresse (aucune sur C6). */
  emailMaxLength?: number;
  /** 1 : le titre du second temps est celui de la page ; 2 : la page a déjà son `h1`. */
  codeTitleLevel?: 1 | 2;
  /** Formulaire caché par l'écran (l'autre moyen de C6 est montré) : pas d'annonce « hors ligne » en double. */
  isHidden?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toEmailCodeFailed<Error>),
    INITIAL_EMAIL_CODE_STATE,
  );
  const [pendingIntent, setPendingIntent] = useState<EmailCodeIntent>("send");

  // Chaque réponse du serveur est un nouvel état : on compte les réponses pour remettre les champs à neuf et placer
  // le focus (méthode « état dérivé » de React). `isArrivingOnCode` : on vient de passer au second temps.
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  const [isArrivingOnCode, setIsArrivingOnCode] = useState(false);
  if (shownState !== state) {
    setIsArrivingOnCode(shownState.step === "email" && state.step === "code");
    setShownState(state);
    setResponseCount((count) => count + 1);
  }

  const isOnline = useIsOnline();

  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  // Un envoi est parti et sa réponse n'est pas revenue : bloque un double appui très rapide, avant même que
  // `isPending` ne soit vrai (un seul code part).
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  // Après chaque réponse : au second temps, son titre quand on y arrive (maquette C6, critère 4), sinon le champ du
  // code (ou « Recevoir un nouveau code » si le code ne sert plus) ; au premier temps, le champ de l'adresse en cas
  // d'erreur. Rien à l'arrivée sur la page.
  useEffect(() => {
    if (responseCount === 0) return;
    if (state.step === "code") {
      if (isArrivingOnCode) titleRef.current?.focus();
      else (state.isCodeBlocked ? primaryRef : codeRef).current?.focus();
    } else if (state.error) {
      emailRef.current?.focus();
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
    setPendingIntent(intent as EmailCodeIntent);
  };

  // Code collé : « 482 915 », « 482-915 » ou en chiffres arabes deviennent 482915.
  const handleCodePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const input = event.currentTarget;
    input.value = normalizeLoginCode(event.clipboardData.getData("text")).slice(0, LOGIN_CODE_LENGTH);
  };
  const handleCodeInput = (event: FormEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const normalized = normalizeLoginCode(input.value).slice(0, LOGIN_CODE_LENGTH);
    if (normalized !== input.value) input.value = normalized;
  };

  const boxError = state.error && BOX_ERRORS.includes(state.error) ? state.error : undefined;
  const fieldError = state.error && !boxError ? labels.errors[state.error] : undefined;
  const isSending = isPending && (pendingIntent === "send" || pendingIntent === "resend");
  const isVerifying = isPending && pendingIntent === "verify";
  const ids = {
    email: `${idPrefix}-email`,
    code: `${idPrefix}-email-code`,
    title: `${idPrefix}-email-code-title`,
    sentTo: `${idPrefix}-email-sent-to`,
  };
  const CodeTitle = codeTitleLevel === 1 ? "h1" : "h2";

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {state.step === "email" ? (
        <>
          {emailStepHeading}
          {isOnline || isHidden ? null : <Message variant="offline">{labels.offline}</Message>}
          {boxError ? <Message variant="error">{labels.errors[boxError]}</Message> : null}
          <TextField
            key={`email-${responseCount}`}
            ref={emailRef}
            id={ids.email}
            name="email"
            label={labels.emailLabel}
            hint={labels.emailHint}
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            textDirection="ltr"
            maxLength={emailMaxLength}
            defaultValue={state.email}
            error={fieldError}
          />
          <Button
            ref={primaryRef}
            type="submit"
            name="intent"
            value="send"
            isBlock
            isLoading={isSending}
            loadingLabel={labels.sending}
          >
            {sendIcon}
            {labels.send}
          </Button>
          {emailStepFooter}
        </>
      ) : (
        <>
          <CodeTitle
            ref={titleRef}
            id={ids.title}
            tabIndex={-1}
            className={codeTitleLevel === 1 ? PAGE_TITLE_CLASSES : SECTION_TITLE_CLASSES}
          >
            {labels.codeTitle}
          </CodeTitle>
          <p id={ids.sentTo} className="text-text-muted">
            {labels.sentToBefore}
            {/* Adresse de gauche à droite ; très longue, elle passe à la ligne n'importe où, jamais « … » (C6, 4k). */}
            <bdi dir="ltr" data-sent-to="" className="[overflow-wrap:anywhere]">
              {state.email}
            </bdi>
            {labels.sentToAfter}
          </p>
          <input type="hidden" name="email" value={state.email} />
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
              <TextField
                key={`code-${responseCount}`}
                ref={codeRef}
                id={ids.code}
                name="code"
                label={labels.codeLabel}
                hint={labels.codeHint}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="go"
                textDirection="ltr"
                maxLength={LOGIN_CODE_LENGTH}
                defaultValue={state.code}
                error={fieldError}
                onPaste={handleCodePaste}
                onInput={handleCodeInput}
                // Mêmes bornes que l'écran du code WhatsApp : les 6 chiffres tiennent à 320 px avec la police à 200 %.
                inputClassName="max-w-[11em] text-[min(1.5em,8.5vw)] tracking-[min(0.3em,1.5vw)] tabular-nums"
              />
              <Button
                ref={primaryRef}
                type="submit"
                name="intent"
                value="verify"
                isBlock
                isLoading={isVerifying}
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
              value="change-email"
              aria-disabled={isPending || undefined}
              className={LINK_BUTTON_CLASSES}
            >
              {labels.changeEmail}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
