# Ticket 059-q — Formules « Sans visio » et « Avec visio » : la règle

- **Statut** : en cours
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-b et 059-c, avec leurs compléments « formules »
- **Besoins** : décision 59 ; besoin 10.3 bis, US-A6 bis ; ADR 010, partie 2 ter
- **Recette PO** : requise (règle métier), sur les résultats des tests
- **Branche** : `feature/059-q-formules-regle`

## Objectif
Des fonctions pures disent si la visio est comprise aujourd'hui, et quand cela change. Rien ne les appelle encore.

## Critères d'acceptation
- [ ] CA1 : les lignes lues par le calcul portent `plan` (paiement) et le genre `VIDEO_ACTIVATED`. L'échéance et l'état ne changent dans aucun cas existant : les tests du 059-a restent verts, sauf l'ajout de `plan` à leurs données.
- [ ] CA2 : `getSubscriptionStatus` rend en plus : la formule du jour (`null` avant l'ouverture et pendant l'essai), `isVideoIncluded`, et le prochain changement connu (jour, visio comprise ou non) ou `null`.
- [ ] CA3 : le calcul suit le tableau de la partie 2 ter ; **les 15 exemples** du besoin 10.3 bis et les trois cas de l'ADR sont des tests nommés comme dans ces documents, avec la veille et le jour de chaque changement.
- [ ] CA4 : `isVideoBookingOpen` : faux si `isBookingOpen` est faux ou si la visio n'est pas comprise. Vrai pour un abonnement pas ouvert et non suspendu.
- [ ] CA5 : aperçus « après » : le paiement reçoit une formule ; aperçu de l'activation de la visio. `canActivateVideo` : état `ACTIVE` et au moins un jour sans visio d'aujourd'hui à l'échéance (US-A6 bis, CA1).
- [ ] CA6 : le contrôle d'un montant de paiement utilise la borne `MAX_SUBSCRIPTION_AMOUNT_CENTIMES` créée au 059-c.
- [ ] CA7 : la dernière ligne annulable peut être une activation de la visio.
- [ ] CA8 : le type rendu par `loadSubscriptionFacts` (059-b) est accepté par le calcul sans conversion de genre ni de formule ; énumérations de la base et de `domain` comparées par `domain-enums.test.ts`.
- [ ] CA9 : `pnpm check` vert.

## Fichiers concernés
- `packages/domain/src/subscription/subscription-status.ts`, `subscription-entry.ts`, `test-facts.ts`, leurs tests ; nouveau `reference-plans.test.ts` ; `packages/domain/src/index.ts`
- `packages/db/src/domain-enums.test.ts`

## Tests attendus
Ceux des CA. En plus : paiement noté en avance pendant l'essai (état `ACTIVE`, visio encore comprise) ; suspension à la main puis réactivation ; changement à minuit, heure du Maroc.

## Sécurité
Aucune donnée personnelle. La note n'est pas lue par le calcul.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Avec 059-d et 059-g. À fusionner **avant** 059-e, 059-f et 059-h.

## Textes exacts
Aucun.

## Hors périmètre
Blocage et créneaux du client (059-e) ; P3 (059-r) ; administration (059-m, 059-n).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : un ticket à part plutôt que rouvrir le 059-a, déjà codé et en QA. Son code reste juste : il ne connaît simplement pas encore les formules.
