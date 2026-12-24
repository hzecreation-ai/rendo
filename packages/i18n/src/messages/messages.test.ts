import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES } from "../locales";
import { MESSAGES } from "./index";

// Ticket 007, CA2 : chaque clé existe dans les deux langues, et chaque fichier d'écran est déclaré.
const messagesDirectory = import.meta.dirname;

type MessageTree = { [key: string]: string | MessageTree };

/** Liste à plat des clés d'un arbre de messages (`language.fr`, `error.generic`…). */
function flattenKeys(tree: MessageTree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [fullKey] : flattenKeys(value, fullKey);
  });
}

function namespaceFiles(locale: string): string[] {
  return readdirSync(path.join(messagesDirectory, locale))
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.replace(/\.json$/, ""))
    .sort();
}

function readNamespace(locale: string, namespace: string): MessageTree {
  return JSON.parse(readFileSync(path.join(messagesDirectory, locale, `${namespace}.json`), "utf8"));
}

describe("messages fr / ar", () => {
  it("les deux langues ont les mêmes fichiers d'écran", () => {
    expect(namespaceFiles("ar")).toEqual(namespaceFiles("fr"));
  });

  it("chaque fichier d'écran est déclaré dans messages/index.ts", () => {
    for (const locale of LOCALES) {
      expect(Object.keys(MESSAGES[locale]).sort()).toEqual(namespaceFiles(locale));
    }
  });

  it.each(namespaceFiles("fr"))(
    "« %s » : aucune clé n'existe dans une langue et pas dans l'autre",
    (namespace) => {
      const frKeys = flattenKeys(readNamespace("fr", namespace)).sort();
      const arKeys = flattenKeys(readNamespace("ar", namespace)).sort();
      const missingInAr = frKeys.filter((key) => !arKeys.includes(key));
      const missingInFr = arKeys.filter((key) => !frKeys.includes(key));
      expect({ missingInAr, missingInFr }).toEqual({ missingInAr: [], missingInFr: [] });
    },
  );

  it.each(namespaceFiles("fr"))("« %s » : aucun texte vide", (namespace) => {
    for (const locale of LOCALES) {
      const tree = readNamespace(locale, namespace);
      const empty = flattenKeys(tree).filter((key) => {
        const value = key.split(".").reduce<MessageTree | string | undefined>((node, part) => {
          return typeof node === "object" ? node[part] : undefined;
        }, tree);
        return typeof value !== "string" || value.trim() === "";
      });
      expect(empty, `${locale}/${namespace}.json`).toEqual([]);
    }
  });

  // Ticket 016-c (CI de la PR #32) : en arabe, le « # » d'un pluriel est mis en forme par `Intl.NumberFormat("ar")`
  // du navigateur, qui écrit « ٣ » dans WebKit et Safari mais « 3 » dans Chrome. L'appli écrit partout les
  // chiffres occidentaux (`ar-MA-u-nu-latn`) : le nombre s'écrit donc `{n}` (copié tel quel), jamais `#`.
  it.each(namespaceFiles("ar"))(
    "« %s » : aucun « # » de pluriel en arabe (chiffres occidentaux)",
    (namespace) => {
      const tree = readNamespace("ar", namespace);
      const withPound = flattenKeys(tree).filter((key) => {
        const value = key.split(".").reduce<MessageTree | string | undefined>((node, part) => {
          return typeof node === "object" ? node[part] : undefined;
        }, tree);
        return typeof value === "string" && value.includes("#");
      });
      expect(withPound, `ar/${namespace}.json`).toEqual([]);
    },
  );

  // BUG-037 : « روندو » dans tous les titres d'onglet arabes. Exceptions : titres bilingues (page introuvable, page
  // hors ligne), qui gardent « Rendo » pour les deux langues.
  it("titres d'onglet : aucun « Rendo » en lettres latines en arabe", () => {
    const bilingual = ["notFound.metaTitleBilingual", "offline.pageTitle"];
    const textAt = (key: string) =>
      key.split(".").reduce<unknown>((node, part) => (node as MessageTree)[part], MESSAGES.ar);
    const titles = flattenKeys(MESSAGES.ar as MessageTree).filter((key) => /(page|meta)\.?title/i.test(key));
    expect(titles).toEqual(expect.arrayContaining(bilingual));
    const latin = titles.filter((key) => String(textAt(key)).includes("Rendo"));
    expect(latin.sort()).toEqual(bilingual);
  });

  it("la détection d'une clé manquante fonctionne (contre-épreuve)", () => {
    const frKeys = flattenKeys({ a: "x", b: { c: "y" } });
    const arKeys = flattenKeys({ a: "x" });
    expect(frKeys.filter((key) => !arKeys.includes(key))).toEqual(["b.c"]);
  });
});
