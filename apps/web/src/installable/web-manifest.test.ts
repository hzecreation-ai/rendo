import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INSTALL_ICONS as SCRIPT_INSTALL_ICONS } from "../../scripts/build-icons.mjs";
import { buildWebManifest, INSTALLABLE_APP_METADATA, INSTALL_ICONS, WEB_MANIFEST_PATH } from "./web-manifest";

// Ticket 023, CA1 et CA4 (preuve d'installation sans Lighthouse : critères de Chrome vérifiés ici, ADR 009).
const PUBLIC_DIR = path.join(import.meta.dirname, "..", "..", "public");

describe("manifeste du site installable (ticket 023)", () => {
  const manifest = buildWebManifest();

  it("nom, description, langue : textes du PO, en français seulement", () => {
    expect(manifest.name).toBe("Rendo");
    expect(manifest.short_name).toBe("Rendo");
    expect(manifest.description).toBe("Vos rendez-vous clients en un seul endroit.");
    expect(manifest.lang).toBe("fr");
    expect(manifest.dir).toBe("ltr");
  });

  it("s'ouvre sur l'agenda, sans barre d'adresse, dans tout le site", () => {
    expect(manifest.id).toBe("/pro");
    expect(manifest.start_url).toBe("/pro");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
  });

  it("couleurs : le crème de l'identité du produit", () => {
    expect(manifest.theme_color).toBe("#f6f1e9");
    expect(manifest.background_color).toBe("#f6f1e9");
  });

  it("icônes 192 et 512, 512 masquable et 512 monochrome, chacune dans son fichier", () => {
    expect(manifest.icons).toEqual([
      { src: "/icons/rendo-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/rendo-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/rendo-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/rendo-monochrome-512.png", sizes: "512x512", type: "image/png", purpose: "monochrome" },
    ]);
    for (const icon of manifest.icons) {
      expect(existsSync(path.join(PUBLIC_DIR, icon.src)), icon.src).toBe(true);
      expect(icon.purpose).not.toContain(" ");
    }
  });

  it("la liste des icônes est celle du script qui les dessine", () => {
    expect(INSTALL_ICONS.map(({ file, size, purpose }) => ({ file, size, purpose }))).toEqual(
      SCRIPT_INSTALL_ICONS.map(({ file, size, purpose }) => ({ file, size, purpose })),
    );
  });

  it("critères d'installation de Chrome : rien qui l'empêche", () => {
    const fields = Object.keys(manifest);
    expect(fields).not.toContain("prefer_related_applications");
    expect(fields).not.toContain("related_applications");
    expect(fields).not.toContain("shortcuts");
    expect(["fullscreen", "standalone", "minimal-ui", "window-controls-overlay"]).toContain(manifest.display);
    const sizes = manifest.icons.filter((icon) => icon.purpose === "any").map((icon) => icon.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  });

  it("les pages d'où l'on installe relient le manifeste et le nom sur iPhone", () => {
    expect(INSTALLABLE_APP_METADATA).toEqual({
      manifest: WEB_MANIFEST_PATH,
      appleWebApp: { capable: true, title: "Rendo" },
    });
    expect(WEB_MANIFEST_PATH).toBe("/manifest.webmanifest");
  });
});
