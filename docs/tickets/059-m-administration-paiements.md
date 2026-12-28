# Ticket 059-m — Administration : noter un paiement, annuler une ligne

- **Statut** : terminé, PR #169
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-d, 059-l ; maquettes validées
- **Besoins** : US-A4, US-A5, US-P4 (« paiement reçu »)
- **Recette PO** : requise
- **Branche** : `feature/059-m-admin-paiements`

## Objectif
Le porteur note un paiement ou corrige une erreur, en voyant l'effet **avant** d'enregistrer.

## Critères d'acceptation
- [x] CA1 : formulaire : durée (1 mois ou 1 an), montant en DH, moyen, date de réception (aujourd'hui par défaut), note facultative avec son aide.
- [x] CA2 : montant prérempli avec le prix de la durée choisie, modifiable. Montant modifié à la main : changer la durée ne l'écrase pas.
- [x] CA3 : aperçu calculé par le serveur : échéance avant et après, état. Suspendu à la main : `admin.payment.manualWarning`. Échéance encore dépassée après le paiement : l'état affiché le montre.
- [x] CA4 : erreurs `admin.payment.error.*` à côté du champ ; la saisie reste.
- [x] CA5 : double appui : un paiement, un e-mail.
- [x] CA6 : réservations rouvertes aussitôt si l'état le permet : le lien du professionnel montre à nouveau ses créneaux.
- [x] CA7 : e-mail « paiement reçu » envoyé après l'enregistrement. Échec : le paiement reste noté, l'échec se voit dans la fiche.
- [x] CA8 : « Annuler cette ligne » seulement sur la dernière ligne non annulée. Motif obligatoire, résultat montré avant, avec `admin.cancelEntry.suspends` si le compte se ferme. Aucun e-mail.
- [x] CA9 : la situation a changé depuis l'affichage : rien n'est enregistré, l'écran montre la nouvelle situation.
- [x] CA10 : code de plus de 15 minutes : nouvelle vérification, puis retour au formulaire.
- [x] CA11 : actions absentes avant l'ouverture et pour un compte en suppression, et refusées par le serveur.
- [x] CA12 : suite complète verte ; captures validées par le porteur.

- [x] CA13 (décision 59 ; textes : avis du PO sur les deux formules, parties 2.3 et 6) : choix de la formule en premier, « Sans visio » ou « Avec visio », obligatoire et **sans présélection**. Le montant se préremplit une fois formule et durée choisies ; la règle de CA2 vaut pour les deux.
- [x] CA14 : l'aperçu montre la formule après l'action et son prochain changement ; `admin.payment.videoCloses` si la visio ferme dès l'enregistrement. L'e-mail « paiement reçu » reçoit la phrase de formule qui correspond, choisie après l'enregistrement.
- [x] CA15 : montant au-delà de 100 000 DH (`MAX_SUBSCRIPTION_AMOUNT_CENTIMES`, 059-c et 059-q) : erreur à côté du champ, rien n'est enregistré. Texte : avis du PO sur les deux formules, partie 6.
- [x] CA16 : « Annuler cette ligne » marche aussi sur « Visio activée », avec `admin.cancelEntry.dueUnchanged` et, si la visio ferme, `.videoCloses`.
- [x] CA17 : ni la formule, ni la durée, ni le moyen ne sont cochés d’avance ; oubliés, une erreur s’affiche à côté du champ et rien n’est enregistré (`admin.payment.error.plan`, `.duration`, `.method` ; avis du PO sur les deux formules, partie 6).
- [x] CA18 : écran d'annulation : `admin.cancelEntry.emailMayFollow` si, après l'annulation, le compte est en grâce, suspendu pour impayé ou à 7 jours ou moins de l'échéance (PO, recette du 059-h).
- [x] CA19 : note et motifs de 500 caractères au plus, contrôlés par le serveur, saisie gardée (`admin.error.textTooLong`).

## Fichiers concernés
- `apps/web/src/app/(app)/(produit)/admin/professionnels/[id]/` : `paiement/`, `annuler/`, `actions.ts`
- `apps/web/src/admin/payment-flow.ts`, `void-entry-flow.ts`, `subscription-email-sender.ts`, avec leurs tests
- `e2e/tests/administration-paiements.spec.ts`, `captures-059m.spec.ts`

## Tests attendus
L'exemple de US-A5 de bout en bout ; paiement pendant l'essai, la grâce, après la suspension, et pendant une suspension à la main.

## Sécurité
Chaque action appelle `requireAdmin` avec le contrôle des 15 minutes. Captures : montant remplacé par « [prix] », jamais de coordonnées bancaires.

## Conditions de vérification
- [x] Téléphone et ordinateur, police à 200 %, clavier
- [x] Montant avec virgule, très grand, vide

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

## Réalisation (2026-12-28)
- **Effet montré** : l'écran renvoie l'empreinte de la situation avant et après (`getShownEffectKey`). `forAdmin` la compare sous le verrou, une fois le double envoi reconnu, et refuse par `SITUATION_CHANGED`. Obligatoire pour les quatre actions qui changent l'échéance ou la formule ; le 059-n la reprend pour la prolongation et l'activation de la visio.
- **Textes libres** : `cleanSubscriptionText` et `SUBSCRIPTION_TEXT_MAX_LENGTH`, contrôlés à l'écran et de nouveau par `forAdmin` (`TEXT_TOO_LONG`).
- **Pièces communes pour le 059-n** : `action-flow.ts` (refus), `action-state.ts`, `action-form.tsx` (aperçu, code redemandé, envoi), `choice-field.tsx`, `action-bar.tsx`, `action-result-notice.tsx`.
- **Aperçu** : demandé au serveur à chaque choix. Envoyé avant son arrivée, le formulaire le montre et n'enregistre rien.
- **Double envoi** : une clé par affichage. Réponse perdue puis renvoi : le premier paiement est reconnu. Retour en arrière puis même saisie : un second paiement.
- **Écran ouvert sur une action devenue impossible** (compte en suppression, abonnement fermé, ligne plus annulable) : retour à la fiche avec `admin.error.changed`.
- **Code de plus de 15 minutes** : demandé dans l'écran. Une fois accepté, la saisie revient et le porteur appuie de nouveau : rien ne part seul.
- Aucune migration.

Défaut trouvé par les tests de bout en bout et corrigé : après un envoi sans réponse, le formulaire portait deux clés ; le renvoi n'était pas reconnu et l'écran disait à tort que la situation avait changé.

À regarder en QA et en recette :
- `admin.cancelEntry.emailMayFollow` est dans un encadré d'information, absent de la maquette ;
- sans JavaScript, le nouveau code fait perdre la saisie.

Tests : `docs/tests.md`, partie 7.102.

## Recette PO (28/12/2026)
**À corriger, deux points**, sur dossier (captures téléphone, ordinateur, 320 px police à 200 % ; textes et code). Textes conformes aux avis ; échéance, fermeture de la visio, suspension et e-mail « paiement reçu » conformes à US-A4, US-A5 et US-P4.
À corriger : (1) écrans d'action au téléphone : barre non fixée, bouton juste sous l'aperçu et ses avertissements, vaut aussi pour le 059-n ; (2) `admin.payment.error.amountFormat` pour un montant non vide et illisible.
Accepté : `admin.cancelEntry.emailMayFollow` en encadré d'information ; retour en arrière puis même saisie, compté comme un second paiement, sans avertissement ; au-delà de 2 heures, changer un choix renvoie au code et la saisie est perdue ; sans JavaScript, saisie perdue au nouveau code. CA2 l'emporte sur le critère 2 de la partie 5 bis de la maquette.

**Corrections faites (28/12/2026)** : (1) dans `ActionForm`, repris par le 059-n, le bouton suit l'aperçu et ses avertissements et n'est plus jamais fixé ; la fiche garde sa barre ; maquette, parties 6 et 7, et test de bout en bout au téléphone ; (2) `admin.payment.error.amountFormat` = « Écrivez le montant en chiffres, avec deux décimales au plus. » pour des lettres, un signe ou plus de deux décimales ; vide ou 0 et montant trop haut inchangés ; (3) maquette, partie 5 bis, critère 2 : un montant corrigé à la main n'est pas écrasé.

## Revue + QA (28/12/2026)
**Verdict : vert.** Aucun défaut bloquant ni majeur. CA1 à CA11 et CA13 à CA19 vérifiés ; CA12 : suite verte, captures à valider par le porteur. Les deux corrections demandées par le PO sont faites et vérifiées.

**Défauts mineurs, à trancher, sans bloquer la fusion**
1. CA7, cas rare : si la base ou le site tombe juste après l'enregistrement du paiement et avant la réservation de l'e-mail, l'e-mail ne part pas et la fiche ne le montre pas. Le paiement reste noté. Un service d'e-mail en panne, mal réglé ou une adresse non prouvée se voient bien dans la fiche.
2. Texte, cas rare, pour le PO : « Sans visio » payé d'avance alors que des périodes sans puis avec visio suivent déjà. L'aperçu et l'e-mail ne disent que le prochain changement, pas la réouverture de la visio entre les deux. Conforme aux textes validés ; dates et formules enregistrées justes.
3. Affichage à 320 px, police à 200 % : dans l'aperçu, le « : » qui suit « Échéance » passe seul à la ligne. Rien n'est coupé.

**Vérifié en plus** (tests ajoutés) : échéances calculées à la main à travers le vrai formulaire (jour 31, 29 février, un an, dernière milliseconde de grâce, suspension à la main), aperçu comparé à la fiche après chaque paiement ; annulation qui rend le jour de référence ; deux onglets au même instant ; ligne d'un autre compte ; les trois actions envoyées directement au serveur sans session, par un professionnel et sans code récent.

**Contre-épreuves** : 15, dont 14 rouges, toutes remises. Jour limite de la grâce, jour de référence, décimales, effet montré non comparé, empreinte sans l'après, verrou, double envoi, ligne annulable, compte en suppression, second essai d'e-mail, e-mail d'un paiement annulé, avertissement de la visio, garde de l'aperçu, code récent du paiement et de l'annulation. Le contrôle du code récent n'est pas vu par les tests sans navigateur : pour l'annulation, aucun test ne le voyait avant `administration-actions-directes.spec.ts`. Pour le paiement, la contre-épreuve n'a été lancée que sans navigateur, où elle reste verte.

**Résultats** : `pnpm check` vert (4 083 tests) ; e2e `administration` en entier : 168 réussis, 5 sautés (tests prévus pour un seul projet ou pour le téléphone), aucun échec ni relance ; nouveau test direct : 4 sur 4.

**Non vérifié** : appareil réel, lecteur d'écran, vrai envoi d'e-mail, vraie application d'authentification, écrans sans JavaScript.

## Recette PO, verdict final (28/12/2026) : accepté
Sur les captures refaites et le code. Les deux corrections sont conformes ; « Sans visio » payé pendant l'essai est vu à l'écran, formule en deux temps et sans avertissement.

Limites connues, acceptées par le PO pour la première version :
- Défaut mineur 1 (écart à US-P4, CA7) : si le site ou la base tombe entre l'enregistrement du paiement et la réservation de l'e-mail, l'e-mail « paiement reçu » ne part pas et la fiche ne le montre pas. Le paiement et l'échéance restent justes. Ne pas noter le paiement une seconde fois : prévenir le professionnel directement.
- Défaut mineur 2 : avec plusieurs périodes payées d'avance de formules différentes, l'aperçu et l'e-mail ne disent que le prochain changement. Les périodes enregistrées sont justes et l'historique les montre toutes. À revoir si le cas se présente.
- Défaut mineur 3 : à 320 px et police à 200 %, le « : » de l'aperçu peut passer seul à la ligne. Rien n'est coupé.
- Écran d'annulation, minuit entre l'affichage et l'envoi (vu au 059-n) : l'avertissement « un e-mail peut partir » peut manquer. Accepté : aucun e-mail d'échéance ne part avant 9 h.

## Validation du porteur
2026-12-28 : captures validées (« Valider 059-m »), avec le bouton sous l'aperçu au téléphone, au lieu de la barre fixée de la maquette.

## Complément de la QA
Contre-épreuve « code récent » du paiement, jouée dans le navigateur (Chromium téléphone) : contrôle retiré, 2 tests en échec (059M-15 et les actions appelées directement), 12 réussis ; code remis.
