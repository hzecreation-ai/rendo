import { describe, expect, it } from "vitest";
import type { PreviewProfessional } from "./preview-image-store";
import { professionalPreviewVersion } from "./preview-image-store";
import { genericOpenGraph, professionalOpenGraph } from "./preview-metadata";

const ORIGIN = "https://rendo.ma";
const NADIA: PreviewProfessional & { profession: string } = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "nadia-tazi",
  displayName: "Nadia Tazi",
  profession: "Professeure de mathématiques",
  theme: "CLAY",
  locale: "fr",
};

// Ticket 017, CA1 : balises de `/{slug}` dans la langue du professionnel.
describe("balises d'aperçu du lien d'un professionnel", () => {
  it("en français, avec métier", () => {
    expect(professionalOpenGraph(NADIA, ORIGIN)).toEqual({
      type: "website",
      siteName: "Rendo",
      title: "Nadia Tazi · Prendre rendez-vous",
      description: "Professeure de mathématiques. Choisissez votre créneau et réservez en ligne.",
      url: "https://rendo.ma/nadia-tazi",
      locale: "fr_MA",
      images: [
        {
          url: `https://rendo.ma/api/apercu/nadia-tazi/${professionalPreviewVersion(NADIA)}`,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: "Initiales de Nadia Tazi aux couleurs de sa page",
        },
      ],
    });
  });

  it("sans métier : la phrase commence par « Choisissez », sans point ni espace en tête", () => {
    expect(professionalOpenGraph({ ...NADIA, profession: "" }, ORIGIN).description).toBe(
      "Choisissez votre créneau et réservez en ligne.",
    );
  });

  it("un métier qui finit par un point n'en reçoit pas un second", () => {
    expect(professionalOpenGraph({ ...NADIA, profession: "Coach sportif." }, ORIGIN).description).toBe(
      "Coach sportif. Choisissez votre créneau et réservez en ligne.",
    );
  });

  it("en arabe, avec et sans métier ; le nom du produit reste « Rendo »", () => {
    const yasmine = {
      ...NADIA,
      slug: "yasmine",
      displayName: "ياسمين التازي",
      profession: "مستشارة في التوجيه الدراسي",
      theme: "INK",
      locale: "ar",
    };
    const tags = professionalOpenGraph(yasmine, ORIGIN);
    expect(tags.title).toBe("ياسمين التازي · حجز موعد");
    expect(tags.description).toBe("مستشارة في التوجيه الدراسي. اختاروا موعدكم واحجزوا عبر الإنترنت.");
    expect(tags.siteName).toBe("Rendo");
    expect(tags).toMatchObject({ locale: "ar_MA" });
    expect(tags.images).toEqual([
      expect.objectContaining({ alt: "الأحرف الأولى من اسم ياسمين التازي بألوان صفحة الحجز" }),
    ]);
    expect(professionalOpenGraph({ ...yasmine, profession: " " }, ORIGIN).description).toBe(
      "اختاروا موعدكم واحجزوا عبر الإنترنت.",
    );
  });

  it("aucune adresse avec paramètre, aucun numéro (CA4)", () => {
    const text = JSON.stringify(professionalOpenGraph(NADIA, ORIGIN));
    expect(text).not.toMatch(/\?|\+212|declaredPhone/);
  });
});

// Ticket 017, CA3 : lien inconnu.
describe("balises d'aperçu génériques", () => {
  it("titre « Rendo », accroche validée, image générique", () => {
    expect(genericOpenGraph("fr", ORIGIN)).toEqual({
      type: "website",
      siteName: "Rendo",
      title: "Rendo",
      description:
        "Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit.",
      url: "https://rendo.ma/",
      locale: "fr_MA",
      images: [
        {
          url: "https://rendo.ma/api/apercu/rendo",
          width: 1200,
          height: 630,
          type: "image/png",
          alt: "Logo de Rendo",
        },
      ],
    });
    expect(genericOpenGraph("ar", ORIGIN)).toMatchObject({ title: "Rendo", locale: "ar_MA" });
  });
});
