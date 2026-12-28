# Ticket 059-n — Administration : prolonger, suspendre, réactiver, activer la visio

- **Statut** : en revue : code et tests faits ; revue + QA, recette PO et captures (CA8) à faire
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
