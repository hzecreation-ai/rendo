"use server";

import { RecordNotFoundError } from "@rdv/db";
import { cookies } from "next/headers";
import { RedirectType, redirect, unstable_rethrow } from "next/navigation";
import { resolveBaseURL } from "../../../../../../auth/auth";
import type { DeleteClientFormState } from "../../../../../../pro-clients/delete-client-controls";
import {
  DELETED_CLIENT_COOKIE,
  PATH_AFTER_DELETION,
  deletedClientCookieOptions,
} from "../../../../../../pro-clients/delete-client-flow";
import { agendaScopeOf } from "../../../../../../server/agenda/agenda-request-context";
import { requireReadyPro } from "../../../../../../server/pro-guard";

/**
 * « Oui, supprimer ce client » sur P8 (ticket 035, CA2 à CA5). Le professionnel vient de la session, jamais du
 * formulaire ; l'identifiant de la fiche est lié par la page et revérifié par la couche d'accès (une fiche d'un autre
 * professionnel est « introuvable », CA4). Une seule transaction (`deleteClient`) : fiche, rendez-vous, messages et
 * liens effacés, **sans message** au client (décision 50).
 *
 * Puis retour à « Vos clients » (redirection 303 qui remplace l'entrée de l'historique, aussi sans JavaScript) ; le
 * nom de la fiche suit dans un témoin d'une minute, jamais dans l'adresse. Fiche déjà supprimée (second envoi d'un
 * double appui) ou introuvable : même retour, sans message, et rien de plus n'est effacé. Base injoignable : la
 * confirmation reste ouverte avec `error.deleteFailed`.
 */
export async function deleteClientAction(clientId: string): Promise<DeleteClientFormState> {
  const { professional } = await requireReadyPro();
  try {
    const { displayName } = await agendaScopeOf(professional).deleteClient(clientId);
    (await cookies()).set(
      DELETED_CLIENT_COOKIE,
      displayName,
      deletedClientCookieOptions(resolveBaseURL(process.env).startsWith("https://")),
    );
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof RecordNotFoundError)) {
      console.error("Écran P8 : suppression du client impossible", { name: (error as Error | null)?.name });
      return { error: "deleteFailed" };
    }
  }
  redirect(PATH_AFTER_DELETION, RedirectType.replace);
}
