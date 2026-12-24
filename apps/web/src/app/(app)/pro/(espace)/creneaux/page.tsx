import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PRO_PROFILE_FROM_SLOTS_PATH } from "../../../../../auth/paths";
import { requireReadyPro } from "../../../../../server/pro-guard";
import { SETUP_STEP_COUNT, SetupHeader } from "../setup-header";
import { SlotsForm } from "./slots-form";
import { loadSlotsScreen } from "./slots-screen";

export async function generateMetadata(): Promise<Metadata> {
  const [t, tProduct] = await Promise.all([getTranslations("proSlots"), getTranslations("product")]);
  return { title: `${t("title")} · ${tProduct("name")}` };
}

/**
 * Écran P3 « Vos créneaux » (ticket 010 ; maquette `p3-vos-creneaux.md`) : durée d'un rendez-vous, propositions
 * prêtes à cocher, semaine du lundi au dimanche avec, pour chaque plage, visio ou sur place. Deuxième étape de la
 * mise en route ; « Enregistrer » ouvre l'agenda. Les plages déjà enregistrées sont reprises, avec les cases des
 * propositions qu'elles contiennent. Aucune mention de fuseau (décisions 25 et 26). Ouvert depuis les Réglages,
 * P3 a sa propre adresse (`/pro/reglages/creneaux`, ticket 020).
 */
export default async function ProSlotsPage() {
  const { professional } = await requireReadyPro();
  const [{ labels, initialState, locale }, tSetup, tSettings, tProduct] = await Promise.all([
    loadSlotsScreen(professional),
    getTranslations("proSetup"),
    getTranslations("proSettings"),
    getTranslations("product"),
  ]);

  return (
    <>
      <SetupHeader
        current={2}
        stepLabel={tSetup("step", { current: 2, total: SETUP_STEP_COUNT, name: tSetup("stepName.slots") })}
        signOutLabel={tSettings("logout.label")}
        productName={tProduct("name")}
        locale={locale}
      />
      <SlotsForm
        labels={labels}
        initialState={initialState}
        locale={locale}
        context="setup"
        backHref={PRO_PROFILE_FROM_SLOTS_PATH}
      />
    </>
  );
}
