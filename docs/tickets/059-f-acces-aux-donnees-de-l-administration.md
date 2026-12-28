# Ticket 059-f — `forAdmin` : lire et noter, sans aucune donnée de client

- **Statut** : en cours
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-b, 059-q
- **Besoins** : US-A1 à US-A8, US-A10 ; ADR 010, parties 2 bis et 5
- **Recette PO** : sans objet (écrans aux 059-k à 059-n)
- **Branche** : `feature/059-f-for-admin`

## Objectif
Une seule porte d'entrée en base sert toute l'administration. Aucun écran ne l'appelle encore.

## Critères d'acceptation
- [ ] CA1 : `listProfessionals` : nom affiché, e-mail, numéro (prouvé, sinon déclaré), état, échéance ; ordre de US-A1 (en grâce ; essai et actif par échéance ; suspendus ; en suppression).
- [ ] CA2 : `findProfessional` : coordonnées, langue, date de création, état, dates ; registre et suspensions avec motifs ; échéance avant et après chaque ligne (lue dans le journal) ; e-mails en échec, ou réservés depuis plus de 10 minutes sans être partis ; sommes de messages et de minutes, ce mois-ci et depuis le début.
- [ ] CA3 : `recordPayment`, `grantExtension`, `voidLastEntry`, `suspend`, `reactivate` : sous le verrou des réservations, état relu, contrôles du 059-a, écriture de la ligne **et** du journal dans la même transaction. Chacune rend l'état avant et après.
- [ ] CA4 : refus nommés : compte introuvable, en suppression, abonnement pas ouvert (paiement, prolongation), suspendu à la main (prolongation), déjà suspendu ou déjà réactivé, ligne qui n'est plus la dernière, saisie invalide. Un refus n'écrit rien.
- [ ] CA5 : même `submissionKey` envoyée deux fois, même en même temps : une ligne, une entrée au journal, même réponse.
- [ ] CA6 : `listActions` (journal, les plus récentes d'abord, par pages) et `appendAccessAction` pour le 059-g. Aucune fonction ne modifie ni n'efface une entrée.
- [ ] CA7 : avec des clients et des rendez-vous témoins, aucun nom, numéro ni identifiant de client, de rendez-vous ou de message ne sort. Les requêtes émises ne citent jamais `Client`, `Appointment`, `Reminder` ni `AccessLink`, et `UsageEvent.refId` n'est jamais lu.
- [ ] CA8 : `pnpm check` vert.

**Formules (décision 59)**
- [ ] CA9 : `recordPayment` exige une formule ; liste et fiche rendent la formule du jour, la fiche rend aussi le prochain changement et la formule de chaque paiement.
- [ ] CA10 : `activateVideo` : motif obligatoire, mêmes règles que CA3 et CA5 ; refusée si `canActivateVideo` est faux ; échéance inchangée ; annulable par `voidLastEntry`.

## Fichiers concernés
- Nouveau : `packages/db/src/admin-scope.ts` et `admin-scope.int.test.ts`
- `packages/db/src/errors.ts`, `index.ts`, `index.test.ts`
- `packages/domain/src/usage/usage-counters.ts` : à réutiliser

## Tests attendus
Chaque action dans chaque état ; deux actions simultanées ; annulation quand une ligne plus récente existe ; effet immédiat sur `loadSubscriptionFacts` ; CA7 par la lecture des requêtes de Prisma.

## Sécurité
L'identifiant de l'administrateur est un paramètre obligatoire de chaque action. `forAdmin` ne vérifie pas les droits : c'est le rôle de `requireAdmin` (059-g), et un test du 059-k vérifie que chaque appel passe par elle.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Avec 059-d et 059-e. Ne pas toucher `professional-scope.ts` : le verrou se réutilise par une constante exportée en interne.

## Textes exacts
Aucun.

## Hors périmètre
Recherche (059-k, dans la liste chargée) ; envoi des e-mails (059-m, 059-n).

## Questions au porteur
Aucune.

## Décisions
