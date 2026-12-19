"use server";

import { forClientAccount, getDb } from "@rdv/db";
import type { ReminderReply } from "@rdv/domain";
import { redirect } from "next/navigation";
import { clientAccountAppointmentPath } from "../../../../client-account/client-account-paths";
import {
  type ClientAppointmentNotice,
  clientVideoPath,
  noticeAfterReply,
} from "../../../../client-appointment/client-appointment-view";
import { requireClientAccountUser } from "../../../../server/client-account-guard";
import { isVideoVisible } from "../../../../server/feature-flags";
import { notifyProfessionalAfterResponse } from "../../../../server/push/pro-push-notifier";

const REPLIES: readonly ReminderReply[] = ["CONFIRM", "CANCEL"];

/**
 * « Je confirme » ou « Oui, annuler » de C4 ouvert depuis « Mes rendez-vous » (ticket 027-b, CA3) : même effet que
 * sur `/rdv/{jeton}` (`applyClientReply`), mais l'accès vient de la **session** et du numéro prouvé du compte
 * (`forClientAccount`), jamais d'un jeton. L'identifiant vient de l'adresse (lié par la page), jamais d'un champ du
 * formulaire. Le professionnel est prévenu comme depuis le lien du rappel (ticket 024). Retour sur C4 avec le message
 * à montrer : adresse renvoyée au composant (champ `js`), ou redirection (sans JavaScript). Rendez-vous qui n'est pas
 * celui du compte : retour sur l'adresse, qui répond « introuvable ».
 */
export async function replyAction(
  appointmentId: string,
  reply: ReminderReply,
  formData: FormData,
): Promise<string | undefined> {
  const user = await requireClientAccountUser(clientAccountAppointmentPath(appointmentId));
  let notice: ClientAppointmentNotice | null = null;
  if (REPLIES.includes(reply)) {
    try {
      const result = await forClientAccount(getDb(), user.id).applyReply(appointmentId, reply, new Date());
      notice = noticeAfterReply(reply, result);
      if (result.kind === "APPLIED") {
        notifyProfessionalAfterResponse({
          event: result.status === "CONFIRMED" ? "CONFIRMED" : "CANCELLED",
          professionalId: result.professionalId,
          appointmentId: result.appointmentId,
        });
      }
    } catch (error) {
      console.error("C4 depuis C7 : réponse du client non enregistrée", {
        name: (error as Error | null)?.name,
      });
      notice = "errorFailed";
    }
  }
  const path = clientAccountAppointmentPath(appointmentId, notice);
  if (formData.get("js") === "1") return path;
  redirect(path);
}

/**
 * « Rejoindre la visio » de C4 ouvert depuis « Mes rendez-vous » (ticket 027-b ; avis de l'architecte, partie 1) : un
 * nouveau lien `JOIN_VIDEO` pour ce rendez-vous du compte, puis l'écran C5 `/visio/{jeton}` tel qu'il est. Aucun lien
 * `MANAGE` n'est créé. Refus (interrupteur `VIDEO_VISIBLE` éteint, fenêtre fermée…) : retour sur C4, qui montre l'état
 * du moment ; erreur de la base : retour avec le message d'échec. Aucun jeton journalisé.
 */
export async function joinVideoAction(
  appointmentId: string,
  formData: FormData,
): Promise<string | undefined> {
  const user = await requireClientAccountUser(clientAccountAppointmentPath(appointmentId));
  let path = clientAccountAppointmentPath(appointmentId);
  if (isVideoVisible()) {
    try {
      const created = await forClientAccount(getDb(), user.id).createJoinVideoLink(appointmentId, new Date());
      if (created) path = clientVideoPath(created.token);
    } catch (error) {
      console.error("C4 depuis C7 : lien de visio non créé", { name: (error as Error | null)?.name });
      path = clientAccountAppointmentPath(appointmentId, "errorFailed");
    }
  }
  if (formData.get("js") === "1") return path;
  redirect(path);
}
