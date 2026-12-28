"use client";

import { useEffect, useRef } from "react";
import type { FormStateAction } from "../components/send-failure";
import { Message } from "../components/ui/message";
import { TextField } from "../components/ui/text-field";
import { WrappingTextField } from "../components/ui/wrapping-text-field";
import { ActionForm, type ActionFormTexts, useActionForm } from "./action-form";
import { type ActionPreview, PAYMENT_FIELDS, type PaymentState, keepSent } from "./action-state";
import { ChoiceField } from "./choice-field";
import type { AdminCodeState } from "./verification-state";

export interface PaymentFormTexts extends ActionFormTexts {
  plan: string;
  plans: Record<string, string>;
  duration: string;
  months: Record<string, string>;
  amount: string;
  methodLabel: string;
  methods: Record<string, string>;
  receivedOn: string;
  note: string;
  noteHelp: string;
  manualWarning: string;
}

/** Choix dans l'ordre de la maquette : l'ordre des clés « 1 » et « 12 » d'un objet ne dépendrait pas de nous. */
const PLANS = ["WITHOUT_VIDEO", "WITH_VIDEO"] as const;
const MONTHS = ["1", "12"] as const;
const METHODS = ["BANK_TRANSFER", "CASH"] as const;

const choicesOf = (values: readonly string[], labels: Record<string, string>) =>
  values.map((value) => ({ value, label: labels[value]! }));

const toSendFailed = (previous: PaymentState, formData: FormData): PaymentState =>
  keepSent(previous, PAYMENT_FIELDS, formData, "FAILED");

/**
 * « Noter un paiement » (ticket 059-m). Champs non pilotés : ce qui est choisi avant le chargement des scripts reste.
 * L'effet est redemandé au serveur à chaque choix qui le change ; l'ancien disparaît aussitôt.
 */
export function PaymentForm({
  initialState,
  prices,
  firstDay,
  lastDay,
  texts,
  action,
  previewAction,
  codeAction,
}: {
  initialState: PaymentState;
  /** Prix des réglages, prêts pour le champ : `prices[formule][durée]`. */
  prices: Record<string, Record<string, string>>;
  /** Bornes du calendrier, « AAAA-MM-JJ ». Le serveur les contrôle. */
  firstDay: string;
  lastDay: string;
  texts: PaymentFormTexts;
  action: FormStateAction<PaymentState>;
  previewAction: (input: {
    plan: string;
    months: string;
    receivedOn: string;
  }) => Promise<ActionPreview | null>;
  codeAction: FormStateAction<AdminCodeState>;
}) {
  const control = useActionForm(action, initialState, toSendFailed);
  const { state, responseCount, formRef, setPreview } = control;
  const { values, errors } = state;
  const amountRef = useRef<HTMLInputElement>(null);
  /** Dernier prix écrit par l'écran : tant que le champ le montre, il suit la formule et la durée. */
  const filledPriceRef = useRef("");
  const previewRequestRef = useRef(0);

  function readChoices() {
    const formData = new FormData(formRef.current!);
    const read = (name: string) => String(formData.get(name) ?? "");
    return { plan: read("plan"), months: read("months"), receivedOn: read("receivedOn") };
  }

  function fillAmount() {
    const { plan, months } = readChoices();
    const price = prices[plan]?.[months];
    const field = amountRef.current;
    if (!price || !field) return;
    // Montant corrigé à la main : il reste.
    if (field.value !== "" && field.value !== filledPriceRef.current) return;
    field.value = price;
    filledPriceRef.current = price;
  }

  async function refreshPreview() {
    const request = ++previewRequestRef.current;
    const choices = readChoices();
    setPreview(null);
    if (!choices.plan || !choices.months || !choices.receivedOn) return;
    // Sans réponse, pas d'aperçu : à l'envoi, le serveur le montrera d'abord.
    const preview = await previewAction(choices).catch(() => null);
    if (request === previewRequestRef.current) setPreview(preview);
  }

  function handleChoice() {
    fillAmount();
    void refreshPreview();
  }

  // À l'arrivée : choix faits avant le chargement des scripts, ou rendus par le navigateur.
  const handleArrivalRef = useRef(handleChoice);
  useEffect(() => {
    if (formRef.current?.querySelector("input:checked")) handleArrivalRef.current();
  }, [formRef]);

  // La réponse du serveur porte son propre aperçu : une demande encore en route ne doit pas le remplacer.
  useEffect(() => {
    if (state.status !== "FAILED" && state.status !== "CODE_REQUIRED" && state.status !== "IDLE") {
      previewRequestRef.current += 1;
    }
  }, [state]);

  return (
    <>
      {state.isManuallySuspended ? <Message variant="warning">{texts.manualWarning}</Message> : null}
      <ActionForm control={control} texts={texts} codeAction={codeAction}>
        <div key={responseCount} className="flex flex-col gap-5">
          <ChoiceField
            name="plan"
            legend={texts.plan}
            choices={choicesOf(PLANS, texts.plans)}
            value={values.plan}
            error={errors.plan}
            onChoose={handleChoice}
          />
          <ChoiceField
            name="months"
            legend={texts.duration}
            choices={choicesOf(MONTHS, texts.months)}
            value={values.months}
            error={errors.months}
            onChoose={handleChoice}
          />
          <TextField
            ref={amountRef}
            id="payment-amount"
            name="amount"
            label={texts.amount}
            defaultValue={values.amount}
            error={errors.amount}
            inputMode="decimal"
            autoComplete="off"
            maxLength={40}
            textDirection="ltr"
          />
          <ChoiceField
            name="method"
            legend={texts.methodLabel}
            choices={choicesOf(METHODS, texts.methods)}
            value={values.method}
            error={errors.method}
          />
          <TextField
            id="payment-received-on"
            name="receivedOn"
            type="date"
            label={texts.receivedOn}
            defaultValue={values.receivedOn}
            error={errors.receivedOn}
            min={firstDay}
            max={lastDay}
            onChange={() => void refreshPreview()}
            textDirection="ltr"
            // Police agrandie sur petit écran : l'année tient à côté de l'icône du calendrier.
            inputClassName="@max-[20em]/admin:px-2"
          />
          <WrappingTextField
            id="payment-note"
            name="note"
            label={texts.note}
            hint={texts.noteHelp}
            defaultValue={values.note}
            error={errors.note}
            autoComplete="off"
          />
        </div>
      </ActionForm>
    </>
  );
}
