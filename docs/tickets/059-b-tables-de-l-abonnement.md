# Ticket 059-b — Tables de l'abonnement, du journal et du second facteur

- **Statut** : revue + QA verte, à fusionner
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : aucune (besoin 10 et ADR 010 validés)
- **Besoins** : 10.8 (compte supprimé), US-A10 ; ADR 010, parties 1 et 8
- **Recette PO** : sans objet
- **Branche** : `feature/059-b-tables-abonnement`

## Objectif
Toutes les tables du chantier existent, en **une seule migration**. Une fonction lit les faits d'abonnement d'un professionnel, et l'effacement d'un compte garde ses paiements sans identité.

## Critères d'acceptation
- [x] CA1 : tables `SubscriptionEntry`, `SubscriptionSuspension`, `AdminAction`, `SubscriptionNotice`, `TwoFactor` ; champs `User.twoFactorEnabled` et `Session.adminVerifiedAt`, comme dans l'ADR 010, partie 1. Les champs de `TwoFactor` sont ceux du greffon de la version installée de Better Auth.
- [x] CA2 : migration additive, compatible avec le code déjà en ligne ; appliquée sur une base vide et sur une base remplie par la démonstration.
- [x] CA3 : la base refuse : un paiement sans montant, moyen, durée ou date ; une durée autre que 1 ou 12 mois ; une prolongation hors de 1 à 365 jours ou sans motif ; un champ de l'autre genre ; deux suspensions ouvertes pour un professionnel ; deux lignes avec la même `submissionKey`.
- [x] CA4 : `loadSubscriptionFacts(db, professionalId)` rend la date de création, la demande de suppression, les lignes et la suspension ouverte. Ni note, ni motif, ni montant. Utilisable dans une transaction.
- [x] CA5 : effacement d'un compte (`eraseAccountForJob`) : prolongations supprimées ; paiements gardés avec `professionalId`, `note` et `voidReason` vides ; journal sans lien avec la personne ; suspensions et e-mails effacés. Le tout dans la transaction existante.
- [x] CA6 : recharger la démonstration ne laisse aucune ligne orpheline.
- [x] CA7 : `apps/web/src/auth-tables.test.ts` et la liste figée des exports de `@rdv/db` mises à jour ; `pnpm check` vert.

**Complément « formules » (décision 59), avant la fusion, dans la même migration**
- [x] CA8 : le tableau « Formules » de l'ADR 010, partie 1, est appliqué : énumération `SubscriptionPlan`, colonne `plan`, genre `VIDEO_ACTIVATED` du registre et du journal, contraintes.
- [x] CA9 : la base refuse : un paiement sans formule ; une prolongation avec une formule ; une activation de la visio sans motif, ou avec une formule, un montant, une durée, un moyen, une date de réception, une note ou des jours.
- [x] CA10 : `loadSubscriptionFacts` rend `plan` pour un paiement et les lignes `VIDEO_ACTIVATED` (sans leur motif).
- [x] CA11 : effacement d'un compte : lignes `VIDEO_ACTIVATED` supprimées, formule gardée sur les paiements.

## Fichiers concernés
- `packages/db/prisma/schema.prisma` et une migration nouvelle
- Nouveau : `packages/db/src/subscription-facts.ts` et ses tests d'intégration
- `packages/db/src/account-erasure.ts`, `demo-data.ts`, `index.ts`, `index.test.ts`, `domain-enums.test.ts`, `schema.int.test.ts`, `cascade.int.test.ts`, `account-deletion.int.test.ts`
- `apps/web/src/auth-tables.test.ts`

## Tests attendus
Intégration avec PostgreSQL pour CA3 à CA6. Effacement d'un compte qui a un paiement, une prolongation, une suspension, un e-mail et une ligne au journal. Le compte d'un autre professionnel n'est pas touché.

## Sécurité
- Aucun mot de passe ni secret dans les journaux de test.
- Le secret du second facteur est chiffré par le greffon ; ce ticket ne crée que la table.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Avec 059-a et 059-c. **Seul ticket du chantier qui crée une migration.**

## Textes exacts
Aucun.

## Hors périmètre
Noter, annuler, suspendre (059-f) ; suivi des e-mails (059-d) ; brancher le greffon (059-g).

## Questions au porteur
Tranché le 2026-12-28 (décision 58) : paiements gardés sans le nom.

## Décisions
- 2026-12-28, architecte : un seul registre pour les paiements et les prolongations, car « la dernière ligne » porte sur les deux.
- 2026-12-28, architecte : les formules entrent dans cette migration tant qu'elle n'est pas fusionnée ; après, il faudrait inventer une formule pour les paiements déjà notés. Pas de borne haute du montant en base : la limite de la colonne suffit, la vraie borne est dans `domain` (059-c, 059-q). Une base de développement qui a déjà reçu l'ancienne version de la migration refusera la nouvelle : la QA et le développeur utilisent une base neuve, sans toucher au volume partagé.
- 2026-12-28, développeur : l'énumération des états s'appelle `SubscriptionState`, comme le type du 059-a. Elle ne sert qu'aux colonnes « avant » et « après » du journal.
- 2026-12-28, développeur : contraintes ajoutées à celles de CA3 : une ligne sans compte ne peut être qu'un paiement sans note ni motif ; annulation avec motif obligatoire ; suspension avec motif, jamais levée avant son début ; trois essais d'e-mail au plus ; un seul second facteur par personne.
- 2026-12-28, développeur : `AdminAction.actorUserId` et `targetId` sont sans clé étrangère, comme `UsageEvent.refId`.

## Réalisation (2026-12-28)
- **Migration** `20261228090000_subscription_and_admin` : cinq tables, sept énumérations, `User.twoFactorEnabled` (faux par défaut), `Session.adminVerifiedAt` (facultatif). Rien n'est retiré ni modifié.
- **`TwoFactor`** : champs lus dans le greffon de Better Auth 1.7.30 (`dist/plugins/two-factor/schema.mjs`). `auth-tables.test.ts` compare la table au greffon, dans les deux sens. L'index du greffon sur `secret` n'est pas repris : aucune requête du greffon ne cherche par ce champ.
- **`loadSubscriptionFacts`** : rend aussi les lignes annulées (`voidedAt`) ; `receivedOn` a la forme de `CalendarDay` ; `null` si le professionnel n'existe pas.
- **Effacement** : prolongations supprimées, puis paiements détachés et vidés de leurs textes en une écriture, puis compte supprimé. Un paiement annulé est gardé lui aussi, avec sa date d'annulation.
- **Démonstration** : le registre et le journal de ses comptes partent avec eux.

**Migration essayée** sur une base à part, supprimée ensuite ; rien appliqué à la base `rdv` :
- base vide : à chaque lancement des tests de `@rdv/db` ;
- base remplie par la démonstration avec le code de `develop`, puis migrée : données gardées ;
- code de `develop` relancé sur la base migrée : la démonstration se recharge ;
- aucun écart entre la base migrée et `schema.prisma`.

**Tests** : `pnpm check` vert (`@rdv/db` : 408 tests ; `@rdv/web` : 1 568). Pas d'e2e : rien n'est visible.

**Comment tester** : `pnpm --filter @rdv/db test schema.int cascade.int account-deletion subscription-facts demo-data.int` ; `pnpm --filter @rdv/web test auth-tables`.

### Couverture des fiches suivantes
Aucune colonne ne manque pour 059-d, f, g, h, l, m et n. À savoir :
- **059-d** : poser `lastAttemptAt` dès la réservation. C'est la seule date qui permet au 059-f de voir un e-mail réservé depuis plus de 10 minutes.
- **059-f** : une suspension n'a pas de clé d'envoi ; le double appui se règle par l'état relu sous le verrou.
- **059-g** : la mise en place par le greffon remplace la session ; `adminVerifiedAt` se pose donc sur la nouvelle.
- **Après fusion de 059-a** : comparer `SubscriptionState` au type du domaine dans `domain-enums.test.ts`.

### Points d'attention pour la revue
- Supprimer un `User` abonné sans passer par `eraseAccountForJob` échoue s'il reste une prolongation, une note ou un motif. C'est voulu ; les tests e2e à venir qui suppriment des comptes doivent en tenir compte.
- Le site démarre **après** la migration : le nouveau client Prisma écrit `twoFactorEnabled` à la création d'un compte. En production, la **tâche planifiée se déploie sans attendre la migration** : dans l'intervalle, l'effacement des comptes échoue sans rien perdre, puis reprend une fois la migration faite (corrigé après la revue + QA, mineur 1).
- `packages/db/src/testing.ts`, absent de la liste des fichiers, reçoit trois fabriques de lignes de test.

### Complément « formules » (décision 59, 2026-12-28)
- **Migration modifiée sur place** (pas encore fusionnée ni déployée) : énumération `SubscriptionPlan`, colonne `plan` sans valeur par défaut, genre `VIDEO_ACTIVATED` du registre et du journal, contrainte `SubscriptionEntry_video_activated_fields_check`, contraintes « paiement » et « prolongation » complétées. Les tables sont maintenant accompagnées de huit énumérations.
- **`loadSubscriptionFacts`** : `plan` sur un paiement ; une activation rendue sans son motif.
- **Effacement** : supprime tout ce qui n'est pas un paiement ; la formule reste sur les paiements.
- **Tests** : 17 ajoutés, ceux de la QA gardés (la recherche dans toutes les tables couvre aussi le motif d'une activation). `pnpm check` vert : `@rdv/db` 427, `@rdv/web` 1 568, `domain` 581, `integrations` 244, `i18n` 239, `jobs` 107, racine 180.
- **Migration réessayée** sur une base neuve, supprimée ensuite : démonstration du code de `develop`, puis migration (comptes, rendez-vous et clients gardés), aucun écart avec `schema.prisma`, démonstration rechargée par l'ancien puis le nouveau code.
- **Base qui a déjà reçu l'ancienne version** : la recréer. Les tests ne sont pas concernés, ils créent leur propre base à chaque lancement.

## Revue + QA (28/12/2026)

**Verdict : vert.** Migration additive et courte, effacement complet et repris après une erreur ; aucun bloquant ni important.

### Suite complète
- `pnpm check` : vert. Racine 180 tests, `domain` 581, `i18n` 239, `integrations` 244, `db` 410 (dont 2 ajoutés), `web` 1 568, `jobs` 107.
- E2e ciblés (suppression du compte du professionnel, du compte client, d'un client ; parcours corriger/supprimer et historique ; connexions du professionnel et du client) : 451 réussis, 5 sautés, 0 échec.

### Critères d'acceptation
- CA1 : ✅ tables et champs relus contre l'ADR et contre le greffon installé ; `auth-tables.test.ts`.
- CA2 : ✅ voir « Migration ».
- CA3 : ✅ `schema.int.test.ts`, et une vingtaine d'essais en SQL direct (création, changement de genre, détachement, réouverture d'une suspension).
- CA4 : ✅ `subscription-facts.int.test.ts`. Mêmes champs et mêmes valeurs que les lignes attendues par le 059-a (branche lue).
- CA5 : ✅ `account-deletion.int.test.ts`, dont deux tests ajoutés.
- CA6 : ✅ `demo-data.int.test.ts`, et rechargement réel sur une base qui avait des lignes d'abonnement.
- CA7 : ✅ `pnpm check`.

### Conditions de vérification
Sans objet : rien n'est visible.

### Migration
Essayée sur une base à part, supprimée ensuite ; rien appliqué à `rdv`.
- Base de `develop` avec la démonstration, 100 000 comptes et autant de sessions : **90 ms**. `User` et `Session` ne sont pas réécrites ; professionnels et rendez-vous identiques avant et après. Aucun écart avec `schema.prisma`.
- Verrous : exclusifs sur `Session` et `User`, bloquants en écriture sur `Professional`, le temps de la migration. Les contraintes et les index portent sur des tables vides.
- **Ancien code, nouveau schéma** : tests de `db` et `jobs` de `develop` rejoués sur le schéma migré, tous verts, sauf celui qui compte les tables (attendu).
- **Nouveau code, ancien schéma** : le site ne peut pas créer de compte ; il ne démarre qu'après la migration. Tâche planifiée : voir mineur 1.

### Chemins qui suppriment un compte
| Chemin | Constat |
|---|---|
| Tâche planifiée | nettoie, puis efface, dans une transaction et sous verrou |
| Démonstration | supprime d'abord le registre et le journal de ses comptes |
| Compte client | refusé si la personne a aussi un espace professionnel (test existant) : jamais de ligne d'abonnement |
| Tests e2e | un seul effacement direct (`supprimer-son-compte.spec.ts`), sur un compte sans abonnement : passe |
| Better Auth | suppression de compte non activée |

### Revue de code
Bloquant : aucun. Important : aucun.

Mineur :
1. **Tâche planifiée en production** : elle se déploie sans attendre la migration (`docs/deploiement.md`), contrairement à ce que dit la « Réalisation ». Dans cet intervalle, les rappels et la purge passent, l'effacement des comptes échoue sans rien perdre et le passage est signalé incomplet ; il reprend une fois la migration faite. Rien à corriger ; à savoir le jour du déploiement.
2. **059-f** : la base accepte un motif fait d'une seule espace insécable. Le formulaire doit nettoyer le texte avant de l'enregistrer.
3. **059-a** : `SubscriptionState` a les mêmes sept valeurs des deux côtés ; ajouter la comparaison à `domain-enums.test.ts` après la fusion.

### Tests ajoutés par la QA (commit séparé)
`account-deletion.int.test.ts` :
- après l'effacement, aucune table de la base ne contient l'identifiant, l'adresse, le nom ni les textes de la personne (la recherche est d'abord vérifiée avant l'effacement) ;
- un paiement et une prolongation notés pendant que l'effacement attend le verrou sont nettoyés aussi.

### Contre-épreuves
Toutes annulées, `git diff` vide ensuite.
- Note laissée sur le paiement : la base refuse l'effacement, 11 tests échouent.
- Note laissée et contrainte retirée : 7 échecs, dont la recherche dans toutes les tables.
- Nettoyage hors de la transaction : « un effacement qui échoue laisse le registre intact » échoue.
- Verrou du professionnel retiré : le test de la ligne notée en même temps échoue.
- Journal laissé par la démonstration : le test de CA6 échoue.
- Index des suspensions non unique et durée libre : 3 échecs.

### Non vérifié
- Migration sur la base de recette et de production (Render).
- Suite e2e complète : seuls les fichiers cités ont été lancés.

## Revue + QA du complément « formules » (28/12/2026)

**Verdict : vert.** CA8 à CA11 conformes à l'ADR 010, partie 1 ; aucun défaut trouvé.

- **Fusion de `develop`** (059-a compris) : `docs/tests.md` garde 7.86 et 7.87, la fiche 059-a garde les deux côtés.
- **Suite complète** : `pnpm check` vert après la fusion. Racine 180 tests, `domain` 653, `i18n` 239, `integrations` 244, `db` 427, `web` 1 568, `jobs` 107.
- **CA8** : ✅ relu contre le tableau « Formules » ; énumérations, colonne sans valeur par défaut, trois contraintes.
- **CA9** : ✅ les douze refus obtenus en SQL direct, chacun par la contrainte attendue (dont le motif blanc et la monnaie). Une modification directe ne les contourne pas non plus : formule retirée, genre changé, activation détachée de son compte, formule inconnue.
- **CA10** : ✅ `subscription-facts.int.test.ts` (égalité stricte : aucun motif).
- **CA11** : ✅ `account-deletion.int.test.ts` et `cascade.int.test.ts`.
- **Migration** : base neuve, supprimée ensuite. Démonstration chargée par le code de `develop`, puis migration : professionnels, clients et rendez-vous identiques, aucun écart avec `schema.prisma`. La démonstration se recharge avec des lignes de formule présentes, sans en laisser.

**Fait par la QA (commit séparé)** : `SubscriptionState` comparé au type du domaine dans `domain-enums.test.ts` (mineur 3 de la première passe, réglé) ; un commentaire trop long recoupé.

**Contre-épreuves**, toutes annulées :
- activation laissée à l'effacement : 11 tests échouent ;
- motif d'une activation rendu par la lecture : 1 échec ;
- formule facultative et jours permis sur une activation : 2 échecs ;
- état retiré du type du domaine : `pnpm typecheck` échoue.

**Pour le 059-q** : ajouter à `domain-enums.test.ts` la comparaison des formules et des genres du registre avec les types du domaine.

**Non vérifié** : e2e non relancés pour ce complément (aucun écran ne lit ces tables) ; migration sur la base de Render.
