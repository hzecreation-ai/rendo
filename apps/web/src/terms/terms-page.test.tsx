import { type AppLocale, MESSAGES } from "@rdv/i18n";
import { createTranslator } from "next-intl";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

// Revue + QA du ticket 059-p : partie « Qui vend l'abonnement » selon les réglages du vendeur (maquette, partie 5).
// Aucun serveur des tests de bout en bout n'a ces réglages vides : le HTML de la page est lu ici.
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: AppLocale; namespace: string }) =>
    createTranslator({ locale, messages: MESSAGES[locale], namespace: namespace as never }),
}));

const { TermsPage } = await import("./terms-page");

const NAME = "Exemple SARL";
const CONTACT = "contact@example.invalid";
const SECTIONS = ["essai", "formules", "fin", "changer", "arreter", "supprimer", "changements"];

async function renderPage(locale: AppLocale, sellerName: string, contactEmail: string) {
  vi.stubEnv("PRIVACY_CONTROLLER_NAME", sellerName);
  vi.stubEnv("CONTACT_EMAIL", contactEmail);
  const page = await TermsPage({ locale, isFromSubscription: false });
  const html = await new Response(await renderToReadableStream(page)).text();
  const seller = /<section aria-labelledby="vendeur".*?<\/section>/s.exec(html)?.[0] ?? null;
  return {
    html,
    sectionIds: [...html.matchAll(/<h2 id="([\w-]+)"/g)].map(([, id]) => id),
    sellerLines: seller && [...seller.matchAll(/<p>(.*?)<\/p>/gs)].map(([, line]) => line),
  };
}

describe.each(["fr", "ar"] as const)("partie « Qui vend l'abonnement », %s", (locale) => {
  const { title } = MESSAGES[locale].terms.section.seller;

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("nom et contact : les deux lignes, le contact sans lien", async () => {
    const { sectionIds, sellerLines, html } = await renderPage(locale, NAME, CONTACT);
    expect(sectionIds).toEqual(["en-bref", "vendeur", ...SECTIONS]);
    expect(sellerLines).toHaveLength(2);
    expect(sellerLines?.[0]).toContain(`<bdi dir="auto">${NAME}</bdi>`);
    expect(sellerLines?.[1]).toContain(`<bdi dir="ltr">${CONTACT}</bdi>`);
    expect(html).not.toContain("mailto:");
  });

  it.each([
    ["nom absent", "", CONTACT, CONTACT],
    ["contact absent", NAME, "", NAME],
    ["contact illisible", NAME, "pas une adresse", NAME],
  ])("%s : sa ligne est omise, l'autre reste", async (_case, sellerName, contactEmail, kept) => {
    const { sectionIds, sellerLines } = await renderPage(locale, sellerName, contactEmail);
    expect(sectionIds).toEqual(["en-bref", "vendeur", ...SECTIONS]);
    expect(sellerLines).toHaveLength(1);
    expect(sellerLines?.[0]).toContain(kept);
  });

  it("les deux absents : la partie entière disparaît, titre compris ; aucun repère affiché", async () => {
    const { html, sectionIds } = await renderPage(locale, "", "");
    expect(sectionIds).toEqual(["en-bref", ...SECTIONS]);
    expect(html.replaceAll("&#x27;", "'")).not.toContain(title);
    expect(html).not.toMatch(/\{(sellerName|contact)\}/);
    expect(html).not.toContain("\u0000");
  });
});
