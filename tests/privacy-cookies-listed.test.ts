import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 037 (avis de l'architecte du 2026-12-19, partie 1.4) : la partie « Cookies » de la page « Confidentialité »
// liste tous les cookies que le site pose. Ce test fige la liste des cookies écrits par le code : un cookie de plus
// le fait échouer, pour rappeler d'ajouter sa ligne à la page (texte relu par le PO) avant de mettre à jour ce test.
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const webSource = path.join(repositoryRoot, "apps/web/src");

/**
 * Premier argument de chaque écriture de cookie reconnue, et la ligne de la page qui le décrit
 * (`privacy.section.cookies.N`). `name` : remise à zéro des cookies de connexion à la suppression du compte (ligne 1).
 */
const LISTED_COOKIE_WRITES: Record<string, string> = {
  name: "1 (session, cookies « rendo.* » de la connexion)",
  LOCALE_COOKIE: "2 (langue)",
  BOOKING_RECEIPT_COOKIE: "3 (réservation)",
  AGENDA_VIEW_COOKIE: "4 (affichage de l'agenda)",
  DELETED_CLIENT_COOKIE: "5 (client supprimé)",
  GOOGLE_ORIGIN_COOKIE: "6 (écran de départ de Google, BUG-026)",
  LOGIN_PREFILL_COOKIE:
    "7 (numéro écrit d'avance sur C6, ticket 027-x ; ligne affichée avec le compte client)",
};

/** Écritures de cookie : `cookies().set(…)`, `cookieStore.set(…)`, `response.cookies.set(…)`, `store.set(…)`. */
const COOKIE_WRITE =
  /(?:cookies\(\)\)|\bcookies|\bcookieStore|\bstore)\.set\(\s*([A-Za-z_][A-Za-z0-9_]*|"[^"]*")/g;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = path.join(directory, entry);
    if (statSync(fullPath).isDirectory()) return sourceFiles(fullPath);
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [fullPath] : [];
  });
}

describe("cookies listés sur la page « Confidentialité »", () => {
  it("chaque cookie écrit par le site a sa ligne sur la page", () => {
    const written = new Set<string>();
    for (const file of sourceFiles(webSource)) {
      for (const match of readFileSync(file, "utf8").matchAll(COOKIE_WRITE)) written.add(match[1] ?? "");
    }
    expect([...written].sort()).toEqual(Object.keys(LISTED_COOKIE_WRITES).sort());
  });

  it("aucun cookie écrit par un script de la page (`document.cookie`)", () => {
    const offenders = sourceFiles(webSource).filter((file) =>
      readFileSync(file, "utf8").includes("document.cookie"),
    );
    expect(offenders).toEqual([]);
  });

  it.each(["fr", "ar"] as const)("%s : la page a une ligne par cookie de la liste", (locale) => {
    const messages = JSON.parse(
      readFileSync(path.join(repositoryRoot, `packages/i18n/src/messages/${locale}/privacy.json`), "utf8"),
    ) as { section: { cookies: Record<string, string> } };
    const lines = Object.keys(messages.section.cookies).filter((key) => /^\d+$/.test(key));
    expect(lines).toHaveLength(Object.keys(LISTED_COOKIE_WRITES).length);
  });
});
