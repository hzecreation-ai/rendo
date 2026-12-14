// Aides pour les tests d'intégration (importées par `@rdv/db/testing`, jamais par le code de production).

/**
 * Base des tests d'intégration : la base `rdv_test` du service `db` de docker-compose.yml.
 * Identifiants locaux du conteneur de développement, pas un secret ; la CI peut les remplacer
 * par la variable TEST_DATABASE_URL (une variable vide compte comme absente).
 */
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL || "postgresql://rdv:rdv@localhost:5433/rdv_test";

/** Adresse d'une base qui ne répond pas (port fermé), pour tester les cas d'erreur. */
export const unreachableDatabaseUrl = "postgresql://rdv:rdv@127.0.0.1:1/rdv_test";
