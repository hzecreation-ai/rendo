# Ticket 059-l — Administration : fiche d'un professionnel, historique et journal

- **Statut** : en cours
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-k ; maquettes validées
- **Besoins** : US-A3, US-A10, US-P4 (CA7)
- **Recette PO** : requise
- **Branche** : `feature/059-l-admin-fiche`

## Objectif
Un seul écran donne la situation d'un professionnel, en lecture seule. Le journal garde toutes les actions.

## Critères d'acceptation
- [ ] CA1 : A3 `/admin/professionnels/{id}` : nom affiché, métier, e-mail, numéro, langue, date de création.
- [ ] CA2 : état, échéance et, pendant la grâce, `admin.record.suspendsOn`. Pas encore ouvert : `admin.opening.notOpen`.
- [ ] CA3 : messages WhatsApp et minutes de visio (par participant), ce mois-ci et depuis le début.
- [ ] CA4 : historique, le plus récent en premier : paiements (durée, montant, moyen, date de réception, note), annulations, prolongations, suspensions, réactivations, avec date, motif, échéance avant et après. Libellés `admin.entry.*`, jamais le nom du bouton. Ligne annulée barrée, avec « Annulé », la date et le motif.
- [ ] CA5 : e-mail non parti : `admin.record.emailFailed`, avec le nom court de l'e-mail (`admin.emailName.*`), ni son objet ni l'adresse.
- [ ] CA6 : compte en suppression : `admin.record.deleting`. Identifiant inconnu : « introuvable ».
- [ ] CA7 : A4 `/admin/journal` : toutes les actions, accès compris, les plus récentes d'abord, par pages. Chaque ligne : date et heure, action, professionnel, valeurs avant et après, motif lu sur la ligne visée (US-A10). Compte effacé : `admin.journal.erasedAccount`, sans lien ni motif.
- [ ] CA8 : aucune donnée de client ni de rendez-vous ; aucun lien vers l'espace du professionnel.
- [ ] CA9 : suite complète verte ; captures validées par le porteur.

- [ ] CA10 (décision 59) : la fiche montre la formule du jour et le changement à venir avec sa date ; l'historique montre la formule de chaque paiement et les lignes « Visio activée » avec leur motif ; le journal aussi. Textes : avis du PO sur les deux formules, partie 6.

## Fichiers concernés
- Nouveaux, sous `apps/web/src/app/(app)/(produit)/admin/` : `professionnels/[id]/page.tsx`, `journal/page.tsx`
- `apps/web/src/admin/` : vues et textes
- `e2e/tests/administration.spec.ts`, `captures-059l.spec.ts`

## Tests attendus
Fiche dans chaque état ; historique vide et long ; ligne annulée ; compte effacé entre l'ouverture de la liste et celle de la fiche.

## Sécurité
Garde du 059-g sur chaque page (test du 059-k). Motifs et notes visibles ici seulement.

## Conditions de vérification
- [ ] Téléphone et ordinateur, police à 200 %, clavier
- [ ] Motif et note très longs

## Changement visible
Oui, au porteur seul. Captures obligatoires.

## Travail en parallèle
Avec 059-j ou 059-o. Pas avec 059-m ni 059-n (même écran).

## Textes exacts
Avis PO, parties 7 et 7.1.

## Hors périmètre
Toute action (059-m, 059-n).

## Questions au porteur
Aucune.

## Décisions
