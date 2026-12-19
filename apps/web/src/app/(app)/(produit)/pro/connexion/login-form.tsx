"use client";

import { LOGIN_CODE_LENGTH, normalizeLoginCode } from "@rdv/domain";
import {
  type ClipboardEvent,
  type FormEvent,
  type FormEventHandler,
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { sentText, useSendFailureSafeAction } from "../../../../../components/send-failure";
import { Button } from "../../../../../components/ui/button";
import { MailIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { TextField } from "../../../../../components/ui/text-field";
import {
  INITIAL_LOGIN_STATE,
  type LoginBoxError,
  type LoginError,
  type LoginFormState,
  type LoginIntent,
} from "../../../../../auth/login-flow";
import { loginAction } from "./actions";

/**
 * Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : même étape, saisie gardée ; « le code n'a pas pu être
 * envoyé » pour une demande de code, l'erreur générale pour la vérification du code.
 */
function toLoginFailed(previous: LoginFormState, formData: FormData): LoginFormState {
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

/** Textes de l'écran, déjà traduits par la page (aucun fichier de traduction envoyé au navigateur). */
export interface LoginLabels {
  title: string;
  intro: string;
  emailLabel: string;
  sendCode: string;
  sending: string;
  codeTitle: string;
  /** Phrase « Nous avons envoyé un code à … » coupée autour de l'adresse. */
  sentToBefore: string;
  sentToAfter: string;
  codeHint: string;
  codeLabel: string;
  validate: string;
  signingIn: string;
  resend: string;
  resent: string;
  changeEmail: string;
  offline: string;
  errors: Record<LoginError, string>;
}

const BOX_ERRORS: readonly LoginBoxError[] = [
  "expiredCode",
  "tooManyAttempts",
  "tooManyRequests",
  "sendFailed",
  "generic",
  "deletionInProgress",
];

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

/**
 * Formulaire de l'écran P1 (ticket 008 ; maquette `p1-connexion.md`) : étape 1, l'adresse e-mail ;
 * étape 2, le code. Tout passe par l'action serveur `loginAction` ; ce composant ne fait que l'affichage,
 * le focus, l'état « hors ligne » et l'état « envoi en cours ».
 */
export function LoginForm({
  labels,
  returnPath = null,
}: {
  labels: LoginLabels;
  returnPath?: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(loginAction, toLoginFailed),
    INITIAL_LOGIN_STATE,
  );
  const [pendingIntent, setPendingIntent] = useState<LoginIntent>("send");

  // Chaque réponse du serveur est un nouvel état : on compte les réponses pour remettre les champs à neuf
  // (valeurs renvoyées par le serveur) et placer le focus (méthode « état dérivé » de React).
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  if (shownState !== state) {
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
  const primaryRef = useRef<HTMLButtonElement>(null);

  // Après chaque réponse : focus dans le champ du code à l'étape 2 (ou sur « Recevoir un nouveau code » si le
  // code ne sert plus), dans le champ de l'adresse en cas d'erreur à l'étape 1. Rien à l'arrivée sur la page.
  useEffect(() => {
    if (responseCount === 0) return;
    if (state.step === "code") {
      (state.isCodeBlocked ? primaryRef : codeRef).current?.focus();
    } else if (state.error) {
      emailRef.current?.focus();
    }
  }, [responseCount, state]);

  const handleSubmit: FormEventHandler<HTMLFormElement> = (event: FormEvent<HTMLFormElement>) => {
    // Hors ligne ou envoi déjà en cours : rien ne part (le message « hors ligne » est déjà affiché).
    if (isPending || !navigator.onLine) {
      event.preventDefault();
      return;
    }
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

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {/* Ticket 024 : adresse où revenir une fois connecté (appui sur une notification), relue par le serveur. */}
      {returnPath ? <input type="hidden" name="retour" value={returnPath} /> : null}
      {state.step === "email" ? (
        <>
          <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] min-[56em]:text-title-lg">
            {labels.title}
          </h1>
          <p className="text-text-muted">{labels.intro}</p>
          {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
          {boxError ? <Message variant="error">{labels.errors[boxError]}</Message> : null}
          <TextField
            key={`email-${responseCount}`}
            ref={emailRef}
            id="pro-login-email"
            name="email"
            label={labels.emailLabel}
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="off"
            spellCheck={false}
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
            <MailIcon />
            {labels.sendCode}
          </Button>
        </>
      ) : (
        <>
          <h1 className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] min-[56em]:text-title-lg">
            {labels.codeTitle}
          </h1>
          <p id="pro-login-sent-to" className="text-text-muted">
            {labels.sentToBefore}
            <bdi dir="ltr" className="[overflow-wrap:anywhere]">
              {state.email}
            </bdi>
            {labels.sentToAfter}
          </p>
          <input type="hidden" name="email" value={state.email} />
          {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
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
                id="pro-login-code"
                name="code"
                label={labels.codeLabel}
                hint={labels.codeHint}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoCapitalize="off"
                spellCheck={false}
                textDirection="ltr"
                defaultValue={state.code}
                error={fieldError}
                onPaste={handleCodePaste}
                onInput={handleCodeInput}
                inputClassName="max-w-[11em] text-[1.5em] tracking-[0.3em] tabular-nums"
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
                {labels.validate}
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
