"use server";

import { getDb } from "@rdv/db";
import { revalidatePath } from "next/cache";
import { PRO_HOME_PATH } from "../../../../../../auth/paths";
import {
  type ThemeApplyState,
  readThemeChoice,
  runThemeApply,
  shownThemeOf,
} from "../../../../../../pro-theme/theme-flow";
import { createThemeServices } from "../../../../../../pro-theme/theme-services";
import { requireReadyPro } from "../../../../../../server/pro-guard";

/**
 * Action de l'écran P10 « Thème » (ticket 032-z) : enregistre le thème choisi pour le professionnel **de la
 * session** (CA2 ; le formulaire n'envoie que le thème), puis recalcule (CA3) :
 * - tout son espace (`/pro`, mise en page comprise) : la réponse de l'action porte déjà l'espace dans le nouveau
 *   thème, qui change sans rechargement ;
 * - la page de ses clients (`/{slug}`) : elle s'affiche dans le nouveau thème à l'ouverture suivante.
 * Aucun rendez-vous, aucun lien, aucun texte n'est touché (CA4).
 */
export async function applyThemeAction(
  previous: ThemeApplyState,
  formData: FormData,
): Promise<ThemeApplyState> {
  const { professional } = await requireReadyPro();
  return runThemeApply(
    previous,
    readThemeChoice(formData),
    shownThemeOf(professional.theme),
    createThemeServices({
      db: getDb(),
      professionalId: professional.id,
      refreshPages() {
        revalidatePath(PRO_HOME_PATH, "layout");
        revalidatePath(`/${professional.slug}`);
      },
    }),
  );
}
