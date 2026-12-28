"use client";

import { useEffect, useRef } from "react";
import type { FormStateAction } from "../components/send-failure";
import { TextField } from "../components/ui/text-field";
import { WrappingTextField } from "../components/ui/wrapping-text-field";
import { ActionForm, type ActionFormTexts, useActionForm, usePreviewRequest } from "./action-form";
import { type ActionPreview, EXTENSION_FIELDS, type ExtensionState, keepSent } from "./action-state";
import type { AdminCodeState } from "./verification-state";

const toSendFailed = (previous: ExtensionState, formData: FormData): ExtensionState =>
  keepSent(previous, EXTENSION_FIELDS, formData, "FAILED");

/** « Prolonger » (ticket 059-n) : l'effet est redemandé au serveur à chaque nombre de jours ; le bouton porte la date. */
export function ExtensionForm({
  initialState,
  texts,
  action,
  previewAction,
  codeAction,
}: {
  initialState: ExtensionState;
  texts: ActionFormTexts & { days: string; reason: string };
  action: FormStateAction<ExtensionState>;
  previewAction: (input: { days: string }) => Promise<ActionPreview | null>;
  codeAction: FormStateAction<AdminCodeState>;
}) {
  const control = useActionForm(action, initialState, toSendFailed);
  const { state, responseCount } = control;
  const requestPreview = usePreviewRequest(control);
  const daysRef = useRef<HTMLInputElement>(null);

  function refreshPreview() {
    const days = daysRef.current?.value ?? "";
    void requestPreview(days.trim() === "" ? null : () => previewAction({ days }));
  }

  // À l'arrivée : nombre tapé avant le chargement des scripts, ou rendu par le navigateur.
  const handleArrivalRef = useRef(refreshPreview);
  useEffect(() => {
    if (daysRef.current?.value) handleArrivalRef.current();
  }, []);

  return (
    <ActionForm control={control} texts={texts} codeAction={codeAction}>
      <div key={responseCount} className="flex flex-col gap-5">
        <TextField
          ref={daysRef}
          id="extension-days"
          name="days"
          label={texts.days}
          defaultValue={state.values.days}
          error={state.errors.days}
          onChange={refreshPreview}
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          required
          textDirection="ltr"
          inputClassName="max-w-[9em]"
        />
        <WrappingTextField
          id="action-reason"
          name="reason"
          label={texts.reason}
          defaultValue={state.values.reason}
          error={state.errors.reason}
          required
          autoComplete="off"
        />
      </div>
    </ActionForm>
  );
}
