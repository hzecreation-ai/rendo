import { getTranslations } from "next-intl/server";
import { LoadingIndicator } from "../../../../../components/ui/loading-indicator";
import { ProMenuFrame } from "../menu-frame";

/**
 * Chargement des Réglages (maquette P9, planche 3b ; rarement vu : l'écran ne lit que le compte) : le titre, puis
 * des blocs gris à la place des lignes, et « Chargement… » lu par le lecteur d'écran.
 */
export default async function ProSettingsLoading() {
  const [t, tCommon] = await Promise.all([getTranslations("proSettings"), getTranslations("common")]);
  return (
    <ProMenuFrame current="settings">
      <main
        aria-busy="true"
        className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col gap-6 px-4 pt-4 pb-6 @min-[56em]/frame:mx-0 @min-[56em]/frame:px-10 @min-[56em]/frame:pt-8 @min-[56em]/frame:pb-10"
      >
        <h1 className="font-heading text-title leading-tight font-semibold @min-[56em]/frame:text-title-lg">
          {t("title")}
        </h1>
        <LoadingIndicator label={tCommon("loading")} />
        <div
          aria-hidden="true"
          className="flex flex-col gap-6 rounded-card border border-border bg-surface p-4 shadow-card"
        >
          {["w-[70%]", "w-[60%]", "w-[75%]", "w-[40%]"].map((width) => (
            <span key={width} className={`h-4 rounded-full bg-border ${width}`} />
          ))}
        </div>
      </main>
    </ProMenuFrame>
  );
}
