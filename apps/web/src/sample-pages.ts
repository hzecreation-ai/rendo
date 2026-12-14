/**
 * Pages d'exemple internes (ticket 007, CA5) : visibles en développement (`pnpm dev`) et quand
 * `ENABLE_SAMPLE_PAGES=1` (tests de bout en bout, revue). Partout ailleurs, et donc en production, elles
 * répondent « introuvable ». Lu à chaque requête, pas à la construction du site.
 */
export function areSamplePagesEnabled(env: { NODE_ENV?: string; ENABLE_SAMPLE_PAGES?: string }): boolean {
  return env.NODE_ENV === "development" || env.ENABLE_SAMPLE_PAGES === "1";
}
