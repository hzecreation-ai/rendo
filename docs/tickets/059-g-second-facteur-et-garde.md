# Ticket 059-g — Second facteur et garde de l'administration, sans écran

- **Statut** : en revue (revue + QA verte)
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-b, 059-c (059-f pour écrire au journal : sinon, la fonction d'ajout est créée ici)
- **Besoins** : décision 57.7 ; besoin 10.5 (accès réservé) ; ADR 010, partie 4
- **Recette PO** : sans objet
- **Branche** : `feature/059-g-second-facteur-admin`

## Objectif
`requireAdmin` laisse passer le seul compte désigné, avec un second facteur récent. Les fonctions de mise en place et de vérification existent, sans page.

## Critères d'acceptation
- [x] CA1 : greffon « double vérification » de Better Auth branché, sans mot de passe. Aucune dépendance nouvelle.
- [x] CA2 : les connexions par e-mail, Google et WhatsApp, du professionnel comme du client, ne changent pas. Tests existants verts sans modification.
- [x] CA3 : `requireAdmin` répond « introuvable » si : `ADMIN_EMAIL` absent, personne connecté, autre compte, adresse non prouvée. Bon compte mais second facteur absent ou de plus de 2 heures : renvoi vers la vérification.
- [x] CA4 : `requireAdmin` pour une action qui écrit : code de moins de 15 minutes, sinon nouvelle vérification.
- [x] CA5 : mise en place seulement si `ADMIN_SETUP_ALLOWED` est posé : rend la clé, le lien `otpauth://` et les codes de secours **une seule fois**. Activée après un premier code juste. Refaire la mise en place remplace l'ancienne.
- [x] CA6 : vérification par code ou par code de secours (utilisable une fois) ; réussite : `Session.adminVerifiedAt` posé sur cette session seulement.
- [x] CA7 : chaque essai compte dans une limite par compte **et** par adresse IP ; au-delà, refus sans vérifier le code. Réussite, échec et mise en place vont au journal, sans le code.
- [x] CA8 : aucune route du greffon n'est joignable depuis le navigateur.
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
- 2026-12-28 (développeur) : limites d'essais : **5 par quart d'heure et 50 par jour par compte, 10 par quart d'heure par adresse IP**. Chaque essai compte, juste ou faux, mise en place comprise. Un essai refusé au quart d'heure n'use pas la limite du jour. Les limites valent pour toutes les sessions du compte ; déblocage par l'administrateur : `docs/deploiement.md`.
- 2026-12-28 (développeur) : la mise en place refaite retire l'ancien second facteur **dès son début**, et non au premier code juste : la table n'admet qu'une ligne par personne. Commencée puis abandonnée, elle laisse l'administration fermée jusqu'à une nouvelle mise en place.
- 2026-12-28 (développeur) : les fonctions du journal dont ce ticket a besoin sont créées ici (`packages/db/src/admin-access.ts`), le 059-f n'étant pas fait.

## Réalisation
**Aucune migration, aucune dépendance nouvelle.** Aucun écran : `/admin` n'existe pas encore.

### Ce que fait le plugin (Better Auth 1.7.30, lu dans le paquet installé et vérifié par les tests)
- Il n'agit que sur les connexions par mot de passe : celles de Rendo ne changent pas, même pour l'administrateur.
- Pour une personne déjà connectée, il ne limite pas les essais et ne retient pas les codes utilisés. Notre code fait les deux.
- Il retire lui-même un code de secours utilisé, en une seule requête.
- Au premier code juste, il remplacerait la session d'un compte pas encore marqué `twoFactorEnabled`. Le compte est donc marqué dès le début de la mise en place : la session et son cookie sont gardés. L'état reste « en attente » tant que `TwoFactor.verified` est faux, et les connexions ne changent pas.

### Fichiers
- `packages/db/src/admin-access.ts` : session et état du second facteur, remise à zéro, accès **et** ligne de journal dans la même transaction, code refusé au journal.
- `packages/db/src/rate-limit-counter.ts` : `claimSingleUseKey`, clé à usage unique dans `RateLimitCounter` (empreinte seulement, sans coupure entre deux fenêtres, purgée comme les autres).
- `packages/domain/src/rate-limit/rate-limit.ts` : `ADMIN_CODE_RATE_LIMITS`.
- `apps/web/src/auth/auth.ts` : plugin branché ; toutes ses adresses désactivées aussi dans Better Auth, en plus de la route unique.
- `apps/web/src/admin/admin-account.ts` : reconnaître l'administrateur, durées de 2 heures et de 15 minutes.
- `apps/web/src/admin/second-factor-flow.ts` : commencer, confirmer, vérifier. Chaque fonction revérifie elle-même le compte.
- `apps/web/src/server/admin-guard.ts` : `requireAdmin("READ" | "WRITE")`, `requireAdminAccount()` (écran A1), `findAdminForWriting()` (écriture, sans perdre la saisie).

### Tester
`pnpm --filter @rdv/web test src/admin admin-guard` et `pnpm --filter @rdv/db test rate-limit-counter`. Plan de test : `docs/tests.md`, partie 7.91.

Résultats du 2026-12-28 : `pnpm check` vert (3 504 tests). E2e liés à la connexion : 754 réussis, 1 échec (`votre-compte.spec.ts`, WebKit ordinateur, paramètre d'adresse déjà retiré au moment du contrôle) ; rejoué seul, 10 fois sur 10 réussi, non rejoué sur `develop`. **CA9 reste ouvert** : la suite e2e complète n'a pas été lancée, elle revient à la CI.

### Points d'attention pour la revue
- Une panne ou une clé illisible refuse l'accès (`UNAVAILABLE`) ; l'erreur est résumée au journal, sans son texte.
- Code faux, mal formé ou déjà utilisé : même réponse.
- Au-delà d'une limite, une seule ligne au journal par fenêtre, pour ne pas le remplir.
- Le début d'une mise en place est écrit au journal du serveur (sans donnée) ; celui de l'administration n'a de genre que pour la mise en place réussie.
- **Non vérifié** : le parcours dans un vrai navigateur, faute d'écran (059-k). Aucun essai sur appareil.

### Pour le 059-k
- Chaque page et chaque action appelle une garde en premier ; un test du 059-k le vérifie en parcourant le dossier.
- Résultat `NOT_FOUND` d'une fonction : l'action répond `notFound()`.
- Pas de `loading.tsx` sous `/admin` : la réponse partirait avant la garde, avec un statut 200. Vérifier en e2e que la réponse est celle d'une adresse inconnue.
- `private, no-store` et `noindex` restent à poser sur les pages, mais sans rendre la page « introuvable » différente pour les autres.
- La clé, le lien et les codes de secours ne viennent que de la réponse de l'action : ni adresse de page, ni cookie, ni journal.

### Corrections après la première passe de revue + QA (2026-12-28)
1. Limite du jour comptée seulement quand celles du quart d'heure acceptent.
2. Session gardée au premier code juste (voir plus haut) ; le code qui cherchait la nouvelle session est retiré.
3. Code de l'application réservé **avant** son contrôle : de deux envois simultanés, un seul aboutit, avec son accès et sa ligne au journal. Test répété 25 fois à chaque lancement.
4. Accès ouvert seulement si le second facteur est toujours actif et toujours le même, relu sous verrou dans la transaction. Il est verrouillé **avant** la mise à jour de la session, et la remise à zéro suit le même ordre : pas d'interblocage, et aucun accès ne survit à une remise à zéro simultanée.
5. Accès impossible à ouvrir pendant une mise en place : le second facteur est remis en attente. Limite : si la base ne répond plus du tout à cet instant, cette remise en attente échoue aussi.

Résultats après corrections, `develop` fusionné : `pnpm check` vert (3 569 tests) ; e2e de connexion : 755 réussis, aucun échec. Suite e2e complète non lancée : CA9 reste ouvert, elle revient à la CI.

## Revue + QA (28/12/2026)

**Verdict : rouge pour l'instant**, corrections de revue à faire par le développeur, puis nouvelle passe sur la différence. Les défauts de sécurité sont transmis au chef de projet et ne sont pas décrits ici (dépôt public). Aucun chemin d'accès pour une autre personne n'a été trouvé.

### Tests lancés (branche à jour de `develop` au 059-a, b et c)
- `src/admin` et `admin-guard` : 55 réussis. `src/auth` : 445. `rate-limit-counter` (`db`) : 6. `rate-limit` (`domain`) : 26. Types de `apps/web` et lint des fichiers du ticket : verts.
- `pnpm check` et e2e de connexion : **pas lancés**, remis à la seconde passe puisque le code va changer.

### Critères d'acceptation
- CA1 : ✅ plugin branché, aucune dépendance ajoutée (lecture du diff).
- CA2 : ✅ en intégration (e-mail, WhatsApp, Google, espace du professionnel), tests existants non modifiés ; ⚠️ e2e à la seconde passe.
- CA3, CA4 : ✅ gardes entières sur la vraie base, limites à la milliseconde.
- CA5 : ⚠️ règles vérifiées (permise puis non, clé rendue une fois, remplacement) ; corrections attendues.
- CA6 : ⚠️ code juste, faux, déjà utilisé, deux envois simultanés, codes de secours, une seule session : vérifiés ; corrections attendues sur le premier code.
- CA7 : ⚠️ trois limites et leur remise à zéro vérifiées ; corrections attendues.
- CA8 : ✅ chaque adresse du plugin répond 404, par la route et par Better Auth.
- CA9 : ⚠️ ouvert.

### Revue de code
- Important : corrections transmises au chef de projet.
- Mineur : aucun autre défaut relevé.

### Tests ajoutés par la QA
- `admin-guard.int.test.ts` : les trois gardes avec la vraie session, le vrai réglage et la vraie base (les tests d'origine remplaçaient la lecture du compte).
- `second-factor-flow.int.test.ts` : limite du jour, remise à zéro par adresse IP, premier code envoyé deux fois en même temps. Ce dernier est à resserrer à la seconde passe : l'accès annoncé doit exister.

### Contre-épreuves (cinq défenses retirées une à une, puis remises ; `git diff` vide)
| Défense retirée | Tests qui échouent |
|---|---|
| usage unique du code | 4 |
| limites d'essais | 5 |
| adresse prouvée | 2 |
| mise en place permise | 1 |
| 15 minutes pour écrire | 4 |

### Test e2e signalé
`votre-compte.spec.ts:539`, WebKit ordinateur : rejoué seul, 20 sur 20 ici et 20 sur 20 sur `develop`. Échec **non reproduit** : instabilité probable (l'adresse est contrôlée alors que la page en retire le paramètre), sans lien visible avec ce ticket, mais pas prouvée sur `develop`. Rien n'a été corrigé.

### Non vérifié
- `pnpm check`, e2e de connexion, CI ; remplacement du cookie dans un vrai navigateur (écran au 059-k) ; aucun essai sur appareil.

## Revue + QA, seconde passe (28/12/2026)

**Verdict : vert.** Différence depuis la première passe relue : les corrections demandées sont faites, aucun défaut nouveau à corriger.

Revue de sécurité indépendante (relecteur, 28/12/2026) : verte après corrections.

- **Tests** : `src/admin` et `admin-guard`, 60 réussis. `pnpm check` (3 569) et e2e de connexion (755) verts chez le développeur sur ce code, non relancés : la QA n'a changé que des documents.
- **Critères** : CA1 à CA8 ✅. CA9 ⚠️ ouvert : la suite e2e complète revient à la CI.
- **Essais répétés, tests temporaires non gardés** : double envoi du premier code, 50 fois, une seule réussite à chaque fois, avec son accès et sa ligne au journal ; mise en place refaite pendant une vérification, 60 fois, aucun accès restant ; ouverture et remise à zéro simultanées en base, 200 fois sur plusieurs sessions, aucun interblocage ni accès restant. Limite du jour : verte.
- **Connexion pendant une mise en place commencée** : e-mail, WhatsApp et Google inchangés, second facteur toujours en attente (Google : test temporaire).
- **Contre-épreuves, annulées, `git diff` vide** : limite du jour (1 test échoue), relecture du second facteur (1), remise en attente (2), marquage du compte (24).
- **Correction de la QA** : deux précisions dans `docs/deploiement.md`, « Débloquer l'accès à l'administration ».
- **Non vérifié** : parcours dans un vrai navigateur (écran au 059-k) ; essai sur appareil ; procédure de déblocage sur Render.
