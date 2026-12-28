"use client";

import type { FormStateAction } from "../components/send-failure";
import { ActionForm, type ActionFormTexts, useActionForm } from "./action-form";
import { type ReactivateState, keepSent } from "./action-state";
import type { AdminCodeState } from "./verification-state";

const toSendFailed = (previous: ReactivateState, formData: FormData): ReactivateState =>
  keepSent(previous, [], formData, "FAILED");

/** « Réactiver » (ticket 059-n) : aucun champ, l'effet et le bouton. */
export function ReactivateForm({
  initialState,
  texts,
  action,
  codeAction,
}: {
  initialState: ReactivateState;
  texts: ActionFormTexts;
  action: FormStateAction<ReactivateState>;
  codeAction: FormStateAction<AdminCodeState>;
}) {
  const control = useActionForm(action, initialState, toSendFailed);
  return (
    <ActionForm control={control} texts={texts} codeAction={codeAction}>
      {null}
    </ActionForm>
  );
}
