# Ticket 059-b — Tables de l'abonnement, du journal et du second facteur

- **Statut** : en revue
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
- [ ] CA8 : le tableau « Formules » de l'ADR 010, partie 1, est appliqué : énumération `SubscriptionPlan`, colonne `plan`, genre `VIDEO_ACTIVATED` du registre et du journal, contraintes.
- [ ] CA9 : la base refuse : un paiement sans formule ; une prolongation avec une formule ; une activation de la visio sans motif, ou avec une formule, un montant, une durée, un moyen, une date de réception, une note ou des jours.
- [ ] CA10 : `loadSubscriptionFacts` rend `plan` pour un paiement et les lignes `VIDEO_ACTIVATED` (sans leur motif).
- [ ] CA11 : effacement d'un compte : lignes `VIDEO_ACTIVATED` supprimées, formule gardée sur les paiements.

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
- 2026-12-28, développeur : l'énumération des états s'appelle `SubscriptionState`, comme le type du 059-a. Elle ne sert qu'aux colonnes « avant » et « après » du journal.
- 2026-12-28, développeur : contraintes ajoutées à celles de CA3 : une ligne sans compte ne peut être qu'un paiement sans note ni motif ; annulation avec motif obligatoire ; suspension avec motif, jamais levée avant son début ; trois essais d'e-mail au plus ; un seul second facteur par personne.
- 2026-12-28, développeur : `AdminAction.actorUserId` et `targetId` sont sans clé étrangère, comme `UsageEvent.refId`.
- 2026-12-28, architecte : les formules entrent dans cette migration tant qu'elle n'est pas fusionnée ; après, il faudrait inventer une formule pour les paiements déjà notés. Pas de borne haute du montant en base : la limite de la colonne suffit, la vraie borne est dans `domain` (059-c, 059-q). Une base de développement qui a déjà reçu l'ancienne version de la migration refusera la nouvelle : la QA et le développeur utilisent une base neuve, sans toucher au volume partagé.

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
- Le site et la tâche se déploient **après** la migration : le nouveau client Prisma écrit `twoFactorEnabled` à la création d'un compte.
- `packages/db/src/testing.ts`, absent de la liste des fichiers, reçoit deux fabriques de lignes de test.
