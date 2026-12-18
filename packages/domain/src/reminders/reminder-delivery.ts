/**
 * Ce que reçoit le serveur de Meta après l'envoi d'un rappel (ticket 021-d ; architecture, partie 8.1) :
 * les statuts de livraison et l'appui sur un bouton « réponse rapide ».
 */
import type { ReminderReply } from "./reminder-reply";
import type { ReminderStatus } from "./reminder-schedule";

/** Statut de livraison annoncé par Meta pour un message envoyé. */
export type ReminderDeliveryStatus = "SENT" | "DELIVERED" | "READ" | "FAILED";

/** Rang des statuts d'un message parti : un statut ne remplace qu'un statut de rang plus bas. */
const DELIVERY_RANK: Readonly<Record<"SENT" | "DELIVERED" | "READ", number>> = {
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
};

/**
 * Nouveau statut du rappel après un statut de livraison de Meta, ou `null` s'il ne change pas (CA5).
 *
 * - Jamais de retour en arrière : `SENT` → `DELIVERED` → `READ` ; un statut en retard (`DELIVERED` reçu après
 *   `READ`) ne change rien. Meta n'envoie pas toujours ses statuts dans l'ordre.
 * - `FAILED` ne remplace que `SENT` : un message déjà reçu ou lu n'a pas échoué. Un échec est définitif.
 * - Un rappel prévu ou sauté n'a pas de message chez Meta : rien ne change.
 */
export function nextReminderStatusOnDelivery(
  current: ReminderStatus,
  incoming: ReminderDeliveryStatus,
): ReminderStatus | null {
  if (current === "PLANNED" || current === "SKIPPED" || current === "FAILED") return null;
  if (incoming === "FAILED") return current === "SENT" ? "FAILED" : null;
  return DELIVERY_RANK[incoming] > DELIVERY_RANK[current] ? incoming : null;
}

/** Libellés des deux boutons du rappel, dans toutes les langues des modèles. */
export interface ReminderReplyButtonLabels {
  confirm: readonly string[];
  cancel: readonly string[];
}

/** Charges propres possibles des boutons, si elles sont un jour déclarées à l'envoi (ticket 021-z). */
const REPLY_PAYLOADS: Readonly<Record<string, ReminderReply>> = { CONFIRM: "CONFIRM", CANCEL: "CANCEL" };

/**
 * Bouton du rappel touché par le client (CA3), ou `undefined` si ce n'est ni « Je confirme » ni « J'annule ».
 *
 * Sans charge déclarée à l'envoi, Meta met dans `payload` le **libellé** du bouton, dans la langue du modèle
 * (exemple officiel, ticket 021-a). On reconnaît donc d'abord une charge `CONFIRM` / `CANCEL`, puis le libellé, en
 * français ou en arabe, sans tenir compte des espaces autour, de la forme de l'apostrophe ni de la casse.
 */
export function readReminderReplyButton(
  button: { payload: string; text: string },
  labels: ReminderReplyButtonLabels,
): ReminderReply | undefined {
  const byPayload = REPLY_PAYLOADS[button.payload.trim().toUpperCase()];
  if (byPayload) return byPayload;
  for (const candidate of [button.payload, button.text]) {
    const label = normalizeLabel(candidate);
    if (label === "") continue;
    if (labels.confirm.some((known) => normalizeLabel(known) === label)) return "CONFIRM";
    if (labels.cancel.some((known) => normalizeLabel(known) === label)) return "CANCEL";
  }
  return undefined;
}

function normalizeLabel(label: string): string {
  return label
    .normalize("NFC")
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fr");
}
