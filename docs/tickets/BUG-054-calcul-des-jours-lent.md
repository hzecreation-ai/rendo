# BUG-054 — Le calcul d'un jour du calendrier est lent : la liste de l'administration bloque le serveur quand les comptes sont nombreux

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : mineure (aucun effet à l'échelle du pilote ; à corriger avant plusieurs centaines d'abonnés)
- **Trouvé le** : 28/12/2026, par la QA du ticket 059-f
- **Tickets liés** : 059-f, 059-k, 059-h, 003
- **Branche** : `fix/BUG-054-calcul-des-jours-lent`

## Étapes pour reproduire
1. Base de test avec 1 000 professionnels et 20 paiements chacun.
2. Appeler `forAdmin(db).listProfessionals(...)`.

## Attendu
Une fraction de seconde.

## Obtenu
De 2 à 3 s en général (jusqu'à 5,6 s, poste chargé), dont 0,2 à 0,5 s de lecture en base et 1,5 à 3,4 s de calcul. Ce calcul occupe le serveur : pendant ce temps, aucune autre page n'est servie, y compris celles des clients. Mesuré sur le poste ; l'hébergeur, plus petit, sera probablement plus lent.

## Piste
`getUtcOffsetMinutes` (`packages/domain/src/time/time-zone.ts`) crée un `Intl.DateTimeFormat` à chaque appel, une fois par ligne du registre au moins. Le garder par fuseau (dans une `Map`) ramène la liste entière à 0,2 à 0,3 s : essayé, mesuré, puis annulé.

La fonction sert aussi aux créneaux et à l'agenda : ticket à part, avec la suite complète. Vérifier qu'un fuseau inconnu lève toujours une `RangeError`, et que le nombre de fuseaux gardés reste borné (le fuseau du client vient du navigateur).

## Correction
Faite le 2026-12-28. `getUtcOffsetMinutes` garde son `Intl.DateTimeFormat` par fuseau, 50 fuseaux au plus ; au-delà, celui gardé depuis le plus longtemps sort. Un fuseau inconnu échoue à la création : il n'est jamais gardé et lève une `RangeError` à chaque appel. C'est la seule fonction du fichier.

**Mesure** (poste, calcul seul, sans la lecture en base) : état de 1 000 abonnements de 20 paiements, trois passages. Avant : 1,6 à 2,7 s. Après : 0,07 à 0,08 s. `listProfessionals` entière n'a pas été remesurée.

**Comparaison ancienne et nouvelle version** (sonde hors du dépôt) : 421 fuseaux, 190 975 instants de 2024 à 2029, dont les abords à la milliseconde de 1 539 changements d'heure : 0 écart. Mêmes erreurs pour un fuseau inconnu et une date illisible.

**À savoir** : au premier `pnpm check`, un test sans rapport a échoué une fois (`admin-scope.int.test.ts`, « avant l'ouverture : par nom »), puis a réussi quatre fois. `row.user` était `null` dans `listProfessionals`. Cause probable, non reproduite : un compte effacé entre la lecture des professionnels et celle de leurs comptes. La liste de l'administration pourrait alors échouer de la même façon en production : à traiter à part (059-f).

## Tests
Ajoutés dans `time-zone.test.ts` : une création par fuseau, `RangeError` au second appel, nombre borné, cinq changements d'heure à la milliseconde (Paris, New York, Lord Howe, Maroc le 20/09/2026). Le compte des créations et la borne ont été vus en échec avant la correction. `pnpm check` vert au second passage : 3 696 tests.

Pas de test de durée (instable). Compter les créations de `Intl.DateTimeFormat` pour deux appels sur le même fuseau : une seule.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/domain test time-zone`

## Fichiers modifiés
- `packages/domain/src/time/time-zone.ts`
- `packages/domain/src/time/time-zone.test.ts`

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun défaut trouvé.

- **Mêmes résultats** : sonde temporaire, ancienne et nouvelle version, 424 fuseaux (dont décalage fixe, casse différente, vide et inconnus) sur 39 dates, de l'an 1 à l'an 9999, avec changements d'heure à la milliseconde, bornes de `Date` et date illisible : 16 536 comparaisons, 0 écart, messages d'erreur compris. Les fuseaux défilaient à chaque date : les sorties de la mémoire sont donc couvertes.
- **Fuseau inconnu** : `RangeError` à chaque appel, jamais gardé.
- **Borne** : 50 au plus. Avec 400 fuseaux qui défilent, 4 000 appels prennent 155 ms, contre 157 ms avant : au pire, le coût d'avant, sans blocage.
- **Liste entière**, base comprise, 1 000 professionnels et 20 000 lignes, huit passages : **136 à 193 ms**, contre 2 à 3 s.
- **Tests** : `pnpm --filter @rdv/domain test` vert (734). `pnpm check` : vert chez le développeur, non relancé. e2e : laissés à la CI.
- **Contre-épreuves**, annulées ensuite : borne retirée (1 échec), fuseau ignoré dans la mémoire (10), rien de gardé (2).
- **Non vérifié** : durée sur l'hébergeur. Le `row.user` vide est traité sur la branche du 059-f.
