# Ticket 059-q — Formules « Sans visio » et « Avec visio » : la règle

- **Statut** : en revue
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-b et 059-c, avec leurs compléments « formules »
- **Besoins** : décision 59 ; besoin 10.3 bis, US-A6 bis ; ADR 010, partie 2 ter
- **Recette PO** : requise (règle métier), sur les résultats des tests
- **Branche** : `feature/059-q-formules-regle`

## Objectif
Des fonctions pures disent si la visio est comprise aujourd'hui, et quand cela change. Rien ne les appelle encore.

## Critères d'acceptation
- [x] CA1 : les lignes lues par le calcul portent `plan` (paiement) et le genre `VIDEO_ACTIVATED`. L'échéance et l'état ne changent dans aucun cas existant : les tests du 059-a restent verts, sauf l'ajout de `plan` à leurs données.
- [x] CA2 : `getSubscriptionStatus` rend en plus : la formule du jour (`null` avant l'ouverture et pendant l'essai), `isVideoIncluded`, et le prochain changement connu (jour, visio comprise ou non) ou `null`.
- [x] CA3 : le calcul suit le tableau de la partie 2 ter ; **les 15 exemples** du besoin 10.3 bis et les trois cas de l'ADR sont des tests nommés comme dans ces documents, avec la veille et le jour de chaque changement.
- [x] CA4 : `isVideoBookingOpen` : faux si `isBookingOpen` est faux ou si la visio n'est pas comprise. Vrai pour un abonnement pas ouvert et non suspendu.
- [x] CA5 : aperçus « après » : le paiement reçoit une formule ; aperçu de l'activation de la visio. `canActivateVideo` : état `ACTIVE` et au moins un jour sans visio d'aujourd'hui à l'échéance (US-A6 bis, CA1).
- [x] CA6 : le contrôle d'un montant de paiement utilise la borne `MAX_SUBSCRIPTION_AMOUNT_CENTIMES` créée au 059-c.
- [x] CA7 : la dernière ligne annulable peut être une activation de la visio.
- [x] CA8 : le type rendu par `loadSubscriptionFacts` (059-b) est accepté par le calcul sans conversion de genre ni de formule ; énumérations de la base et de `domain` comparées par `domain-enums.test.ts`.
- [x] CA9 : `pnpm check` vert.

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

## Réalisation
Faite le 2026-12-28. Aucune contradiction trouvée entre l'ADR 010 (partie 2 ter) et le besoin 10.3 bis : le même calcul donne les 15 exemples et les trois cas de l'ADR.

**Fichiers**
- `subscription-status.ts` : le calcul tient la suite des formules avec l'échéance. `getSubscriptionStatus` rend en plus `plan`, `isVideoIncluded` et `nextVideoChange` (`startsOn`, `isVideoIncluded`). Nouveau : `isVideoBookingOpen(statut calculé)`.
- `subscription-entry.ts` : `previewPayment` reçoit `plan` ; nouveaux `previewVideoActivation` et `canActivateVideo(statut calculé)` ; `isPaymentAmountValid` refuse au-delà de `MAX_SUBSCRIPTION_AMOUNT_CENTIMES`.
- `reference-plans.test.ts` (15 + 3 cas), les deux autres fichiers de tests, `test-facts.ts`, `packages/domain/src/index.ts` (commentaire seulement).
- `packages/db/src/domain-enums.test.ts` : formules et genres du registre comparés à la base ; les lignes de `loadSubscriptionFacts` données telles quelles au calcul.

**Comment tester** : `pnpm --filter @rdv/domain test src/subscription` (145 tests). Les 18 cas de référence ont été vus en échec avant le code.

**Résultat** : `pnpm check` vert, 3 511 tests, dont 726 dans `domain` et 430 dans `db`. `pnpm test:e2e` non lancé : aucun écran ne lit encore cette règle.

**Points d'attention pour la revue**
- Tests du 059-a : `plan` ajouté à leurs données. En plus, les trois tests qui comparent la **réponse entière** de `getSubscriptionStatus` reçoivent les trois champs nouveaux (CA2), et l'intitulé du test du montant dit la borne. Aucun état ni aucune échéance attendus n'ont changé.
- `nextVideoChange` ne signale que l'ouverture ou la fermeture de la visio : ni le passage de l'essai à « Avec visio », ni un renouvellement de la même formule, ni une échéance sans paiement derrière.
- `plan` vaut aussi `null` dans la grâce ou la suspension qui suivent un essai sans paiement : il n'y a pas encore de formule.
- Une activation notée après l'échéance (cas que l'enregistrement doit refuser) n'a aucun effet : l'ADR l'arrête à « l'échéance atteinte ».
- « Annuler l'activation » et « Dernier jour de visio » : la tenue des visios déjà réservées n'est pas testable ici, rien ne lit la formule pour elles. À prouver au 059-e.
- Règle en attente du porteur (visio fermée selon le jour où le client réserve) : elle ne tient que dans `isVideoBookingOpen`. Si c'est le jour du rendez-vous qui compte, il faudra lui donner la formule de ce jour-là, que le calcul connaît déjà en interne. Le complément noté dans le motif ne touche pas ce code.

**Pour la suite**
- 059-e : `isVideoBookingOpen(getSubscriptionStatus(faits, maintenant))` ; ne jamais déduire la visio de l'état ni de `plan`.
- 059-f : faits à assembler depuis `loadSubscriptionFacts` (`createdAt` → `profileCreatedAt`, dates → booléens, `startsOn` des réglages) ; `entries` passe sans conversion. `canActivateVideo` se vérifie sous le verrou, sur l'état relu. Un compte payé pendant l'essai a `plan` à `null` : la liste (US-A1, CA1) doit alors lire `isVideoIncluded`.
- 059-h : `nextVideoChange.startsOn` est le premier jour du changement ; le dernier jour de visio à écrire est la veille.
