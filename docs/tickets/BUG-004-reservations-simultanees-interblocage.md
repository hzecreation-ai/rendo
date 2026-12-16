# BUG-004 — Deux clients qui réservent le même créneau au même instant : l'un peut recevoir « réservation non enregistrée » au lieu de « créneau pris » (C2)

- **Statut** : en revue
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
Réalisation du 16/12/2026, branche `fix/BUG-004-reservations-simultanees`.

**Cause confirmée** : reproduite avant correction (reproducteur réactivé, 6 lancements simultanés : 2 échecs, un sur « deux clients en même temps », un sur le reproducteur). Deux transactions `bookAppointment` du même professionnel insèrent chacune leur rendez-vous ; avec une contrainte d'exclusion, chacune peut voir la ligne non validée de l'autre et l'attendre : PostgreSQL annule alors l'une par `40P01` (Prisma `P2034`), que rien ne traduisait. Même chose pour le double appui (même `bookingKey`, même numéro : la fiche client et le rendez-vous se croisent).

**Choix** (le plus simple qui supprime la cause, plus un filet) :
1. **Verrou par professionnel** au début de la transaction : `pg_advisory_xact_lock(15004, hashtext(professionalId))`. Les réservations d'un même professionnel passent une par une ; la seconde attend la fin de la première, puis tombe proprement sur `23P01` (« créneau pris ») ou `23505` (clé déjà servie → l'appelant relit le même rendez-vous). Le verrou est relâché tout seul à la fin de la transaction ; il ne gêne pas les autres professionnels ; les réservations d'un même professionnel sont rares et courtes, l'attente est négligeable.
2. **Rejeu borné** de la transaction sur conflit (`P2034`, `40P01`, `40001`) : trois essais au plus, attente de 10 à 50 ms. Filet pour un interblocage d'une autre origine (par exemple une écriture du professionnel, qui ne prend pas ce verrou). Une transaction annulée n'a rien écrit : la rejouer ne crée pas de doublon. Toute autre erreur remonte aussitôt.

Écarté : traduire `40P01` en « créneau pris » (un interblocage d'une autre origine serait mal nommé, et le double appui resterait faux). Ordonner les verrous ne suffit pas : l'attente croisée vient de la contrainte d'exclusion elle-même, pas d'un ordre d'écriture.

Vérifié : avec le verrou seul (rejeu désactivé le temps d'un essai, 8 lancements simultanés), aucun échec ; le rejeu reste en filet.

## Tests
- Reproducteur `BUG-004 : vingt paires de réservations simultanées…` **réactivé**, et il vérifie en plus qu'il n'y a qu'un rendez-vous en base à chaque tour.
- Ajoutés dans `apps/web/src/booking/booking-services.int.test.ts` : « vingt doubles appuis simultanés, toujours le même rendez-vous et un seul en base » ; « quatre clients en même temps sur le même créneau, un seul réserve, les trois autres « créneau pris » ».
- Unitaires : `packages/db/src/errors.test.ts` (`isTransactionConflictError` : `40P01`, `40001`, `P2034`, et rien d'autre) ; `packages/db/src/transaction-retry.test.ts` (rejeu après conflit, arrêt après trois essais, jamais de rejeu d'une autre erreur).
- Répétitions du fichier d'intégration après correction : 20 lancements de suite (20/20 verts) ; 8 lancements simultanés (8/8 verts) ; 8 autres simultanés avec le verrou seul (8/8 verts).
- Suite complète (16/12/2026) : `pnpm check` vert (919 tests unitaires et d’intégration : domain 386, web 274, db 143, i18n 53, racine 55, integrations 8) ; `reserver-sans-compte.spec.ts` (port 3230) : 89 réussis, 35 sautés (sauts prévus par le fichier, « une fois suffit » hors Chromium), 0 échec.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test booking-services.int.test.ts`, puis six à huit lancements simultanés (tous verts).
- Sur l'appareil de test : sans objet (course de quelques millisecondes).

## Fichiers modifiés
- `packages/db/src/professional-scope.ts` : `bookAppointment` prend le verrou du professionnel et passe par le rejeu borné.
- `packages/db/src/transaction-retry.ts` (nouveau) et `transaction-retry.test.ts` (nouveau) : rejeu borné.
- `packages/db/src/errors.ts` et `errors.test.ts` : `isTransactionConflictError`.
- `apps/web/src/booking/booking-services.int.test.ts` : reproducteur réactivé, deux tests de concurrence ajoutés.

Points d’attention pour la revue : `isTransactionConflictError` et le rejeu ne sont pas exportés par `@rdv/db` (liste des exports inchangée) ; `createAppointment` (saisie par le professionnel, ticket à venir) ne prend pas ce verrou : à ajouter quand un écran l’utilisera, si besoin. Appareil de test : sans objet.

## Revue + QA (JJ/MM/AAAA)
