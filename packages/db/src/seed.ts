// Point d'entrée de `pnpm db:seed` : remet à neuf le jeu de démonstration dans la base DATABASE_URL
// (en local : la base `rdv` de docker-compose.yml). Lancé par `scripts/seed.mjs`.
import { createDbClient } from "./client";
import { seedDemoData } from "./demo-data";

export async function runSeed(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Le jeu de démonstration ne se charge jamais en production.");
  }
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
