# Ticket 059-n — Administration : prolonger, suspendre, réactiver, activer la visio

- **Statut** : à faire
- **Taille** : M (S avant la décision 59)
- **Ticket parent** : 059
- **Dépendances** : 059-m ; maquettes validées
- **Besoins** : US-A6, US-A7, US-A8, US-P4 (« suspendu à la main »)
- **Recette PO** : requise
- **Branche** : `feature/059-n-admin-prolonger-suspendre`

## Objectif
Quatre actions secondaires de la fiche, chacune avec une confirmation qui montre l'effet.

## Critères d'acceptation
- [ ] CA1 : prolonger : 1 à 365 jours, motif obligatoire, échéance avant et après et état montrés avant de confirmer, bouton « Prolonger jusqu'au {date} ». Aucun e-mail. Absent et refusé pendant une suspension à la main et avant l'ouverture.
- [ ] CA2 : suspendre : motif obligatoire, `admin.suspend.effect` avant de confirmer. Effet immédiat sur le lien du professionnel. L'échéance ne change pas. E-mail « suspendu à la main », sans le motif.
- [ ] CA3 : suspendre est possible avant l'ouverture de l'abonnement.
- [ ] CA4 : réactiver : proposé seulement pour une suspension à la main. Grâce finie : `admin.reactivate.stillUnpaid` avant de confirmer ; sinon `admin.reactivate.effect`. Aucun jour rendu, aucun e-mail.
- [ ] CA5 : « Suspendre » ou « Réactiver », jamais les deux.
- [ ] CA6 : double appui : un seul effet, une seule ligne au journal, un seul e-mail.
- [ ] CA7 : la prolongation apparaît dans l'historique et peut être annulée comme une ligne (059-m).
- [ ] CA8 : suite complète verte ; captures validées par le porteur.

- [ ] CA9 (décision 59, US-A6 bis) : « Activer la visio » : proposé seulement si `canActivateVideo` (échéance pas dépassée, au moins un jour sans visio jusqu'à elle, pas de suspension à la main), et refusé ailleurs par le serveur. Motif obligatoire, aucun champ de montant. Son écran montre jusqu'à quelle date la visio s'ouvre et que l'échéance ne change pas. Aucun e-mail. Annulable comme une ligne (059-m). Textes `admin.video.*` : avis du PO sur les deux formules, partie 6.

## Fichiers concernés
- `apps/web/src/app/(app)/(produit)/admin/professionnels/[id]/` : `prolonger/`, `suspendre/`, `reactiver/`, `activer-la-visio/`, `actions.ts`
- `apps/web/src/admin/` : parcours et textes
- `e2e/tests/administration-suspension.spec.ts`, `captures-059n.spec.ts`

## Tests attendus
De bout en bout : suspendre, réserver est refusé, un rappel déjà prévu part, réactiver, réserver marche. Prolonger un compte suspendu pour impayé.

## Sécurité
Mêmes contrôles que le 059-m. Le motif n'est ni dans l'e-mail, ni dans l'espace du professionnel, ni sur la page du client.

## Conditions de vérification
- [ ] Téléphone et ordinateur, police à 200 %, clavier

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
