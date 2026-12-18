import { getTranslations } from "next-intl/server";
import { PRO_SETTINGS_PATH } from "../../../../../../auth/paths";
import { LoadingIndicator } from "../../../../../../components/ui/loading-indicator";
import { ProMenuFrame } from "../../menu-frame";

/**
 * Chargement de P3 ouvert depuis les Réglages (ticket 020 ; maquette P3, état 3a) : la barre de retour et le titre
 * sont déjà là, des blocs gris à la place des réglages, et « Chargement… » lu par le lecteur d'écran.
 */
export default async function ProSettingsSlotsLoading() {
  const [t, tSlots, tCommon] = await Promise.all([
    getTranslations("proSettings"),
    getTranslations("proSlots"),
    getTranslations("common"),
  ]);
  return (
    <ProMenuFrame
      current="settings"
      secondary={{ backHref: PRO_SETTINGS_PATH, backLabel: t("backLabel"), title: tSlots("title") }}
    >
      <main
        aria-busy="true"
        className="mx-auto flex w-full max-w-[56.25rem] flex-1 flex-col gap-7 px-4 pt-4 pb-6 min-[56em]:px-10 min-[56em]:pt-8"
      >
        <h1 className="font-heading text-title leading-tight font-semibold min-[56em]:text-title-lg">
          {tSlots("title")}
        </h1>
        <LoadingIndicator label={tCommon("loading")} />
        <div aria-hidden="true" className="flex flex-col gap-4">
          {["w-[45%]", "w-full", "w-full", "w-[80%]"].map((width, index) => (
            <span key={index} className={`h-12 rounded-card bg-border ${width}`} />
          ))}
        </div>
      </main>
    </ProMenuFrame>
  );
}
