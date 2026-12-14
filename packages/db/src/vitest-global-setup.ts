// Préparation commune des tests de `@rdv/db` : une base vide, toutes les migrations rejouées dessus
// (ticket 002, CA7), puis supprimée à la fin. Les tests la lisent par `inject("migratedDatabaseUrl")`.
import type { TestProject } from "vitest/node";
import { createMigratedTestDatabase, dropTestDatabase } from "./testing";

declare module "vitest" {
  export interface ProvidedContext {
    migratedDatabaseUrl: string;
  }
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const databaseUrl = await createMigratedTestDatabase();
  project.provide("migratedDatabaseUrl", databaseUrl);
  return async () => {
    await dropTestDatabase(databaseUrl);
  };
}
