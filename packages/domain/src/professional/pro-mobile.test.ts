import { describe, expect, it } from "vitest";
import { cleanPhoneInput, maskPhoneNumber } from "./phone-input";
import { groupMoroccanMobileInput, parseProMobile } from "./pro-mobile";

describe("numéro WhatsApp du professionnel (ticket 009, CA6 bis et CA6 quater)", () => {
  it("accepte les formes courantes d'un mobile marocain et les enregistre au format international", () => {
    const cases: [string, string][] = [
      ["0612345678", "+212612345678"],
      ["612345678", "+212612345678"],
      ["+212 6 12 34 56 78", "+212612345678"],
      ["00212-7.12.34.56.78", "+212712345678"],
      ["0712345678", "+212712345678"],
      ["712345678", "+212712345678"],
      ["06 61 23 45 67", "+212661234567"],
      ["06.61.23.45.67", "+212661234567"],
      ["06-61-23-45-67", "+212661234567"],
      ["661234567", "+212661234567"],
      ["+212 661234567", "+212661234567"],
      ["00212661234567", "+212661234567"],
      ["07 70 11 22 33", "+212770112233"],
      ["(06) 61 23 45 67", "+212661234567"],
      // Le 0 gardé par habitude après l'indicatif.
      ["+212 0661234567", "+212661234567"],
      // Blocs 06/07 pas encore attribués, ou attribués après les métadonnées de libphonenumber-js : acceptés sur
      // leur forme (décision de l'architecte du 2026-12-15).
      ["0683123456", "+212683123456"],
      ["0729123456", "+212729123456"],
      ["0745123456", "+212745123456"],
      ["07 90 12 34 56", "+212790123456"],
      // Numéros du jeu de démonstration (fictifs).
      ["+212600000001", "+212600000001"],
      // Indicatif sans + ni 00 (décision PO du 2026-12-15, recette).
      ["212612345678", "+212612345678"],
      ["212 7 12 34 56 78", "+212712345678"],
      ["٢١٢٦٦١٢٣٤٥٦٧", "+212661234567"],
    ];
    for (const [input, e164] of cases) {
      expect(parseProMobile(input), input).toEqual({ ok: true, e164 });
    }
  });

  it("chiffres arabes orientaux : acceptés et convertis (choix du PO du 2026-12-15)", () => {
    expect(parseProMobile("٠٦١٢٣٤٥٦٧٨")).toEqual({ ok: true, e164: "+212612345678" });
    expect(parseProMobile("۰۷ ۱۲ ۳۴ ۵۶ ۷۸")).toEqual({ ok: true, e164: "+212712345678" });
  });

  it("vide, ou seulement des espaces : EMPTY", () => {
    expect(parseProMobile("")).toEqual({ ok: false, error: "EMPTY" });
    expect(parseProMobile("   ")).toEqual({ ok: false, error: "EMPTY" });
  });

  it("trop court, trop long, avec des lettres : INVALID", () => {
    for (const input of [
      "0612",
      "06 61 23",
      "0612 345 67",
      "06123456789",
      "+2126123456789",
      "21261234567",
      "2126123456789",
      "06a2345678",
      "zéro six",
      "+",
      "--",
      "0612345678".repeat(4),
    ]) {
      expect(parseProMobile(input), input).toEqual({ ok: false, error: "INVALID" });
    }
  });

  it("fixe, autre préfixe marocain ou numéro étranger (même trop court) : NOT_MOROCCAN_MOBILE", () => {
    for (const input of [
      "0112345678",
      "0912345678",
      "+33 12",
      "0522123456",
      "05 22 12 34 56",
      "+212 522 123456",
      "+33 6 12 34 56 78",
      "0033 6 12 34 56 78",
      "+1 514 555 0101",
      "0800123456",
    ]) {
      expect(parseProMobile(input), input).toEqual({ ok: false, error: "NOT_MOROCCAN_MOBILE" });
    }
  });
});

describe("saisie du numéro, sans analyse (utilisable dans le navigateur)", () => {
  it("nettoie séparateurs, 00 et 0 après +212", () => {
    expect(cleanPhoneInput(" 06.61-23 45(67) ")).toBe("0661234567");
    expect(cleanPhoneInput("00212 6 61")).toBe("+212661");
    expect(cleanPhoneInput("+212 06 61")).toBe("+212661");
    expect(cleanPhoneInput("abc")).toBe("abc");
  });

  it("BUG-003 : retire les marques de direction, liants invisibles et espaces insécables d'un numéro collé", () => {
    const cases: [string, string][] = [
      ["\u202A06 61 23 45 67\u202C", "0661234567"],
      ["\u200E+212 6 61 23 45 67\u200E", "+212661234567"],
      ["\u200F0661234567", "0661234567"],
      ["\u2066\u2067\u2068661234567\u2069", "661234567"],
      ["\u202B\u202D\u202E0661234567", "0661234567"],
      ["\u061C\u200B\u200C\u200D\u2060\uFEFF0661234567", "0661234567"],
      ["06\u00A061\u202F23\u200745\u00A067", "0661234567"],
      ["\u200E00212\u200E 06\u200E 61", "+212661"],
      ["\u200F٠٦٦١٢٣٤٥٦٧\u200F", "0661234567"],
    ];
    for (const [input, cleaned] of cases) {
      expect(cleanPhoneInput(input), JSON.stringify(input)).toBe(cleaned);
    }
  });

  it("BUG-003 : numéro du professionnel collé avec des marques : accepté et remis en groupes", () => {
    expect(parseProMobile("\u202A06 61 23 45 67\u202C")).toEqual({ ok: true, e164: "+212661234567" });
    expect(parseProMobile("\u200F٠٦١٢٣٤٥٦٧٨\u200F")).toEqual({ ok: true, e164: "+212612345678" });
    expect(parseProMobile("\u2066+212\u00A06\u00A012\u00A034\u00A056\u00A078\u2069")).toEqual({
      ok: true,
      e164: "+212612345678",
    });
    expect(groupMoroccanMobileInput("\u202A06 61 23 45 67\u202C")).toBe("6 61 23 45 67");
    // Rien que des marques : le champ est vide pour l'œil, mais `trim` ne les retire pas.
    expect(parseProMobile("\u200E\u202A\u202C").ok).toBe(false);
  });

  it("BUG-003 (garde-fou QA) : seuls les invisibles et les séparateurs disparaissent ; chiffres, « + » et lettres restent", () => {
    // Tous les caractères du plan multilingue de base, un par un : la liste des caractères effacés est exactement
    // celle annoncée (invisibles de BUG-003, séparateurs déjà acceptés par le ticket 009).
    const invisible = [
      0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e,
    ];
    // U+FEFF est aussi retiré, mais il compte déjà comme espace pour `\s` : il est dans les séparateurs.
    invisible.push(0x2060, 0x2066, 0x2067, 0x2068, 0x2069);
    const erased: number[] = [];
    for (let codePoint = 0; codePoint <= 0xffff; codePoint += 1) {
      if (codePoint >= 0xd800 && codePoint <= 0xdfff) continue;
      const character = String.fromCharCode(codePoint);
      if (cleanPhoneInput(`1${character}2`) === "12" && !/[\s.\-\u2010-\u2015\u2212()]/u.test(character))
        erased.push(codePoint);
    }
    expect(erased).toEqual(invisible);
    // Un chiffre, oriental ou non, et le « + » ne sont jamais effacés.
    expect(cleanPhoneInput("\u202A+0123456789\u202C")).toBe("+0123456789");
    expect(cleanPhoneInput("\u200F\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669\u200F")).toBe(
      "0123456789",
    );
    expect(cleanPhoneInput("\u200E06a1\u200E")).toBe("06a1");
  });

  it("BUG-003 (garde-fou QA) : des marques invisibles ne font jamais accepter un numéro faux", () => {
    expect(parseProMobile("\u202A0512345678\u202C")).toEqual({ ok: false, error: "NOT_MOROCCAN_MOBILE" });
    expect(parseProMobile("\u202A+33 6 12 34 56 78\u202C")).toEqual({
      ok: false,
      error: "NOT_MOROCCAN_MOBILE",
    });
    expect(parseProMobile("\u202A06 12 34 56 7\u202C")).toEqual({ ok: false, error: "INVALID" });
    expect(parseProMobile("\u202A06 12 34 56 789\u202C")).toEqual({ ok: false, error: "INVALID" });
    expect(parseProMobile("\u202A06 12 34 5O 78\u202C")).toEqual({ ok: false, error: "INVALID" });
    // Les marques comptent dans la longueur maximale de la saisie (30 caractères, contrôle du serveur).
    expect(parseProMobile(`${"\u200E".repeat(21)}0612345678`)).toEqual({ ok: false, error: "INVALID" });
    expect(groupMoroccanMobileInput("\u202A0512345678\u202C")).toBe("\u202A0512345678\u202C");
  });

  it("remet en groupes un numéro qui a la forme d'un mobile, laisse le reste tel quel", () => {
    expect(groupMoroccanMobileInput("0661234567")).toBe("6 61 23 45 67");
    expect(groupMoroccanMobileInput("+212 661234567")).toBe("6 61 23 45 67");
    expect(groupMoroccanMobileInput("770112233")).toBe("7 70 11 22 33");
    expect(groupMoroccanMobileInput("06 61 23")).toBe("06 61 23");
    expect(groupMoroccanMobileInput("05 22 12 34 56")).toBe("05 22 12 34 56");
  });

  it("ne remet en groupes qu'un numéro que le serveur acceptera (maquette, point 9)", () => {
    expect(groupMoroccanMobileInput("00212-6.83.12.34.56")).toBe("6 83 12 34 56");
    expect(groupMoroccanMobileInput("٠٧٩٠١٢٣٤٥٦")).toBe("7 90 12 34 56");
    expect(groupMoroccanMobileInput("212612345678")).toBe("6 12 34 56 78");
    for (const refused of ["0912345678", "0112345678", "+33 6 12 34 56 78", "06123456789", "06a2345678"]) {
      expect(groupMoroccanMobileInput(refused), refused).toBe(refused);
      expect(parseProMobile(refused).ok, refused).toBe(false);
    }
  });

  it("masque le numéro pour les journaux", () => {
    expect(maskPhoneNumber("+212612345612")).toBe("+2126••••12");
    expect(maskPhoneNumber("+212")).toBe("••••");
    expect(maskPhoneNumber("+212612345612")).not.toContain("345");
  });
});
