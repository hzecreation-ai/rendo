-- Ticket 037 (décision de l'architecte du 2026-12-19) : les sessions ne gardent plus l'adresse IP ni le navigateur.
-- La connexion ne les écrit plus (`apps/web/src/auth/auth.ts`) ; on vide ici les sessions déjà ouvertes.
-- Les colonnes restent : elles font partie du schéma attendu par Better Auth (champs facultatifs).
UPDATE "Session" SET "ipAddress" = NULL, "userAgent" = NULL;
