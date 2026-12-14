# BUG-001 — Deux réservations simultanées d'un nouveau client : l'une échoue sur une erreur technique (couche d'accès, `findOrCreateClient`)

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)
