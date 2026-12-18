"use server";

import { RedirectType, redirect, unstable_rethrow } from "next/navigation";
import type { CancelFormState } from "../../../../../../pro-appointment/cancel-controls";
import { pathAfterCancellation } from "../../../../../../pro-appointment/pro-appointment-flow";
import { agendaScopeOf } from "../../../../../../server/agenda/agenda-request-context";
import { requireReadyPro } from "../../../../../../server/pro-guard";

/**
 * « Oui, annuler le rendez-vous » sur P6 (ticket 018, CA2 à CA4). Le professionnel vient de la session, jamais du
 * formulaire ; l'identifiant du rendez-vous est lié par la page et revérifié par la couche d'accès (un rendez-vous
 * d'un autre professionnel est « introuvable »). Une seule transaction (`cancelAppointmentAsProfessional`) ; puis
 * retour sur P6 avec ce qui s'est passé (redirection 303, aussi sans JavaScript ; elle remplace l'entrée de
 * l'historique), en gardant `?depuis=client` si P6 a été ouvert depuis une fiche client (ticket 019). Ni l'état précédent ni le contenu du formulaire ne servent : rien d'autre n'est lu. Base injoignable : la confirmation reste ouverte avec `error.cancelFailed`.
 */
export async function cancelAppointmentAction(
  appointmentId: string,
  fromClient: boolean,
): Promise<CancelFormState> {
  const { professional } = await requireReadyPro();
  let path: string;
  try {
    const outcome = await agendaScopeOf(professional).cancelAppointmentAsProfessional(
      appointmentId,
      new Date(),
    );
    path = pathAfterCancellation(appointmentId, outcome, fromClient);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Écran P6 : annulation impossible", { name: (error as Error | null)?.name });
    return { error: "cancelFailed" };
  }
  redirect(path, RedirectType.replace);
}
