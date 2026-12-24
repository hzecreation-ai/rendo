import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PRO_SETTINGS_PATH } from "../../../../../../auth/paths";
import { requireReadyPro } from "../../../../../../server/pro-guard";
import { SlotsForm } from "../../creneaux/slots-form";
import { loadSlotsScreen } from "../../creneaux/slots-screen";
import { ProMenuFrame } from "../../menu-frame";

export async function generateMetadata(): Promise<Metadata> {
  const [t, tProduct] = await Promise.all([getTranslations("proSlots"), getTranslations("product")]);
  return { title: `${t("title")} · ${tProduct("name")}` };
}

/**
 * P3 « Vos créneaux » ouvert depuis les Réglages (ticket 020, CA2 ; reprise de la seconde moitié du CA6 du ticket
 * 010) : même formulaire que la mise en route, sans bandeau d'étape, avec `proSlots.existingUnchanged` (état 3h).
 * Écran secondaire (maquette P9, planche 3a) : sur téléphone, barre du haut avec la flèche « Retour aux réglages »
 * et sans menu du bas ; sur ordinateur, le lien « Réglages » au-dessus du titre et le menu de côté.
 * « Enregistrer » revient aux Réglages, avec le message `proSlots.saved`.
 */
export default async function ProSettingsSlotsPage() {
  const { professional } = await requireReadyPro();
  const [{ labels, initialState, locale }, t, tSlots] = await Promise.all([
    loadSlotsScreen(professional),
    getTranslations("proSettings"),
    getTranslations("proSlots"),
  ]);

  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: t("backLabel"), title: tSlots("title") }}
    >
      <SlotsForm
        labels={labels}
        initialState={initialState}
        locale={locale}
        context="settings"
        settingsBack={{ href: PRO_SETTINGS_PATH, label: t("back") }}
      />
    </ProMenuFrame>
  );
}
