/**
 * Lecture des jetons (variables CSS) des fichiers de thème, pour les tests de complétude et de contraste
 * (ticket 032-a). Lecture volontairement simple : nos fichiers de thème ne contiennent que des blocs
 * `sélecteur { --nom: valeur; }` et des commentaires.
 */
export interface TokenBlock {
  selector: string;
  tokens: Map<string, string>;
}

export function parseTokenBlocks(css: string): TokenBlock[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: TokenBlock[] = [];
  for (const match of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const tokens = new Map<string, string>();
    for (const declaration of match[2]!.matchAll(/(--[\w-]+(?:\*)?)\s*:\s*([^;]+);/g)) {
      tokens.set(declaration[1]!, declaration[2]!.trim().replace(/\s+/g, " "));
    }
    blocks.push({ selector: match[1]!.trim(), tokens });
  }
  return blocks;
}

/** Contenu du bloc `@theme { … }` d'une feuille de style Tailwind (un seul niveau d'accolades). */
export function extractThemeBlock(css: string): string {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const match = /@theme\s*\{([^{}]*)\}/.exec(withoutComments);
  if (!match) throw new Error("bloc @theme introuvable");
  return `@theme {${match[1]}}`;
}
