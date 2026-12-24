# Ticket 029-d — Relecture de sécurité

- **Statut** : à faire
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 029
- **Dépendances** : 027-x, 028-a
- **Besoins** : architecture partie 9 ; ADR 002, 005 ; points d'attention « données personnelles » du `CLAUDE.md`
- **Recette PO** : sans objet
- **Branche** : `feature/029-d-relecture-de-securite`

## Besoin (porteur)
Chaque professionnel ne voit que ses clients ; l'historique d'un client peut révéler un état de santé (`CLAUDE.md`, « Données sensibles »).

## Objectif
Chaque porte d'entrée du serveur est inventoriée, avec la preuve qu'elle est cloisonnée ; les trous deviennent des fiches `BUG-NNN`. Réalisé par le `relecteur` (lecture) ; l'inventaire et les tests manquants sont écrits par l'agent `qa`.

## Périmètre
1. **Inventaire** : routes (`route.ts`), actions serveur (`"use server"`), pages qui lisent des données, webhooks, liens personnels.
2. **Cloisonnement** : pour chacune, qui a le droit, et le test « A ne voit rien de B ».
3. **Journaux** : tout ce qui écrit au journal, dans `apps/` et `packages/`.
4. **En-têtes** de sécurité et réglages des témoins (cookies).
5. **Garde de production** du 028-a relue.

## Fichiers concernés
- `docs/tests.md` : tableau « porte d'entrée → droit → test »
- Lecture : `apps/web/src/app/`, `apps/web/src/auth/`, `apps/web/src/server/`, `apps/web/next.config.ts`, `apps/jobs/src/`, `packages/db/src/`, `packages/integrations/src/`
- Tests manquants, à côté du code testé

## Critères d'acceptation
- [ ] CA1 : l'inventaire est complet ; la méthode de recherche est écrite, pour pouvoir le refaire.
- [ ] CA2 : chaque porte qui touche des données a un test de cloisonnement cité, ou un test ajouté, ou une fiche BUG.
- [ ] CA3 : couverts explicitement : professionnel A contre B ; client contre professionnel ; client A contre client B ; sans session ; lien personnel expiré ou d'un autre usage ; identifiant deviné dans l'adresse.
- [ ] CA4 : aucun code, jeton, clé, numéro ou adresse complète dans les journaux, y compris dans les erreurs renvoyées par un service extérieur.
- [ ] CA5 : webhooks : signature vérifiée avant toute lecture, message rejoué sans effet.
- [ ] CA6 : en-têtes présents sur les pages et les réponses de données ; écarts avec l'architecture, partie 9, listés.
- [ ] CA7 : chaque défaut classé par gravité. Un défaut grave est signalé **aussitôt** au chef de projet.
- [ ] CA8 : `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
Tests d'intégration ou de bout en bout pour les trous du CA2, avec contre-épreuve : retirer le filtre fait échouer le test.

## Sécurité
**Dépôt public** : une faille exploitable ne se décrit pas dans une fiche versionnée avant d'être corrigée. La fiche BUG reste générale ; le détail passe par le rapport au chef de projet.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Compatible avec 029-a et 029-b. `docs/tests.md` : partie propre. Après 027-x et 028-a, pour relire leur code définitif.

## Conditions de vérification
Sans objet (aucun écran nouveau).

## Textes exacts
Aucun.

## Hors périmètre
- Corriger les défauts ; essai d'intrusion par un tiers ; formalité CNDP ; contrôle de `X-Forwarded-For` derrière Render, qui demande la vraie production (028).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : reprend le CA6 du 029.
- 2026-12-24, architecte : `pnpm audit`, deux alertes « high » antérieures au 029-c, rien à faire maintenant. `effect` 3.20.0 (GHSA-7589-6fvf-x4pw) : chargé seulement par la ligne de commande Prisma, pour notre propre configuration. `mysql2` 3.24.4 (GHSA-f763-mv98-7rv9) : dépendance de `prisma`, jamais utilisée avec PostgreSQL. Ni `overrides` ni montée de version. À rouvrir si une 7.x corrigée sort, si une alerte touche un chemin utilisé, ou au passage à Prisma 8.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
