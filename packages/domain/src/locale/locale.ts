/**
 * Langue des écrans et des messages : français ou arabe (décision du porteur du 2026-12-14).
 * Mêmes valeurs que l'énumération `Locale` du modèle de données (ticket 002, `schema.prisma`) ;
 * l'alignement est vérifié par `packages/db/src/domain-enums.test.ts` (ticket 038).
 */
export type Locale = "fr" | "ar";
