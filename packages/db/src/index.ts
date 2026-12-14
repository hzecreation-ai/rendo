// Accès aux données : client Prisma et, à partir du ticket 002, couche d'accès « par professionnel ».
// Dépend de `@rdv/domain` (types) seulement (architecture, partie 4).
export { createDbClient, getDb, type DbClient } from "./client";
export { isDatabaseReachable } from "./health";
