import { getLocale, getTranslations } from "next-intl/server";

/**
 * Choix de la langue (maquette « Éléments de base », partie 5) : deux langues seulement, donc un simple lien
 * qui affiche l'autre langue, écrit dans cette langue (« العربية » sur une page française, « Français » sur
 * une page arabe), avec `lang` et `hreflang` pour que le lecteur d'écran le prononce juste.
 * Sans JavaScript : le lien passe par `/langue`, qui retient le choix (cookie) et revient à `returnTo`.
 * Un lien simple, et non `<Link>` de Next.js : aucun préchargement ne doit changer la langue à l'insu.
 *
 * Libellé dans la police du système (`--font-system`, ticket 032-b, CA10), dans tous les jeux : un seul mot dans
 * l'autre alphabet ne fait pas télécharger le fichier de cet alphabet de la police du thème (23 à 31 Ko).
 */
export async function LanguageSwitcher({ returnTo }: { returnTo: string }) {
  const locale = await getLocale();
  const t = await getTranslations("common.language");
  const otherLocale = locale === "fr" ? "ar" : "fr";
  const href = `/langue?vers=${otherLocale}&retour=${encodeURIComponent(returnTo)}`;

  return (
    <a
      href={href}
      lang={otherLocale}
      hrefLang={otherLocale}
      className="inline-flex min-h-12 items-center px-1 font-[family-name:var(--font-system)] font-semibold text-primary-text underline underline-offset-[3px]"
    >
      {t(otherLocale)}
    </a>
  );
}
