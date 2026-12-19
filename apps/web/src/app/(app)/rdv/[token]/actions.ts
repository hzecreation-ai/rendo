"use server";

import {
  applyClientReplyByAccessLink,
  createJoinVideoLinkFromManageLink,
  getDb,
  hashAccessToken,
} from "@rdv/db";
import type { ReminderReply } from "@rdv/domain";
import { redirect } from "next/navigation";
import {
  type ClientAppointmentNotice,
  clientAppointmentPath,
  clientVideoPath,
  noticeAfterReply,
} from "../../../../client-appointment/client-appointment-view";
import { isVideoVisible } from "../../../../server/feature-flags";
import { notifyProfessionalAfterResponse } from "../../../../server/push/pro-push-notifier";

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
      // Ticket 024 (CA4) : le client a confirmé ou annulé depuis C4 ; le professionnel est prévenu après la réponse.
      if (result.kind === "APPLIED") {
        notifyProfessionalAfterResponse({
          event: result.status === "CONFIRMED" ? "CONFIRMED" : "CANCELLED",
          professionalId: result.professionalId,
          appointmentId: result.appointmentId,
        });
      }
    } catch (error) {
      console.error("Écran C4 : réponse du client non enregistrée", { name: (error as Error | null)?.name });
      notice = "errorFailed";
    }
  }
  const path = clientAppointmentPath(token, notice);
  if (formData.get("js") === "1") return path;
  redirect(path);
}

/**
 * « Rejoindre la visio » de l'écran C4 (ticket 022-d) : un nouveau lien `JOIN_VIDEO` pour le rendez-vous du lien
 * `MANAGE` de l'adresse (`createJoinVideoLinkFromManageLink`), puis l'écran C5 `/visio/{jeton}`. Rejoindre ne
 * change pas le statut du rendez-vous (décision 46).
 *
 * Refus (interrupteur `VIDEO_VISIBLE` éteint, fenêtre fermée entre-temps, lien plus valable…) : retour sur C4, qui
 * montre l'état du moment ; erreur de la base : retour sur C4 avec le message d'échec. Comme `replyAction` :
 * l'adresse est renvoyée au composant (champ `js`), ou la page redirige (sans JavaScript). Aucun jeton journalisé.
 */
export async function joinVideoAction(token: string, formData: FormData): Promise<string | undefined> {
  const tokenHash = hashAccessToken(token);
  let path = clientAppointmentPath(token);
  if (tokenHash && isVideoVisible()) {
    try {
      const created = await createJoinVideoLinkFromManageLink(getDb(), tokenHash, new Date());
      if (created) path = clientVideoPath(created.token);
    } catch (error) {
      console.error("Écran C4 : lien de visio non créé", { name: (error as Error | null)?.name });
      path = clientAppointmentPath(token, "errorFailed");
    }
  }
  if (formData.get("js") === "1") return path;
  redirect(path);
}
