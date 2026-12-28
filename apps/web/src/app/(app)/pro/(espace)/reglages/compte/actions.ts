"use server";

import { RecordNotFoundError, forProfessional, getDb } from "@rdv/db";
import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import {
  PRO_ACCOUNT_PATH,
  PRO_SETTINGS_AFTER_ACCOUNT_PATH,
  PRO_SETTINGS_PATH,
} from "../../../../../../auth/paths";
import { clearAuthCookies } from "../../../../../../auth/session-cookies";
import {
  ACCOUNT_FIELD_LIMITS,
  type AccountFormState,
  type AccountFormValues,
  runAccountSave,
} from "../../../../../../pro-account/account-flow";
import { createAccountServices } from "../../../../../../pro-account/account-services";
import type { DeleteAccountFormState } from "../../../../../../pro-account/delete-account-controls";
import { runAccountDeletion } from "../../../../../../pro-account/delete-account-flow";
import { areRemindersVisible } from "../../../../../../server/feature-flags";
import { requireReadyPro } from "../../../../../../server/pro-guard";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: keyof AccountFormValues): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, ACCOUNT_FIELD_LIMITS[name]) : "";
}

/**
 * Action de l'écran P11 « Votre compte » (ticket 034) : vérifie et enregistre le nom et le métier du professionnel
 * **de la session** (CA4), sans jamais toucher son lien (CA2). Un changement ramène aux Réglages avec
 * `proAccount.saved` ; sans changement, aux Réglages sans message. Elle marche aussi sans JavaScript.
 */
export async function saveAccountAction(
  _previous: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const { professional } = await requireReadyPro();
  const values: AccountFormValues = {
    displayName: formText(formData, "displayName"),
    profession: formText(formData, "profession"),
  };
  const outcome = await runAccountSave(
    values,
    { displayName: professional.displayName, profession: professional.profession },
    createAccountServices({ db: getDb(), professionalId: professional.id }),
  );
  if (outcome.kind === "saved") {
    // BUG-057 : au retour du navigateur, l'écran est redemandé au serveur, avec les nouvelles valeurs.
    revalidatePath(PRO_ACCOUNT_PATH);
    redirect(PRO_SETTINGS_AFTER_ACCOUNT_PATH);
  }
  if (outcome.kind === "unchanged") redirect(PRO_SETTINGS_PATH);
  return outcome.state;
}

/**
 * « Oui, supprimer mon compte » sur P11 (ticket 036, CA2, CA7 ; maquette P11, CA 9). Le professionnel vient de la
 * session, jamais du formulaire (CA7). Premier temps en une seule transaction (`requestAccountDeletion`) : demande
 * posée, rendez-vous à venir annulés avec leur message d'annulation, sessions et abonnements supprimés. Puis les
 * cookies de session du navigateur sont effacés et la page « en cours de suppression » s'ouvre (redirection 303 qui
 * remplace l'entrée de l'historique, aussi sans JavaScript). Échec : l'encadré reste ouvert avec `error.deleteFailed`.
 */
export async function deleteAccountAction(): Promise<DeleteAccountFormState> {
  const { professional } = await requireReadyPro();
  const outcome = await runAccountDeletion(
    {
      requestDeletion: () => forProfessional(getDb(), professional.id).requestAccountDeletion(new Date()),
      isAccountGone: (error) => error instanceof RecordNotFoundError,
      clearSessionCookies: clearAuthCookies,
      logError: (message, details) => console.error(message, details),
    },
    areRemindersVisible(),
  );
  if (outcome.kind === "failed") return { error: "deleteFailed" };
  redirect(outcome.path, RedirectType.replace);
}
