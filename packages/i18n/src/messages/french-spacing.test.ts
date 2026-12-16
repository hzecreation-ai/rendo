import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Ticket 041 (règle du PO, registre S-038) : en français, une ligne ne commence jamais par un signe.
// Espace insécable (U+00A0) avant « : » et « » », après « « » ; espace fine insécable (U+202F) avant « ; ! ? ».
// Exceptions : « : » suivi de « // » (adresse web) ; signe collé à un autre signe de la liste (« ?! ») :
// seul le premier porte l'espace. L'arabe n'est pas concerné.
const messagesDirectory = import.meta.dirname;

const NO_BREAK_SPACE = "\u00A0";
const NARROW_NO_BREAK_SPACE = "\u202F";
const SIGNS_WITH_SPACE_BEFORE = [":", ";", "!", "?"];

type MessageTree = { [key: string]: string | MessageTree };

/** Liste à plat des textes d'un arbre de messages, avec leur clé (`error.summary.overlap`…). */
function flattenMessages(tree: MessageTree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]): [string, string][] => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [[fullKey, value]] : flattenMessages(value, fullKey);
  });
}

/** Rend les espaces lisibles dans un message d'échec. */
function showSpaces(text: string): string {
  return text.split(NO_BREAK_SPACE).join("[U+00A0]").split(NARROW_NO_BREAK_SPACE).join("[U+202F]");
}

/** Extrait du texte autour de la position fautive, espaces rendues visibles. */
function excerpt(text: string, index: number): string {
  return showSpaces(text.slice(Math.max(0, index - 20), index + 20));
}

/** Liste des fautes d'espacement d'un texte français (vide si le texte suit la règle). */
function findSpacingErrors(text: string): string[] {
  const errors: string[] = [];
  for (let index = 0; index < text.length; index++) {
    const sign = text[index];
    const previous = index > 0 ? text[index - 1] : undefined;
    const isGluedToSign = previous !== undefined && SIGNS_WITH_SPACE_BEFORE.includes(previous);
    if (sign === ":" && text.startsWith("//", index + 1)) {
      continue;
    }
    if (sign === ":" || sign === "»") {
      if (!isGluedToSign && previous !== NO_BREAK_SPACE) {
        errors.push(`« ${sign} » sans U+00A0 avant : « ${excerpt(text, index)} »`);
      }
    } else if (sign === ";" || sign === "!" || sign === "?") {
      if (!isGluedToSign && previous !== NARROW_NO_BREAK_SPACE) {
        errors.push(`« ${sign} » sans U+202F avant : « ${excerpt(text, index)} »`);
      }
    } else if (sign === "«" && text[index + 1] !== NO_BREAK_SPACE) {
      errors.push(`« « » sans U+00A0 après : « ${excerpt(text, index)} »`);
    }
  }
  return errors;
}

const frenchFiles = readdirSync(path.join(messagesDirectory, "fr"))
  .filter((file) => file.endsWith(".json"))
  .sort();

describe("espaces insécables du français (ticket 041)", () => {
  it.each(frenchFiles)("« fr/%s » : chaque texte suit la règle", (file) => {
    const tree = JSON.parse(readFileSync(path.join(messagesDirectory, "fr", file), "utf8")) as MessageTree;
    const errors = flattenMessages(tree).flatMap(([key, text]) =>
      findSpacingErrors(text).map((error) => `fr/${file}, ${key} : ${error}`),
    );
    expect(errors).toEqual([]);
  });

  // Contre-épreuve (CA4) : la règle refuse les mauvaises espaces et accepte les bonnes.
  it.each([
    ["espace ordinaire avant « : »", "Exemple : x"],
    ["aucune espace avant « : »", "Exemple: x"],
    ["espace fine avant « : »", `Exemple${NARROW_NO_BREAK_SPACE}: x`],
    ["espace ordinaire avant « ? »", "Un compte ?"],
    ["espace insécable normale avant « ? »", `Un compte${NO_BREAK_SPACE}?`],
    ["espaces ordinaires dans les guillemets", "« oui »"],
  ])("refuse : %s", (_label, text) => {
    expect(findSpacingErrors(text)).not.toEqual([]);
  });

  it.each([
    ["espace insécable avant « : »", `Exemple${NO_BREAK_SPACE}: x`],
    ["espace fine avant « ? »", `Un compte${NARROW_NO_BREAK_SPACE}?`],
    ["espaces insécables dans les guillemets", `«${NO_BREAK_SPACE}oui${NO_BREAK_SPACE}»`],
    ["adresse web", "Voir https://rendo.ma"],
    ["signes collés : seul le premier porte l'espace", `Vraiment${NARROW_NO_BREAK_SPACE}?!`],
    ["repère de variable avant le signe", `{day}${NO_BREAK_SPACE}: une heure manque.`],
  ])("accepte : %s", (_label, text) => {
    expect(findSpacingErrors(text)).toEqual([]);
  });

  it("le message d'échec montre l'extrait fautif", () => {
    expect(findSpacingErrors("Exemple : x")).toEqual(["« : » sans U+00A0 avant : « Exemple : x »"]);
  });
});
