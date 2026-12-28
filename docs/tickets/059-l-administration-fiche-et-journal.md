# Ticket 059-l — Administration : fiche d'un professionnel, historique et journal

- **Statut** : revue + QA verte, recette PO acceptée ; captures (CA9) à valider par le porteur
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

- [x] CA10 (décision 59) : la fiche montre la formule du jour et le changement à venir avec sa date ; l'historique montre la formule de chaque paiement et les lignes « Visio activée » avec leur motif ; le journal aussi. Textes : avis du PO sur les deux formules, partie 6.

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
- 2026-12-28, porteur (décision 60) : formules validées, CA10 à coder.

## Réalisation (2026-12-28)

**Fait** : CA1 à CA8, puis CA10 et les quatre textes du PO (« Seconde passe », plus bas). **Reste** : CA9 (captures à valider par le porteur, suite e2e complète à la CI).

- **A3** (`admin/professionnels/[id]/page.tsx`, `src/admin/professional-record-view.ts`) : situation, e-mails non partis, historique, coordonnées, compteurs. Une seule lecture par demande, partagée avec le titre de l'onglet.
- **A4** (`admin/journal/page.tsx`, `src/admin/journal-view.ts`) : 50 actions par page.
- **Mots communs** à l'historique et au journal : `src/admin/action-labels.ts`. Étiquette d'état partagée avec la liste : `status-tag.tsx`. Erreur de lecture et citation : `admin-parts.tsx`.
- **A2** : chaque ligne est un lien ; « Journal » dans l'en-tête.
- **Hors de la liste des fichiers** : `packages/db/src/admin-scope.ts`. `listActions` lisait des pages numérotées : une action ajoutée entre deux pages en répétait une. Elle part maintenant de la dernière action montrée (`olderThan`) ou de la première (`newerThan`).

**Choix**
- **Ligne annulée** : elle garde sa place ; l'effet et le motif de l'annulation suivent, non barrés (CA4).
- **Échéance inchangée** (suspension, réactivation) : une seule date dans l'historique, rien dans le journal.
- **Journal** : l'état avant et après s'ajoute à l'échéance quand il change (US-A10).
- **Compte effacé** : la durée d'une prolongation est effacée avec elle ; le journal dit « Prolongation ».
- **Compte ancien sans numéro** : la ligne « Numéro WhatsApp » n'apparaît pas.

**Comment tester** : `docs/tests.md`, 7.100. Captures : commande en tête de `captures-059l.spec.ts`.

**Écarts avec la maquette**
- Aucun bouton ni barre du bas : 059-m et 059-n.
- « Annulé le {date} » dans l'étiquette (texte T10), au lieu de « Annulé ».
- État avant et après dans le journal pour un paiement, une prolongation ou une annulation qui le change.

**Points d'attention pour la revue**
- **Non vérifié sur appareil.**

### Seconde passe (2026-12-28) : textes du PO et CA10
- **Quatre textes du PO** : faits, mot pour mot. L'envoi non confirmé a son propre encadré, d'avertissement ; l'encadré d'erreur ne garde que les échecs.
- **Formule de la situation** : calculée par `getPlanSummary` (`packages/domain`), d'après `isVideoIncluded` et `nextVideoChange`, jamais `plan`. `shownPlan` (`packages/db`), prévu pour la liste (059-k, CA13), s'en sert aussi. Phrase : `planText` (`src/admin/action-labels.ts`), à réemployer pour les aperçus du 059-m.
- **Historique et journal** : « Paiement · 1 mois · sans visio » ; « Visio activée », « Sans visio → Avec visio » et le motif ; annulation : « Avec visio → Sans visio ».
- **Journal** : colonne de l'action élargie, pour que le nouveau libellé tienne sur une ligne.

**Choix confirmés en recette PO**
- Sans paiement valable, la formule ne s'affiche que pendant l'essai : rien en grâce, suspendu (à la main compris, même pendant les 30 jours), ni avant l'ouverture. Rien non plus pour un compte en suppression, comme l'échéance.
- Suspendu pour impayé après un paiement : la dernière formule payée reste affichée.
- L'historique d'une activation montre aussi « Sans visio → Avec visio » (avis du PO, partie 6) ; la planche A3-o ne le dessine pas.
- Compte effacé : l'annulation d'une activation dit « Ligne annulée » sans la formule, car la ligne est effacée avec le compte.

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important dans le code. Restent la recette PO, les captures à valider (CA9) et la suite e2e complète à la CI.

### Tests lancés
- `pnpm check` : vert, 3 943 réussis.
- e2e de l'administration (`E2E_PORT=3510`) : 113 réussis. Au passage suivant, poste chargé, 7 tests ont dépassé 30 s ; relancés seuls, ils passent.

### Critères d'acceptation
- CA1 à CA3 : ✅ e2e, tests unitaires, captures relues.
- CA4 : ✅ trois comptes suivis par les vraies actions, comparés à un calcul à la main : ligne annulée, prolongations en grâce et après suspension, suspensions répétées, échéances avant et après.
- CA5, CA6 : ✅ nom court seulement ; identifiant inconnu, mal formé ou compte effacé : même page, 404.
- CA7 : ✅ 10 000 actions, 73 par date, parcourues dans les deux sens : ni trou ni doublon en descendant, malgré une action ajoutée et un compte effacé en route. En remontant, la première page reste pleine et peut répéter des lignes : choix voulu. Quatre requêtes par page, 7 ms en moyenne, 14 ms au plus, en base sur le poste. Repère inventé : première page.
- CA8 : ✅ réponse entière relue.
- CA9 : ⚠️ ouvert : captures au porteur, suite e2e complète à la CI.
- CA10 : pas codé à cette passe (voir la seconde). Une « Visio activée » présente dans les données s'affiche, libellé seul.

### Accès
✅ Sans le bon compte, chaque page et ses données de navigation répondent comme une adresse inconnue, que la fiche existe ou non. Code de plus de 2 heures : écran du code, sans donnée. Rien d'exploitable trouvé dans le diff ni dans les messages de commit.

### Conditions de vérification
Téléphone et ordinateur, Chromium et WebKit, 320 px, 200 %, police large, clavier, axe, hors ligne, textes de 500 caractères : ✅.

### Revue de code
Fusion du 059-k (`admin-frame.tsx`) : ✅ les deux entrées du menu ont la correction de largeur.

Mineur :
- Un e-mail au résultat inconnu est annoncé « non envoyé » alors qu'il est peut-être parti : à trancher en recette PO.
- Écrans « illisible » (fiche et journal) relus, sans test.

### Corrections et tests ajoutés par la QA
- `administration.spec.ts` (059-k), test instable corrigé : 5 échecs sur 16 en répétition. Next.js envoie les mêmes lignes de données dans un ordre variable ; elles sont triées avant la comparaison, puis 16 réussites sur 16. L'ordre n'est donc plus comparé. À reprendre sur la branche du 059-k si elle part seule.
- Temps permis triplé pour trois tests proches de 30 s.
- Tests 059L-13 à 059L-16, et police large sur les deux écrans.

### Contre-épreuves
Cinq, annulées, `git diff` vide : page du journal qui reprend le repère (2 tests échouent) ; effet de l'annulation faux (2) ; garde du journal retirée (1 unitaire, 2 e2e) ; motif rendu en HTML (1) ; retour à la ligne retiré (1).

### Non vérifié
Essai sur appareil ; lecteur d'écran ; polices de la CI, approchées par la police large.

## Revue + QA, seconde passe (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important. Portée : les quatre textes du PO, CA10 et la fusion de `develop`. Restent la recette PO du CA10, les captures à valider (CA9) et la suite e2e complète à la CI.

### Tests lancés
- `pnpm check` : vert, 3 958 réussis.
- e2e de l'administration (`E2E_PORT=3570`) : 117 réussis, sans relance.

### Vérifié
- **Textes du PO** : ✅ mot pour mot. Non confirmé et échec dans deux encadrés, avec et sans date ; « Pas encore vérifié » pour un numéro déclaré seulement ; « Noté le » avant « Annulé le », sur une ligne annulée seulement ; « Français » et « Arabe ».
- **CA10, situation** : ✅ huit comptes suivis par les vraies actions, comparés à un calcul à la main, à la première et à la dernière milliseconde de chaque jour vérifié : essai seul ou prolongé, essai déjà payé, deux changements de formule de suite, visio activée puis annulée (pendant l'essai payé et après), paiement annulé, payé pendant la grâce, impayé, suspendu à la main, en suppression, pas ouvert.
- **CA10, historique et journal** : ✅ formule de chaque paiement, activation et annulation avec leur motif. Compte effacé : la formule des paiements reste, sans nom, lien ni motif.
- **Effets de bord** : ✅ `shownPlan` garde la même règle et suit la fiche dans chaque cas. `getPlanSummary` n'est appelé que par l'administration, jamais par la tâche planifiée ni les e-mails ; `getSubscriptionStatus` n'a pas changé.
- **CA8 et accès** : ✅ aucune donnée de client, aucun bouton ; réponses refusées inchangées.
- **Présentation** : ✅ téléphone et ordinateur, Chromium et WebKit, 320 px, 200 %, police large, clavier, axe ; captures relues.
- **Fusion de `develop`** : ✅ documents seulement, sans conflit ni perte.

### Défauts
Mineur, à trancher en recette PO :
- **Activation pendant un essai déjà payé sans visio** : l'historique et le journal disent « Sans visio → Avec visio », alors que la visio était encore ouverte ce jour-là (l'essai la comprend). L'annulation dit de même « Avec visio → Sans visio ». Le texte suit l'avis du PO ; la situation, elle, est juste.
- **Grâce après un essai sans paiement** : la visio reste ouverte, mais la fiche ne dit rien de la formule. Conforme à la maquette (partie 5 bis, critère 5) ; US-A3 (CA2) demande la formule du jour sans prévoir ce cas.

### Tests ajoutés
- `professional-history.int.test.ts` : sept tests, dont le compte effacé.
- `administration-fiche.spec.ts` : phrase de formule la plus longue, activation annulée et e-mail non confirmé, à 320 px, à 200 % et avec axe.

### Contre-épreuves
Treize, annulées, `git diff` vide sur le code ; chacune fait échouer au moins un test.
- Calcul : dernier jour décalé d'un jour, essai annoncé hors de l'essai, formule lue dans `plan`, formule montrée en suppression.
- Textes : échecs et envois non confirmés inversés, numéro vérifié inversé, « Noté le » partout, effet d'une activation inversé, journal sans formule, motif d'un compte effacé.
- Page : formule sans retour à la ligne, encadré des envois non confirmés faux, « Annulé le » avant « Noté le ».

### Non vérifié
Essai sur appareil ; lecteur d'écran ; écrans « illisible », relus sans test.

## Recette PO (28/12/2026) : **acceptée**
2026-12-28, PO : **accepté**, sur dossier (captures téléphone et ordinateur, textes lus dans le code).
- Corrections demandées et faites : langue « Arabe », numéro « Pas encore vérifié », envoi d'e-mail non confirmé distinct d'un échec, « Noté le » sur une ligne annulée.
- CA10 (formules) : textes conformes à l'avis sur les deux formules, partie 6.
- Confirmé : sans paiement valable, la formule ne s'affiche que dans l'état Essai (rien en grâce, ni suspendu, à la main compris).
- Confirmé : suspendu pour impayé après un paiement, la formule de la dernière période reste affichée, activation de la visio comprise.
- Confirmé : compte en suppression, aucune formule dans la situation ; l'historique garde celle des paiements.
- Confirmé : « Sans visio → Avec visio » dans l'historique d'une activation, « Avec visio → Sans visio » à son annulation. L'avis l'emporte sur la planche A3-o.
- Confirmé : visio activée alors qu'elle est encore ouverte (essai, ou période avec visio, suivi d'une période « Sans visio » déjà payée) : « Sans visio → Avec visio » reste, et l'inverse à l'annulation. La ligne dit la formule des jours payés, pas l'ouverture de la visio ce jour-là, que donne la situation.
- Confirmé : compte effacé, « Ligne annulée » sans la formule et « Prolongation » sans la durée ; « Annulé le {date} » dans l'étiquette.
- Sans capture, jugés sur le code : suspendu pour impayé ou en grâce après un paiement, annulation d'une activation pour un compte effacé.
