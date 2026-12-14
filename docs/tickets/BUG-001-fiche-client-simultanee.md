# BUG-001 — Deux réservations simultanées d'un nouveau client : l'une échoue sur une erreur technique (couche d'accès, `findOrCreateClient`)

- **Statut** : à corriger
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
<!-- Rempli par le développeur. -->

## Tests
- Reproducteur désactivé : `packages/db/src/professional-scope.int.test.ts`, « BUG-001 : findOrCreateClient simultané pour un nouveau numéro renvoie la même fiche, sans erreur » (`it.skip`). Vérifié rouge une fois activé (QA 002). Le réactiver avec la correction.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/db test professional-scope.int.test.ts` après avoir retiré `.skip`.
- Sur l'appareil de test : sans objet (aucun écran avant le ticket 015).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
