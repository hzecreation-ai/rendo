# Ticket 029-d — Relecture de sécurité

- **Statut** : revue + QA verte, à fusionner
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
- [x] CA1 : l'inventaire est complet ; la méthode de recherche est écrite, pour pouvoir le refaire.
- [x] CA2 : chaque porte qui touche des données a un test de cloisonnement cité, ou un test ajouté, ou une fiche BUG.
- [x] CA3 : couverts explicitement : professionnel A contre B ; client contre professionnel ; client A contre client B ; sans session ; lien personnel expiré ou d'un autre usage ; identifiant deviné dans l'adresse.
- [x] CA4 : aucun code, jeton, clé, numéro ou adresse complète dans les journaux, y compris dans les erreurs renvoyées par un service extérieur.
- [x] CA5 : webhooks : signature vérifiée avant toute lecture, message rejoué sans effet.
- [x] CA6 : en-têtes présents sur les pages et les réponses de données ; écarts avec l'architecture, partie 9, listés.
- [x] CA7 : chaque défaut classé par gravité. Un défaut grave est signalé **aussitôt** au chef de projet.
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

## Réalisation (relecteur et agent `qa`, 24/12/2026)
Lecture par le `relecteur`, sans modification. Inventaire vérifié par sondage et tests manquants écrits par l'agent `qa`. **Aucun trou de cloisonnement trouvé** : un compte n'atteint jamais les données d'un autre. Aucun code du produit modifié ici ; des correctifs font l'objet des fiches BUG-040 et BUG-041.

### Résultat par critère
- **CA1, CA2** : inventaire, méthode et tests cités dans `docs/tests.md`, partie 7.74. Les 61 intitulés cités ont été retrouvés dans le dépôt ; onze tests lus en entier. Reste sans test ici : l'entrée en visio sans session, traitée par BUG-040.
- **CA3** : professionnel A contre B, client contre professionnel, client A contre client B, sans session, lien expiré ou d'un autre usage, identifiant deviné : une ligne au moins pour chacun dans le tableau.
- **CA4** : aucun code, jeton, clé, numéro ni adresse complète dans ce que le code de Rendo écrit au journal. Pannes de base simulées au retour de Google et dans les trois tâches : rien non plus (T029d-07 et 08). Écart voulu : en recette, tant que `EMAIL_MODE` est au faux, le code de connexion s'écrit au journal. **Case laissée ouverte** : un point sur le journal d'une bibliothèque est transmis au chef de projet.
- **CA5** : signature vérifiée avant l'analyse et avant la base, message rejoué sans effet, pour WhatsApp et LiveKit.
- **CA6** : en-têtes présents sur les pages, les réponses de données (200 et 401) et les pages à jeton. Écarts avec l'architecture 9.3 : cookie de langue et durée écrite du cookie de réservation (BUG-041).
- **CA7** : défauts classés, transmis au chef de projet le 24/12/2026.
- **CA8** : suite complète laissée à la CI.

### Fichiers modifiés
- `docs/tests.md` : partie 7.74
- Tests d'intégration : `apps/web/src/push/push-subscription-actions.int.test.ts` (nouveau), `apps/web/src/auth/google.int.test.ts`, `apps/jobs/src/run-job-log.int.test.ts` (nouveau)
- Tests de bout en bout : `e2e/tests/helpers/action-replay.ts` (nouveau), `support/page-checks.ts`, et les specs `pro-connexion`, `supprimer-un-client`, `rendez-vous-pro`, `supprimer-son-compte`, `visio`, `home`, `agenda-jour`, `votre-rendez-vous`

### Comment tester
- Commandes de la partie 7.74.
- Sur l'appareil de test : sans objet (rien de visible).

### Résultats sur le poste
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : verts.
- Tests d'intégration ajoutés : 11 verts (6 notifications, 2 retour de Google, 3 tâches).
- Huit specs touchées, en entier (688 tests, quatre moteurs) : 639 verts, 37 sautés, 12 en échec faute de serveur LiveKit, arrêté pendant le passage. Rejoués avec LiveKit : les 12 sont verts (deux au second essai).
- Base des tests de bout en bout : instance PostgreSQL locale jetable, car l'accès à la base partagée se figeait sous la charge du poste.

**Contre-épreuves** (code cassé, puis rétabli ; `git status` vide ensuite) :

| Code cassé | Tests rouges |
|---|---|
| garde des pages et actions qui n'exige plus de session | T029d-01 à 05 |
| les deux actions croient l'identifiant reçu au lieu de la session | T029d-01 et 02, à l'étape « autre professionnel » |
| en-têtes posés sur l'accueil seulement | T029d-09 (trois tests) et `home` |
| garde des actions de notification et filtre par compte retirés | T029d-06 (5 tests sur 6 ; le sixième est le cas normal) |
| compte et jetons écrits au journal ; objet d'erreur entier dans `run-job.mjs` | T029d-07 (2 sur 2), T029d-08 (2 sur 3 : `scheduled` n'y affiche jamais l'erreur de la base) |

### Points d'attention pour la revue
- `captureAction` arrête l'envoi dans le navigateur, puis le rejoue avec d'autres cookies. Chaque test finit par le vrai envoi : sans lui, un envoi mal formé passerait pour un refus.
- La panne simulée des tâches cite exprès une adresse, un nom et un numéro dans le détail de l'erreur, comme PostgreSQL le fait pour une ligne refusée.
- Non vérifié : journaux réels de l'hébergeur et des services extérieurs ; erreurs de page non rattrapées, écrites par Next.js.

## Revue + QA (24/12/2026)

**Verdict : vert**, sous réserve de la CI (CA8). Les tests ajoutés prouvent ce qu'ils annoncent. Résultats des suites : fiche BUG-043.

### Critères d'acceptation
- CA1, CA2, CA3 : ✅ tableau de la partie 7.74 relu et mis d'accord avec le code réuni ; l'entrée en visio sans session a maintenant son test (TB040-04).
- CA4 : ✅ avec le BUG-043. Reste les erreurs de page non rattrapées, écrites par Next.js, voir ci-dessous.
- CA5, CA6, CA7 : ✅ lecture et tests cités.
- CA8 : ⚠️ suite complète en CI.

### Erreurs non rattrapées écrites par Next.js
Essayé sur une base jetable, avec l'affichage par défaut de la console :
- ligne refusée par une contrainte, doublon : aucune valeur de la ligne affichée ;
- identifiant mal formé : seul l'identifiant est cité ;
- valeur du mauvais type passée à Prisma : le message cite les valeurs. Il faut pour cela une erreur de programmation ; aucun cas trouvé dans le code, et les enregistrements de profil et de réservation rattrapent leurs erreurs.

Aucun cas concret : pas de fiche. À relire si une écriture est ajoutée sans rattraper ses erreurs.

### Relecture des tests ajoutés
- `captureAction` : l'envoi est bien arrêté avant le serveur, et chaque test finit par le vrai envoi.
- T029d-06 : garde et base réelles, seule la session est simulée.
- T029d-07 : la panne simulée n'a pas de détail ; c'est B043-01 à 03 qui prouvent le cas de la ligne citée.

### Revue de code
Bloquant, important, mineur : (aucun).

### Contre-épreuves (refaites par cette passe)
En-têtes posés sur l'accueil seulement → `home`, agenda et visio rouges ; annulation qui croit l'identifiant reçu → T029d-02 rouge. Annulées, `git diff` vide.

### Non vérifié
- Tests de visio qui demandent un serveur LiveKit (arrêté sur le poste) : CI. Les deux tests de visio du ticket sont verts sous Chromium, sautés sous WebKit.
- Journaux réels de l'hébergeur et des services extérieurs.

## Recette PO (JJ/MM/AAAA)

## PR
