// Point d'entrée de `pnpm db:seed` : remet à neuf le jeu de démonstration dans la base DATABASE_URL
// (en local : la base `rdv` de docker-compose.yml). Lancé par `scripts/seed.mjs`.
import { createDbClient } from "./client";
import { seedDemoData } from "./demo-data";

/**
 * Refuse le jeu de démonstration en production, avant toute connexion à la base. Chez Render, `NODE_ENV` n'existe pas
 * pendant la construction (où `db:seed` tourne) : il y faut l'accord explicite `DEMO_DATA=allowed`, posé sur la seule
 * recette par `render.yaml` (ticket 028-a).
 */
export function assertDemoDataAllowed(environment: Readonly<Record<string, string | undefined>>): void {
  if (environment.NODE_ENV === "production") {
    throw new Error("Le jeu de démonstration ne se charge jamais en production.");
  }
  if (environment.RENDER === "true" && environment.DEMO_DATA !== "allowed") {
    throw new Error(
      "Le jeu de démonstration est refusé chez Render sans DEMO_DATA=allowed (recette seulement, ticket 028-a).",
    );
  }
}

export async function runSeed(): Promise<void> {
  assertDemoDataAllowed(process.env);
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL n'est pas définie (voir .env.example).");
  }
  const db = createDbClient(databaseUrl);
  try {
    await seedDemoData(db);
  } finally {
    await db.$disconnect();
  }
}
