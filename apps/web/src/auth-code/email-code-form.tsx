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
  useSyncExternalStore,
} from "react";
import {
  INITIAL_LOGIN_STATE,
  type LoginBoxError,
  type LoginError,
  type LoginFormState,
  type LoginIntent,
} from "../auth/login-flow";
import { sentText, useSendFailureSafeAction } from "../components/send-failure";
import { Button } from "../components/ui/button";
import { Message } from "../components/ui/message";
import { TextField } from "../components/ui/text-field";

/**
 * Textes de l'écran du code par e-mail, déjà traduits par la page (espace `authCode.*`, sauf l'aide de l'adresse,
 * propre à l'écran). Aucun fichier de traduction n'est envoyé au navigateur.
 */
export interface EmailCodeLabels {
  emailLabel: string;
  emailHint: string;
  send: string;
  sending: string;
  codeTitle: string;
  /** Phrase « Nous avons envoyé un code à 6 chiffres à {email}. » coupée autour de l'adresse. */
  sentToBefore: string;
  sentToAfter: string;
  codeHint: string;
  codeLabel: string;
  submit: string;
  signingIn: string;
  resend: string;
  resent: string;
  changeEmail: string;
  offline: string;
  errors: Record<LoginError, string>;
}

export type EmailCodeAction = (previous: LoginFormState, formData: FormData) => Promise<LoginFormState>;

const BOX_ERRORS: readonly LoginBoxError[] = [
  "expiredCode",
  "tooManyAttempts",
  "tooManyRequests",
  "sendFailed",
  "generic",
  "deletionInProgress",
];

/**
 * Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : même étape, saisie gardée ; « le code n'a pas pu être
 * envoyé » pour une demande de code, l'erreur générale pour la vérification du code.
 */
function toEmailCodeFailed(previous: LoginFormState, formData: FormData): LoginFormState {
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

/**
 * Écran du code reçu **par e-mail** de C6 (ticket 027-d ; maquette `c6-compte-client.md`, états 1c, 1d, 4j, 4k), sur
 * le modèle de l'écran du code WhatsApp (`whatsapp-code-form.tsx`) : premier temps, l'adresse ; second temps, le
 * code. Tout passe par l'action serveur reçue ; ce composant ne fait que l'affichage, le focus, l'état « hors
 * ligne » et l'état « envoi en cours » (un second appui n'envoie rien). Réutilisable par 027-e (ajout de l'adresse).
 *
 * `emailStepHeading` : titre et phrase du premier temps, propres à l'écran ; `emailStepFooter` : sous le bouton du
 * premier temps (retour à WhatsApp sur C6).
 */
export function EmailCodeForm({
  action,
  labels,
  emailStepHeading,
  idPrefix,
  hiddenFields = {},
  emailStepFooter = null,
  isHidden = false,
}: {
  action: EmailCodeAction;
  labels: EmailCodeLabels;
  emailStepHeading: ReactNode;
  idPrefix: string;
  hiddenFields?: Record<string, string>;
  emailStepFooter?: ReactNode;
  /** Formulaire caché par l'écran (l'autre moyen de C6 est montré) : pas d'annonce « hors ligne » en double. */
  isHidden?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toEmailCodeFailed),
    INITIAL_LOGIN_STATE,
  );
  const [pendingIntent, setPendingIntent] = useState<LoginIntent>("send");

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

  const isOnline = useSyncExternalStore(
    subscribeToNetwork,
    () => navigator.onLine,
    () => true,
  );

  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  // Un envoi est parti et sa réponse n'est pas revenue : bloque un double appui très rapide (un seul code part).
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  // Après chaque réponse : au second temps, le titre quand on y arrive (maquette C6, critère 4), sinon le champ du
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
    if (isPending || isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    isSubmittingRef.current = true;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const intent = submitter instanceof HTMLButtonElement ? submitter.value : "send";
    setPendingIntent(intent as LoginIntent);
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

  const boxError = state.error && BOX_ERRORS.includes(state.error as LoginBoxError) ? state.error : undefined;
  const fieldError = state.error && !boxError ? labels.errors[state.error] : undefined;
  const isSending = isPending && (pendingIntent === "send" || pendingIntent === "resend");
  const isSigningIn = isPending && pendingIntent === "verify";
  const ids = {
    email: `${idPrefix}-email`,
    code: `${idPrefix}-email-code`,
    title: `${idPrefix}-email-code-title`,
    sentTo: `${idPrefix}-email-sent-to`,
  };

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
            {labels.send}
          </Button>
          {emailStepFooter}
        </>
      ) : (
        <>
          <h1 ref={titleRef} id={ids.title} tabIndex={-1} className={TITLE_CLASSES}>
            {labels.codeTitle}
          </h1>
          <p id={ids.sentTo} className="text-text-muted">
            {labels.sentToBefore}
            {/* Adresse très longue : passe à la ligne n'importe où, jamais « … » (maquette C6, 4k). */}
            <bdi dir="ltr" className="[overflow-wrap:anywhere]">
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
