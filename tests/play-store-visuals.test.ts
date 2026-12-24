import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 026-b, CA1 : dimensions, format et poids des images versionnées de la fiche Play Store (exigences relevées
// dans l'aide de Google Play, `docs/play-store/visuels/LISEZMOI.md`, partie 1). Lecture directe des blocs du PNG.
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const visuals = path.join(repositoryRoot, "docs/play-store/visuels");
const KIB = 1024;
const RGB = 2;
const RGBA = 6;

const SCREENS = ["1-agenda", "2-reservation", "3-lien", "4-creneaux", "5-clients", "6-visio"];
const CAPTURES = ["ar", "fr"].flatMap((locale) => SCREENS.map((name) => `${locale}/${name}.png`));

const RULES = [
  { file: "icone-512.png", width: 512, height: 512, colorType: RGBA, maxBytes: 1024 * KIB },
  // Poids maximal non publié par Google : celui des captures.
  { file: "image-de-presentation.png", width: 1024, height: 500, colorType: RGB, maxBytes: 8 * KIB * KIB },
  ...CAPTURES.map((file) => ({ file, width: 1080, height: 1920, colorType: RGB, maxBytes: 8 * KIB * KIB })),
];

function readPng(file: string) {
  const bytes = readFileSync(path.join(visuals, file));
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  const chunks: string[] = [];
  for (let offset = 8; offset < bytes.length; offset += 12 + bytes.readUInt32BE(offset)) {
    chunks.push(bytes.toString("latin1", offset + 4, offset + 8));
  }
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    bitDepth: bytes[24],
    colorType: bytes[25],
    chunks,
    size: bytes.length,
  };
}

describe("visuels de la fiche Play Store", () => {
  it.each(RULES)("$file : $width × $height px, format et poids admis", (rule) => {
    const png = readPng(rule.file);
    expect(png).toMatchObject({
      width: rule.width,
      height: rule.height,
      bitDepth: 8,
      colorType: rule.colorType,
    });
    expect(png.size).toBeLessThanOrEqual(rule.maxBytes);
    // Dépôt public : aucune métadonnée (texte, date, Exif), et pas de transparence déclarée à part (`tRNS`).
    const extraChunks = png.chunks.filter(
      (type) => !["IHDR", "sRGB", "gAMA", "pHYs", "IDAT", "IEND"].includes(type),
    );
    expect(extraChunks).toEqual([]);
  });

  it("aucune autre image dans le dossier : toute image versionnée est contrôlée", () => {
    const images = readdirSync(visuals, { recursive: true, encoding: "utf8" })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => /\.(png|jpe?g|webp|gif)$/i.test(file));
    expect(images.sort()).toEqual(RULES.map(({ file }) => file).sort());
  });

  it("l'icône est celle de l'appli installée (ticket 023)", () => {
    const installed = path.join(repositoryRoot, "apps/web/public/icons/rendo-maskable-512.png");
    expect(readFileSync(path.join(visuals, "icone-512.png")).equals(readFileSync(installed))).toBe(true);
  });
});
