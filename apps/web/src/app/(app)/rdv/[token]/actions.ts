"use server";

import { applyClientReplyByAccessLink, getDb, hashAccessToken } from "@rdv/db";
import type { ReminderReply } from "@rdv/domain";
import { redirect } from "next/navigation";
import {
  type ClientAppointmentNotice,
  clientAppointmentPath,
  noticeAfterReply,
} from "../../../../client-appointment/client-appointment-view";

const REPLIES: readonly ReminderReply[] = ["CONFIRM", "CANCEL"];

/**
 * Action de l'écran C4 (ticket 021-e, CA3) : « Je confirme » ou « Oui, annuler », pour le rendez-vous du lien
 * `MANAGE` de l'adresse. Même effet que le bouton du rappel WhatsApp, par la même fonction serveur
 * (`applyClientReply`, partagée avec 021-d). Puis retour sur C4 avec le message à montrer (`?fait=…`, `?erreur=…`) :
 * l'adresse est renvoyée au composant (champ `js`), ou la page redirige (formulaire sans JavaScript).
 *
 * Le jeton vient de l'adresse (lié par la page), jamais d'un champ du formulaire ; il n'est écrit dans aucun journal.
 * Lien plus valable : retour sur C4, qui le dit.
 */
export async function replyAction(
  token: string,
  reply: ReminderReply,
  formData: FormData,
): Promise<string | undefined> {
  const tokenHash = hashAccessToken(token);
  let notice: ClientAppointmentNotice | null = null;
  if (tokenHash && REPLIES.includes(reply)) {
    try {
      const result = await applyClientReplyByAccessLink(getDb(), tokenHash, reply, new Date());
      notice = noticeAfterReply(reply, result);
    } catch (error) {
      console.error("Écran C4 : réponse du client non enregistrée", { name: (error as Error | null)?.name });
      notice = "errorFailed";
    }
  }
  const path = clientAppointmentPath(token, notice);
  if (formData.get("js") === "1") return path;
  redirect(path);
}
