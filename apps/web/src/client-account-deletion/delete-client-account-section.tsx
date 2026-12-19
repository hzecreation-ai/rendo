import { findProfessionalByUserId, getDb } from "@rdv/db";
import { getTranslations } from "next-intl/server";
import { getSessionUser } from "../auth/server";
import { deleteClientAccountAction } from "./delete-client-account-action";
import { DeleteClientAccountControls } from "./delete-client-account-controls";
import {
  isDeleteClientAccountConfirmRequested,
  withDeleteConfirmClosed,
  withDeleteConfirmOpen,
} from "./delete-client-account-flow";

/**
 * Point d'entrée de la suppression du compte client sur C7 (ticket 027-c) : à placer **à la fin** du groupe
 * « Votre compte », sous « Se déconnecter » (maquette C7, parties 2 et 6). Composant serveur : il lit les textes et
 * l'action ; C7 lui donne son adresse actuelle (`pagePath`, avec ses paramètres) et ceux de la requête (`?supprimer`
 * ouvre l'encadré sans JavaScript).
 *
 * Rien n'est rendu pour un compte qui porte un espace professionnel (CA4, revue + QA du 2026-12-19) : il supprime
 * son compte depuis P11 (ticket 036) ; l'action refuse aussi un envoi forgé.
 *
 * La page qui l'affiche garde la règle d'accès de C7 (interrupteur `CLIENT_ACCOUNT_VISIBLE`, session du client) ;
 * l'action la vérifie de nouveau de son côté.
 */
export async function DeleteClientAccountSection({
  pagePath,
  searchParams,
}: {
  pagePath: string;
  searchParams: Readonly<Record<string, string | string[] | undefined>>;
}) {
  const user = await getSessionUser();
  if (!user || (await findProfessionalByUserId(getDb(), user.id))) return null;
  const t = await getTranslations("clientAppointments");
  return (
    <DeleteClientAccountControls
      labels={{
        action: t("deleteAccount"),
        question: t("deleteConfirm.question"),
        effect: t("deleteConfirm.effect"),
        kept: t("deleteConfirm.kept"),
        askPro: t("deleteConfirm.askPro"),
        yes: t("deleteConfirm.yes"),
        no: t("deleteConfirm.no"),
        deleting: t("deleting"),
        deleteFailed: t("error.deleteFailed"),
      }}
      initialOpen={isDeleteClientAccountConfirmRequested(searchParams)}
      openHref={withDeleteConfirmOpen(pagePath)}
      closeHref={withDeleteConfirmClosed(pagePath)}
      action={deleteClientAccountAction}
    />
  );
}
