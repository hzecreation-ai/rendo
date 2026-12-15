"use server";

import { getDb } from "@rdv/db";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { PRO_AFTER_SLOTS_PATH, PRO_HOME_PATH } from "../../../../../auth/paths";
import { type SlotsFormState, readSlotsForm, runSlotsStep } from "../../../../../pro-slots/slots-flow";
import { createSlotsServices } from "../../../../../pro-slots/slots-services";
import { requireReadyPro } from "../../../../../server/pro-guard";

/**
 * Où va « Enregistrer » depuis les Réglages : l'écran des Réglages arrive au ticket 020, qui remplacera cette
 * adresse (et y affichera `proSlots.saved`) ; en attendant, l'agenda provisoire.
 */
const AFTER_SLOTS_FROM_SETTINGS_PATH = PRO_HOME_PATH;

/**
 * Action de l'écran P3 (ticket 010) : vérifie et enregistre la semaine type et la durée, puis ouvre l'écran
 * suivant (l'agenda à la première mise en route, ticket 011-b). Le professionnel vient de la session. Elle
 * marche aussi sans JavaScript (formulaire envoyé au serveur, page renvoyée ; les cases cochées sont alors
 * appliquées ici).
 */
export async function saveSlotsAction(
  _previous: SlotsFormState,
  formData: FormData,
): Promise<SlotsFormState> {
  const { professional } = await requireReadyPro();
  const { draft, context } = readSlotsForm(formData, () => `n-${randomUUID().slice(0, 8)}`);
  const outcome = await runSlotsStep(
    draft,
    createSlotsServices({ db: getDb(), professionalId: professional.id }),
  );
  if (outcome.kind === "saved") {
    redirect(context === "settings" ? AFTER_SLOTS_FROM_SETTINGS_PATH : PRO_AFTER_SLOTS_PATH);
  }
  return outcome.state;
}
