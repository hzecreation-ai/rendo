import type { Locale } from "@rdv/domain";
import { type AppLocale, LOCALES } from "@rdv/i18n";
import { describe, expect, it } from "vitest";

// `i18n` ne dépend d'aucun module : sa liste de langues doit rester celle du type `Locale` de `domain` (ticket 038).
type IsEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const sameLocales: IsEqual<Locale, AppLocale> = true;

describe("langues de l'interface", () => {
  it("sont les mêmes dans @rdv/i18n et @rdv/domain", () => {
    expect(sameLocales).toBe(true);
    const fromDomain: Record<Locale, true> = { fr: true, ar: true };
    expect([...LOCALES].sort()).toEqual(Object.keys(fromDomain).sort());
  });
});
