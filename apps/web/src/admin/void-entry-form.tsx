"use client";

import type { FormStateAction } from "../components/send-failure";
import { WrappingTextField } from "../components/ui/wrapping-text-field";
import { ActionForm, type ActionFormTexts, useActionForm } from "./action-form";
import { VOID_FIELDS, type VoidState, keepSent } from "./action-state";
import type { AdminCodeState } from "./verification-state";

const toSendFailed = (previous: VoidState, formData: FormData): VoidState =>
  keepSent(previous, VOID_FIELDS, formData, "FAILED");

/** « Annuler cette ligne » (ticket 059-m) : l'effet est connu dès l'arrivée, seul le motif est demandé. */
export function VoidEntryForm({
  initialState,
  texts,
  action,
  codeAction,
}: {
  initialState: VoidState;
  texts: ActionFormTexts & { reason: string };
  action: FormStateAction<VoidState>;
  codeAction: FormStateAction<AdminCodeState>;
}) {
  const control = useActionForm(action, initialState, toSendFailed);
  const { state, responseCount } = control;
  return (
    <ActionForm control={control} texts={texts} codeAction={codeAction} isDanger>
      <WrappingTextField
        key={responseCount}
        id="void-reason"
        name="reason"
        label={texts.reason}
        defaultValue={state.values.reason}
        error={state.errors.reason}
        required
        autoComplete="off"
      />
    </ActionForm>
  );
}
