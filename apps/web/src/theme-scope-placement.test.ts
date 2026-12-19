import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Ticket 032-b, CA2 et CA12 : un seul `ThemeScope` par page. Le jeu est posé par la mise en page de chaque groupe
 * (espace du professionnel, pages du lien, pages d'un lien personnel, pages du produit) ou par la page
 * « introuvable » ; un écran de ces groupes n'en pose jamais un second. Seule exception : la page d'exemple
 * interne, hors des groupes, qui choisit son jeu par l'adresse. Vérifié aussi dans le navigateur
 * (e2e `theme-du-professionnel.spec.ts`, `adresse-inconnue.spec.ts`).
 */
const APP_DIR = path.join(import.meta.dirname, "app");

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return filesUnder(fullPath);
    return /\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name) ? [fullPath] : [];
  });
}

const relative = (file: string) => path.relative(APP_DIR, file).replaceAll(path.sep, "/");
const read = (file: string) => readFileSync(path.join(APP_DIR, file), "utf8");
const count = (source: string, pattern: RegExp) => source.match(pattern)?.length ?? 0;

/** Fichiers qui posent le jeu, chacun une seule fois. */
const THEME_OWNERS: Record<string, RegExp> = {
  "(app)/pro/(espace)/layout.tsx": /<ThemeScope\b/g,
  "(app)/(produit)/layout.tsx": /<ThemeScope\b/g,
  "(app)/[slug]/layout.tsx": /<ThemeScope\b/g,
  "(app)/rdv/[token]/layout.tsx": /<AppointmentLinkLayout\b/g,
  "(app)/visio/[token]/layout.tsx": /<AppointmentLinkLayout\b/g,
  // Ticket 027-b : C4 ouvert depuis « Mes rendez-vous », thème du professionnel du rendez-vous.
  "(app)/mes-rendez-vous/[id]/layout.tsx": /<ThemeScope\b/g,
  "(app)/not-found.tsx": /<NotFoundView\b/g,
  // BUG-011 : la page d'erreur remplace tout ce qui est sous la mise en page racine, groupes compris.
  "(app)/error.tsx": /<ThemeScope\b/g,
  "global-not-found.tsx": /<NotFoundView\b/g,
  "(app)/exemples/elements-de-base/page.tsx": /<ThemeScope\b/g,
};

describe("un seul ThemeScope par page (CA2, CA12)", () => {
  it("chaque mise en page de groupe pose le jeu une fois", () => {
    for (const [file, pattern] of Object.entries(THEME_OWNERS)) {
      expect(count(read(file), pattern), file).toBe(1);
    }
  });

  it("aucun autre fichier de app/ ne pose de jeu (sinon : deux jeux sur la même page)", () => {
    const others = filesUnder(APP_DIR)
      .map(relative)
      .filter((file) => !(file in THEME_OWNERS))
      .filter((file) => /<(ThemeScope|NotFoundView|AppointmentLinkLayout)\b/.test(read(file)));
    // La page de présentation a ses propres mises en page racines (`LandingRoot`, ticket 033).
    expect(others).toEqual([]);
  });

  it("un aperçu de thème (menu « Thème », 032-z) ne pose ni couleur de barre ni fond de page", () => {
    const source = readFileSync(
      path.join(import.meta.dirname, "components", "theme-preview-scope.tsx"),
      "utf8",
    );
    expect(source).not.toMatch(/<meta\b|<ThemeScope\b|name="theme-color"/);
    expect(source).toMatch(/data-theme-preview/);
  });

  it("le composant de la page « introuvable » et celui des liens personnels posent chacun un seul jeu", () => {
    const components = path.join(import.meta.dirname, "components");
    for (const file of ["not-found-view.tsx", "appointment-link-layout.tsx"]) {
      expect(count(readFileSync(path.join(components, file), "utf8"), /<ThemeScope\b/g), file).toBe(1);
    }
  });
});
