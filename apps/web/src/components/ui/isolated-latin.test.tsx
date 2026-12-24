import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isolateLatin } from "./isolated-latin";

// BUG-034 : le point final d'une phrase arabe reste hors du mot latin isolé, sinon il s'affiche du mauvais côté.

/** Balisage rendu en arabe ; le texte lu, balises retirées, est toujours celui du fichier de traduction (CA3). */
function htmlOf(text: string): string {
  const html = renderToStaticMarkup(<>{isolateLatin(text, true)}</>);
  expect(html.replace(/<[^>]+>/g, "")).toBe(text);
  return html;
}

describe("isolateLatin", () => {
  it.each(["Rendo", "Google", "iPhone", "Safari"])("laisse le point final hors de « %s » (CA1)", (word) => {
    expect(htmlOf(`لا يطلبها ${word}.`)).toBe(`لا يطلبها <bdi dir="ltr">${word}</bdi>.`);
  });

  it("laisse dehors le point suivi d'une autre phrase, même en lettres latines, et les points de suspension", () => {
    expect(htmlOf("عبر Google. أعيدوا")).toBe('عبر <bdi dir="ltr">Google</bdi>. أعيدوا');
    expect(htmlOf("عبر Google. Rendo")).toBe('عبر <bdi dir="ltr">Google</bdi>. <bdi dir="ltr">Rendo</bdi>');
    expect(htmlOf("عبر Google...")).toBe('عبر <bdi dir="ltr">Google</bdi>...');
  });

  it("garde un point intérieur dans le mot (CA2)", () => {
    expect(htmlOf("عبر cndp.ma.")).toBe('عبر <bdi dir="ltr">cndp.ma</bdi>.');
    expect(htmlOf("(iOS 16.4 أو أحدث).")).toBe('(<bdi dir="ltr">iOS 16.4</bdi> أو أحدث).');
  });

  it("garde une suite de mots latins, avec ou sans chiffre, d'un seul tenant (CA2)", () => {
    expect(htmlOf("من إصدار Exemple SARL، المسؤول")).toBe(
      'من إصدار <bdi dir="ltr">Exemple SARL</bdi>، المسؤول',
    );
    expect(htmlOf("على iPhone 16.")).toBe('على <bdi dir="ltr">iPhone 16</bdi>.');
  });

  it("garde un trait d'union intérieur dans le mot (revue + QA)", () => {
    expect(htmlOf("عبر Wi-Fi.")).toBe('عبر <bdi dir="ltr">Wi-Fi</bdi>.');
  });

  it("laisse dehors les autres signes, avec un mot au début ou au milieu de la phrase (revue + QA)", () => {
    expect(htmlOf("Rendo: هل فتحتم Safari؟")).toBe(
      '<bdi dir="ltr">Rendo</bdi>: هل فتحتم <bdi dir="ltr">Safari</bdi>؟',
    );
    expect(htmlOf("اختاروا «Rendo».")).toBe('اختاروا «<bdi dir="ltr">Rendo</bdi>».');
    expect(htmlOf("(Google أو Apple)!؟")).toBe(
      '(<bdi dir="ltr">Google</bdi> أو <bdi dir="ltr">Apple</bdi>)!؟',
    );
  });

  it("rend tels quels un texte français et un texte sans mot latin (CA3)", () => {
    expect(isolateLatin("Ouvrez Rendo dans Safari.", false)).toBe("Ouvrez Rendo dans Safari.");
    expect(isolateLatin("تُحذف بعد 7 أيام.", true)).toBe("تُحذف بعد 7 أيام.");
  });
});
