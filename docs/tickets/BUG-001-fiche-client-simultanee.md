# BUG-001 — Deux réservations simultanées d'un nouveau client : l'une échoue sur une erreur technique (couche d'accès, `findOrCreateClient`)

- **Statut** : corrigé — fusionné dans develop (2026-12-14, PR #9)
- **Gravité** : mineure (cas rare : double appui sur « Réserver », ou deux onglets ; aucune donnée perdue ni mélangée)
- **Trouvé le** : 14/12/2026, par QA du ticket 002
- **Tickets liés** : 002 (fonction livrée), 015 (le client réserve sans compte : premier usage réel) ; à corriger avant ou dans le ticket 015
- **Branche** : `fix/BUG-001-fiche-client-simultanee`

## Étapes pour reproduire
1. Un professionnel, aucun client avec le numéro `+212610000100`.
2. Appeler en même temps, deux ou trois fois, `forProfessional(db, id).findOrCreateClient({ displayName, phoneE164: "+212610000100" })`.
3. Regarder les résultats.

## Attendu
Tous les appels renvoient la même fiche (une seule créée), sans erreur.

## Obtenu
Un ou plusieurs appels échouent avec l'erreur Prisma `P2002` (« Unique constraint failed », unicité `Client(professionalId, phoneE164)`). Reproduit par test (lecture de code + exécution) : 58 échecs sur 90 appels groupés par trois. L'erreur brute remonterait jusqu'à l'écran de réservation (erreur 500 au lieu de la réservation ou de « créneau pris »).

## Piste
`packages/db/src/professional-scope.ts`, `findOrCreateClient` : `upsert` avec `update: {}` n'est pas atomique ici (Prisma fait lecture puis insertion). Correction proposée : en cas de `P2002` sur cette unicité, relire la fiche par (`professionalId`, `phoneE164`) et la renvoyer. Test qui doit échouer avant la correction : ci-dessous.

## Correction
Réalisée le 14/12/2026.

- **Cause** : `upsert` avec `update: {}` se fait en deux temps côté Prisma (lecture, puis insertion). Quand plusieurs appels arrivent ensemble pour un numéro encore inconnu, tous lisent « absent », tous tentent d'insérer, un seul réussit ; les autres butent sur l'unicité `Client(professionalId, phoneE164)` (`P2002`).
- **Ce qui change** : `findOrCreateClient` garde son `upsert`, mais si celui-ci échoue sur une violation d'unicité, il relit la fiche par (`professionalId`, `phoneE164`) et la renvoie. Si la relecture ne trouve rien (cas non attendu), l'erreur d'origine remonte telle quelle. Toute autre erreur remonte sans changement.
- **Détection** : nouvelle fonction interne `isUniqueViolationError` dans `errors.ts` (code Prisma `P2002`, ou code PostgreSQL `23505` rangé sous l'erreur Prisma, avec la même recherche que pour le chevauchement). Elle n'est **pas** exportée par `index.ts` (liste des exports inchangée).
- **Ce qui ne change pas** : la relecture filtre sur le `professionalId` de la couche d'accès ; le cloisonnement entre professionnels est intact. Une fiche existante garde son nom (le nom du premier appel l'emporte). Pas de changement de schéma ni de migration.

## Tests
- Reproducteur réactivé (`it.skip` retiré) : `packages/db/src/professional-scope.int.test.ts`, « BUG-001 : findOrCreateClient simultané pour un nouveau numéro renvoie la même fiche, sans erreur ». **Rouge avant la correction** (rejet `P2002` sur `Client_professionalId_phoneE164_key`), **vert après**, rejoué seul 6 fois de suite : 6 fois vert.
- Nouveau test de non-régression du cloisonnement : « BUG-001 : findOrCreateClient simultané chez A et chez B pour un même nouveau numéro garde deux fiches séparées » (A et B créent en même temps, deux fois chacun, une fiche pour le même numéro : une fiche par professionnel, chacune avec son nom).
- Tests unitaires `isUniqueViolationError` dans `packages/db/src/errors.test.ts` (reconnaît `P2002` et `23505`, ignore `23P01`, une erreur quelconque, un objet qui n'est pas une `Error`, `null`).
- Suite complète `pnpm check` verte le 14/12/2026 : racine 36 tests, `@rdv/domain` 171, `@rdv/db` 83, `@rdv/web` 17 ; format, lint, types et build OK.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/db test professional-scope.int.test.ts -t BUG-001`.
- Sur l'appareil de test : sans objet (aucun écran avant le ticket 015).

## Fichiers modifiés
- `packages/db/src/professional-scope.ts` : `findOrCreateClient` relit la fiche en cas de violation d'unicité.
- `packages/db/src/errors.ts` : `isUniqueViolationError` (interne au paquet).
- `packages/db/src/errors.test.ts` : tests unitaires de `isUniqueViolationError`.
- `packages/db/src/professional-scope.int.test.ts` : reproducteur réactivé, test de cloisonnement en simultané ajouté.
- `docs/tickets/BUG-001-fiche-client-simultanee.md` : cette fiche.

Points d'attention pour la revue : la relecture ne se fait que sur violation d'unicité ; si un jour une autre unicité est ajoutée sur `Client`, une violation de celle-ci déclencherait aussi la relecture, qui renverrait la fiche du même numéro si elle existe (sinon l'erreur d'origine remonte).

## Revue + QA (14/12/2026)

**Verdict : vert**. La correction supprime l'erreur sur les créations simultanées, garde le cloisonnement entre professionnels et laisse remonter toute autre erreur ; un test sans base ajouté par la QA couvre ce dernier point, qui n'était prouvé par aucun test.

### Suite complète
- Commande : `pnpm check` (worktree QA, branche `qa/bug001` partie de `fix/BUG-001-fiche-client-simultanee`).
- Résultat avant l'ajout QA : code de sortie 0 ; format, lint (0 avertissement), types, build OK ; racine 36, `@rdv/domain` 171, `@rdv/db` 83, `@rdv/web` 17 ; 0 échec, 0 ignoré.
- Résultat avec l'ajout QA : `@rdv/db` 88 (83 + 5) ; le reste inchangé ; code de sortie 0.
- `pnpm test:e2e` non relancé : aucun écran ni route touchés (CI verte sur la PR #9).

### Critères (attendu de la fiche et points demandés)
- Appels simultanés pour un nouveau numéro → même fiche, sans erreur : ✅ reproducteur vert ; les deux tests `-t BUG-001` rejoués **seuls 10 fois de suite : 10 fois verts** (2 passés, 21 sautés à chaque fois).
- Reproducteur rouge sans la correction : ✅ (voir contre-épreuves).
- Cloisonnement intact, y compris en simultané : ✅ test « … chez A et chez B … garde deux fiches séparées » ; la relecture utilise la même clé (`professionalId` de la couche d'accès, `phoneE164`) que l'`upsert`.
- Seules les violations d'unicité déclenchent la relecture, toute autre erreur remonte : ✅ `errors.test.ts` (prédicat) et `professional-scope.test.ts` (ajout QA, comportement de `findOrCreateClient`).
- Liste des exports de `@rdv/db` inchangée : ✅ `index.ts` absent du diff, `index.test.ts` vert ; `isUniqueViolationError` reste interne.
- Pas de changement de schéma ni de migration : ✅ (diff limité à 4 fichiers de `packages/db/src` et à cette fiche).
- Commits sans mention d'IA ni de co-auteur : ✅ (`58ee343`, `e8e60c2`).

### Conditions de vérification
- Thème, police agrandie, petit écran, hors ligne : sans objet (couche d'accès aux données, aucun écran). Erreur : ✅ (autre erreur, relecture vide).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `packages/db/src/professional-scope.ts`, `findOrCreateClient` — à garder en tête pour le ticket 015 : la relecture après échec ne marche **pas dans une transaction** PostgreSQL (après l'échec de l'insertion, la transaction est interrompue et la relecture échoue à son tour, code `25P02`). Aujourd'hui sans effet : `forProfessional` reçoit un `PrismaClient`, jamais un client de transaction. Si le ticket 015 crée la fiche et le rendez-vous dans une même transaction, passer par une insertion qui ignore le doublon (`INSERT … ON CONFLICT DO NOTHING`, ou `createMany({ skipDuplicates: true })`) puis une lecture, et ajouter un test simultané dans la transaction.
- `packages/db/src/errors.ts`, `isUniqueViolationError` — ne vérifie pas le nom de la contrainte. Risque négligeable aujourd'hui : la seule autre unicité de `Client`, (`id`, `professionalId`), porte sur un UUID généré ; et si la relecture ne trouve rien, l'erreur d'origine remonte. Déjà signalé par le développeur ; à reprendre seulement si une unicité est ajoutée sur `Client`.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `packages/db/src/professional-scope.test.ts` (sans base, faux client Prisma), 5 cas : violation d'unicité → relecture chez ce professionnel (clé vérifiée) et fiche renvoyée ; violation d'unicité sans fiche → erreur d'origine ; contrainte de vérification, clé étrangère, erreur quelconque → erreur d'origine, **aucune relecture**.
- `docs/tests.md`, partie 5 : cas D-B01 à D-B05 (remplacent la ligne « Bugs connus »).

### Contre-épreuves
- `professional-scope.ts` remis dans sa version de `develop` → les deux tests BUG-001 rouges (3 essais sur 3), rejet `P2002` sur `Client_professionalId_phoneE164_key` ; annulé, `git diff` vide.
- Relecture sans le filtre du professionnel (`findFirst({ where: { phoneE164 } })`) → « … garde deux fiches séparées » rouge (3 essais sur 3, A reçoit la fiche de B) ; annulé, `git diff` vide.
- Relecture sur toute erreur (test `isUniqueViolationError` neutralisé) → les 83 tests de `@rdv/db` d'avant la QA restent **verts** ; les 3 cas « laisse remonter … sans relire » du test QA deviennent rouges ; annulé, `git diff` vide.

### Non vérifié
- Sur l'appareil de test : sans objet (aucun écran avant le ticket 015).
- Comportement en recette sur Render (base distante) : non essayé ; même PostgreSQL 18, même code.
