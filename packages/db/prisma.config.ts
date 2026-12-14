import path from "node:path";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Les réglages locaux sont à la racine du dépôt (`.env.local`, copié de `.env.example`).
// Une variable déjà posée dans l'environnement (CI, hébergeur) garde la priorité.
config({ path: path.resolve(import.meta.dirname, "../../.env.local"), quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Vide si DATABASE_URL n'est pas posée : `prisma generate` n'en a pas besoin,
    // `prisma migrate` échoue alors avec un message clair.
    url: process.env.DATABASE_URL ?? "",
  },
});
