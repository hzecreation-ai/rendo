import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Button, Spinner } from "../../../../components/ui/button";
import { LanguageSwitcher } from "../../../../components/ui/language-switcher";
import { Message } from "../../../../components/ui/message";
import { ThemeScope } from "../../../../components/theme-scope";
import { TextField } from "../../../../components/ui/text-field";
import { areSamplePagesEnabled } from "../../../../sample-pages";
import { DEFAULT_THEME_SET, isThemeSet } from "../../../../styles/themes/theme-sets";

const PAGE_PATH = "/exemples/elements-de-base";

/** Adresse e-mail d'exemple : une donnée, pas un texte de l'interface. */
const SAMPLE_EMAIL = "nadia.tazi@example.com";

export async function generateMetadata(): Promise<Metadata> {
  // Sans cette ligne, le titre de la page partait dans la réponse « introuvable » de la production.
  if (!areSamplePagesEnabled(process.env)) notFound();
  const t = await getTranslations("sampleElements");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-subtitle font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Page d'exemple interne (ticket 007, CA5 ; ticket 032-a, CA8) : les éléments de base dans la langue choisie,
 * dans le jeu de valeurs demandé par l'adresse (`?theme=night-saffron`, `ink`, `brand` ; `clay` par défaut,
 * et pour toute valeur inconnue). Non reliée depuis le produit ; absente en production (`sample-pages.ts`).
 * Ce choix par l'adresse n'existe que sur cette page interne : dans le produit, le thème suit le professionnel.
 */
export default async function SampleElementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!areSamplePagesEnabled(process.env)) notFound();
  const t = await getTranslations("sampleElements");
  const tCommon = await getTranslations("common");
  const requestedTheme = (await searchParams).theme;
  const theme = isThemeSet(requestedTheme) ? requestedTheme : DEFAULT_THEME_SET;
  const returnTo = theme === DEFAULT_THEME_SET ? PAGE_PATH : `${PAGE_PATH}?theme=${theme}`;

  return (
    <ThemeScope theme={theme} className="min-h-dvh font-body">
      <main className="mx-auto flex max-w-2xl flex-col gap-10 px-4 py-6 md:px-8 md:py-10">
        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-title leading-tight font-semibold md:text-title-lg">
            {t("title")}
          </h1>
          <p className="text-text-muted">{t("intro")}</p>
        </header>

        <Section id="buttons" title={t("buttons")}>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">{t("primary")}</Button>
            <Button variant="secondary">{t("secondary")}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled>
              {t("disabled")}
            </Button>
            <Button variant="primary" isLoading loadingLabel={tCommon("saving")} type="submit">
              {t("primary")}
            </Button>
          </div>
          <Button variant="primary" isBlock>
            {t("primary")}
          </Button>
        </Section>

        <Section id="fields" title={t("fields")}>
          <TextField
            id="sample-name"
            name="name"
            label={t("nameLabel")}
            hint={t("nameHint")}
            defaultValue={t("nameExample")}
            autoComplete="name"
          />
          <TextField
            id="sample-name-error"
            name="nameWithError"
            label={t("nameLabel")}
            error={t("nameError")}
            autoComplete="off"
          />
          <TextField
            id="sample-email"
            name="email"
            type="email"
            textDirection="ltr"
            label={t("emailLabel")}
            defaultValue={SAMPLE_EMAIL}
            autoComplete="email"
          />
          <TextField id="sample-long-label" name="longLabel" label={t("longLabel")} autoComplete="off" />
        </Section>

        <Section id="messages" title={t("messages")}>
          <Message variant="info">{t("info")}</Message>
          <Message variant="success">{t("success")}</Message>
          <Message variant="error">{tCommon("error.generic")}</Message>
          <p role="status" className="flex items-center gap-2 text-text-muted">
            <Spinner />
            {/* Un mot seul peut être plus large que l'écran à 200 % (police large) : il passe à la ligne. */}
            <span className="min-w-0 [overflow-wrap:anywhere]">{tCommon("loading")}</span>
          </p>
        </Section>

        <Section id="language" title={tCommon("language.label")}>
          <div>
            <LanguageSwitcher returnTo={returnTo} />
          </div>
        </Section>
      </main>
    </ThemeScope>
  );
}
