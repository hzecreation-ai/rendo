# Ticket 059-m — Administration : noter un paiement, annuler une ligne

- **Statut** : à faire
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-d, 059-l ; maquettes validées
- **Besoins** : US-A4, US-A5, US-P4 (« paiement reçu »)
- **Recette PO** : requise
- **Branche** : `feature/059-m-admin-paiements`

## Objectif
Le porteur note un paiement ou corrige une erreur, en voyant l'effet **avant** d'enregistrer.

## Critères d'acceptation
- [ ] CA1 : formulaire : durée (1 mois ou 1 an), montant en DH, moyen, date de réception (aujourd'hui par défaut), note facultative avec son aide.
- [ ] CA2 : montant prérempli avec le prix de la durée choisie, modifiable. Montant modifié à la main : changer la durée ne l'écrase pas.
- [ ] CA3 : aperçu calculé par le serveur : échéance avant et après, état. Suspendu à la main : `admin.payment.manualWarning`. Échéance encore dépassée après le paiement : l'état affiché le montre.
- [ ] CA4 : erreurs `admin.payment.error.*` à côté du champ ; la saisie reste.
- [ ] CA5 : double appui : un paiement, un e-mail.
- [ ] CA6 : réservations rouvertes aussitôt si l'état le permet : le lien du professionnel montre à nouveau ses créneaux.
- [ ] CA7 : e-mail « paiement reçu » envoyé après l'enregistrement. Échec : le paiement reste noté, l'échec se voit dans la fiche.
- [ ] CA8 : « Annuler cette ligne » seulement sur la dernière ligne non annulée. Motif obligatoire, résultat montré avant, avec `admin.cancelEntry.suspends` si le compte se ferme. Aucun e-mail.
- [ ] CA9 : la situation a changé depuis l'affichage : rien n'est enregistré, l'écran montre la nouvelle situation.
- [ ] CA10 : code de plus de 15 minutes : nouvelle vérification, puis retour au formulaire.
- [ ] CA11 : actions absentes avant l'ouverture et pour un compte en suppression, et refusées par le serveur.
- [ ] CA12 : suite complète verte ; captures validées par le porteur.

- [ ] CA13 (décision 59 ; textes : avis du PO sur les deux formules, parties 2.3 et 6) : choix de la formule en premier, « Sans visio » ou « Avec visio », obligatoire et **sans présélection**. Le montant se préremplit une fois formule et durée choisies ; la règle de CA2 vaut pour les deux.
- [ ] CA14 : l'aperçu montre la formule après l'action et son prochain changement ; `admin.payment.videoCloses` si la visio ferme dès l'enregistrement. L'e-mail « paiement reçu » reçoit la phrase de formule qui correspond, choisie après l'enregistrement.
- [ ] CA15 : montant au-delà de 100 000 DH (`MAX_SUBSCRIPTION_AMOUNT_CENTIMES`, 059-c et 059-q) : erreur à côté du champ, rien n'est enregistré. Texte : avis du PO sur les deux formules, partie 6.
- [ ] CA16 : « Annuler cette ligne » marche aussi sur « Visio activée », avec `admin.cancelEntry.dueUnchanged` et, si la visio ferme, `.videoCloses`.
- [ ] CA17 : ni la formule, ni la durée, ni le moyen ne sont cochés d’avance ; oubliés, une erreur s’affiche à côté du champ et rien n’est enregistré (`admin.payment.error.plan`, `.duration`, `.method` ; avis du PO sur les deux formules, partie 6).
- [ ] CA18 : écran d'annulation : `admin.cancelEntry.emailMayFollow` si, après l'annulation, le compte est en grâce, suspendu pour impayé ou à 7 jours ou moins de l'échéance (PO, recette du 059-h).
- [ ] CA19 : note et motifs de 500 caractères au plus, contrôlés par le serveur, saisie gardée (`admin.error.textTooLong`).

## Fichiers concernés
- `apps/web/src/app/(app)/(produit)/admin/professionnels/[id]/` : `paiement/`, `annuler/`, `actions.ts`
- `apps/web/src/admin/payment-flow.ts`, `void-entry-flow.ts`, `subscription-email-sender.ts`, avec leurs tests
- `e2e/tests/administration-paiements.spec.ts`, `captures-059m.spec.ts`

## Tests attendus
L'exemple de US-A5 de bout en bout ; paiement pendant l'essai, la grâce, après la suspension, et pendant une suspension à la main.

## Sécurité
Chaque action appelle `requireAdmin` avec le contrôle des 15 minutes. Captures : montant remplacé par « [prix] », jamais de coordonnées bancaires.

## Conditions de vérification
- [ ] Téléphone et ordinateur, police à 200 %, clavier
- [ ] Montant avec virgule, très grand, vide

## Changement visible
Oui, au porteur seul. Captures obligatoires.

## Travail en parallèle
Avec 059-o. Pas avec 059-l ni 059-n.

## Textes exacts
Avis PO, parties 5, 7 et 7.1 (CA9 : `admin.error.changed` ; CA10 : `admin.code.again`).

## Hors périmètre
Facture, remboursement, paiement en ligne.

## Questions au porteur
Aucune. Factures hors de l'appli : décision 58.2.

## Décisions
- 2026-12-28, QA du 059-d : passer `maxAttempts: 1` à `reserveSubscriptionNotice` (un seul essai depuis le site ; la valeur par défaut est 3). Réserver **après** l'enregistrement de l'action, hors de sa transaction. Un résultat `FAILED`, ou `isRecorded` faux, n'annule rien.
- 2026-12-28, QA du 059-f, **propositions, confirmées par le chef de projet le même jour** (détail dans la fiche 059-f) :
  - CA9 : au début de ce ticket, comparer sous le verrou ce que l'écran montrait (avant **et** après), une fois le double envoi reconnu ;
  - textes libres : 500 caractères au plus pour la note et les motifs, contrôlés par le serveur ; texte d'erreur à écrire par le PO ;
  - CA5 : le second envoi d'une annulation est refusé par `ALREADY_VOIDED` : montrer la fiche à jour, pas une erreur.
- 2026-12-28, PO (recette du 059-l) : à l'annulation d'une activation, `admin.cancelEntry.videoCloses` seulement si la visio ferme vraiment aussitôt ; pas si l'essai ou une période avec visio la garde ouverte.
