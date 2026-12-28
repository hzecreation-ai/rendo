"use client";

import { LOGIN_CODE_LENGTH } from "@rdv/domain";
import { unstable_rethrow } from "next/navigation";
import {
  type FormEvent,
  type ReactNode,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { CodeField } from "../auth-code/code-field";
import { useIsHydrated, useIsOnline } from "../components/browser-state";
import { FocusedTitle } from "../components/focused-title";
import { type FormStateAction, useSendFailureSafeAction } from "../components/send-failure";
import { Button, buttonClassName } from "../components/ui/button";
import { Message } from "../components/ui/message";
import { TextField } from "../components/ui/text-field";
import { ADMIN_HOME_PATH } from "./admin-address";
import type { ADMIN_TEXTS } from "./admin-texts";
import type { SecondFactorMethod, SecondFactorSetup } from "./second-factor-flow";
import {
  type AdminCodeState,
  INITIAL_CODE_STATE,
  type VerificationMode,
  groupSetupKey,
  toCodeSendFailed,
} from "./verification-state";

export type VerificationTexts = Pick<typeof ADMIN_TEXTS, "shared" | "code" | "setup" | "backupCodes">;
type StartedSetup = Extract<SecondFactorSetup, { status: "STARTED" }>;

/** La clé, le lien et les codes de secours ne vivent que dans la mémoire de ce composant : quitter la page les perd. */
type Step = { name: "code" | "setup" } | { name: "link"; setup: StartedSetup };

const TITLE_CLASSES =
  "font-heading text-title leading-tight font-semibold @min-[48em]/admin:text-title-lg focus-visible:outline-offset-4";
const LINK_CLASSES =
  "inline-flex min-h-12 cursor-pointer items-center text-start font-semibold text-primary-text underline " +
  "underline-offset-[3px]";
const PANEL_CLASSES =
  "flex flex-col gap-4 @min-[48em]/admin:rounded-card @min-[48em]/admin:border @min-[48em]/admin:border-border " +
  "@min-[48em]/admin:bg-surface @min-[48em]/admin:p-8 @min-[48em]/admin:shadow-card";
/** Pleine largeur au téléphone, largeur du texte sur ordinateur. */
const BUTTON_CLASSES = "w-full @min-[48em]/admin:w-auto @min-[48em]/admin:min-w-[12em]";

/**
 * Écran A1 (ticket 059-k). L'étape est gardée ici, et non relue de la page : après le premier code juste, la page
 * demanderait un code alors que les codes de secours, montrés une seule fois, sont encore à l'écran.
 */
export function VerificationPanel({
  mode,
  isSetupAllowed,
  texts,
  verifyAction,
  startSetupAction,
  confirmSetupAction,
}: {
  mode: VerificationMode;
  isSetupAllowed: boolean;
  texts: VerificationTexts;
  verifyAction: FormStateAction<AdminCodeState>;
  startSetupAction: () => Promise<SecondFactorSetup>;
  confirmSetupAction: FormStateAction<AdminCodeState>;
}) {
  const [step, setStep] = useState<Step>({ name: mode === "CODE" ? "code" : "setup" });
  const { setup } = texts;

  if (step.name === "code") {
    return (
      <CodeStep
        texts={texts}
        action={verifyAction}
        // Téléphone perdu : même chemin que la première mise en place (ADR 010), quand l'hébergeur la permet.
        onRestart={isSetupAllowed ? () => setStep({ name: "setup" }) : undefined}
      />
    );
  }
  if (step.name === "link") {
    return <LinkStep texts={texts} setup={step.setup} action={confirmSetupAction} />;
  }
  if (mode === "SETUP_NOT_ALLOWED") {
    return (
      <div className={PANEL_CLASSES}>
        <h1 className={TITLE_CLASSES}>{setup.title}</h1>
        <p>{setup.notAllowed}</p>
      </div>
    );
  }
  return (
    <StartStep
      texts={texts}
      // Venu de l'écran du code : un second facteur est en place, et commencer le retire.
      isReplacing={mode === "CODE"}
      action={startSetupAction}
      onStarted={(started) => setStep({ name: "link", setup: started })}
    />
  );
}

/** Avant la clé : un appui, car commencer retire aussitôt l'ancien second facteur. */
function StartStep({
  texts: { shared, setup: setupTexts },
  isReplacing,
  action,
  onStarted,
}: {
  texts: VerificationTexts;
  isReplacing: boolean;
  action: () => Promise<SecondFactorSetup>;
  onStarted: (setup: StartedSetup) => void;
}) {
  const [hasFailed, setHasFailed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isHydrated = useIsHydrated();
  const isOnline = useIsOnline();
  // Bloque un double appui avant même que `isPending` ne soit vrai : la seconde clé remplacerait la première.
  const isSubmittingRef = useRef(false);

  function handleClick() {
    if (isSubmittingRef.current || !navigator.onLine) return;
    isSubmittingRef.current = true;
    startTransition(async () => {
      try {
        const setup = await action();
        if (setup.status === "STARTED") onStarted(setup);
        else if (setup.status === "SETUP_NOT_ALLOWED") window.location.reload();
        else setHasFailed(true);
      } catch (error) {
        unstable_rethrow(error);
        setHasFailed(true);
      } finally {
        isSubmittingRef.current = false;
      }
    });
  }

  return (
    <div className={PANEL_CLASSES} data-hydrated={isHydrated ? "" : undefined}>
      <h1 className={TITLE_CLASSES}>{setupTexts.title}</h1>
      {isReplacing ? (
        <Message variant="warning">{setupTexts.startReplace}</Message>
      ) : (
        <p>{setupTexts.startNew}</p>
      )}
      {isOnline ? null : <Message variant="offline">{shared.offline}</Message>}
      {hasFailed && !isPending ? <Message variant="error">{shared.genericError}</Message> : null}
      <div>
        <Button className={BUTTON_CLASSES} onClick={handleClick} isLoading={isPending}>
          {shared.submit}
        </Button>
      </div>
    </div>
  );
}

/** `onVerified` : code redemandé au milieu d'une action (ticket 059-m) ; l'écran a déjà son titre, `intro` dit pourquoi. */
export function CodeStep({
  texts,
  action,
  onRestart,
  onVerified,
  intro,
}: {
  texts: Pick<VerificationTexts, "shared" | "code" | "setup">;
  action: FormStateAction<AdminCodeState>;
  onRestart?: (() => void) | undefined;
  onVerified?: () => void;
  intro?: ReactNode;
}) {
  const [method, setMethod] = useState<SecondFactorMethod>("APP");
  const { shared, code, setup } = texts;
  const isBackup = method === "BACKUP";
  return (
    <div className={PANEL_CLASSES}>
      {/* `key` : l'autre moyen repart d'un champ vide, sans l'erreur du premier. */}
      <CodeForm
        key={method}
        method={method}
        texts={texts}
        action={action}
        isFocusedOnMount={isBackup || onVerified !== undefined}
        onVerified={onVerified}
        heading={
          <>
            {onVerified ? (
              <h2 className="font-heading text-subtitle font-semibold">{shared.codeTitle}</h2>
            ) : (
              <h1 className={TITLE_CLASSES}>{shared.codeTitle}</h1>
            )}
            {intro}
            {isBackup ? null : <p>{code.help}</p>}
          </>
        }
      />
      <div className="flex flex-col items-start">
        <button type="button" className={LINK_CLASSES} onClick={() => setMethod(isBackup ? "APP" : "BACKUP")}>
          {isBackup ? code.useApp : code.useBackup}
        </button>
        {onRestart ? (
          <button type="button" className={LINK_CLASSES} onClick={onRestart}>
            {setup.title}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function LinkStep({
  texts,
  setup,
  action,
}: {
  texts: VerificationTexts;
  setup: StartedSetup;
  action: FormStateAction<AdminCodeState>;
}) {
  const [isConfirmed, setIsConfirmed] = useState(false);
  const { shared, backupCodes } = texts;
  if (isConfirmed) {
    return (
      <div className={PANEL_CLASSES}>
        <FocusedTitle className={TITLE_CLASSES}>{backupCodes.title}</FocusedTitle>
        <Message variant="warning">{backupCodes.help}</Message>
        <ul
          dir="ltr"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8em),1fr))] gap-x-4 gap-y-2 rounded-card border border-border bg-surface p-5 font-mono shadow-card"
        >
          {setup.backupCodes.map((backupCode) => (
            <li key={backupCode}>{backupCode}</li>
          ))}
        </ul>
        <div>
          {/* Lien ordinaire : la page est quittée pour de bon, les codes avec elle. */}
          <a href={ADMIN_HOME_PATH} className={`${buttonClassName()} ${BUTTON_CLASSES}`}>
            {shared.submit}
          </a>
        </div>
      </div>
    );
  }
  return (
    <div className={PANEL_CLASSES}>
      <CodeForm
        method="APP"
        texts={texts}
        action={action}
        onVerified={() => setIsConfirmed(true)}
        heading={
          <>
            <FocusedTitle className={TITLE_CLASSES}>{texts.setup.title}</FocusedTitle>
            <p>{texts.setup.help}</p>
            <p>
              <a href={setup.otpauthUri} className={LINK_CLASSES}>
                {texts.setup.openApp}
              </a>
            </p>
            <div className="flex flex-col gap-1">
              <p id="admin-setup-key" className="font-semibold">
                {texts.setup.keyLabel}
              </p>
              <p
                dir="ltr"
                aria-labelledby="admin-setup-key"
                role="group"
                data-setup-key=""
                className="font-mono text-subtitle font-semibold select-all"
              >
                {groupSetupKey(setup.key)}
              </p>
            </div>
          </>
        }
      />
    </div>
  );
}

function CodeForm({
  method,
  texts,
  action,
  heading,
  onVerified,
  isFocusedOnMount = false,
}: {
  method: SecondFactorMethod;
  texts: Pick<VerificationTexts, "shared" | "code">;
  action: FormStateAction<AdminCodeState>;
  heading: ReactNode;
  /** Sans lui, l'action renvoie elle-même vers la liste. */
  onVerified?: (() => void) | undefined;
  isFocusedOnMount?: boolean;
}) {
  const { shared, code } = texts;
  const [state, formAction, isPending] = useActionState(
    useSendFailureSafeAction(action, toCodeSendFailed),
    INITIAL_CODE_STATE,
  );
  // Chaque réponse est un nouvel état : le champ est remis à neuf avec le code refusé.
  const [shownState, setShownState] = useState(state);
  const [responseCount, setResponseCount] = useState(0);
  if (shownState !== state) {
    setShownState(state);
    setResponseCount((count) => count + 1);
  }
  const isHydrated = useIsHydrated();
  const isOnline = useIsOnline();
  const fieldRef = useRef<HTMLInputElement>(null);
  const isSubmittingRef = useRef(false);
  const onVerifiedRef = useRef(onVerified);

  useEffect(() => {
    onVerifiedRef.current = onVerified;
  }, [onVerified]);

  useEffect(() => {
    if (!isPending) isSubmittingRef.current = false;
  }, [isPending]);

  useEffect(() => {
    if (isFocusedOnMount) fieldRef.current?.focus();
  }, [isFocusedOnMount]);

  useEffect(() => {
    if (state.status === "IDLE") return;
    if (state.status === "VERIFIED") onVerifiedRef.current?.();
    else if (state.status === "CHANGED") window.location.reload();
    else fieldRef.current?.focus();
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (isPending || isSubmittingRef.current || !navigator.onLine) {
      event.preventDefault();
      return;
    }
    isSubmittingRef.current = true;
  }

  const isBackup = method === "BACKUP";
  const field = {
    ref: fieldRef,
    id: "admin-code",
    name: "code",
    enterKeyHint: "go",
    defaultValue: state.code,
    error: fieldErrorOf(state.status, isBackup, texts),
  } as const;
  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      data-hydrated={isHydrated ? "" : undefined}
      className="flex flex-col gap-4"
    >
      {heading}
      <input type="hidden" name="method" value={method} />
      {isOnline ? null : <Message variant="offline">{shared.offline}</Message>}
      {state.status === "TOO_MANY_ATTEMPTS" ? <Message variant="error">{code.error.tooMany}</Message> : null}
      {state.status === "FAILED" ? <Message variant="error">{shared.genericError}</Message> : null}
      {isBackup ? (
        <TextField
          key={responseCount}
          {...field}
          label={code.backupLabel}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          textDirection="ltr"
          maxLength={20}
          inputClassName="max-w-[16em] font-mono"
        />
      ) : (
        <CodeField key={responseCount} {...field} label={shared.codeLabel} maxLength={LOGIN_CODE_LENGTH} />
      )}
      <div>
        <Button
          type="submit"
          className={BUTTON_CLASSES}
          isLoading={isPending || state.status === "VERIFIED"}
          loadingLabel={shared.checking}
        >
          {shared.submit}
        </Button>
      </div>
    </form>
  );
}

function fieldErrorOf(
  status: AdminCodeState["status"],
  isBackup: boolean,
  { shared, code }: Pick<VerificationTexts, "shared" | "code">,
): string | undefined {
  if (status === "EMPTY") return isBackup ? code.error.backupEmpty : code.error.empty;
  if (status === "WRONG_CODE") return isBackup ? code.error.backupWrong : shared.wrongCode;
  return undefined;
}
