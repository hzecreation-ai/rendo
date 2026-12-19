import { MESSAGES } from "@rdv/i18n";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErrorPage from "./error";

// BUG-011 : toute erreur imprévue d'une page du site montre une page traduite, au vouvoiement, au lieu de la page
// de Next.js en anglais (« This page couldn't load »). Textes fournis par la mise en page du groupe.

function render(locale: "fr" | "ar"): string {
  const messages = MESSAGES[locale];
  // Apostrophes écrites `&#x27;` par React : remises telles quelles pour comparer aux textes.
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={{ errorPage: messages.errorPage, common: { retry: messages.common.retry } }}
    >
      <ErrorPage error={new TypeError("Failed to fetch")} retry={() => {}} />
    </NextIntlClientProvider>,
  ).replaceAll("&#x27;", "'");
}

describe("page d'erreur (BUG-011)", () => {
  it("en français : titre, phrase, « Réessayer », identité du produit", () => {
    const html = render("fr");
    expect(html).toContain("<h1");
    expect(html).toContain(MESSAGES.fr.errorPage.title);
    expect(html).toContain(MESSAGES.fr.errorPage.text);
    expect(html).toContain(`<title>${MESSAGES.fr.errorPage.metaTitle}</title>`);
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Réessayer<\/button>/);
    expect(html).toContain('data-theme="brand"');
  });

  it("en arabe : les textes arabes", () => {
    const html = render("ar");
    expect(html).toContain(MESSAGES.ar.errorPage.title);
    expect(html).toContain(MESSAGES.ar.errorPage.text);
    expect(html).toContain(MESSAGES.ar.common.retry);
  });

  it("aucun détail de l'erreur ni texte anglais à l'écran", () => {
    for (const locale of ["fr", "ar"] as const) {
      const html = render(locale);
      expect(html).not.toContain("Failed to fetch");
      expect(html).not.toMatch(/couldn't load|Reload|Something went wrong/i);
    }
  });
});
