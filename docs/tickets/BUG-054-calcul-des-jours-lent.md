# BUG-054 — Le calcul d'un jour du calendrier est lent : la liste de l'administration bloque le serveur quand les comptes sont nombreux

- **Statut** : à corriger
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

## Tests
Pas de test de durée (instable). Compter les créations de `Intl.DateTimeFormat` pour deux appels sur le même fuseau : une seule.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/domain test time-zone`

## Fichiers modifiés
