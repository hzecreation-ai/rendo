import { describe, expect, it, vi } from "vitest";
import { NO_PREVIEW_FONTS, PreviewFontMissingError } from "./preview-fonts";
import {
  createPreviewImageStore,
  IMMUTABLE_CACHE_CONTROL,
  type PreviewProfessional,
  previewImageResponse,
  previewSiteHost,
  professionalPreviewDrawing,
  professionalPreviewVersion,
  SHORT_CACHE_CONTROL,
} from "./preview-image-store";

const NADIA: PreviewProfessional = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "nadia-tazi",
  displayName: "Nadia Tazi",
  theme: "CLAY",
  locale: "fr",
};
const PROFESSIONAL_PNG = new Uint8Array([1]);
const GENERIC_PNG = new Uint8Array([2]);

function storeWith(renderProfessional = vi.fn(async () => PROFESSIONAL_PNG)) {
  const logFailure = vi.fn();
  const renderGeneric = vi.fn(async () => GENERIC_PNG);
  const store = createPreviewImageStore({
    siteHost: "rendo.ma",
    fontSource: NO_PREVIEW_FONTS,
    maxEntries: 2,
    renderProfessional,
    renderGeneric,
    logFailure,
  });
  return { store, renderProfessional, renderGeneric, logFailure };
}

describe("dessin de l'image d'un professionnel (ticket 017, CA2 bis, CA2 ter)", () => {
  it("thème, initiales de la pastille de C1 et sens de sa langue ; rien d'autre", () => {
    expect(professionalPreviewDrawing(NADIA, "rendo.ma")).toEqual({
      themeSet: "clay",
      initials: "NT",
      isRightToLeft: false,
      siteHost: "rendo.ma",
    });
    expect(
      professionalPreviewDrawing(
        { ...NADIA, displayName: "نادية التازي", theme: "NIGHT_SAFFRON", locale: "ar" },
        "rendo.ma",
      ),
    ).toEqual({ themeSet: "night-saffron", initials: "ن ا", isRightToLeft: true, siteHost: "rendo.ma" });
  });

  it("thème illisible : Argile", () => {
    expect(professionalPreviewDrawing({ ...NADIA, theme: "?" }, "rendo.ma").themeSet).toBe("clay");
  });
});

describe("adresse écrite dans l'image", () => {
  it("le domaine réglé du site, sinon rendo.ma", () => {
    expect(previewSiteHost({ SITE_URL: "https://rendo.ma" })).toBe("rendo.ma");
    expect(previewSiteHost({ RENDER_EXTERNAL_URL: "https://rendo-recette.onrender.com" })).toBe(
      "rendo-recette.onrender.com",
    );
    expect(previewSiteHost({})).toBe("rendo.ma");
  });
});

describe("mémoire des images (question 3 à l'architecte)", () => {
  it("une image déjà fabriquée n'est pas redessinée", async () => {
    const { store, renderProfessional } = storeWith();
    await store.professionalImage(NADIA);
    expect(await store.professionalImage(NADIA)).toEqual({ png: PROFESSIONAL_PNG, isFallback: false });
    expect(renderProfessional).toHaveBeenCalledTimes(1);
  });

  it("redessine quand le thème ou le nom change, et oublie les plus anciennes au-delà de la limite", async () => {
    const { store, renderProfessional } = storeWith();
    await store.professionalImage(NADIA);
    await store.professionalImage({ ...NADIA, theme: "INK" });
    await store.professionalImage({ ...NADIA, displayName: "Nadia T." });
    expect(renderProfessional).toHaveBeenCalledTimes(3);
    await store.professionalImage(NADIA);
    expect(renderProfessional).toHaveBeenCalledTimes(4);
  });

  it("échec de fabrication : image générique, journal sans le nom, rien gardé en mémoire (CA2 sexies)", async () => {
    const failing = vi.fn(async () => {
      throw new PreviewFontMissingError("Cairo");
    });
    const { store, logFailure, renderGeneric } = storeWith(failing);
    expect(await store.professionalImage(NADIA)).toEqual({ png: GENERIC_PNG, isFallback: true });
    expect(logFailure).toHaveBeenCalledWith({ professionalId: NADIA.id, error: "PreviewFontMissingError" });
    expect(JSON.stringify(logFailure.mock.calls)).not.toMatch(/Nadia|Tazi/);
    await store.professionalImage(NADIA);
    expect(failing).toHaveBeenCalledTimes(2);
    // L'image générique n'est dessinée qu'une fois.
    expect(renderGeneric).toHaveBeenCalledTimes(1);
  });
});

describe("réponse de /api/apercu/{slug}/{version}", () => {
  it("version à jour : l'image en PNG, gardée un an", async () => {
    const { store } = storeWith();
    const response = await previewImageResponse(NADIA, professionalPreviewVersion(NADIA), store);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe(IMMUTABLE_CACHE_CONTROL);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PROFESSIONAL_PNG);
  });

  it("ancienne version (ancien partage) : l'image actuelle, cinq minutes", async () => {
    const { store } = storeWith();
    const response = await previewImageResponse(NADIA, "0000000000", store);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(SHORT_CACHE_CONTROL);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PROFESSIONAL_PNG);
  });

  it("image impossible à dessiner : image générique, cinq minutes", async () => {
    const { store } = storeWith(
      vi.fn(async () => {
        throw new Error("moteur");
      }),
    );
    const response = await previewImageResponse(NADIA, professionalPreviewVersion(NADIA), store);
    expect(response.headers.get("cache-control")).toBe(SHORT_CACHE_CONTROL);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(GENERIC_PNG);
  });

  it("lien inconnu ou compte en suppression : 404", async () => {
    const { store, renderProfessional } = storeWith();
    expect((await previewImageResponse(null, "0000000000", store)).status).toBe(404);
    expect(renderProfessional).not.toHaveBeenCalled();
  });
});
