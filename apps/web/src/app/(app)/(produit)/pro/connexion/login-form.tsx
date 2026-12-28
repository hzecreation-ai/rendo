"use client";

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
import { sentText, useSendFailureSafeAction } from "../../../../../components/send-failure";
import { Button } from "../../../../../components/ui/button";
import { MailIcon } from "../../../../../components/ui/icons";
import { Message } from "../../../../../components/ui/message";
import { TextField } from "../../../../../components/ui/text-field";
import { CodeField } from "../../../../../auth-code/code-field";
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

/**
 * Titre de P1 : la ligne passe n'importe où plutôt que de déborder, sans césure automatique (revue + QA du ticket 008 :
 * « espace » coupé en « es-pace » à 200 % en français dans Chromium).
 */
const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold [overflow-wrap:anywhere] min-[56em]:text-title-lg";

const LINK_BUTTON_CLASSES =
  "inline-flex min-h-12 items-center px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] cursor-pointer [overflow-wrap:anywhere] aria-disabled:cursor-progress";

/**
 * Formulaire de l'écran P1 (ticket 008 ; maquette `p1-connexion.md`) : étape 1, l'adresse e-mail ;
 * étape 2, le code. Tout passe par l'action serveur `loginAction` ; ce composant ne fait que l'affichage,
 * le focus, l'état « hors ligne » et l'état « envoi en cours ».
 *
 * Ticket 040-b : `emailStepFooter` reçoit, sous le bouton de l'étape 1, le lien « Recevoir plutôt un code sur
 * WhatsApp » ; `isHidden` dit que le formulaire WhatsApp est montré à sa place (pas de « hors ligne » en double).
 *
 * Ticket 013 : `emailStepLead` (le bloc Google et le séparateur « ou ») s'affiche à l'étape 1 entre la phrase
 * d'accueil et le champ, **hors** du formulaire du code (le bouton Google a son propre formulaire) ; le bouton
 * « Recevoir un code par e-mail » passe alors à contour (`sendVariant`) : Google reste le seul bouton mis en avant.
 *
 * Ticket 059-o : `emailStepNotice` (la mention de l'essai gratuit) s'affiche à l'étape 1 sous la phrase d'accueil.
 */
export function LoginForm({
  labels,
  emailStepNotice = null,
  returnPath = null,
  emailStepFooter = null,
  emailStepLead = null,
  sendVariant = "primary",
  isHidden = false,
}: {
  labels: LoginLabels;
  emailStepNotice?: ReactNode;
  returnPath?: string | null;
  emailStepFooter?: ReactNode;
  emailStepLead?: ReactNode;
  sendVariant?: "primary" | "secondary";
  isHidden?: boolean;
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
  // Retour de l'étape 2 à l'étape 1 (« Changer d'adresse e-mail ») : le focus revient dans le champ de l'adresse.
  const [isBackToEmail, setIsBackToEmail] = useState(false);
  if (shownState !== state) {
    setIsBackToEmail(shownState.step === "code" && state.step === "email");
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
  // code ne sert plus), dans le champ de l'adresse en cas d'erreur à l'étape 1 ou au retour de l'étape 2 (revue + QA
  // du ticket 008, reprise au ticket 013). Rien à l'arrivée sur la page.
  useEffect(() => {
    if (responseCount === 0) return;
    if (state.step === "code") {
      (state.isCodeBlocked ? primaryRef : codeRef).current?.focus();
    } else if (state.error || isBackToEmail) {
      emailRef.current?.focus();
    }
  }, [responseCount, state, isBackToEmail]);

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

  const boxError = state.error && BOX_ERRORS.includes(state.error as LoginBoxError) ? state.error : undefined;
  const fieldError = state.error && !boxError ? labels.errors[state.error] : undefined;
  const isSending = isPending && (pendingIntent === "send" || pendingIntent === "resend");
  const isSigningIn = isPending && pendingIntent === "verify";

  // Ticket 024 : adresse où revenir une fois connecté (appui sur une notification), relue par le serveur.
  const returnField = returnPath ? <input type="hidden" name="retour" value={returnPath} /> : null;

  if (state.step === "email") {
    return (
      <div className="flex flex-col gap-5">
        <h1 className={TITLE_CLASSES}>{labels.title}</h1>
        <p className="text-text-muted">{labels.intro}</p>
        {emailStepNotice}
        {isOnline || isHidden ? null : <Message variant="offline">{labels.offline}</Message>}
        {emailStepLead}
        <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          {returnField}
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
            variant={sendVariant}
            isBlock
            isLoading={isSending}
            loadingLabel={labels.sending}
          >
            <MailIcon />
            {labels.sendCode}
          </Button>
          {emailStepFooter}
        </form>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {returnField}
      <h1 className={TITLE_CLASSES}>{labels.codeTitle}</h1>
      <p id="pro-login-sent-to" className="text-text-muted">
        {labels.sentToBefore}
        <bdi dir="ltr" className="[overflow-wrap:anywhere]">
          {state.email}
        </bdi>
        {labels.sentToAfter}
      </p>
      <input type="hidden" name="email" value={state.email} />
      {isOnline || isHidden ? null : <Message variant="offline">{labels.offline}</Message>}
      {/* Zone toujours présente à l'étape 2 : « nouveau code envoyé » y est lu par les lecteurs d'écran (revue + QA
          du ticket 008, reprise au ticket 013). */}
      <div aria-live="polite" aria-atomic="true" className="empty:-mt-5">
        {state.notice === "resent" ? <Message variant="success">{labels.resent}</Message> : null}
      </div>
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
            id="pro-login-code"
            name="code"
            label={labels.codeLabel}
            hint={labels.codeHint}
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
            {labels.validate}
          </Button>
        </>
      )}
      {/* Liens alignés sur le bord du champ et des boutons (revue + QA du ticket 008 : 4 px de décalage). */}
      <div className="-mx-1 flex flex-col items-start">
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
    </form>
  );
}
