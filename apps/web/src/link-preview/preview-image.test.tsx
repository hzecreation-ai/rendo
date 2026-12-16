import { existsSync } from "node:fs";
import path from "node:path";
import { initialsOf } from "@rdv/domain";
import { describe, expect, it, vi } from "vitest";
import { BRAND_PREVIEW_COLORS } from "../styles/themes/brand-image";
import { PREVIEW_IMAGE_PALETTES, type ProfessionalThemeSet } from "../styles/themes/preview-image-colors";
import { decodePng } from "./png-test-reader";
import {
  createFilePreviewFontSource,
  NO_PREVIEW_FONTS,
  PREVIEW_FONT_DIRECTORY,
  PREVIEW_FONT_FAMILIES,
  PreviewFontMissingError,
  previewFontFamily,
} from "./preview-fonts";
import { renderGenericPreviewPng, renderProfessionalPreviewPng } from "./preview-image";

/** Poids maximal retenu pour WhatsApp (ticket 017, CA2 : Meta écrit 600 Ko ; marge à 300 Ko). */
const MAX_PREVIEW_BYTES = 300 * 1024;
const THEMES = Object.keys(PREVIEW_IMAGE_PALETTES) as ProfessionalThemeSet[];
const FONTS = createFilePreviewFontSource();
const SITE_HOST = "rendo.ma";

// Repères de la planche (apercu-du-lien.html, à l'échelle) : colonnes de créneaux à 68 px des bords, deuxième
// forme centrée sur la hauteur de l'image ; pastille de 300 px au centre.
const START_SLOT_CENTER = { x: 68 + 96, y: 315 };
const END_SLOT_CENTER = { x: 1200 - 68 - 96, y: 315 };
const FIRST_SLOT_CENTER_Y = 315 - 60 - 28;

/** Fichiers des polices de la famille présents dans `assets/og-fonts`. */
function hasFontFiles(family: keyof typeof PREVIEW_FONT_FAMILIES): boolean {
  const { regular, semiBold } = PREVIEW_FONT_FAMILIES[family];
  return [regular, semiBold].every((file) => existsSync(path.join(PREVIEW_FONT_DIRECTORY, file)));
}

function drawing(themeSet: ProfessionalThemeSet, displayName: string, isRightToLeft: boolean) {
  return { themeSet, initials: initialsOf(displayName), isRightToLeft, siteHost: SITE_HOST };
}

/** Limites gauche et droite de la pastille sur la ligne du milieu (entre les deux colonnes de créneaux). */
function avatarBounds(
  image: ReturnType<typeof decodePng>,
  avatarColor: string,
): { left: number; right: number } {
  let left = -1;
  let right = -1;
  for (let x = 270; x < 930; x += 1) {
    if (image.colorAt(x, 180) === avatarColor) {
      if (left < 0) left = x;
      right = x;
    }
  }
  return { left, right };
}

describe("image d'aperçu d'un professionnel (ticket 017, CA2, CA2 bis, CA2 quater, CA6)", () => {
  for (const themeSet of THEMES) {
    for (const isRightToLeft of [false, true]) {
      const language = isRightToLeft ? "ar" : "fr";
      it(`${themeSet}, ${language} : PNG de 1200 × 630 sous 300 Ko, aux couleurs du thème`, async () => {
        const png = await renderProfessionalPreviewPng(drawing(themeSet, "Nadia Tazi", isRightToLeft), FONTS);
        expect(png.byteLength).toBeLessThanOrEqual(MAX_PREVIEW_BYTES);
        const image = decodePng(png);
        expect({ width: image.width, height: image.height }).toEqual({ width: 1200, height: 630 });

        const palette = PREVIEW_IMAGE_PALETTES[themeSet];
        expect(image.colorAt(20, 400)).toBe(palette.background);
        // Filet safran de 16 px en haut, seulement dans Nuit et safran.
        expect(image.colorAt(600, 8)).toBe(palette.topBand ?? palette.background);
        expect(image.colorAt(600, 20)).toBe(palette.background);
        // La deuxième forme de la colonne de début est pleine ; à gauche en français, à droite en arabe.
        const [filled, empty] = isRightToLeft
          ? [END_SLOT_CENTER, START_SLOT_CENTER]
          : [START_SLOT_CENTER, END_SLOT_CENTER];
        expect(image.colorAt(filled.x, filled.y)).toBe(palette.slotFilled);
        expect(image.colorAt(empty.x, empty.y)).toBe(palette.slotBackground);
        expect(image.colorAt(filled.x, FIRST_SLOT_CENTER_Y)).toBe(palette.slotBackground);
        // Bord des formes de créneaux (4 px) : couleur du bord des champs.
        expect(image.colorAt(empty.x, empty.y - 28)).toBe(palette.slotBorder);
        // Pastille de 300 px au centre, entière dans le carré central (pixels 285 à 915).
        expect(image.colorAt(600 - 140, 315)).toBe(palette.avatarBackground);
        const bounds = avatarBounds(image, palette.avatarBackground);
        expect(bounds.left).toBeGreaterThanOrEqual(285);
        expect(bounds.right).toBeLessThanOrEqual(915);
        expect(image.colorAt(600 - 160, 315)).toBe(palette.background);
        // Les initiales sont dessinées dans la pastille, de sa couleur de texte.
        let initialsPixels = 0;
        for (let x = 470; x < 730; x += 2) {
          for (let y = 260; y < 370; y += 2)
            if (image.colorAt(x, y) === palette.avatarText) initialsPixels += 1;
        }
        expect(initialsPixels).toBeGreaterThan(100);
      });
    }
  }

  it("arrondis du thème à l'échelle : Argile 144 px, Nuit et safran rond, Encre 48 px", async () => {
    const corner = async (themeSet: ProfessionalThemeSet) =>
      decodePng(await renderProfessionalPreviewPng(drawing(themeSet, "Nadia Tazi", false), FONTS)).colorAt(
        450 + 30,
        165 + 30,
      );
    // À 30 px du coin de la pastille : hors de l'arrondi pour Encre, dans l'arrondi pour Argile et Nuit et safran.
    expect(await corner("ink")).toBe(PREVIEW_IMAGE_PALETTES.ink.avatarBackground);
    expect(await corner("clay")).toBe(PREVIEW_IMAGE_PALETTES.clay.background);
    expect(await corner("night-saffron")).toBe(PREVIEW_IMAGE_PALETTES["night-saffron"].background);
  });

  it("un nom d'un seul mot, très long, ou sans lettre : même image, sans erreur", async () => {
    for (const name of ["Nadia", "Fatima-Zahra Bennani El Idrissi Alaoui Mernissi Benkirane", "-"]) {
      const png = await renderProfessionalPreviewPng(drawing("clay", name, false), FONTS);
      expect(decodePng(png).width).toBe(1200);
    }
  });

  it("des initiales d'un alphabet qu'aucune police ne connaît ne sont pas dessinées (image de secours)", async () => {
    await expect(renderProfessionalPreviewPng(drawing("clay", "Анна Петрова", false), FONTS)).rejects.toThrow(
      PreviewFontMissingError,
    );
  });

  it("sans la police du thème, des initiales arabes ne sont pas dessinées : jamais de police cherchée sur Internet", async () => {
    await expect(
      renderProfessionalPreviewPng(drawing("clay", "نادية التازي", true), NO_PREVIEW_FONTS),
    ).rejects.toThrow(PreviewFontMissingError);
  });

  it("sans la police du thème, même des initiales latines ne sont pas dessinées (pas de police par défaut)", async () => {
    await expect(
      renderProfessionalPreviewPng(drawing("clay", "Nadia Tazi", false), NO_PREVIEW_FONTS),
    ).rejects.toThrow(PreviewFontMissingError);
  });

  // Revue + QA du 2026-12-16 : la première initiale arabe est à droite (ordre de lecture), dans chaque thème.
  for (const themeSet of THEMES) {
    it(`${themeSet} : la première initiale arabe est à droite de la seconde`, async () => {
      const palette = PREVIEW_IMAGE_PALETTES[themeSet];
      /** Pixels de la couleur des initiales, moitié gauche et moitié droite, hors des coins arrondis de la pastille. */
      const halves = async (initials: string) => {
        const image = decodePng(
          await renderProfessionalPreviewPng(
            { themeSet, initials, isRightToLeft: true, siteHost: SITE_HOST },
            FONTS,
          ),
        );
        const count = { left: 0, right: 0 };
        for (let x = 452; x < 748; x += 1) {
          for (let y = 216; y < 414; y += 2) {
            if (image.colorAt(x, y) === palette.avatarText) count[x < 600 ? "left" : "right"] += 1;
          }
        }
        return count;
      };
      // « ن » est bien plus petit que « س » : chaque lettre seule donne sa taille, puis on regarde où elle est.
      const noon = await halves("ن");
      const seen = await halves("س");
      const noonSize = noon.left + noon.right;
      const seenSize = seen.left + seen.right;
      expect(seenSize).toBeGreaterThan(noonSize * 1.2);
      const pair = await halves("ن س");
      expect(Math.abs(pair.right - noonSize)).toBeLessThan(Math.abs(pair.right - seenSize));
      expect(Math.abs(pair.left - seenSize)).toBeLessThan(Math.abs(pair.left - noonSize));

      // BUG-006, revue + QA : nom mêlé, sens de la première initiale (comme `dir="auto"` de la pastille de la
      // page). « M ن » (« M » d'abord) : « M » à gauche ; « ن M » (« ن » d'abord) : « ن » à droite, donc « M » à
      // gauche aussi.
      const em = await halves("M");
      const emSize = em.left + em.right;
      expect(Math.abs(emSize - noonSize)).toBeGreaterThan(noonSize * 0.2);
      for (const mixed of ["M ن", "ن M"]) {
        const sides = await halves(mixed);
        expect(Math.abs(sides.left - emSize), mixed).toBeLessThan(Math.abs(sides.left - noonSize));
        expect(Math.abs(sides.right - noonSize), mixed).toBeLessThan(Math.abs(sides.right - emSize));
      }
    });
  }

  // Revue + QA du 2026-12-16 (bloquant) : le moteur d'image demande à Google Fonts toute lettre absente de la
  // police du thème (Ɣ, Ɛ de l'alphabet amazigh latin ; ڭ, ݣ du « g » marocain ; Ẓ dans Cairo), en envoyant les
  // initiales dans l'adresse. Corrigé : seules les lettres de la table `cmap` de la police du thème sont dessinées.
  it("aucune police n'est cherchée sur Internet, quelles que soient les initiales acceptées", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("réseau interdit"));
    try {
      for (const themeSet of THEMES) {
        for (const initials of ["ƔT", "Ɛ", "ẒA", "ڭ ن", "ݣ ب"]) {
          await renderProfessionalPreviewPng(
            { themeSet, initials, isRightToLeft: false, siteHost: SITE_HOST },
            FONTS,
          ).catch((error: unknown) => {
            // Refuser de dessiner (image générique) est accepté ; aller chercher une police ne l'est pas.
            expect(error).toBeInstanceOf(PreviewFontMissingError);
          });
          // Le moteur charge son propre code par une adresse `data:` au premier dessin (rien ne sort) : seules
          // les autres adresses comptent, sinon le test dépend de l'ordre (il échouait lancé seul).
          const networkCalls = fetchSpy.mock.calls
            .map(([url]) => String(url))
            .filter((url) => !url.startsWith("data:"));
          expect(networkCalls, `${themeSet} « ${initials} »`).toEqual([]);
        }
      }
    } finally {
      fetchSpy.mockRestore();
    }
  });

  for (const themeSet of THEMES) {
    const family = previewFontFamily(themeSet, "arabic");
    it.skipIf(!hasFontFiles(family))(
      `${themeSet}, nom arabe « نادية التازي » : initiales arabes dans la pastille, sous 300 Ko`,
      async () => {
        const png = await renderProfessionalPreviewPng(drawing(themeSet, "نادية التازي", true), FONTS);
        expect(png.byteLength).toBeLessThanOrEqual(MAX_PREVIEW_BYTES);
        const image = decodePng(png);
        const palette = PREVIEW_IMAGE_PALETTES[themeSet];
        expect(image.colorAt(END_SLOT_CENTER.x, END_SLOT_CENTER.y)).toBe(palette.slotFilled);
        let initialsPixels = 0;
        for (let x = 470; x < 730; x += 2) {
          for (let y = 240; y < 390; y += 2)
            if (image.colorAt(x, y) === palette.avatarText) initialsPixels += 1;
        }
        expect(initialsPixels).toBeGreaterThan(50);
      },
    );
  }
});

describe("image générique du produit (ticket 017, CA3)", () => {
  it("PNG de 1200 × 630 sous 300 Ko : fond crème, symbole prune, sans aucune donnée", async () => {
    const png = await renderGenericPreviewPng(SITE_HOST, FONTS);
    expect(png.byteLength).toBeLessThanOrEqual(MAX_PREVIEW_BYTES);
    const image = decodePng(png);
    expect({ width: image.width, height: image.height }).toEqual({ width: 1200, height: 630 });
    expect(image.colorAt(20, 20)).toBe(BRAND_PREVIEW_COLORS.background);
    let markPixels = 0;
    for (let x = 490; x < 710; x += 2) {
      for (let y = 100; y < 400; y += 2)
        if (image.colorAt(x, y) === BRAND_PREVIEW_COLORS.mark) markPixels += 1;
    }
    expect(markPixels).toBeGreaterThan(200);
  });

  it("se dessine même sans aucun fichier de police (image de secours)", async () => {
    const png = await renderGenericPreviewPng(SITE_HOST, NO_PREVIEW_FONTS);
    expect(decodePng(png).width).toBe(1200);
  });
});
