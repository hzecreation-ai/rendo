# Ticket 059-a — Règle de l'abonnement : échéance, état, réservations ouvertes

- **Statut** : en revue
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : aucune (besoin 10 et ADR 010 validés)
- **Besoins** : 10.2, 10.3, US-A5 ; ADR 010, parties 2 et 2 bis
- **Recette PO** : requise (règle métier), sur les résultats des tests
- **Branche** : `feature/059-a-regle-abonnement`

## Objectif
Des fonctions pures disent, pour un professionnel et un jour donnés : l'échéance, l'état, et si un client peut réserver.

## Critères d'acceptation
- [x] CA1 : `getSubscriptionStatus` reçoit : date d'enregistrement du profil, date d'ouverture (ou `null`), lignes du registre, suspension à la main ouverte ou non, suppression demandée ou non, aujourd'hui. Il rend l'état (sept valeurs de l'ADR), l'échéance (`null` si l'abonnement n'est pas ouvert), le dernier jour de grâce et s'il existe un paiement valable.
- [x] CA2 : le calcul suit le tableau de l'ADR 010, partie 2, dans l'ordre de `number`, sans les lignes annulées.
- [x] CA3 : **les 13 exemples** du besoin 10.3 et l'exemple de US-A5 sont 14 cas de test, dans un fichier `reference-cases.test.ts`, nommés comme dans le besoin.
- [x] CA4 : états testés la veille, le jour et le lendemain de E et de E + 7, y compris autour de minuit (heure du Maroc).
- [x] CA5 : ordre de priorité : suppression, suspension à la main, pas ouvert, dates.
- [x] CA6 : `isBookingOpen(état)` : faux pour les deux suspensions et la suppression, vrai sinon.
- [x] CA7 : fonctions d'aperçu « après » : nouveau paiement, nouvelle prolongation, annulation de la dernière ligne, réactivation. Elles réutilisent CA1.
- [x] CA8 : `findVoidableEntry` rend la dernière ligne non annulée, ou `null`.
- [x] CA9 : contrôles des saisies : durée 1 ou 12 mois ; montant entier positif ; 1 à 365 jours ; date de réception ni future, ni avant la création du compte ; motif non vide.
- [x] CA10 : `pnpm check` vert ; aucun module Node ni import d'un autre paquet dans `domain`.

## Fichiers concernés
- Nouveaux : `packages/domain/src/subscription/subscription-status.ts`, `subscription-entry.ts`, leurs tests, `reference-cases.test.ts`
- `packages/domain/src/index.ts` (exports)
- À réutiliser : `packages/domain/src/slots/zoned-time.ts`, `packages/domain/src/time/time-zone.ts`

## Tests attendus
Ceux des CA. En plus : mois noté le 31 janvier après suspension (28 février, puis 31 mars) ; paiement noté pendant une suspension à la main ; ligne annulée puis renotée ; paiement noté si tard que l'échéance est déjà dépassée.

## Sécurité
Aucune donnée personnelle. Le motif et la note ne sont pas lus par le calcul.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Avec 059-b et 059-c. Les types d'entrée sont ceux de l'ADR : 059-b n'attend pas ce ticket.

## Textes exacts
Aucun.

## Hors périmètre
Choix de l'e-mail du jour (059-h), lecture en base (059-b), lecture des réglages (059-c).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : après une suspension, le jour de référence est celui du jour où le paiement est noté (ADR 010, précision).
- 2026-12-28, PO : confirmé (besoin 10.3, règle 4).

## Réalisation
Faite le 2026-12-28. Aucun écart entre l'ADR 010 et le besoin 10.3 : le calcul de l'ADR donne les 14 résultats attendus.

**Fichiers**
- `subscription-status.ts` : `getSubscriptionStatus(faits, maintenant)`, `isBookingOpen(état)`, types du registre et des faits.
- `subscription-entry.ts` : `findVoidableEntry`, `previewPayment`, `previewExtension`, `previewVoidLastEntry` (`null` si rien à annuler), `previewReactivation`, et les contrôles `isSubscriptionMonths`, `isPaymentAmountValid`, `isExtensionDaysValid`, `isReasonFilled`, `checkReceivedOn`.
- `reference-cases.test.ts` (14 cas), `subscription-status.test.ts`, `subscription-entry.test.ts`, et `test-facts.ts` (outils des tests, en plus de la liste de la fiche, non exporté).
- `packages/domain/src/index.ts` : exports ajoutés à la fin.

**Comment tester** : `pnpm --filter @rdv/domain test src/subscription` (69 tests). Les 14 cas ont été vus en échec avant le code.

**Résultat** : `pnpm check` vert, 3 341 tests, dont 650 dans `domain`.

**À savoir pour la suite (059-b, 059-c, 059-e, 059-f)**
- Les fonctions reçoivent l'instant présent (`now: Date`) et en tirent elles-mêmes le jour au Maroc.
- Les dates civiles (`startsOn`, `receivedOn`) sont des `CalendarDay` : minuit UTC du jour, en nombre. Une colonne `DATE` lue par Prisma se convertit par `.getTime()`.
- Date d'ouverture à venir : `NOT_OPEN`, comme si elle n'était pas réglée.
- Avant l'ouverture, une suspension à la main ou une suppression l'emporte, avec une échéance `null`.
- Les refus selon l'état (prolonger pendant une suspension à la main, noter avant l'ouverture…) ne sont pas ici : ils sont au 059-f (CA4). Les aperçus ne refusent rien.
