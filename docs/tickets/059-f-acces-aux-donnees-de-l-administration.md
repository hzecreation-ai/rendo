# Ticket 059-f — `forAdmin` : lire et noter, sans aucune donnée de client

- **Statut** : en revue
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-b, 059-q
- **Besoins** : US-A1 à US-A8, US-A10 ; ADR 010, parties 2 bis et 5
- **Recette PO** : sans objet (écrans aux 059-k à 059-n)
- **Branche** : `feature/059-f-for-admin`

## Objectif
Une seule porte d'entrée en base sert toute l'administration. Aucun écran ne l'appelle encore.

## Critères d'acceptation
- [x] CA1 : `listProfessionals` : nom affiché, e-mail, numéro (prouvé, sinon déclaré), état, échéance ; ordre de US-A1 (en grâce ; essai et actif par échéance ; suspendus ; en suppression).
- [x] CA2 : `findProfessional` : coordonnées, langue, date de création, état, dates ; registre et suspensions avec motifs ; échéance avant et après chaque ligne (lue dans le journal) ; e-mails en échec, ou réservés depuis plus de 10 minutes sans être partis ; sommes de messages et de minutes, ce mois-ci et depuis le début.
- [x] CA3 : `recordPayment`, `grantExtension`, `voidLastEntry`, `suspend`, `reactivate` : sous le verrou des réservations, état relu, contrôles du 059-a, écriture de la ligne **et** du journal dans la même transaction. Chacune rend l'état avant et après.
- [x] CA4 : refus nommés : compte introuvable, en suppression, abonnement pas ouvert (paiement, prolongation), suspendu à la main (prolongation), déjà suspendu ou déjà réactivé, ligne qui n'est plus la dernière, saisie invalide. Un refus n'écrit rien.
- [x] CA5 : même `submissionKey` envoyée deux fois, même en même temps : une ligne, une entrée au journal, même réponse.
- [ ] CA6 : `listActions` (journal, les plus récentes d'abord, par pages) et `appendAccessAction` pour le 059-g. Aucune fonction ne modifie ni n'efface une entrée.
- [x] CA7 : avec des clients et des rendez-vous témoins, aucun nom, numéro ni identifiant de client, de rendez-vous ou de message ne sort. Les requêtes émises ne citent jamais `Client`, `Appointment`, `Reminder` ni `AccessLink`, et `UsageEvent.refId` n'est jamais lu.
- [x] CA8 : `pnpm check` vert.

**Formules (décision 59)**
- [x] CA9 : `recordPayment` exige une formule ; liste et fiche rendent la formule du jour, la fiche rend aussi le prochain changement et la formule de chaque paiement.
- [x] CA10 : `activateVideo` : motif obligatoire, mêmes règles que CA3 et CA5 ; refusée si `canActivateVideo` est faux ; échéance inchangée ; annulable par `voidLastEntry`.

## Fichiers concernés
- Nouveau : `packages/db/src/admin-scope.ts` et `admin-scope.int.test.ts`
- `packages/db/src/errors.ts`, `index.ts`, `index.test.ts`
- `packages/domain/src/usage/usage-counters.ts` : à réutiliser

## Tests attendus
Chaque action dans chaque état ; deux actions simultanées ; annulation quand une ligne plus récente existe ; effet immédiat sur `loadSubscriptionFacts` ; CA7 par la lecture des requêtes de Prisma.

## Sécurité
L'identifiant de l'administrateur est un paramètre obligatoire de chaque action. `forAdmin` ne vérifie pas les droits : c'est le rôle de `requireAdmin` (059-g), et un test du 059-k vérifie que chaque appel passe par elle.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Avec 059-d et 059-e. Ne pas toucher `professional-scope.ts` : le verrou se réutilise par une constante exportée en interne.

## Textes exacts
Aucun.

## Hors périmètre
Recherche (059-k, dans la liste chargée) ; envoi des e-mails (059-m, 059-n).

## Questions au porteur
Aucune.

## Décisions

## Réalisation
Faite le 2026-12-28. **CA6 reste à cocher** : le journal se lit, l'écriture des accès vient du 059-g (voir plus bas).

**Fichiers**
- `packages/db/src/admin-scope.ts` : `forAdmin(db)`, avec `listProfessionals`, `findProfessional`, `listActions`, `recordPayment`, `grantExtension`, `activateVideo`, `voidLastEntry`, `suspend`, `reactivate`.
- `errors.ts` : `AdminActionRefusedError`, avec `refusal` et, pour une saisie, `field`.
- `subscription-facts.ts` (hors de la liste prévue) : colonnes lues et mise en forme sorties de `loadSubscriptionFacts`, pour que la liste passe par le même assemblage. Comportement inchangé.
- `index.ts`, `index.test.ts`, `admin-scope.int.test.ts`. Aucune migration.

**Choix**
- Chaque écriture reçoit `{ actorUserId, opening, now }` et rend `{ targetId, before, after }`, deux états complets du calcul de `domain`.
- **Double envoi** : même clé et même saisie, même réponse, même après d'autres actions. Même clé mais saisie différente : refus `INVALID_INPUT` sur `submissionKey`, sinon le porteur croirait la seconde notée.
- Annuler, suspendre et réactiver n'ont pas de clé : le second envoi est refusé par `ALREADY_VOIDED`, `ALREADY_SUSPENDED` ou `NOT_SUSPENDED`.
- **Annuler est refusé avant l'ouverture** (US-A9, CA2 : seules actions possibles, suspendre et réactiver).
- `shownPlan` : formule à afficher, `null` sans paiement valable. Un compte payé pendant l'essai donne « Avec visio », avec le changement à venir dans `status.nextVideoChange`.
- Notes et motifs : retours à la ligne et suites d'espaces ramenés à une espace ; un motif sans rien de visible est refusé, espace insécable et caractère sans largeur compris. Aucune longueur maximale : le PO n'en a pas fixé.
- E-mails non partis : `FAILED`, ou `OUTCOME_UNKNOWN` (réservé depuis 10 minutes au moins, peut-être parti), avec la date du dernier essai.
- Messages WhatsApp comptés : rappels **et** codes de connexion, tous deux payés.

**Requêtes** : liste 4, quel que soit le nombre de professionnels (profils, comptes, registre, suspensions ouvertes) ; elle lit toutes les lignes du registre, sans pages.

**Comment tester** : `pnpm --filter @rdv/db test admin-scope` (64 tests). `pnpm check` vert : 3 677 tests, dont 526 dans `db`. e2e non lancés : rien n'est visible.

**Contre-épreuves** : onze mutations, toutes vues par un test, puis annulées (verrou retiré, identifiant en majuscules, double envoi ignoré, lecture de `Client`, contrôle de la date retiré…).

**Reste à faire après la fusion du 059-g (CA6)**
- `appendAccessAction` n'est pas créée ici : `grantAdminAccess` et `recordAdminCodeRefused` (`admin-access.ts`) écrivent déjà ces lignes. `listActions` les rend ; c'est testé avec des lignes de même forme, pas avec ces fonctions.
- Ajouter un test qui passe par elles, puis cocher CA6. Conflit simple à prévoir dans `index.ts` et `index.test.ts`.

**Règles en attente du porteur, isolées**
- Visio selon le jour où le client réserve : rien ici n'en dépend.
- Complément noté dans le motif : seulement dans `activateVideo`. Un montant à part demanderait une migration.

**Pour la suite**
- **059-k** : lire `shownPlan`, jamais `status.plan`. CA11 : compter les `SUSPENDED_UNPAID` de la liste.
- **059-l** : `recordedEffect`, `voidedEffect`, `suspendedEffect` et `liftedEffect` donnent l'avant et l'après. Une réactivation n'a pas de motif propre.
- **059-m, 059-n** : aperçus avec `record.facts` et les fonctions `preview…` de `domain`. L'e-mail part une seule fois avec `eventKey` = `targetId` et `maxAttempts: 1`.
- **059-m, CA9 (à trancher)** : seule l'annulation détecte que la situation a changé depuis l'affichage. Pour un paiement ou une prolongation, il faudrait envoyer l'échéance et l'état affichés et les comparer sous le verrou ; cela n'est pas dans les refus du CA4.
- **059-h** : rien à reprendre ici ; `getProfessionalSubscription` suffit.
