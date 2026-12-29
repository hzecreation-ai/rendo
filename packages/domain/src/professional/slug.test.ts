import { describe, expect, it } from "vitest";
import {
  GENERATED_SLUG_LENGTH,
  RESERVED_SLUGS,
  SLUG_FROM_NAME_MAX_LENGTH,
  SLUG_MAX_SUFFIX,
  generateShortSlug,
  isAssignableSlug,
  isReservedSlug,
  isWellFormedSlug,
  needsNewSlug,
  pickFreeSlug,
  slugBaseFromName,
  slugCandidates,
  SLUG_MAX_LENGTH,
} from "./slug";

describe("forme d'un lien de professionnel (ticket 009, CA4 ; ticket 032-b)", () => {
  it("accepte lettres latines minuscules, chiffres et tirets", () => {
    for (const slug of ["demo-salma", "nadia", "prof-2", "a", "x".repeat(SLUG_MAX_LENGTH)]) {
      expect(isWellFormedSlug(slug), slug).toBe(true);
    }
  });

  it("refuse tout ce qui ne peut pas être un lien", () => {
    for (const text of [
      "",
      "favicon.ico",
      "robots.txt",
      "Demo-Salma",
      "-nadia",
      "nadia-",
      "na--dia",
      "nadia_tazi",
      "nadïa",
      "نادية",
      "na dia",
      "x".repeat(SLUG_MAX_LENGTH + 1),
    ]) {
      expect(isWellFormedSlug(text), text).toBe(false);
    }
  });
});

describe("mots réservés (ticket 009, CA4)", () => {
  it("refuse au moins les mots du ticket et ceux du chef de projet (2026-12-15)", () => {
    for (const word of [
      "pro",
      "ar",
      "fr",
      "en",
      "connexion",
      "rdv",
      "visio",
      "api",
      "mes-rendez-vous",
      "compte-supprime",
      "confidentialite",
      "conditions",
      "suppression-compte",
      "langue",
      "exemples",
      "robots.txt",
      "sitemap.xml",
      "_next",
      "favicon.ico",
      "opengraph-image",
      "opengraph-image-1a2b3c",
      "icon",
      "apple-icon",
    ]) {
      expect(isReservedSlug(word), word).toBe(true);
      expect(isAssignableSlug(word), word).toBe(false);
    }
  });

  it("ne refuse pas un nom ordinaire, même s'il contient un mot réservé", () => {
    for (const slug of [
      "nadia-tazi",
      "prof-de-piano",
      "iconique-studio",
      "pro-2",
      "studio-ar",
      "visionnaire",
    ]) {
      expect(isReservedSlug(slug), slug).toBe(false);
      expect(isAssignableSlug(slug), slug).toBe(true);
    }
  });

  it("chaque mot réservé bien formé serait sinon un lien valide (la liste a un sens)", () => {
    const wellFormed = [...RESERVED_SLUGS].filter(isWellFormedSlug);
    expect(wellFormed.length).toBeGreaterThan(10);
  });
});

describe("création du lien à partir du nom (ticket 009, CA4)", () => {
  it("lettres latines minuscules, chiffres et tirets ; accents retirés", () => {
    expect(slugBaseFromName("Nadia Tazi")).toBe("nadia-tazi");
    expect(slugBaseFromName("  Nadïa   TAZI ")).toBe("nadia-tazi");
    expect(slugBaseFromName("Aït-Ben O'Haddou")).toBe("ait-ben-o-haddou");
    expect(slugBaseFromName("Élodie Lefèvre & Cie")).toBe("elodie-lefevre-cie");
    expect(slugBaseFromName("Straße Œuvre Søren Łukasz")).toBe("strasse-oeuvre-soren-lukasz");
    expect(slugBaseFromName("Coach 🏋️ Sara 2")).toBe("coach-sara-2");
    expect(slugBaseFromName("Studio Atlas – Fès")).toBe("studio-atlas-fes");
  });

  it("nom sans lettre latine (arabe, emoji) : début vide, aucun candidat", () => {
    expect(slugBaseFromName("نادية التازي")).toBe("");
    expect(slugBaseFromName("🌟🌟")).toBe("");
    expect(slugCandidates("")).toEqual([]);
    expect(pickFreeSlug("نادية التازي", new Set())).toBeNull();
  });

  it("nom mêlé arabe et latin : seule la partie latine est gardée", () => {
    expect(slugBaseFromName("نادية Tazi")).toBe("tazi");
  });

  it("nom long : coupé à la fin d'un mot, jamais au-delà de la limite", () => {
    const base = slugBaseFromName("Centre de soutien scolaire Les Jardins de la Réussite – Fès");
    expect(base).toBe("centre-de-soutien-scolaire-les-jardins");
    expect(base.length).toBeLessThanOrEqual(SLUG_FROM_NAME_MAX_LENGTH);
    const oneWord = slugBaseFromName("x".repeat(60));
    expect(oneWord).toBe("x".repeat(SLUG_FROM_NAME_MAX_LENGTH));
    expect(isWellFormedSlug(slugBaseFromName(`${"a".repeat(39)}--b`))).toBe(true);
  });

  it("collision : suffixe -2, -3… ; mots réservés sautés", () => {
    expect(pickFreeSlug("Nadia Tazi", new Set())).toBe("nadia-tazi");
    expect(pickFreeSlug("Nadia Tazi", new Set(["nadia-tazi"]))).toBe("nadia-tazi-2");
    expect(pickFreeSlug("Nadia Tazi", new Set(["nadia-tazi", "nadia-tazi-2"]))).toBe("nadia-tazi-3");
    expect(pickFreeSlug("Pro", new Set())).toBe("pro-2");
    expect(pickFreeSlug("Rendez-vous Visio", new Set())).toBe("rendez-vous-visio");
  });

  it("tous les suffixes pris, ou début réservé partout : aucun candidat (lien tiré au hasard)", () => {
    const taken = new Set(slugCandidates("nadia"));
    expect(taken.size).toBe(SLUG_MAX_SUFFIX);
    expect(pickFreeSlug("Nadia", taken)).toBeNull();
    expect(pickFreeSlug("Opengraph Image", new Set())).toBeNull();
  });

  it("lien court tiré au hasard : 8 signes, lettre en tête, bien formé, non réservé", () => {
    const sequence = [0, 5, 30, 12, 7, 22, 1, 9];
    let call = 0;
    const slug = generateShortSlug((size) => (sequence[call++] ?? 0) % size);
    expect(slug).toHaveLength(GENERATED_SLUG_LENGTH);
    expect(slug).toMatch(/^[a-z]/);
    expect(isAssignableSlug(slug)).toBe(true);
    for (let i = 0; i < 200; i += 1) {
      const random = generateShortSlug((size) => Math.floor(Math.random() * size));
      expect(isWellFormedSlug(random), random).toBe(true);
      expect(random).not.toMatch(/[01ilo]/);
    }
  });
});

describe("nom corrigé pendant la mise en route : faut-il un autre lien ? (ticket 060)", () => {
  it("autre début de lien : oui, y compris d'un nom arabe à un nom latin", () => {
    expect(needsNewSlug("Nadia Tasi", "Nadia Tazi")).toBe(true);
    expect(needsNewSlug("Nadia 2", "Nadia")).toBe(true);
    expect(needsNewSlug("نادية التازي", "Nadia Tazi")).toBe(true);
  });

  it("même nom, accent, majuscule ou espace : non (CA2)", () => {
    for (const name of ["Nadia Tazi", "Nadïa Tazi", "NADIA TAZI", " nadia  tazi "]) {
      expect(needsNewSlug("Nadia Tazi", name), name).toBe(false);
    }
  });

  it("nouveau nom sans lettre latine : non (CA4)", () => {
    expect(needsNewSlug("نادية التازي", "نادية العلمي")).toBe(false);
    expect(needsNewSlug("Nadia Tazi", "نادية التازي")).toBe(false);
  });
});
