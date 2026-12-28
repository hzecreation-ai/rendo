# Ticket 059-n — Administration : prolonger, suspendre, réactiver, activer la visio

- **Statut** : revue + QA verte, corrections du PO vérifiées ; accord du PO, captures (CA8) et CI à passer
- **Taille** : M (S avant la décision 59)
- **Ticket parent** : 059
- **Dépendances** : 059-m ; maquettes validées
- **Besoins** : US-A6, US-A7, US-A8, US-P4 (« suspendu à la main »)
- **Recette PO** : requise
- **Branche** : `feature/059-n-admin-prolonger-suspendre`

## Objectif
Quatre actions secondaires de la fiche, chacune avec une confirmation qui montre l'effet.

## Critères d'acceptation
- [x] CA1 : prolonger : 1 à 365 jours, motif obligatoire, échéance avant et après et état montrés avant de confirmer, bouton « Prolonger jusqu'au {date} ». Aucun e-mail. Absent et refusé pendant une suspension à la main et avant l'ouverture.
- [x] CA2 : suspendre : motif obligatoire, `admin.suspend.effect` avant de confirmer. Effet immédiat sur le lien du professionnel. L'échéance ne change pas. E-mail « suspendu à la main », sans le motif.
- [x] CA3 : suspendre est possible avant l'ouverture de l'abonnement.
- [x] CA4 : réactiver : proposé seulement pour une suspension à la main. Grâce finie : `admin.reactivate.stillUnpaid` avant de confirmer ; sinon `admin.reactivate.effect`. Aucun jour rendu, aucun e-mail.
- [x] CA5 : « Suspendre » ou « Réactiver », jamais les deux.
- [x] CA6 : double appui : un seul effet, une seule ligne au journal, un seul e-mail.
- [x] CA7 : la prolongation apparaît dans l'historique et peut être annulée comme une ligne (059-m).
- [ ] CA8 : suite complète verte ; captures validées par le porteur.

- [x] CA9 (décision 59, US-A6 bis) : « Activer la visio » : proposé seulement si `canActivateVideo` (échéance pas dépassée, au moins un jour sans visio jusqu'à elle, pas de suspension à la main), et refusé ailleurs par le serveur. Motif obligatoire, aucun champ de montant. Son écran montre jusqu'à quelle date la visio s'ouvre et que l'échéance ne change pas. Aucun e-mail. Annulable comme une ligne (059-m). Textes `admin.video.*` : avis du PO sur les deux formules, partie 6.

## Fichiers concernés
- `apps/web/src/app/(app)/(produit)/admin/professionnels/[id]/` : `prolonger/`, `suspendre/`, `reactiver/`, `activer-la-visio/`, `actions.ts`
- `apps/web/src/admin/` : parcours et textes
- `e2e/tests/administration-suspension.spec.ts`, `captures-059n.spec.ts`

## Tests attendus
De bout en bout : suspendre, réserver est refusé, un rappel déjà prévu part, réactiver, réserver marche. Prolonger un compte suspendu pour impayé.

## Sécurité
Mêmes contrôles que le 059-m. Le motif n'est ni dans l'e-mail, ni dans l'espace du professionnel, ni sur la page du client.

## Conditions de vérification
- [x] Téléphone et ordinateur, police à 200 %, clavier

## Changement visible
Oui, au porteur seul. Captures obligatoires.

## Travail en parallèle
Avec 059-o.

## Textes exacts
Avis PO, parties 5, 7 et 7.1.

## Hors périmètre
Rendre automatiquement les jours de suspension.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, QA du 059-d : passer `maxAttempts: 1` à `reserveSubscriptionNotice` (un seul essai depuis le site ; la valeur par défaut est 3). Réserver **après** l'enregistrement de l'action, hors de sa transaction. Un résultat `FAILED`, ou `isRecorded` faux, n'annule rien.
- 2026-12-28, QA du 059-f : CA6, le second envoi est refusé par `ALREADY_SUSPENDED` ou `NOT_SUSPENDED` : montrer la fiche à jour, pas une erreur. Motifs : même longueur maximale qu'au 059-m.
- 2026-12-28, PO (recette du 059-l) : si la visio est déjà ouverte (essai, ou période avec visio, suivi d'une période « Sans visio » déjà payée), remplacer `admin.video.effect` par `admin.video.effectAlreadyOpen` : « La visio est déjà ouverte : elle le restera jusqu'au {date}. L'échéance ne change pas. Aucun e-mail ne part au professionnel. »

## Réalisation (2026-12-28)
- **Pièces du 059-m réemployées** : aperçu, refus, code redemandé, `ActionForm`, `shownEffect`. Le déroulé de l'annulation devient `submitAction` (`action-flow.ts`), commun aux cinq actions sans montant ; son formulaire devient `ReasonForm`. L'aperçu peut maintenant porter une phrase avant les champs et le texte du bouton.
- **Actions possibles** : une seule source, `toSecondaryActions` (`professional-record-view.ts`), pour la fiche et les quatre écrans. Adresse directe d'une action impossible : retour à la fiche, « La situation de ce compte a changé ». `forAdmin` refuse de son côté.
- **Situation changée** : `shownEffect` devient obligatoire pour `suspend` et `reactivate`. Effet recalculé et saisie gardée pour prolonger, réactiver et activer la visio. Suspendre revient à la fiche : son texte ne dit ni l'échéance ni l'état, l'écran n'aurait rien montré de nouveau ; le motif est à retaper.
- **Double envoi** : clé d'envoi reconnue (prolonger, activer la visio) ; `ALREADY_SUSPENDED` et `NOT_SUSPENDED` montrent la fiche à jour, sans erreur.
- **E-mail « suspendu à la main »** : `sendManualSuspensionEmail`, après l'enregistrement et hors de sa transaction, réservé par l'identifiant de la suspension, un seul essai, sans le motif. Rien si le compte est déjà réactivé ou en suppression. Envoyé aussi avant l'ouverture de l'abonnement.
- **Bouton « Prolonger »** : sans date tant que le nombre de jours n'est pas valable (texte existant `admin.extend.action`).
- **Police très agrandie** : dans la fiche, le texte d'un bouton passe sous son icône au lieu d'être coupé.

### Écarts avec la maquette
- Boutons des écrans d'action non fixés au téléphone (décision du PO, 059-m).
- Téléphone, avant l'ouverture : « L'abonnement n'est pas encore ouvert » vient après « Suspendre », pas avant.

### Pour le PO
- « Aucun e-mail ne part au professionnel » (réactiver, activer la visio) est vrai de l'action. Mais la tâche planifiée peut envoyer ensuite l'e-mail de la situation retrouvée (grâce, impayé, rappel d'échéance), comme après une annulation (`admin.cancelEntry.emailMayFollow`). Aucun texte ne le dit à la réactivation : à accepter ou à écrire.

### Tests
`docs/tests.md`, partie 7.107. Le départ d'un rappel déjà prévu pendant une suspension à la main est vérifié dans `apps/jobs/src/send-due-reminders.int.test.ts` ; de bout en bout, le rappel reste prévu après la suspension.

## Revue + QA (28/12/2026)
**Verdict : vert.** Aucun défaut bloquant ni majeur. CA1 à CA7 et CA9 vérifiés ; CA8 : suite verte, captures à valider par le porteur. Le changement de texte demandé par le PO sur « Réactiver » reste à faire ; il est suivi par le PO et n'est pas compté ici.

**Défaut mineur, connu**
1. Même limite que le défaut mineur 1 du 059-m, acceptée alors pour le paiement : si le site ou la base tombe entre la suspension et la réservation de l'e-mail, le compte est suspendu, l'e-mail ne part pas et la fiche ne le montre pas. Renvoyer le formulaire ne le fait pas partir (« déjà suspendu »).

**Changement de `suspend` et `reactivate` : juste.** L'effet montré est maintenant comparé sous le verrou. C'est nécessaire pour réactiver : à minuit, « rouvriront aussitôt » devient faux. Pour suspendre, c'est plus strict que l'écran ne l'exige, mais sûr : rien n'est enregistré et la fiche montre ce qui a changé. Le test « paiement et suspension simultanés » attendait que la suspension passe toujours ; préparées sur la même fiche, une seule des deux passe désormais. Le nouvel attendu est le bon. Motif à retaper dans ce cas : accepté par le PO.

**Vérifié en plus** (tests ajoutés) : aperçu avant minuit et envoi après, pour suspendre et pour activer la visio (le texte passe de « déjà ouverte » à « s'ouvre ») ; période « Avec visio » suivie d'un mois « Sans visio » déjà payé ; prolongation et suspension au même instant. Relu : le motif n'est lu que par l'administration ; les faits d'abonnement lus ailleurs ne le contiennent pas.

**Motif oublié à la suspension** : « Indiquez un motif. » sous le champ, champ encadré et focus dessus, au téléphone et à l'ordinateur. Capture ajoutée (`08-suspendre-motif-oublie`). Les autres captures sont conformes à la maquette et aux deux écarts déclarés.

**Contre-épreuves** : 11, toutes rouges, toutes remises. Effet non comparé pour suspendre et réactiver, verrou, prolongation pendant une suspension, « Suspendre » et « Réactiver » ensemble, visio activable, double envoi, visio ouverte lue dans `plan`, réouverture, e-mail d'un compte déjà réactivé, motif dans l'e-mail. Contrôle du code récent retiré de « Réactiver », joué dans le navigateur (Chromium, téléphone et ordinateur) : 2 tests en échec, 23 réussis, 1 sauté. Les tests sans navigateur ne voient pas ce retrait, comme au 059-m.

**Résultats** : `pnpm check` vert (4 164 tests, avant l'ajout de 4 tests, verts à part) ; e2e : `suspension` et `actions-directes` 53 réussis, 3 sautés ; `paiements` et `fiche` 107 réussis, 5 sautés ; `administration` et `code` 65 réussis. Aucun échec, aucun délai dépassé.

**Non vérifié** : appareil réel, lecteur d'écran, vrai envoi d'e-mail, écrans sans JavaScript ; « Votre abonnement » d'un compte suspendu (059-j, pas encore fait) ; suite e2e complète, laissée à la CI.

## Recette PO (2026-12-28) : à corriger, un point
Faite sur les captures 01 à 17 et le code. Textes conformes aux avis du 28/12, rien de coupé.

**À corriger : textes de « Réactiver »** (administration, français seulement)

| Clé | Texte | Quand |
|---|---|---|
| `admin.reactivate.effect` | Les réservations rouvriront aussitôt. | les réservations rouvrent |
| `admin.reactivate.noEmail` (nouvelle) | Aucun e-mail ne part au professionnel. | `mayDatedNoticeFollow(après, maintenant)` est faux |
| `admin.reactivate.emailMayFollow` (nouvelle) | Rendo n'annonce pas la réactivation au professionnel. Un e-mail sur son échéance peut partir dans les minutes qui suivent. | `mayDatedNoticeFollow(après, maintenant)` est vrai : grâce, impayé, ou échéance dans 7 jours au plus |

- `emailMayFollow` s'affiche en encadré d'information, aussi sous `stillUnpaid`.
- Ne pas reprendre `cancelEntry.emailMayFollow` : il parle de noter la bonne ligne.
- Tests : échéance lointaine, échéance dans 7 jours au plus, grâce, impayé.

**Accepté**
- « Aucun e-mail ne part au professionnel » sur « Activer la visio ».
- Bouton « Prolonger » sans date tant que le nombre de jours n'est pas valable.
- Avant l'ouverture, notice placée après « Suspendre » : même ordre que sur ordinateur. À noter dans la maquette.
- Situation changée à la suspension : retour à la fiche, motif à retaper. **Exception à la règle du 059-m**, limitée à cet écran : le cas est rare, il n'y a qu'un champ court, et la fiche dit que la situation a changé et montre la nouvelle. À la prolongation, la saisie reste gardée.
- « Réactiver » ne montre pas la formule : non demandé par US-A8.
- E-mail de suspension perdu si le site tombe juste après l'enregistrement : même limite que celle acceptée au 059-m.

### Correction (2026-12-28)
- Textes posés comme demandé ; `effect` et `noEmail` dans un seul encadré, comme avant. Maquette mise à jour.
- **Avant l'ouverture** : `noEmail`, aucun e-mail lié aux dates ne part.
- **Minuit** : la réponse sur l'e-mail entre dans l'effet montré, pour « Réactiver » seulement (`getReactivationEffectKey`). De 8 à 7 jours de l'échéance, rien d'autre ne change : sans cela, l'écran promettrait « aucun e-mail » à tort. L'écran affiche alors le nouveau texte et rien n'est enregistré.
- **Reste, pour le PO** : `mayDatedNoticeFollow` ne compte pas l'e-mail « Abonnement ouvert ». Un compte suspendu avant l'ouverture, puis réactivé pendant l'essai à plus de 7 jours de l'échéance, peut le recevoir ensuite, malgré « Aucun e-mail ne part au professionnel ».

## Vérification des corrections (QA, 28/12/2026) : vert
- **Textes** : les trois clés sont au mot près. « Aucun e-mail » à 8 jours de l'échéance et avant l'ouverture ; « Un e-mail sur son échéance peut partir… » à 7 jours, le jour de l'échéance, en grâce et en impayé, sous `stillUnpaid`.
- **Minuit** : la réponse sur l'e-mail est comparée sous le verrou. De 8 à 7 jours, rien n'est enregistré et l'écran montre le nouveau texte.
- **Captures** `09`, `09b`, `10` : conformes, au téléphone et à l'ordinateur.
- **Contre-épreuves** : 4, toutes rouges, remises. Seuil à 6 jours, réponse hors de l'effet comparé, « aucun e-mail » toujours affiché, encadré absent en impayé.
- **Résultats** : tests touchés 622 réussis (domaine 263, base 89, administration 270) ; e2e `administration-suspension`, site reconstruit, 49 réussis, 3 sautés. `pnpm check` non relancé.

**Deux limites mineures, non bloquantes** (reproduites par un essai non gardé)
1. « Abonnement ouvert » après une réactivation : réel. Il faut un compte créé avant l'ouverture, en essai, à plus de 7 jours de l'échéance, qui n'a pas encore reçu cet e-mail : en pratique, suspendu avant l'ouverture et réactivé dans les trois semaines environ qui la suivent. L'e-mail est juste et utile ; seule la phrase de l'écran est fausse. À couvrir simplement : ne plus dire « Aucun e-mail » si la suspension date d'avant le jour d'ouverture ; la fiche a déjà ces dates. `emailMayFollow` parle de l'échéance, le PO doit dire s'il convient. Avis : acceptable pour la première version.
2. Annulation d'une ligne (059-m) à minuit : réel. De 8 à 7 jours de l'échéance, l'annulation s'enregistre sans que `cancelEntry.emailMayFollow` ait été montré. Moins grave : l'écran ne promet pas l'absence d'e-mail, il omet un avertissement. Correction simple : la même empreinte que « Réactiver » pour l'annulation. Avis : à faire dans un petit correctif à part, pas ici.

### Recette PO, suite (2026-12-28) : accepté
Captures 08 (motif oublié), 09, 09b et 10 vues au téléphone et sur ordinateur : textes exacts, bon texte dans chaque cas, rien de coupé. « Indiquez un motif. » s'affiche sous le champ.

**Limites acceptées, sans changement de code ni de texte**
1. **E-mail « Abonnement ouvert » après une réactivation** : accepté. Il faut un compte suspendu avant l'ouverture, puis réactivé pendant l'essai à plus de 7 jours de l'échéance. Le cas est rare et lié à la période d'ouverture. L'e-mail est juste et utile au professionnel : il lui annonce son essai.
2. **Écran d'annulation du 059-m, minuit entre l'affichage et l'envoi** : accepté. Aucun e-mail d'échéance ne part avant 9 h, il reste donc la nuit pour noter la bonne ligne.
