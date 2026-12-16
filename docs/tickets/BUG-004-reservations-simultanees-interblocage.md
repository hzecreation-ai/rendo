# BUG-004 — Deux clients qui réservent le même créneau au même instant : l'un peut recevoir « réservation non enregistrée » au lieu de « créneau pris » (C2)

- **Statut** : à corriger
- **Gravité** : mineure (cas rare : deux envois sur le même créneau à quelques millisecondes ; aucun rendez-vous en double, aucune donnée perdue ; le second client voit un message d'échec générique au lieu de revenir aux créneaux avec « créneau pris »)
- **Trouvé le** : 16/12/2026, par QA du ticket 016-b (revue + QA), en examinant l'échec ponctuel de `booking-services.int.test.ts` signalé par le développeur
- **Tickets liés** : 015 (envoi de C2, CA2 « deux clients en même temps »)
- **Branche** : `fix/BUG-004-reservations-simultanees`

## Étapes pour reproduire
1. Depuis `apps/web`, lancer six à huit fois **en même temps** `pnpm --filter @rdv/web test booking-services.int.test.ts` (machine chargée, comme quand plusieurs agents compilent).
2. Regarder le test « deux clients en même temps sur le même créneau ».

## Attendu
Un client réserve ; l'autre revient à C1 avec « créneau pris » (`{ kind: "backToSlots", reason: "SLOT_TAKEN" }`), quel que soit l'ordre des deux transactions.

## Obtenu
Échec du test 1 à 2 fois sur 6 à 8 lancements simultanés (16/12/2026, branche `feature/016-b-agenda-semaine`, rien de ce ticket n'y touche) : un client réserve, l'autre reçoit l'état « réservation non enregistrée » (`formState(values, "failed")`). Journal : `C2 : réservation non enregistrée { error: 'PrismaClientKnownRequestError' }`. Avec un journal temporaire dans `bookAppointment`, l'erreur est :

```
P2034 {"modelName":"Appointment","driverAdapterError":{"cause":{"originalCode":"40P01","originalMessage":"deadlock detected","kind":"TransactionWriteConflict"}}}
```

Lancé seul, le test passe (5 fois sur 5) : c'est un vrai défaut qui ne se montre que si les deux insertions se croisent exactement.

Vu à nouveau le 16/12/2026 pendant un simple `pnpm check` (2ᵉ passe revue + QA du 016-b, machine partagée avec d'autres agents) : même test, `expected [] to deeply equal [ { kind: 'backToSlots', … } ]` ; 5 fois sur 5 rejoué seul, `pnpm check` relancé vert. Le défaut peut donc faire échouer la CI de temps en temps.

## Piste
`bookAppointment` (`packages/db/src/professional-scope.ts`) ne traduit que la violation de la contrainte d'exclusion (`23P01`) en `SlotTakenError`. Or PostgreSQL documente qu'avec une contrainte d'exclusion, deux insertions concurrentes qui se chevauchent peuvent **chacune attendre l'autre** : l'une est alors annulée par `40P01` (interblocage) au lieu de `23P01`. Propositions (à trancher par l'architecte) :
- rejouer une fois la transaction sur `40P01` / `40001` (P2034) : la seconde tentative tombe alors sur `23P01` → « créneau pris » ; ou
- traduire `40P01` sur l'insertion du rendez-vous en `SlotTakenError` (plus simple, mais un interblocage d'une autre origine deviendrait « créneau pris »).

## Correction

## Tests
- Reproducteur désactivé : `apps/web/src/booking/booking-services.int.test.ts`, test `it.skip("BUG-004 : …")` (vingt paires de réservations simultanées ; à réactiver avec la correction). Il échoue surtout quand la machine est chargée.
- Ajouter un test unitaire de la traduction de `40P01` (ou du rejeu) dans `packages/db/src/errors.test.ts` ou le test d'intégration de `bookAppointment`.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test booking-services.int.test.ts` (réactiver le test BUG-004), puis six lancements simultanés.
- Sur l'appareil de test : sans objet (course de quelques millisecondes).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
