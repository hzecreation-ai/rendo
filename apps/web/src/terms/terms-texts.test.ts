import { readFileSync } from "node:fs";
import path from "node:path";
import { MESSAGES } from "@rdv/i18n";
import { describe, expect, it } from "vitest";

// Ticket 059-p, CA1 : textes identiques, mot pour mot, à l'avis du PO, seule référence. Les espaces insécables du
// français (S-038) sont ajoutées dans l'application : elles sont ramenées à l'espace simple avant de comparer.
const PO_REVIEW = path.join(
  import.meta.dirname,
  "../../../../docs/revues/2026-12-28-conditions-abonnement-po.md",
);

type Texts = Record<string, string>;

function flatten(tree: object, prefix = ""): Texts {
  return Object.assign(
    {},
    ...Object.entries(tree).map(([key, value]) =>
      typeof value === "string" ? { [prefix + key]: value } : flatten(value as object, `${prefix}${key}.`),
    ),
  ) as Texts;
}

/** Tableaux « clé, français, arabe » des textes de la page ; l'en-tête `terms.…` donne le début des clés. */
function readReview(): { fr: Texts; ar: Texts } {
  const texts = { fr: {} as Texts, ar: {} as Texts };
  let prefix = "";
  for (const line of (readFileSync(PO_REVIEW, "utf8").split("\n## 3.")[0] ?? "").split("\n")) {
    const header = /^\| Clé \(`terms\.(.*?)…`\)/.exec(line);
    if (header) prefix = header[1] ?? "";
    const row = /^\| `([\w.]+)`.*?\| .*? \| (.*?) \| (.*?) \|$/.exec(line);
    if (!row) continue;
    texts.fr[`${prefix}${row[1]}`] = row[2] ?? "";
    texts.ar[`${prefix}${row[1]}`] = row[3] ?? "";
  }
  return texts;
}

describe("textes de la page « Conditions de l'abonnement »", () => {
  const review = readReview();

  it.each(["fr", "ar"] as const)("%s : mot pour mot ceux du PO, aucun en plus que la date", (locale) => {
    const { updatedOn, ...texts } = flatten(MESSAGES[locale].terms);
    expect(updatedOn).toMatch(/^\d{1,2} \S+ \d{4}$/);
    expect(Object.keys(review[locale]).length).toBeGreaterThan(40);
    const plain = Object.fromEntries(
      Object.entries(texts).map(([key, value]) => [key, value.replaceAll("\u00A0", " ")]),
    );
    expect(plain).toEqual(review[locale]);
  });

  it("date de mise à jour : la même dans les deux langues", () => {
    const [frDay, , frYear] = MESSAGES.fr.terms.updatedOn.split(" ");
    const [arDay, , arYear] = MESSAGES.ar.terms.updatedOn.split(" ");
    expect([arDay, arYear]).toEqual([frDay, frYear]);
  });

  it.each(["fr", "ar"] as const)("%s : aucun prix ni adresse écrits dans les textes", (locale) => {
    const all = JSON.stringify(MESSAGES[locale].terms);
    expect(all).not.toMatch(/\d\s*(DH|MAD|درهم)/i);
    expect(all).not.toMatch(/@|https?:/);
  });
});
