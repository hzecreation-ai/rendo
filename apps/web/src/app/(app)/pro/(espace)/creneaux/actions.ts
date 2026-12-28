"use server";

import { getDb } from "@rdv/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import {
  PRO_AFTER_SLOTS_PATH,
  PRO_SETTINGS_AFTER_SLOTS_PATH,
  PRO_SETTINGS_SLOTS_PATH,
  PRO_SLOTS_PATH,
} from "../../../../../auth/paths";
import {
  OPEN_VIDEO,
  type SlotsFormState,
  newRangeMode,
  readSlotsForm,
  runSlotsStep,
} from "../../../../../pro-slots/slots-flow";
import { createSlotsServices } from "../../../../../pro-slots/slots-services";
import { requireReadyPro } from "../../../../../server/pro-guard";

/**
 * Action de l'écran P3 (ticket 010) : vérifie et enregistre la semaine type et la durée, puis ouvre l'écran
 * suivant (l'agenda à la première mise en route, ticket 011-b ; les Réglages avec le message `proSlots.saved`
 * quand P3 a été ouvert depuis les Réglages, ticket 020). Le professionnel vient de la session. Elle
 * marche aussi sans JavaScript (formulaire envoyé au serveur, page renvoyée ; les cases cochées sont alors
 * appliquées ici). La formule est relue à chaque envoi (ticket 059-r, CA3).
 */
export async function saveSlotsAction(previous: SlotsFormState, formData: FormData): Promise<SlotsFormState> {
  const { professional } = await requireReadyPro();
  const services = createSlotsServices({ db: getDb(), professionalId: professional.id });
  const access = await services.readVideoAccess();
  const { draft, context } = readSlotsForm(
    formData,
    () => `n-${randomUUID().slice(0, 8)}`,
    newRangeMode(access?.video ?? OPEN_VIDEO),
  );
  const outcome = await runSlotsStep(draft, services, { access, shownVideo: previous.video });
  if (outcome.kind === "saved") {
    // BUG-057 : au retour du navigateur, l'écran est redemandé au serveur, avec les nouveaux créneaux.
    revalidatePath(context === "settings" ? PRO_SETTINGS_SLOTS_PATH : PRO_SLOTS_PATH);
    redirect(context === "settings" ? PRO_SETTINGS_AFTER_SLOTS_PATH : PRO_AFTER_SLOTS_PATH);
  }
  return outcome.state;
}
