# Ticket 058 — Ne plus garder le fuseau horaire du client

- **Statut** : en revue (PR 1 : #135, fusionnée et en ligne en recette ; PR 2 en revue)
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : aucun
- **Dépendances** : 027-x
- **Besoins** : décision 25 (heures du Maroc seulement) ; architecture parties 5.2, 9 ; ADR 006 ; loi 09-08 (ne garder que l'utile)
- **Recette PO** : requise (page « Confidentialité »)
- **Branche** : `feature/058-ne-plus-garder-fuseau-client` (PR 1), `feature/058-effacer-fuseau-client` (PR 2) ; voir « Base de recette »

## Besoin (porteur)
« On va d'abord faire que pour le Maroc ! […] s'il y en a un [client à l'étranger], qu'il s'adapte à l'horaire pour l'instant ! » (décision 25). La fiche du Play Store dit que Rendo garde « seulement ce qu'il faut ».

## Objectif
Le site ne demande plus et ne garde plus le fuseau horaire du client, enregistré à chaque réservation et lu par aucun écran, message ni calcul.

## Critères d'acceptation
**PR 1 — ne plus enregistrer**
- [x] CA1 : le champ caché `clientTimeZone` disparaît de C2 ; une réservation envoyée avec ce champ (page restée ouverte) est acceptée et la valeur ignorée.
- [x] CA2 : plus aucun code du site, de la tâche planifiée ni du jeu de démonstration ne lit ou n'écrit ce champ.
- [x] CA3 : dans `schema.prisma`, `clientTimeZone` reste, avec **`@ignore`** : absent du client Prisma, colonne inchangée. Le contrôle « schéma = migrations » de la CI (`prisma migrate diff`) reste vert ; pas de migration dans cette PR.
- [x] CA4 : page « Confidentialité », `fr` et `ar` : ligne du fuseau (`privacy.section.data.client.4`) retirée, la suivante renumérotée sans trou, `LIST_ITEMS.clientData` ajusté, dates de mise à jour changées.

**PR 2 — effacer la colonne**
- [x] CA5 : champ retiré de `schema.prisma` ; **nouvelle** migration `ALTER TABLE "Appointment" DROP COLUMN "clientTimeZone"`. Les anciennes migrations ne sont pas modifiées.
- [x] CA6 : migration essayée sur une base qui contient des rendez-vous : aucun n'est perdu, les autres colonnes sont inchangées.

**Les deux**
- [x] CA7 : `docs/play-store/securite-des-donnees.md` : fuseau retiré de *Other info* et de la partie 3, écart E4 marqué réglé. `docs/architecture.md` (5.2) et ADR 006 annotés, à la date de la fusion.
- [ ] CA8 : `pnpm check` et `pnpm test:e2e` verts, à chaque PR.

## Base de recette
Sur Render, en offre gratuite, la migration passe **pendant la construction**, alors que l'ancienne version du site est encore en ligne. Si la colonne disparaissait d'un coup, cette ancienne version, qui la lit et l'écrit, ne pourrait plus réserver ni ouvrir un rendez-vous jusqu'à la fin du déploiement ; en cas d'échec de construction, la panne durerait.
1. Fusionner la PR 1 ; attendre qu'elle soit **en ligne** en recette et faire une réservation d'essai.
2. Fusionner la PR 2 seulement ensuite : la version en ligne ne touche plus la colonne.

L'effacement des valeurs déjà gardées est définitif et voulu. Aucune dépense. À fusionner avant la production (028) si possible : elle n'aura alors jamais gardé cette donnée.

## Fichiers concernés
- PR 1 : `apps/web/src/booking/booking-form.tsx`, `booking-flow.ts` et son test, `booking-services.int.test.ts` ; `apps/web/src/app/(app)/[slug]/reserver/actions.ts` ; `packages/db/prisma/schema.prisma`, `packages/db/src/professional-scope.ts`, `demo-data.ts`, `testing.ts` et les `*.int.test.ts` qui posent ce champ ; `apps/jobs/src/send-due-reminders.int.test.ts` ; `packages/i18n/src/messages/{fr,ar}/privacy.json`, `apps/web/src/privacy/privacy-page.tsx` ; `e2e/tests/reserver-sans-compte.spec.ts`
- PR 2 : `schema.prisma`, `packages/db/prisma/migrations/` ; requêtes SQL des tests : `e2e/tests/helpers/database.ts`, `captures-048.spec.ts`, `supprimer-un-client.spec.ts`

## Tests attendus
- Réservation avec et sans le champ envoyé ; aucune valeur en base.
- `reserver-sans-compte.spec.ts` : les assertions sur `clientTimeZone` sont retirées ; celle du navigateur réglé sur Paris vérifie à la place que l'heure affichée reste celle du Maroc.
- `send-due-reminders.int.test.ts` : le cas « Europe/Paris » n'a plus d'objet ; garder un test que l'heure du message est celle du Maroc.
- Attente de prise en main de la page du BUG-010 (`data-hydrated`) : à garder.

## Sécurité
Une donnée personnelle de moins. Rien à journaliser.

## Changement visible
Une ligne de la page « Confidentialité » disparaît : une capture à valider par le porteur. L'écran C2 ne change pas.

Le 2026-12-24, le porteur a validé le retrait de la ligne sur le fuseau horaire de la page « Confidentialité », captures avant/après fr et ar (« Oui, je valide »).

## Travail en parallèle
Après 027-x (mêmes fichiers : `privacy.json`, `privacy-page.tsx`). Pas en même temps qu'un ticket qui touche C2 ou `schema.prisma`.

## Conditions de vérification
- [x] Français et arabe (droite à gauche)
- [x] Hors ligne / réseau lent : formulaire envoyé avant la prise en main de la page
- Autres : sans objet

## Textes exacts
Aucun nouveau : une ligne retirée.

## Hors périmètre
- Les fonctions de calcul des fuseaux de `packages/domain/src/slots/` et leurs tests **restent** (décision 25 : gardées pour plus tard).
- Le fuseau du professionnel (`Africa/Casablanca`), qui sert au calcul des créneaux.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte (question E4 du 026-a) : **retirer**. Aucun usage aujourd'hui ; si la diaspora est un jour servie, le fuseau pourra être redemandé à ce moment-là, et les anciens rendez-vous n'en auraient pas besoin. Remplace, pour la première version, le point « Fuseau du client » de l'ADR 006.
- 2026-12-24, architecte : deux PR et `@ignore`, pour les raisons de « Base de recette ». Comportement de `@ignore` avec `migrate diff` à confirmer par la CI de la PR 1.

## Réalisation (développeur, 24/12/2026) — PR 1 seulement

C2 n'envoie plus le fuseau, l'action serveur ne le lit plus, la couche d'accès et le jeu de démonstration ne l'écrivent plus. Dans `schema.prisma`, `clientTimeZone` porte `@ignore` : absent du client Prisma, colonne inchangée, aucune migration. La ligne du fuseau a disparu de « Confidentialité » (fr et ar), l'ancienne ligne 5 devient la 4.

### Fichiers modifiés
- Site : `booking-form.tsx`, `booking-flow.ts`, `reserver/actions.ts`, `privacy-page.tsx`, `privacy.json` (fr et ar)
- Base : `schema.prisma`, `professional-scope.ts`, `demo-data.ts` (fuseau retiré des clients fictifs), `testing.ts`
- Tests : unitaires et intégration de `apps/web`, `packages/db` et `apps/jobs` qui posaient le champ ; e2e `reserver-sans-compte`, `confidentialite`, `compte-client-google`, `proposition-compte-client` ; nouveau `captures-058`
- Documents : `securite-des-donnees.md` (E4 réglé), `architecture.md` (5.2, 6.2, 9.1), ADR 006, `tests.md` (7.73)

### Comment tester
Commandes de `docs/tests.md`, partie 7.73. Résultats du 24/12/2026 sur le poste :
- mise en forme, lint, types : verts ; unitaires et intégration : **3 073/3 073** (racine 114, i18n 237, domain 580, integrations 244, db 351, web 1 448, jobs 99) ;
- « schéma = migrations » sur une base neuve : « No difference detected », code 0. Contre-épreuve, champ retiré du schéma : colonne signalée, échec. Le comportement de `@ignore` attendu par l'architecte est donc confirmé sur le poste ; la CI reste à voir ;
- e2e liés : **453 verts, 39 sautés, 0 rouge** ;
- captures avant/après, fr et ar, téléphone et ordinateur : faites et relues.

### Points d'attention pour la revue
- **Date de « Confidentialité »** : « 26 décembre 2026 » dans les deux clés et les deux langues, parce que le 027-x, fusionné avant, prévoit le 25. **À ajuster au jour de la fusion**, avec trois tests e2e (`confidentialite`, `compte-client-google`, `proposition-compte-client`) et les annotations datées du 2026-12-26 (architecture, ADR 006, `securite-des-donnees.md`).
- Les tests lisent encore la colonne en SQL pour prouver qu'elle reste vide (`booking.int.test.ts`, `reserver-sans-compte.spec.ts`) : à retirer dans la PR 2, avec les requêtes SQL des aides e2e, laissées telles quelles comme prévu.
- Les valeurs déjà enregistrées restent en base jusqu'à la PR 2.
- CA7 est fait pour la PR 1 ; CA7 et CA8 restent décochés : ils portent sur les deux PR, et la suite complète passe en CI.
- La branche n'a pas la PR #128 (028-a), déjà dans `develop` : `git merge develop` à faire avant la PR.
- Non vérifié sur l'appareil de test.

## Réalisation (développeur, 24/12/2026) — PR 2

**Essai en recette avant cette PR** (fait par le chef de projet le 2026-12-24) : PR 1 en ligne ; réservation réussie chez un professionnel de démonstration, champ caché absent de C2, C3 affichée, créneau retiré de la page.

`clientTimeZone` est retiré de `schema.prisma` et la migration `20261224160000_drop_client_time_zone` efface la colonne. Les anciennes migrations sont intactes. Les tests n'écrivent et ne lisent plus la colonne. Aucun changement visible.

### Fichiers modifiés
- `packages/db/prisma/schema.prisma`, nouvelle migration, `booking.int.test.ts` (test de la colonne vide retiré)
- e2e : `helpers/database.ts`, `captures-048`, `supprimer-un-client`, `reserver-sans-compte` (le nom `clientTimeZone` n'y reste que pour l'envoi de l'ancien champ caché)
- Documents : `architecture.md` (5.2), ADR 006, `securite-des-donnees.md` (E4), `tests.md` (7.73)

### CA6 : migration sur une base remplie
Base jetable créée pour l'essai puis supprimée : 7 premières migrations, démonstration, puis 1 200 rendez-vous de plus avec leurs rappels ; 1 213 rendez-vous, dont 900 avec un fuseau. Relevé avant et après, hors `clientTimeZone` :
- mêmes nombres de lignes et mêmes empreintes MD5 pour les 15 tables (`Appointment` 1 213, `Reminder` 1 200, `Client` 9) ;
- schéma : une seule différence, la colonne `clientTimeZone` ; index et contraintes inchangés.

Version en ligne pendant le déploiement : avec le client Prisma de la PR 1 et la colonne déjà partie, 350 tests d'intégration sur 351 passent ; le seul échec est le test qui lisait la colonne exprès.

### Résultats du 24/12/2026 sur le poste
- Mise en forme, lint, types : verts ; unitaires et intégration : **3 112/3 112** (racine 154, i18n 237, domain 580, integrations 244, db 350, web 1 448, jobs 99).
- « Schéma = migrations » sur une base neuve (8 migrations) : « No difference detected », code 0.
- E2e liés (`reserver-sans-compte`, `supprimer-un-client`, `vos-clients`, `votre-rendez-vous`, `mes-rendez-vous`, `agenda-jour`, `choisir-un-creneau`, qui passent par les aides SQL modifiées) : **667 verts, 92 sautés, 1 rouge**, `mes-rendez-vous` CA3 dans WebKit téléphone (délai de 30 s dépassé sur le clic « Retour à mes rendez-vous », poste chargé) ; rejoué seul : **10/10 verts** ; `captures-048` : 3/3.

### Points d'attention pour la revue
- **Après la fusion, chacun fait `pnpm db:migrate`** sur sa base de développement. La base partagée `rdv` n'a pas été migrée par ce ticket, pour ne pas gêner les branches dont le code ou les tests écrivent encore la colonne.
- Une branche plus ancienne doit fusionner `develop` avant de rejouer ses e2e : ses aides SQL écrivent encore la colonne.
- L'effacement est définitif : revenir en arrière recréerait la colonne, vide.
- Les documents gardent la date du 2026-12-25, comme pour la PR 1 : à ajuster si la fusion a lieu un autre jour.
- CA8 reste décoché : suite complète laissée à la CI.

## Revue + QA (24/12/2026) — PR 1

**Verdict : vert.** Le site ne demande, ne lit et n'écrit plus le fuseau du client ; aucune migration ; aucun défaut de code trouvé. `origin/develop` a été fusionné dans la branche avant la passe, sans conflit.

### Tests lancés sur le poste
- Mise en forme, lint, types : verts.
- Unitaires et intégration : racine 114, i18n 237, db 351, web 1 448, jobs 99, soit **2 249/2 249**. `domain` et `integrations`, non touchés, non relancés.
- « Schéma = migrations » sur une base neuve (7 migrations) : « No difference detected », code 0.
- E2e liés (`reserver-sans-compte`, `confidentialite`, `compte-client-google`, `proposition-compte-client`, `supprimer-un-client`) : **453 verts, 39 sautés, 0 rouge**. Captures : 4/4.
- Incident du poste : base locale injoignable par moments (`P1001`, délai de connexion). Au premier lancement, db, jobs et web en parallèle ont échoué pour cette raison ; rejoués un par un, ils sont verts.

### Critères d'acceptation (PR 1)
- CA1 : ✅ champ absent de C2 ; ajouté à la main avec « Europe/Paris » et envoyé, la réservation passe et la colonne reste vide (e2e, lecture en SQL). L'action serveur ne lit que des champs nommés.
- CA2 : ✅ recherche dans `apps/` et `packages/` : il ne reste que le schéma (`@ignore`), les anciennes migrations, le test SQL de `booking.int.test.ts` et le paramètre du même nom des fonctions de `packages/domain/src/slots/` (hors périmètre).
- CA3 : ✅ `@ignore`, aucun fichier de migration ajouté, contrôle vert.
- CA4 : ✅ fr et ar : quatre lignes numérotées 1 à 4, `LIST_ITEMS.clientData` à quatre, dates changées ; captures fr et ar relues sur téléphone.
- CA7, part de la PR 1 : ✅ *Other info*, partie 3 et E4 de `securite-des-donnees.md`, architecture (5.2, 6.2, 9.1) et ADR 006 à jour. Reste décoché : il porte sur les deux PR.
- CA8 : ⚠️ suite complète laissée à la CI.

### Déploiement
Ancienne version du site pendant la construction : ✅ **par déduction**, l'ancien code n'a pas été lancé. La PR n'ajoute aucune migration, donc la colonne facultative qu'il lit et écrit est inchangée ; les aides SQL des e2e y écrivent encore sans erreur.

### Conditions de vérification
- Français et arabe : ✅ ; envoi avant la prise en main de la page (sans JavaScript, scripts lents) et hors ligne : ✅.

### Revue de code
Bloquant :
- (aucun)

Important, à faire à la fusion :
- La branche contient le 027-x, qui n'est pas encore dans `develop` : fusionner le 027-x d'abord.
- « 26 décembre 2026 » est une date prévue : l'ajuster au jour réel de la fusion (page fr et ar, trois tests e2e, annotations des documents). C'est la seule retouche visible restante.

Mineur :
- (aucun)

La lecture SQL de la colonne (`booking.int.test.ts`, `reserver-sans-compte.spec.ts`, aides e2e) est restée en place, comme prévu jusqu'à la PR 2.

### Corrections et tests ajoutés par la QA
Aucun. La page n'a pas changé depuis les captures validées.

### Contre-épreuves
Mutations annulées, `git diff` vide ensuite, site reconstruit.
- Écriture de « Europe/Paris » remise dans `bookAppointment` : échouent le test « fuseau plus enregistré » de `booking.int.test.ts` et, sur un site reconstruit, les e2e « ancien champ caché » et « navigateur réglé sur Paris » (reçu « Europe/Paris »).
- Ligne du fuseau remise dans `privacy.json` (fr) : deux tests de `privacy-texts.test.ts` échouent, et le build aussi (types fr et ar différents).

### Non vérifié
- Suite complète et contrôle du schéma en CI ; appareil de test ; réservation d'essai en recette, à faire avant la PR 2.

## Revue + QA, PR 2 (24/12/2026)

**Verdict : vert.** La migration n'efface que la colonne, tout de suite et sans réécrire la table ; la version en ligne marche sans elle. Relu : les commits de la PR 2 seulement ; le 029-a, fusionné dans la branche, est relu à part.

### Tests lancés sur le poste
- Mise en forme, lint, types : verts.
- Unitaires et intégration : racine 155, db 350, web 1 496, jobs 104, soit **2 105/2 105**. `domain`, `integrations` et `i18n`, non touchés par la PR 2, non relancés.
- « Schéma = migrations » sur une base neuve (8 migrations) : « No difference detected », code 0.
- E2e liés, les sept fichiers de la réalisation : **668 verts, 92 sautés**, après rejeu de deux échecs isolés (ci-dessous). `captures-048` : 5 verts, 1 sauté.

### Critères d'acceptation
- CA5 : ✅ champ retiré du schéma, une seule migration ajoutée, anciennes migrations identiques à `develop`. Plus aucun usage de la colonne dans `apps/`, `packages/`, `e2e/` et `scripts/` ; le nom ne reste que dans les anciennes migrations, l'envoi de l'ancien champ caché (e2e) et un paramètre de `packages/domain`, hors périmètre.
- CA6 : ✅ refait sur une base jetable de 99 013 rendez-vous, dont 74 250 avec un fuseau : nombres de lignes, empreintes MD5 (hors la colonne), contraintes et index identiques avant et après pour toutes les tables. Le jeu de démonstration se recharge ensuite.
- CA7 : ✅ *Other info*, partie 3, E4, architecture (5.2) et ADR 006 justes une fois la colonne partie.
- CA8 : ⚠️ suite complète laissée à la CI.

### Déploiement
- **Verrou** : `DROP COLUMN` prend un verrou exclusif, mais ne touche que le catalogue : le fichier de la table n'est pas réécrit (même identifiant avant et après) ; un `DROP COLUMN` équivalent sur cette table prend moins d'une milliseconde. Il attend seulement la fin des transactions en cours, courtes ici.
- **PR 1 en ligne, colonne partie** : client Prisma généré avec le schéma de `develop`, sur des bases sans la colonne : db 350/351 (seul échec, le test qui lisait la colonne exprès), jobs 104/104, intégration de web 201/201.

### Revue de code
Bloquant, important :
- (aucun)

Mineur :
- Le commentaire de la migration disait que les valeurs sont effacées « pour de bon ». PostgreSQL les rend illisibles en SQL, mais leurs octets restent dans les fichiers de la table jusqu'à la réécriture des lignes (vérifié : encore présents dans 1 733 pages de la base d'essai). Commentaire corrigé. Sans effet pratique si la production est créée après cette PR ; sinon, un `VACUUM FULL "Appointment"` les ferait partir, au choix de l'architecte.

Nettoyage SQL des tests : aucune vérification perdue autre que la lecture de la colonne, qui n'existe plus. L'envoi de l'ancien champ caché vérifie toujours qu'une seule réservation est enregistrée.

### Échecs isolés, sans lien avec cette PR
- `mes-rendez-vous` CA3, WebKit téléphone (délai de 30 s vu par le développeur) : **8/8 verts** en répétition, puis fichier entier 36/36. Le clic en cause est un simple lien ; rien de cette PR n'y touche. Non reproduit : lenteur du poste probable, non prouvée.
- `reserver-sans-compte`, « numéro étranger », Chromium téléphone : C3 pas affichée en 5 s, une fois ; seul : 8/8.
- `agenda-jour`, « mise à jour toutes les 30 s », WebKit ordinateur : une fois ; seul : 10/10. Fragilité du test : BUG-049.
- Des lots WebKit ont été coupés par ma limite de temps, ou sont restés bloqués à la fin (« Page crashed », processus qui ne se ferme pas) ; tous rejoués jusqu'au bout.

### Corrections faites par la QA
- Commentaire de la migration, avant toute application sur une base partagée (l'empreinte gardée par Prisma change avec le fichier).

### Contre-épreuve
- Schéma de la PR 1 comparé à une base migrée : « Added column `clientTimeZone` », échec. Le contrôle de la CI voit donc bien un oubli. Schéma, test et client Prisma remis en place après les essais, bases jetables supprimées.

### Non vérifié
- Suite complète en CI ; migration sur la base de la recette ; appareil de test (aucun changement visible).
- La base partagée `rdv` n'a pas été migrée : la colonne y est toujours.

## Recette PO (24/12/2026) — PR 1
**Verdict : accepté avec une réserve** (R1, document interne, ne bloque pas la fusion). Recette **sur dossier** : textes, code, documents et trois captures « après » (fr et ar sur téléphone, ar sur ordinateur). Aucun test relancé par le PO. **Non vérifié sur l'appareil.**

- **Page « Confidentialité »** : ligne du fuseau retirée en fr et en ar, quatre lignes sans trou. Les phrases voisines restent justes, y compris « Le nom et le numéro sont nécessaires ».
- **Autres textes visibles** : plus aucune mention du fuseau du client. « Heures du Maroc (GMT) » et « heure du Maroc, GMT » restent, comme prévu (décisions 25 et 26).
- **`securite-des-donnees.md`** : les réponses à donner à Google (*Other info*, *Location*, E4) sont d'accord avec la page.
- **`docs/sources.md`** : S-026 disait que le fuseau « reste enregistré » ; corrigé par le PO.

### Anciennes valeurs gardées jusqu'à la PR 2
**La page n'a pas à le nuancer : l'ordre des deux PR suffit**, car la production n'est pas ouverte. Entre les deux PR, la page n'est en avance sur la base qu'en recette, qui ne sert qu'aux essais. Deux conditions :
1. **La PR 1 est en ligne avant l'ouverture de la production (028)**, dont la base est neuve et n'est pas une copie de celle de la recette : elle n'aura alors jamais gardé de fuseau, même si la PR 2 vient après.
2. **La PR 2 suit** dès que la réservation d'essai en recette est faite. Si de vrais clients réservaient sur la recette avant la PR 2, la page serait inexacte pour les rendez-vous déjà pris : passer alors la PR 2 d'abord.

### Réserve
- **R1, `securite-des-donnees.md`, partie 5** : le tableau dit encore « absentes » ou « Incomplet » pour la langue du client, la durée des rendez-vous, LiveKit, Meta et Resend (E1, E2, E3, E6). Le 027-x, contenu dans cette branche, a réglé ces écarts. À mettre à jour ici avec la date de fusion, ou au plus tard avant l'envoi du questionnaire à Google. Sans effet sur les réponses.
  **Levée le 2026-12-24** (chef de projet) : textes du site comparés un à un, E1, E2, E3, E5 et E6 marqués réglés dans la partie 5.

La date « 26 décembre 2026 » reste à ajuster au jour de la fusion, après celle du 027-x (déjà noté par la QA).

**Date fixée le 2026-12-24** (chef de projet) : « 25 décembre 2026 », la même que le 027-x, fusionné juste avant ; page fr et ar, trois tests e2e et documents alignés.

## PR

PR 1 : #135. Captures validées par le porteur le 2026-12-24.
