"use client";

import { LOGIN_CODE_LENGTH } from "@rdv/domain";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { CodeField } from "../../../../../auth-code/code-field";
import {
  ADD_EMAIL_BOX_ERRORS,
  type AddEmailBoxError,
  type AddEmailError,
  type AddEmailFormState,
} from "../../../../../client-account/add-email-state";
import { useIsOnline } from "../../../../../components/browser-state";
import { Button } from "../../../../../components/ui/button";
import { Message } from "../../../../../components/ui/message";

/** Textes du second temps « adresse e-mail » de P2 (ticket 040-b ; jeu commun `authCode.*`). */
export interface EmailCodeStepLabels {
  /** « Confirmez votre adresse e-mail » */
  title: string;
  /** Phrase « Nous avons envoyé un code à 6 chiffres à {email}. » coupée autour de l'adresse. */
  sentToBefore: string;
  sentToAfter: string;
  codeLabel: string;
  codeHint: string;
  submit: string;
  checking: string;
  sending: string;
  resend: string;
  resent: string;
  changeEmail: string;
  offline: string;
  /** Erreurs du code (sous le champ) et des encadrés ; celles de l'adresse ne s'affichent qu'au premier temps. */
  errors: Record<Exclude<AddEmailError, "emptyEmail" | "invalidEmail" | "emailTaken">, string>;
}

const LINK_BUTTON_CLASSES =
  "inline-flex min-h-12 items-center px-1 text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px] cursor-pointer [overflow-wrap:anywhere] aria-disabled:cursor-progress";

type CodeStepIntent = "verify" | "resend" | "change-email";

/**
 * Second temps de P2 pour un professionnel entré par WhatsApp (ticket 040-b ; maquette `p2-preuve-du-numero.md`,
 * planche 4b) : le code reçu à l'adresse e-mail, sur le même écran (« Étape 1 sur 2 » reste affiché). Même forme que
 * le second temps du numéro (`WhatsAppCodeFormView`, 040-a) : titre qui reçoit le focus à l'arrivée, champ du code,
 * « Continuer », puis « Recevoir un nouveau code » et « Changer d'adresse e-mail ». Tout passe par l'action de P2.
 */
export function EmailCodeStep({
  state,
  formAction,
  isPending,
  labels,
  hiddenFields,
}: {
  state: AddEmailFormState;
  formAction: (formData: FormData) => void;
  isPending: boolean;
  labels: EmailCodeStepLabels;
  hiddenFields: Record<string, string>;
}) {
  const [pendingIntent, setPendingIntent] = useState<CodeStepIntent>("verify");
  // Chaque réponse du serveur est un nouvel état : on compte les réponses pour remettre le champ à neuf et placer le
  // focus (méthode « état dérivé » de React).
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  if (shownState !== state) {
    setShownState(state);
    setResponseCount((count) => count + 1);
  }
  const isOnline = useIsOnline();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  // Un envoi est parti et sa réponse n'est pas revenue : bloque un double appui très rapide (un seul code part).
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  // À l'arrivée sur le second temps : le titre (maquette, partie 6) ; ensuite, le champ du code (ou « Recevoir un
  // nouveau code » si le code ne sert plus).
  useEffect(() => {
    titleRef.current?.focus();
  }, []);
  useEffect(() => {
    if (responseCount === 0) return;
    (state.isCodeBlocked ? primaryRef : codeRef).current?.focus();
  }, [responseCount, state]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (isPending || isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    isSubmittingRef.current = true;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const intent = submitter instanceof HTMLButtonElement ? submitter.value : "verify";
    setPendingIntent(intent as CodeStepIntent);
  };

  const boxError =
    state.error && ADD_EMAIL_BOX_ERRORS.includes(state.error as AddEmailBoxError)
      ? (state.error as AddEmailBoxError)
      : undefined;
  const fieldError =
    state.error === "emptyCode" || state.error === "wrongCode" ? labels.errors[state.error] : undefined;
  const isSending = isPending && pendingIntent === "resend";
  const isChecking = isPending && pendingIntent === "verify";

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <h1
        ref={titleRef}
        id="pro-profile-email-code-title"
        tabIndex={-1}
        className="font-heading text-title leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere] focus-visible:outline-offset-4 min-[56em]:text-title-lg"
      >
        {labels.title}
      </h1>
      <p id="pro-profile-email-sent-to" className="text-text-muted">
        {labels.sentToBefore}
        {/* Adresse de gauche à droite, coupée à n'importe quel caractère si elle est très longue. */}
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
          <CodeField
            key={`code-${responseCount}`}
            ref={codeRef}
            id="pro-profile-email-code"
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
    </form>
  );
}
