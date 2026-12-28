# Ticket 059-g — Second facteur et garde de l'administration, sans écran

- **Statut** : en cours
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-b, 059-c (059-f pour écrire au journal : sinon, la fonction d'ajout est créée ici)
- **Besoins** : décision 57.7 ; besoin 10.5 (accès réservé) ; ADR 010, partie 4
- **Recette PO** : sans objet
- **Branche** : `feature/059-g-second-facteur-admin`

## Objectif
`requireAdmin` laisse passer le seul compte désigné, avec un second facteur récent. Les fonctions de mise en place et de vérification existent, sans page.

## Critères d'acceptation
- [ ] CA1 : greffon « double vérification » de Better Auth branché, sans mot de passe. Aucune dépendance nouvelle.
- [ ] CA2 : les connexions par e-mail, Google et WhatsApp, du professionnel comme du client, ne changent pas. Tests existants verts sans modification.
- [ ] CA3 : `requireAdmin` répond « introuvable » si : `ADMIN_EMAIL` absent, personne connecté, autre compte, adresse non prouvée. Bon compte mais second facteur absent ou de plus de 2 heures : renvoi vers la vérification.
- [ ] CA4 : `requireAdmin` pour une action qui écrit : code de moins de 15 minutes, sinon nouvelle vérification.
- [ ] CA5 : mise en place seulement si `ADMIN_SETUP_ALLOWED` est posé : rend la clé, le lien `otpauth://` et les codes de secours **une seule fois**. Activée après un premier code juste. Refaire la mise en place remplace l'ancienne.
- [ ] CA6 : vérification par code ou par code de secours (utilisable une fois) ; réussite : `Session.adminVerifiedAt` posé sur cette session seulement.
- [ ] CA7 : chaque essai compte dans une limite par compte **et** par adresse IP ; au-delà, refus sans vérifier le code. Réussite, échec et mise en place vont au journal, sans le code.
- [ ] CA8 : aucune route du greffon n'est joignable depuis le navigateur.
- [ ] CA9 : `pnpm check` et `pnpm test:e2e` verts.

## Fichiers concernés
- `apps/web/src/auth/auth.ts`, `auth.test.ts`, `auth.int.test.ts` ; `apps/web/src/app/api/auth/[...all]/route.ts` (vérifier, sans ouvrir)
- Nouveaux : `apps/web/src/server/admin-guard.ts`, `apps/web/src/admin/second-factor-flow.ts`, avec leurs tests (dont intégration)
- `packages/domain/src/rate-limit/rate-limit.ts` (règles de l'administration)

## Tests attendus
Chaque refus de CA3 ; limites de temps juste avant et juste après 15 minutes et 2 heures ; deux sessions du même compte ; code déjà utilisé ; limites de débit atteintes ; compte administrateur qui est aussi professionnel : son espace s'ouvre comme avant.

## Sécurité
- Ce ticket demande une **relecture indépendante** par le `relecteur`, en plus de la revue + QA.
- Ni code, ni clé, ni code de secours dans un journal, une capture ou un message d'erreur.
- Un défaut trouvé se décrit au chef de projet, pas en détail dans cette fiche (dépôt public).

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Avec 059-h. Pas en même temps qu'un ticket qui modifie `auth.ts`.

## Textes exacts
Aucun (écran au 059-k).

## Hors périmètre
Pages `/admin` ; clé d'accès ; deuxième administrateur.

## Questions au porteur
Second facteur par application d'authentification, avec codes de secours. *Proposition : oui* (ADR 010).

## Décisions
