"use client";

import type { ReactNode } from "react";
import type { FormStateAction } from "../components/send-failure";
import { WrappingTextField } from "../components/ui/wrapping-text-field";
import { ActionForm, type ActionFormTexts, useActionForm } from "./action-form";
import { REASON_FIELDS, type ReasonState, keepSent } from "./action-state";
import type { AdminCodeState } from "./verification-state";

const toSendFailed = (previous: ReasonState, formData: FormData): ReasonState =>
  keepSent(previous, REASON_FIELDS, formData, "FAILED");

/**
 * Action dont l'effet est connu dès l'arrivée, seul le motif est demandé : « Annuler cette ligne » (ticket 059-m),
 * « Suspendre » et « Activer la visio » (059-n).
 */
export function ReasonForm({
  initialState,
  texts,
  action,
  codeAction,
  isDanger = false,
  icon,
}: {
  initialState: ReasonState;
  texts: ActionFormTexts & { reason: string; reasonHelp?: string };
  action: FormStateAction<ReasonState>;
  codeAction: FormStateAction<AdminCodeState>;
  isDanger?: boolean;
  icon?: ReactNode;
}) {
  const control = useActionForm(action, initialState, toSendFailed);
  const { state, responseCount } = control;
  return (
    <ActionForm control={control} texts={texts} codeAction={codeAction} isDanger={isDanger} icon={icon}>
      <WrappingTextField
        key={responseCount}
        id="action-reason"
        name="reason"
        label={texts.reason}
        hint={texts.reasonHelp}
        defaultValue={state.values.reason}
        error={state.errors.reason}
        required
        autoComplete="off"
      />
    </ActionForm>
  );
}
