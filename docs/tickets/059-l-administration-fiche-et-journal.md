# Ticket 059-l — Administration : fiche d'un professionnel, historique et journal

- **Statut** : en revue
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-k ; maquettes validées
- **Besoins** : US-A3, US-A10, US-P4 (CA7)
- **Recette PO** : requise
- **Branche** : `feature/059-l-admin-fiche`

## Objectif
Un seul écran donne la situation d'un professionnel, en lecture seule. Le journal garde toutes les actions.

## Critères d'acceptation
- [x] CA1 : A3 `/admin/professionnels/{id}` : nom affiché, métier, e-mail, numéro, langue, date de création.
- [x] CA2 : état, échéance et, pendant la grâce, `admin.record.suspendsOn`. Pas encore ouvert : `admin.opening.notOpen`.
- [x] CA3 : messages WhatsApp et minutes de visio (par participant), ce mois-ci et depuis le début.
- [x] CA4 : historique, le plus récent en premier : paiements (durée, montant, moyen, date de réception, note), annulations, prolongations, suspensions, réactivations, avec date, motif, échéance avant et après. Libellés `admin.entry.*`, jamais le nom du bouton. Ligne annulée barrée, avec « Annulé », la date et le motif.
- [x] CA5 : e-mail non parti : `admin.record.emailFailed`, avec le nom court de l'e-mail (`admin.emailName.*`), ni son objet ni l'adresse.
- [x] CA6 : compte en suppression : `admin.record.deleting`. Identifiant inconnu : « introuvable ».
- [x] CA7 : A4 `/admin/journal` : toutes les actions, accès compris, les plus récentes d'abord, par pages. Chaque ligne : date et heure, action, professionnel, valeurs avant et après, motif lu sur la ligne visée (US-A10). Compte effacé : `admin.journal.erasedAccount`, sans lien ni motif.
- [x] CA8 : aucune donnée de client ni de rendez-vous ; aucun lien vers l'espace du professionnel.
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
- [x] Téléphone et ordinateur, police à 200 %, clavier
- [x] Motif et note très longs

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
- 2026-12-28, chef de projet : CA10 (formules) attend la validation du porteur ; pas codé.

## Réalisation (2026-12-28)

**Fait** : CA1 à CA8. **Reste** : CA9 (captures à valider par le porteur, suite e2e complète à la CI) et CA10 (en attente).

- **A3** (`admin/professionnels/[id]/page.tsx`, `src/admin/professional-record-view.ts`) : situation, e-mails non partis, historique, coordonnées, compteurs. Une seule lecture par demande, partagée avec le titre de l'onglet.
- **A4** (`admin/journal/page.tsx`, `src/admin/journal-view.ts`) : 50 actions par page.
- **Mots communs** à l'historique et au journal : `src/admin/action-labels.ts`. Étiquette d'état partagée avec la liste : `status-tag.tsx`. Erreur de lecture et citation : `admin-parts.tsx`.
- **A2** : chaque ligne est un lien ; « Journal » dans l'en-tête.
- **Hors de la liste des fichiers** : `packages/db/src/admin-scope.ts`. `listActions` lisait des pages numérotées : une action ajoutée entre deux pages en répétait une. Elle part maintenant de la dernière action montrée (`olderThan`) ou de la première (`newerThan`).

**Choix**
- **Ligne annulée** : elle garde sa place ; l'effet et le motif de l'annulation suivent, non barrés (CA4).
- **Échéance inchangée** (suspension, réactivation) : une seule date dans l'historique, rien dans le journal.
- **Journal** : l'état avant et après s'ajoute à l'échéance quand il change (US-A10).
- **Visio activée** : libellé seul, sans motif ni formule, pour ne pas cacher une action ; le reste vient avec CA10.
- **Compte effacé** : la durée d'une prolongation est effacée avec elle ; le journal dit « Prolongation ».
- **E-mail au résultat inconnu** : même phrase qu'un échec, alors qu'il est peut-être parti.
- **Compte ancien sans numéro** : la ligne « Numéro WhatsApp » n'apparaît pas.

**Comment tester** : `docs/tests.md`, 7.100. Captures : commande en tête de `captures-059l.spec.ts`.

**Écarts avec la maquette**
- Aucun bouton ni barre du bas : 059-m et 059-n.
- « Annulé le {date} » dans l'étiquette (texte T10), au lieu de « Annulé ».
- État avant et après dans le journal pour un paiement, une prolongation ou une annulation qui le change.

**Points d'attention pour la revue**
- Langue arabe écrite « العربية », texte déjà employé sur le site : à confirmer par le PO.
- Un numéro déclaré mais pas encore prouvé ne se distingue pas : aucun texte n'est fixé.
- **Non vérifié sur appareil.**
