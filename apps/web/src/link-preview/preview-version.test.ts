import { describe, expect, it } from "vitest";
import { previewImageVersion } from "./preview-version";

const NADIA = { displayName: "Nadia Tazi", theme: "CLAY", locale: "fr" } as const;

// Ticket 017, CA2 quinquies : l'adresse de l'image change avec le thème ou le nom (et la langue).
describe("version de l'adresse de l'image d'aperçu", () => {
  it("10 caractères hexadécimaux, toujours les mêmes pour les mêmes données", () => {
    expect(previewImageVersion(NADIA)).toMatch(/^[0-9a-f]{10}$/);
    expect(previewImageVersion({ ...NADIA })).toBe(previewImageVersion(NADIA));
  });

  it("change quand le thème, le nom ou la langue change", () => {
    const base = previewImageVersion(NADIA);
    expect(previewImageVersion({ ...NADIA, theme: "INK" })).not.toBe(base);
    expect(previewImageVersion({ ...NADIA, displayName: "Nadia Tazi B." })).not.toBe(base);
    expect(previewImageVersion({ ...NADIA, locale: "ar" })).not.toBe(base);
  });

  it("ne laisse pas lire le nom dans l'adresse", () => {
    expect(previewImageVersion(NADIA)).not.toMatch(/nadia|tazi/i);
  });
});
