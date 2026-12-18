/**
 * Changement de thème de l'écran P10 « Thème » (ticket 032-z ; ADR 007) : le professionnel choisit l'un des trois
 * thèmes ; seule la colonne `Professional.theme` de **son** compte change (CA2), jamais un rendez-vous, un lien ou
 * un texte (CA4). Ce module décide de la réponse ; la base, l'invalidation des pages et le journal lui sont
 * fournis, pour être testé sans base (`theme-flow.test.ts`). L'action serveur de la page le branche sur les vrais
 * services.
 */

/** Les trois thèmes proposés, dans l'ordre du menu (valeurs de l'énumération `Theme` de la base). */
export const PROFESSIONAL_THEMES = ["CLAY", "NIGHT_SAFFRON", "INK"] as const;

export type ProfessionalTheme = (typeof PROFESSIONAL_THEMES)[number];

/** Nom du champ envoyé par le formulaire de P10. */
export const THEME_FIELD = "theme";

/** Partie des clés `proTheme.name.*` et `proTheme.description.*` de chaque thème. */
export const THEME_MESSAGE_KEYS: Record<ProfessionalTheme, "clay" | "nightSaffron" | "ink"> = {
  CLAY: "clay",
  NIGHT_SAFFRON: "nightSaffron",
  INK: "ink",
};

export function isProfessionalTheme(value: unknown): value is ProfessionalTheme {
  return typeof value === "string" && (PROFESSIONAL_THEMES as readonly string[]).includes(value);
}

/** Thème enregistré tel qu'on l'affiche : une valeur illisible vaut Argile (`themes.md`, partie 8). */
export function shownThemeOf(stored: unknown): ProfessionalTheme {
  return isProfessionalTheme(stored) ? stored : "CLAY";
}

/** Thème demandé par le formulaire, ou `null` s'il n'est pas dans la liste (CA2 : valeur hors liste refusée). */
export function readThemeChoice(formData: FormData): ProfessionalTheme | null {
  const value = formData.get(THEME_FIELD);
  return isProfessionalTheme(value) ? value : null;
}

export interface ThemeServices {
  /** Enregistre le thème du professionnel **connecté** (jamais un autre compte, jamais autre chose). */
  saveTheme(theme: ProfessionalTheme): Promise<void>;
  /** Pages à recalculer : son espace et la page de ses clients (`/{slug}`, CA3). */
  refreshPages(): void;
  /** Journal du serveur : ni nom, ni message d'erreur de la base. */
  logError(message: string, details: Record<string, string>): void;
}

/**
 * État renvoyé à l'écran après un envoi :
 * - `idle` : rien d'envoyé encore ;
 * - `applied` : thème enregistré (`proTheme.applied`) ; `count` distingue deux réussites de suite (focus) ;
 * - `failed` : valeur refusée ou base en échec (`proTheme.error`) ; le thème enregistré n'a pas changé.
 */
export type ThemeApplyState =
  | { kind: "idle" }
  | { kind: "applied"; theme: ProfessionalTheme; count: number }
  | { kind: "failed"; count: number };

export const INITIAL_THEME_APPLY_STATE: ThemeApplyState = { kind: "idle" };

function nextCount(previous: ThemeApplyState): number {
  return previous.kind === "idle" ? 1 : previous.count + 1;
}

/**
 * Un envoi de P10 : vérification de la valeur, puis enregistrement et invalidation des pages. Le même thème que
 * l'actuel (double appui, deux onglets) ne réécrit rien mais répond « appliqué » : c'est bien le thème en place.
 */
export async function runThemeApply(
  previous: ThemeApplyState,
  choice: ProfessionalTheme | null,
  current: ProfessionalTheme,
  services: ThemeServices,
): Promise<ThemeApplyState> {
  const count = nextCount(previous);
  if (!choice) return { kind: "failed", count };
  if (choice === current) return { kind: "applied", theme: choice, count };
  try {
    await services.saveTheme(choice);
  } catch (error) {
    services.logError("P10 : thème non enregistré", {
      error: error instanceof Error ? error.name : "inconnue",
    });
    return { kind: "failed", count };
  }
  services.refreshPages();
  return { kind: "applied", theme: choice, count };
}
