# Ticket 059-b — Tables de l'abonnement, du journal et du second facteur

- **Statut** : à faire
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : aucune (besoin 10 et ADR 010 validés)
- **Besoins** : 10.8 (compte supprimé), US-A10 ; ADR 010, parties 1 et 8
- **Recette PO** : sans objet
- **Branche** : `feature/059-b-tables-abonnement`

## Objectif
Toutes les tables du chantier existent, en **une seule migration**. Une fonction lit les faits d'abonnement d'un professionnel, et l'effacement d'un compte garde ses paiements sans identité.

## Critères d'acceptation
- [ ] CA1 : tables `SubscriptionEntry`, `SubscriptionSuspension`, `AdminAction`, `SubscriptionNotice`, `TwoFactor` ; champs `User.twoFactorEnabled` et `Session.adminVerifiedAt`, comme dans l'ADR 010, partie 1. Les champs de `TwoFactor` sont ceux du greffon de la version installée de Better Auth.
- [ ] CA2 : migration additive, compatible avec le code déjà en ligne ; appliquée sur une base vide et sur une base remplie par la démonstration.
- [ ] CA3 : la base refuse : un paiement sans montant, moyen, durée ou date ; une durée autre que 1 ou 12 mois ; une prolongation hors de 1 à 365 jours ou sans motif ; un champ de l'autre genre ; deux suspensions ouvertes pour un professionnel ; deux lignes avec la même `submissionKey`.
- [ ] CA4 : `loadSubscriptionFacts(db, professionalId)` rend la date de création, la demande de suppression, les lignes et la suspension ouverte. Ni note, ni motif, ni montant. Utilisable dans une transaction.
- [ ] CA5 : effacement d'un compte (`eraseAccountForJob`) : prolongations supprimées ; paiements gardés avec `professionalId`, `note` et `voidReason` vides ; journal sans lien avec la personne ; suspensions et e-mails effacés. Le tout dans la transaction existante.
- [ ] CA6 : recharger la démonstration ne laisse aucune ligne orpheline.
- [ ] CA7 : `apps/web/src/auth-tables.test.ts` et la liste figée des exports de `@rdv/db` mises à jour ; `pnpm check` vert.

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
Aucune ici. L'hypothèse « paiements gardés sans le nom » attend sa réponse (question 5 du PO). S'il choisit autre chose, CA5 change, pas les tables existantes.

## Décisions
- 2026-12-28, architecte : un seul registre pour les paiements et les prolongations, car « la dernière ligne » porte sur les deux.
