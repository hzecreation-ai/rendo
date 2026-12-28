"use client";

import {
  type FormEvent,
  type ReactNode,
  type RefObject,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsHydrated, useIsOnline } from "../components/browser-state";
import { type FormStateAction, useSendFailureSafeAction } from "../components/send-failure";
import { Button } from "../components/ui/button";
import { Message } from "../components/ui/message";
import {
  type ActionPreview,
  type ActionState,
  SHOWN_EFFECT_FIELD,
  SUBMISSION_KEY_FIELD,
} from "./action-state";
import type { ADMIN_TEXTS } from "./admin-texts";
import { CodeStep } from "./verification-panel";
import type { AdminCodeState } from "./verification-state";

/**
 * Écran d'une action de la fiche (ticket 059-m ; repris par le 059-n) : champs, effet calculé par le serveur,
 * avertissements, bouton. L'effet montré repart avec l'action : le serveur n'enregistre que celui-là.
 *
 * Code de plus de 15 minutes : l'écran du code prend la place du formulaire, qui reste derrière avec sa saisie.
 */

export type ActionFormTexts = Pick<typeof ADMIN_TEXTS, "shared" | "code" | "setup"> & {
  changed: string;
  submit: string;
};

export interface ActionFormControl<State> {
  state: State;
  formAction: (formData: FormData) => void;
  isPending: boolean;
  /** Augmente à chaque réponse : les champs sont remis à neuf avec la saisie rendue (React vide le formulaire). */
  responseCount: number;
  formRef: RefObject<HTMLFormElement | null>;
  preview: ActionPreview | null;
  setPreview: (preview: ActionPreview | null) => void;
}

/** `toSendFailed` : fonction du module, pour les envois qui n'aboutissent pas. */
export function useActionForm<State extends ActionState<string>>(
  action: FormStateAction<State>,
  initialState: State,
  toSendFailed: (previous: State, formData: FormData) => State,
): ActionFormControl<State> {
  const [firstState] = useState(initialState);
  const [currentState, sendForm, isPending] = useActionState(
    useSendFailureSafeAction(action, toSendFailed),
    firstState as Awaited<State>,
  );
  const state: State = currentState;
  const formRef = useRef<HTMLFormElement>(null);
  const [shownState, setShownState] = useState<State>(state);
  const [responseCount, setResponseCount] = useState(0);
  const [preview, setPreview] = useState(state.preview);
  if (shownState !== state) {
    setShownState(state);
    setResponseCount((count) => count + 1);
    // Panne ou code demandé : la réponse n'apprend rien de l'effet, celui de l'écran reste.
    if (state.status !== "FAILED" && state.status !== "CODE_REQUIRED") setPreview(state.preview);
  }

  const isHydrated = useIsHydrated();
  const ownKeyRef = useRef<string | null>(null);
  // Clé propre à cet affichage. Celle de la page peut avoir déjà servi : revenir en arrière après un paiement remontre la
  // même page, et un second paiement identique passerait pour une répétition du premier. Posée dans l'envoi, jamais dans
  // le champ caché : le réécrire ou le remonter laissait deux clés dans le formulaire, dont une périmée.
  function sendWithOwnKey(formData: FormData) {
    if (state === firstState) {
      ownKeyRef.current ??= crypto.randomUUID();
      formData.set(SUBMISSION_KEY_FIELD, ownKeyRef.current);
    }
    sendForm(formData);
  }

  return {
    state,
    // Sans JavaScript, le formulaire garde l'adresse de l'action serveur.
    formAction: isHydrated ? sendWithOwnKey : sendForm,
    isPending,
    responseCount,
    formRef,
    preview,
    setPreview,
  };
}

/**
 * Demande l'effet au serveur quand la saisie change (ticket 059-m) ; l'ancien disparaît aussitôt. `null` : rien à
 * demander encore. Seule la dernière demande compte.
 */
export function usePreviewRequest<State extends ActionState<string>>({
  state,
  setPreview,
}: Pick<ActionFormControl<State>, "state" | "setPreview">) {
  const requestRef = useRef(0);

  // La réponse du serveur porte son propre aperçu : une demande encore en route ne doit pas le remplacer.
  useEffect(() => {
    if (state.status !== "FAILED" && state.status !== "CODE_REQUIRED" && state.status !== "IDLE") {
      requestRef.current += 1;
    }
  }, [state]);

  return async (readPreview: (() => Promise<ActionPreview | null>) | null) => {
    const request = ++requestRef.current;
    setPreview(null);
    if (readPreview === null) return;
    // Sans réponse, pas d'aperçu : à l'envoi, le serveur le montrera d'abord.
    const preview = await readPreview().catch(() => null);
    if (request === requestRef.current) setPreview(preview);
  };
}

export function ActionForm<State extends ActionState<string>>({
  control,
  texts,
  codeAction,
  isDanger = false,
  icon,
  children,
}: {
  control: ActionFormControl<State>;
  texts: ActionFormTexts;
  codeAction: FormStateAction<AdminCodeState>;
  /** Action qui retire : bouton framboise. */
  isDanger?: boolean;
  /** Devant le texte du bouton. */
  icon?: ReactNode;
  children: ReactNode;
}) {
  const { state, formAction, isPending, formRef, preview } = control;
  const { shared, code } = texts;
  const isHydrated = useIsHydrated();
  const isOnline = useIsOnline();
  const [verifiedState, setVerifiedState] = useState<State | null>(null);
  const isCodeShown = state.status === "CODE_REQUIRED" && verifiedState !== state;
  const messageRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  // Bloque un double appui avant même que `isPending` ne soit vrai.
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  useEffect(() => {
    switch (state.status) {
      case "INVALID": {
        // Un groupe de choix refusé : son premier choix.
        const refused = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        (refused?.querySelector<HTMLElement>("input") ?? refused)?.focus();
        break;
      }
      case "PREVIEWED":
        previewRef.current?.focus();
        break;
      case "CHANGED":
      case "FAILED":
        messageRef.current?.focus();
        break;
    }
  }, [state, formRef]);

  useEffect(() => {
    if (verifiedState !== null) submitRef.current?.focus();
  }, [verifiedState]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (isPending || isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    isSubmittingRef.current = true;
  }

  return (
    <>
      {isCodeShown ? (
        <CodeStep
          texts={texts}
          action={codeAction}
          onVerified={() => setVerifiedState(state)}
          intro={
            <Message variant="warning" role="alert">
              {code.again}
            </Message>
          }
        />
      ) : null}
      <form
        ref={formRef}
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
        hidden={isCodeShown}
        data-hydrated={isHydrated ? "" : undefined}
        className="flex flex-col gap-5 @min-[48em]/admin:rounded-card @min-[48em]/admin:border @min-[48em]/admin:border-border @min-[48em]/admin:bg-surface @min-[48em]/admin:p-6 @min-[48em]/admin:shadow-card"
      >
        <input type="hidden" name={SUBMISSION_KEY_FIELD} value={state.submissionKey} readOnly />
        <input type="hidden" name={SHOWN_EFFECT_FIELD} value={preview?.shownEffect ?? ""} />
        {preview?.intro ? <p data-intro="">{preview.intro}</p> : null}
        {children}
        {isOnline ? null : <Message variant="offline">{shared.offline}</Message>}
        {isPending || (state.status !== "CHANGED" && state.status !== "FAILED") ? null : (
          <Message variant="error" ref={messageRef}>
            {state.status === "CHANGED" ? texts.changed : shared.saveFailed}
          </Message>
        )}
        <div
          ref={previewRef}
          tabIndex={-1}
          aria-live="polite"
          data-preview=""
          className="flex flex-col gap-5 focus-visible:outline-offset-4 empty:hidden"
        >
          {preview === null ? null : <PreviewBox preview={preview} />}
        </div>
        {/* Jamais fixé : le bouton vient juste après l'effet et ses avertissements, qu'on lit donc avant d'enregistrer. */}
        <div>
          <Button
            ref={submitRef}
            type="submit"
            variant={isDanger ? "danger" : "primary"}
            isLoading={isPending}
            loadingLabel={shared.saving}
            className="w-full @min-[48em]/admin:w-auto"
          >
            {icon}
            {preview?.submitText ?? texts.submit}
          </Button>
        </div>
      </form>
    </>
  );
}

function PreviewBox({ preview: { sentence, planText, warnings, infos } }: { preview: ActionPreview }) {
  return (
    <>
      {sentence === null ? null : (
        <div className="flex flex-col gap-1 rounded-card border-2 border-primary bg-surface px-4 py-3.5">
          <p className="text-[1.125rem] leading-snug font-semibold">{sentence}</p>
          {planText === null ? null : <p>{planText}</p>}
        </div>
      )}
      {warnings.map((text) => (
        <Message key={text} variant="warning">
          {text}
        </Message>
      ))}
      {infos.map((text) => (
        <Message key={text} variant="info">
          {text}
        </Message>
      ))}
    </>
  );
}
