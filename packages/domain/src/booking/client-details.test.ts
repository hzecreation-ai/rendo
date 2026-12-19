import { describe, expect, it } from "vitest";
import {
  isClientPhoneInputEmpty,
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_PHONE_INITIAL_VALUE,
  checkClientName,
  normalizeClientName,
} from "./client-details";
import { formatClientPhone, isMoroccanE164, parseClientPhone } from "./client-phone";

describe("nom du client sur C2 (ticket 015, CA1 ter)", () => {
  it("est obligatoire, nettoyé, et compte au plus 60 caractères", () => {
    expect(CLIENT_NAME_MAX_LENGTH).toBe(60);
    expect(checkClientName(normalizeClientName(""))).toBe("nameRequired");
    expect(checkClientName(normalizeClientName("   \n\t "))).toBe("nameRequired");
    expect(checkClientName(normalizeClientName("S"))).toBeNull();
    expect(checkClientName("a".repeat(60))).toBeNull();
    expect(checkClientName("a".repeat(61))).toBe("nameTooLong");
  });

  it("accepte toutes les écritures, et un mélange", () => {
    for (const name of ["Salma Bennani", "سلمى بناني", "Maman de Yasmine", "Adam بناني"]) {
      expect(checkClientName(normalizeClientName(name))).toBeNull();
    }
    expect(normalizeClientName("  Salma   Bennani \n")).toBe("Salma Bennani");
  });

  it("compte comme maxlength du navigateur : un emoji compte pour deux", () => {
    expect(checkClientName(`${"a".repeat(59)}😀`)).toBe("nameTooLong");
  });
});

describe("numéro WhatsApp du client (ticket 015, CA1 quater, tableau des numéros)", () => {
  it("le champ arrive avec « +212 » suivi d'une espace", () => {
    expect(CLIENT_PHONE_INITIAL_VALUE).toBe("+212 ");
  });

  it("accepte les saisies du tableau et les enregistre au format international", () => {
    const cases: [string, string][] = [
      ["+212 6 12 34 56 78", "+212612345678"],
      ["0612345678", "+212612345678"],
      ["+212 0612345678", "+212612345678"],
      ["00212 612345678", "+212612345678"],
      ["+212 7 01 23 45 67", "+212701234567"],
      ["٠٦١٢٣٤٥٦٧٨", "+212612345678"],
      ["۰۶۱۲۳۴۵۶۷۸", "+212612345678"],
      ["+212 ٦١٢٣٤٥٦٧٨", "+212612345678"],
      ["+33 6 45 12 98 70", "+33645129870"],
      ["+1 514 555 0199", "+15145550199"],
      ["0033 6 45 12 98 70", "+33645129870"],
      ["+212 (6) 12-34.56.78", "+212612345678"],
      // Blocs 06/07 récents : même règle de forme que le professionnel (S-028).
      ["+212 683 12 34 56", "+212683123456"],
    ];
    for (const [input, e164] of cases) {
      expect(parseClientPhone(input), input).toEqual({ ok: true, e164 });
    }
  });

  it("refuse les saisies du tableau (un seul message, invalidPhone)", () => {
    for (const input of [
      "+212 6 12 34",
      "+212 5 22 12 34 56",
      "0522123456",
      "+212 8 12 34 56 78",
      "abc",
      "+212 ",
      "+212",
      "",
      "+33 6 45",
      "+999 123456789",
      "+212 6 12 34 56 78 9",
      "1".repeat(31),
    ]) {
      expect(parseClientPhone(input), input).toEqual({ ok: false });
    }
  });

  // BUG-003 : un numéro copié depuis WhatsApp ou les contacts d'un téléphone en arabe porte souvent des marques de
  // direction invisibles (U+200E, U+200F, U+202A…U+202E, U+2066…U+2069) ; elles font refuser un numéro juste.
  // Corrigé dans `cleanPhoneInput`.
  it("BUG-003 : marques de direction invisibles autour d'un numéro collé : ignorées", () => {
    for (const input of [
      "‪+212 6 12 34 56 78‬",
      "‎+212 6 12 34 56 78",
      "+212612345678‏",
      "⁦+212 6 12 34 56 78⁩",
      // Les mêmes, écrites en échappements pour être lisibles, et les autres marques.
      "\u202A+212 6 12 34 56 78\u202C",
      "\u202B+212 6 12 34 56 78\u202C",
      "\u202D+212 6 12 34 56 78\u202C",
      "\u202E+212 6 12 34 56 78\u202C",
      "\u2067+212 6 12 34 56 78\u2069",
      "\u2068+212 6 12 34 56 78\u2069",
      "\u200F\u200E+212\u200E 6\u200E 12\u200E 34\u200E 56\u200E 78",
      "\u061C+212 6 12 34 56 78",
      "\uFEFF+212 6 12 34 56 78\u200B",
      "\u2060+212\u200D612345678\u200C",
      // Espaces insécables entre les groupes.
      "+212\u00A06\u00A012\u00A034\u00A056\u00A078",
      "+212\u202F6\u202F12\u202F34\u202F56\u202F78",
      "\u202A06\u00A012\u00A034\u00A056\u00A078\u202C",
      // Chiffres arabes orientaux entourés de marques (téléphone réglé en arabe).
      "\u200F٠٦١٢٣٤٥٦٧٨\u200F",
      "\u2066+٢١٢ ٦ ١٢ ٣٤ ٥٦ ٧٨\u2069",
    ]) {
      expect(parseClientPhone(input), JSON.stringify(input)).toEqual({ ok: true, e164: "+212612345678" });
    }
  });

  it("BUG-003 : numéro étranger collé avec des marques : accepté ; marques seules : refusé", () => {
    expect(parseClientPhone("\u202A+33 6 12 34 56 78\u202C")).toEqual({ ok: true, e164: "+33612345678" });
    expect(parseClientPhone("\u200E\u200F\u202A\u202C")).toEqual({ ok: false });
    expect(parseClientPhone("\u202A+212 6 12 34\u202C")).toEqual({ ok: false });
  });

  it("BUG-003 (garde-fou QA) : des marques invisibles ne font jamais accepter un numéro faux", () => {
    for (const input of [
      "\u202A0512345678\u202C", // fixe marocain
      "\u202A+212 5 12 34 56 78\u202C",
      "\u200F06 12 34 56 7\u200F", // trop court
      "\u200F06 12 34 56 789\u200F", // trop long
      "\u2066+33 6 12 34\u2069", // étranger incomplet
      "\u202A06 12 34 5O 78\u202C", // lettre O au lieu d'un zéro
      "\u202A+212 6 12 34 56 78\u202C+", // « + » au milieu
    ]) {
      expect(parseClientPhone(input), JSON.stringify(input)).toEqual({ ok: false });
    }
  });
});

describe("numéro redit sur C3 (ticket 015, CA7 bis)", () => {
  it("groupé par des espaces, au format international", () => {
    expect(formatClientPhone("+212612345678")).toBe("+212 6 12 34 56 78");
    expect(formatClientPhone("+212790123456")).toBe("+212 7 90 12 34 56");
    expect(formatClientPhone("+33645129870")).toBe("+33 6 45 12 98 70");
    expect(formatClientPhone("+15145550199")).toBe("+1 514 555 0199");
  });
});

describe("numéro du client sur C6 (ticket 027-a)", () => {
  it.each(["", "  ", "+", "+212", "+212 ", " +212\u00A0", "00212"])("« %s » : rien de tapé", (raw) => {
    expect(isClientPhoneInputEmpty(raw)).toBe(true);
  });

  it.each(["+212 6", "0612345678", "+33 6 45 12 98 70", "abc"])("« %s » : quelque chose de tapé", (raw) => {
    expect(isClientPhoneInputEmpty(raw)).toBe(false);
  });

  it("numéro marocain ou étranger (plafond des codes vers l'étranger)", () => {
    expect(isMoroccanE164("+212612345678")).toBe(true);
    expect(isMoroccanE164("+33645129870")).toBe(false);
    expect(isMoroccanE164("+15145550199")).toBe(false);
  });
});
