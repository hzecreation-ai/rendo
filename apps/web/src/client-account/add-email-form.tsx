"use client";

import { EMAIL_ADDRESS_MAX_LENGTH, LOGIN_CODE_LENGTH, normalizeLoginCode } from "@rdv/domain";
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
import { type FormStateAction, sentText, useSendFailureSafeAction } from "../components/send-failure";
import { Button } from "../components/ui/button";
import { MailIcon } from "../components/ui/icons";
import { Message } from "../components/ui/message";
import { TextField } from "../components/ui/text-field";
import {
  ADD_EMAIL_BOX_ERRORS,
  type AddEmailBoxError,
  type AddEmailError,
  type AddEmailFormState,
  type AddEmailIntent,
  INITIAL_ADD_EMAIL_STATE,
} from "./add-email-state";

/**
 * Textes du sous-écran, déjà traduits par la page (`clientAccount.addEmail.*` et jeu commun `authCode.*`). Aucun
 * fichier de traduction n'est envoyé au navigateur.
 */
export interface AddEmailLabels {
  intro: string;
  emailLabel: string;
  send: string;
  sending: string;
  codeTitle: string;
  /** Phrase « Nous avons envoyé un code à 6 chiffres à {email}. » coupée autour de l'adresse. */
  sentToBefore: string;
  sentToAfter: string;
  codeHint: string;
  codeLabel: string;
  submit: string;
  checking: string;
  resend: string;
  resent: string;
  changeEmail: string;
  offline: string;
  errors: Record<AddEmailError, string>;
}

/**
 * Envoi qui n'aboutit pas (coupure du réseau, BUG-011) : même temps, saisie gardée ; « le code n'a pas pu être
 * envoyé » pour une demande de code, l'erreur générale pour la vérification du code.
 */
function toAddEmailFailed(previous: AddEmailFormState, formData: FormData): AddEmailFormState {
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

const ID_PREFIX = "c7-add-email";

/**
 * Formulaire du sous-écran « Ajouter votre adresse e-mail » de C7 (ticket 027-e ; maquette `c7-mes-rendez-vous.md`,
 * planches 3a, 3b et 3d) : premier temps, l'adresse ; second temps, le code reçu à cette adresse. Tout passe par
 * l'action serveur reçue ; ce composant ne fait que l'affichage, le focus, l'état « hors ligne » et l'état « envoi en
 * cours » (un second appui n'envoie rien). Le titre de l'écran (`h1`) est dans la barre du haut, hors du formulaire.
 */
export function AddEmailForm({
  action,
  labels,
}: {
  action: FormStateAction<AddEmailFormState>;
  labels: AddEmailLabels;
}) {
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toAddEmailFailed),
    INITIAL_ADD_EMAIL_STATE,
  );
  const [pendingIntent, setPendingIntent] = useState<AddEmailIntent>("send");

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
  const codeTitleRef = useRef<HTMLHeadingElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  // Un envoi est parti et sa réponse n'est pas revenue : bloque un double appui très rapide, avant même que
  // `isPending` ne soit vrai (un seul code part).
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  // Après chaque réponse : au second temps, son titre quand on y arrive, sinon le champ du code (ou « Recevoir un
  // nouveau code » si le code ne sert plus) ; au premier temps, le champ de l'adresse en cas d'erreur. Rien à
  // l'arrivée sur la page.
  useEffect(() => {
    if (responseCount === 0) return;
    if (state.step === "code") {
      if (isArrivingOnCode) codeTitleRef.current?.focus();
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
    setPendingIntent(intent as AddEmailIntent);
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

  const boxError =
    state.error && ADD_EMAIL_BOX_ERRORS.includes(state.error as AddEmailBoxError) ? state.error : undefined;
  const fieldError = state.error && !boxError ? labels.errors[state.error] : undefined;
  const isSending = isPending && (pendingIntent === "send" || pendingIntent === "resend");
  const isChecking = isPending && pendingIntent === "verify";

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {state.step === "email" ? (
        <>
          <p className="text-text-muted">{labels.intro}</p>
          {isOnline ? null : <Message variant="offline">{labels.offline}</Message>}
          {boxError ? <Message variant="error">{labels.errors[boxError]}</Message> : null}
          <TextField
            key={`email-${responseCount}`}
            ref={emailRef}
            id={`${ID_PREFIX}-email`}
            name="email"
            label={labels.emailLabel}
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            textDirection="ltr"
            maxLength={EMAIL_ADDRESS_MAX_LENGTH + 10}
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
            {labels.send}
          </Button>
        </>
      ) : (
        <>
          <h2
            ref={codeTitleRef}
            tabIndex={-1}
            className="text-subtitle leading-tight font-semibold [overflow-wrap:anywhere] focus-visible:outline-offset-4"
          >
            {labels.codeTitle}
          </h2>
          <p id={`${ID_PREFIX}-sent-to`} className="text-text-muted">
            {labels.sentToBefore}
            {/* Adresse de gauche à droite, coupée à n'importe quel caractère si elle est très longue. */}
            <bdi dir="ltr" data-sent-to="" className="[overflow-wrap:anywhere]">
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
                id={`${ID_PREFIX}-code`}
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
                // Taille et espacement bornés par la largeur de l'écran : les 6 chiffres tiennent à 320 px avec la
                // police à 200 % (même règle que l'écran du code de C6).
                inputClassName="max-w-[11em] text-[min(1.5em,8.5vw)] tracking-[min(0.3em,1.5vw)] tabular-nums"
              />
              <Button
                ref={primaryRef}
                type="submit"
                name="intent"
                value="verify"
                isBlock
                isLoading={isChecking}
                loadingLabel={labels.checking}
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
