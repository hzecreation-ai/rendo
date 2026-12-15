"use server";

import { getDb } from "@rdv/db";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { BACK_FROM_SLOTS_PARAM, BACK_FROM_SLOTS_VALUE } from "../../../../../auth/back-from-slots";
import { PRO_AFTER_PROFILE_PATH } from "../../../../../auth/paths";
import {
  PROFILE_FIELD_LIMITS,
  type ProfileFormState,
  type ProfileFormValues,
  runProfileStep,
} from "../../../../../pro-profile/profile-flow";
import { createProfileServices } from "../../../../../pro-profile/profile-services";
import { requireProfileStep } from "../../../../../server/pro-guard";

/** Texte d'un champ du formulaire, borné (rien d'énorme ne part vers la base ou les journaux). */
function formText(formData: FormData, name: keyof ProfileFormValues): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, PROFILE_FIELD_LIMITS[name]) : "";
}

/**
 * Action de l'écran P2 (ticket 009) : vérifie et enregistre le nom, le métier et le numéro déclaré, crée le lien,
 * puis ouvre l'écran suivant. Le compte vient de la session ; un profil déjà complet n'est pas réécrit (CA6). Elle
 * marche aussi sans JavaScript (formulaire envoyé au serveur, page renvoyée).
 */
export async function saveProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const { user } = await requireProfileStep({
    isBackFromSlots: formData.get(BACK_FROM_SLOTS_PARAM) === BACK_FROM_SLOTS_VALUE,
  });
  const requestLocale = await getLocale();
  const locale = isLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;

  const values: ProfileFormValues = {
    displayName: formText(formData, "displayName"),
    profession: formText(formData, "profession"),
    phone: formText(formData, "phone"),
  };
  const outcome = await runProfileStep(
    values,
    createProfileServices({ db: getDb(), userId: user.id, locale }),
  );
  if (outcome.kind === "saved") redirect(PRO_AFTER_PROFILE_PATH);
  return outcome.state;
}
