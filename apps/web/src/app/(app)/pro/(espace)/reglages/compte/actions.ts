"use server";

import { getDb } from "@rdv/db";
import { redirect } from "next/navigation";
import { PRO_SETTINGS_AFTER_ACCOUNT_PATH, PRO_SETTINGS_PATH } from "../../../../../../auth/paths";
import {
  ACCOUNT_FIELD_LIMITS,
  type AccountFormState,
  type AccountFormValues,
  runAccountSave,
} from "../../../../../../pro-account/account-flow";
import { createAccountServices } from "../../../../../../pro-account/account-services";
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
  if (outcome.kind === "saved") redirect(PRO_SETTINGS_AFTER_ACCOUNT_PATH);
  if (outcome.kind === "unchanged") redirect(PRO_SETTINGS_PATH);
  return outcome.state;
}
