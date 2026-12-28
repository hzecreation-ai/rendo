/**
 * État d'un écran d'action de la fiche (ticket 059-m), partagé par le serveur et le navigateur. Tout est du texte déjà
 * prêt : le navigateur n'écrit ni ne calcule rien. Aucun import du serveur ici.
 */

/** Effet de l'action, calculé par le serveur. */
export interface ActionPreview {
  /** Empreinte de cet effet (`getShownEffectKey`), renvoyée avec l'action. */
  shownEffect: string;
  sentence: string;
  planText: string | null;
  /** Ce que l'action ferme aussitôt. */
  warnings: string[];
  /** Ce qui peut suivre. */
  infos: string[];
}

export type ActionStatus =
  | "IDLE"
  /** Champs refusés. */
  | "INVALID"
  /** Envoyé sans aperçu : il est montré, rien n'est enregistré. */
  | "PREVIEWED"
  /** La situation a changé depuis l'aperçu : rien n'est enregistré, le nouvel effet est montré. */
  | "CHANGED"
  /** Code de plus de 15 minutes. */
  | "CODE_REQUIRED"
  /** Panne, ou envoi qui n'aboutit pas. */
  | "FAILED";

export interface ActionState<Field extends string> {
  status: ActionStatus;
  /** Saisie, rendue telle quelle. */
  values: Record<Field, string>;
  errors: Partial<Record<Field, string>>;
  preview: ActionPreview | null;
  /** Clé de l'envoi : le même envoi, répété, n'enregistre qu'une fois. */
  submissionKey: string;
}

/** Champs cachés communs. */
export const SHOWN_EFFECT_FIELD = "shownEffect";
export const SUBMISSION_KEY_FIELD = "submissionKey";

export const PAYMENT_FIELDS = ["plan", "months", "amount", "method", "receivedOn", "note"] as const;
export type PaymentField = (typeof PAYMENT_FIELDS)[number];
/** `isManuallySuspended` : le paiement ne rouvrira pas les réservations. */
export type PaymentState = ActionState<PaymentField> & { isManuallySuspended: boolean };

export const VOID_FIELDS = ["reason"] as const;
export type VoidField = (typeof VOID_FIELDS)[number];
export type VoidState = ActionState<VoidField>;

/** Saisie d'un formulaire envoyé. */
export function readValues<Field extends string>(
  fields: readonly Field[],
  formData: FormData,
): Record<Field, string> {
  const entries = fields.map((field) => {
    const value = formData.get(field);
    return [field, typeof value === "string" ? value : ""] as const;
  });
  return Object.fromEntries(entries) as Record<Field, string>;
}

/** Même écran, avec la saisie et la clé qui viennent d'être envoyées. Pour les envois qui n'ont rien appris de neuf. */
export function keepSent<Field extends string, State extends ActionState<Field>>(
  previous: State,
  fields: readonly Field[],
  formData: FormData,
  status: "FAILED" | "CODE_REQUIRED",
): State {
  const submissionKey = formData.get(SUBMISSION_KEY_FIELD);
  return {
    ...previous,
    status,
    values: readValues(fields, formData),
    errors: {},
    submissionKey: typeof submissionKey === "string" ? submissionKey : previous.submissionKey,
  };
}
