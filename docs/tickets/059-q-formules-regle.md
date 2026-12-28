# Ticket 059-q — Formules « Sans visio » et « Avec visio » : la règle

- **Statut** : revue + QA verte, à fusionner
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

## Revue + QA (28/12/2026)

**Verdict : vert.** La formule du jour, la visio comprise et le prochain changement suivent le besoin ; aucune échéance ni aucun état du 059-a ne bouge. Aucun changement de code dans la passe.

### Tests
- `pnpm --filter @rdv/domain test` : 726 tests, 0 échec. `pnpm --filter @rdv/db test domain-enums` : 19 tests, 0 échec. Types des deux paquets : verts.
- `pnpm check` non relancé : la revue n'a pas changé le code ; le développeur l'annonce vert. `pnpm test:e2e` non lancé : aucun écran ne lit cette règle.
- Le filtre `src/subscription` passe ses 145 tests mais sort en erreur : le seuil de couverture porte sur tout le paquet. Se fier au nombre de tests, ou lancer le paquet entier.

### Critères d'acceptation
- CA1 : ✅ sonde comparée au code du 059-a fusionné dans `develop` ; lecture du diff des tests.
- CA2 : ✅ tests et sonde.
- CA3 : ✅ les 15 exemples et les trois cas de l'ADR recalculés hors des tests du développeur, à 0 h et à 23 h 59 min 59,999 s : 18 justes.
- CA4, CA5 : ✅ tests et sonde, aperçus compris.
- CA6 : ✅ tests et contre-épreuve de la borne.
- CA7 : ✅ tests et sonde (147 activations annulées).
- CA8 : ✅ `domain-enums.test.ts` et types.
- CA9 : ⚠️ repris du développeur, voir « Tests » ; la CI le confirmera.

### Sonde indépendante (hors du dépôt)
Calendrier écrit à la main, sans `Date` ; une case par jour pour la formule ; une annulation revient à la valeur d'avant au lieu de rejouer les lignes. 1 900 suites au hasard (dont 400 avec un poste à l'heure de New York), 773 220 instants et 9 323 aperçus comparés : **0 écart**. Échéance, grâce et état comparés aussi, à chaque instant, à ceux du 059-a.

Passages couverts dans les 1 500 premières suites : paiement en avance (3 164), pendant l'essai sans visio (718) et avec (361), pendant la grâce (421), après elle (336), reçu à temps et noté tard (138), reçu le 7e jour (38) et le 8e (36), activation utile (332), activation annulée (147), prolongation (951) et d'un compte impayé (109), paiement pendant une suspension à la main (993), réactivation (147), changement à minuit (851). Avec un défaut mis exprès dans le code, la sonde le voit (70 écarts en 40 suites).

### Revue de code
Bloquant : (aucun). Important : (aucun).

Mineur, sans correction demandée :
- `subscription-entry.ts` (en-tête) et `packages/domain/src/index.ts` (commentaire du 059-q) : deux lignes de commentaire dépassent 110 colonnes. Prettier ne coupe pas les commentaires.
- `plan` vaut `null` pour un compte actif encore dans son essai : piège pour les écrans, noté dans les fiches 059-j et 059-k.

Règle « le jour où le client réserve », en attente du porteur : isolée. Elle ne tient que dans `isVideoBookingOpen`, qu'aucun code de l'appli n'appelle encore. Les tests `Dernier jour de visio` et ceux du CA4 seraient à revoir avec elle.

### Contre-épreuves
Douze mutations, toutes annulées. Dix font échouer au moins un test : formule dès le jour noté au lieu de E + 1 (13 échecs), périodes d'avance oubliées à l'activation (3), activation admise après l'échéance (1), refusée le jour de l'échéance (1), changement un jour trop tard (18), même formule annoncée comme un changement (5), visio réservable sur un compte suspendu (4), fermeture à venir ignorée par `canActivateVideo` (2), borne du montant absente (1), visio fermée avant l'ouverture (3).

Deux passent, sans effet observable :
- paiement tardif dont la formule part de E + 1 au lieu de N : seuls des jours déjà passés au moment de la note changent ;
- activation le jour même où commence une période : deux périodes au même jour, la dernière l'emporte.

### Non vérifié
- Blocage réel des réservations et tenue des visios déjà prises (059-e), lecture en base jusqu'au calcul et refus selon l'état (059-f).

## Recette PO
2026-12-28, PO : **accepté**, sur dossier (lecture du code et des tests, non relancés par le PO). Les 15 exemples du besoin 10.3 bis sont repris avec leurs noms et leurs dates exactes ; formule du jour, visio comprise et prochain changement sont conformes, sans effet sur les échéances. Sous réserve de l'accord du porteur sur la règle 6 (le jour où le client réserve compte), isolée dans `isVideoBookingOpen` : s'il choisit le jour du rendez-vous, ce point repasse en recette.
