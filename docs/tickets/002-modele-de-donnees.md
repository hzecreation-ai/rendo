# Ticket 002 — Modèle de données et cloisonnement entre professionnels

- **Statut** : en cours
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 001
- **Besoins** : périmètre points 1, 3, 4, 5, 6 et les quatre précisions ; décisions 19 (thème) et 20.3, 20.4 (corriger et supprimer ; mode par plage horaire) ; architecture parties 5.2, 5.3, 5.5, 9.3 ; ADR 002, 005, 006, 007
- **Recette PO** : sans objet
- **Branche** : `feature/002-modele-de-donnees`

## Besoin (porteur)
« Statistique on le garde, historique de rdv pour quel client... » (décision 9). Chaque professionnel ne doit voir que ses propres clients (loi 09-08, partie 9 de l'architecture).

## Objectif
Toutes les tables de la partie 5.2 existent dans une première migration Prisma, avec la contrainte anti-chevauchement des rendez-vous, et une couche d'accès qui oblige à passer l'identifiant du professionnel. Le schéma est posé **en une seule fois** pour que les tickets suivants, menés en parallèle, n'écrivent pas tous dans le même fichier.

## Critères d'acceptation
- [ ] CA1 : schéma Prisma 7 dans `packages/db` avec toutes les entités de la partie 5.2 (y compris `Reminder` avec le type `CANCELLED_BY_PROFESSIONAL`, `UsageEvent`, `PushSubscription`, `ProcessedWebhook` avec son champ `kind`, `AccessLink`) ; tables de connexion générées depuis la configuration Better Auth (plugins e-mail OTP, numéro de téléphone, Google) ; identifiants UUID ; instants en `timestamptz`.
- [ ] CA1 bis (ajouté le 2026-12-14) : énumération `Theme` (`CLAY`, `NIGHT_SAFFRON`, `INK`) et colonne `Professional.theme` obligatoire, **par défaut `CLAY`** (ADR 007) ; `Professional.deletionRequestedAt` facultatif ; `WeeklyAvailability.mode` (`VIDEO` / `IN_PERSON`) obligatoire ; **pas** de `Professional.defaultMode` (le mode est porté par la plage, décision 20.4) ; `Appointment.mode` reste sur le rendez-vous.
- [ ] CA2 : migration qui active `btree_gist` et crée la contrainte d'exclusion : deux rendez-vous non annulés d'un même professionnel ne se chevauchent pas ; test d'intégration : la seconde insertion échoue avec une erreur reconnue et traduite en erreur métier « créneau pris ».
- [ ] CA3 : contraintes d'unicité : `Professional.slug`, `Professional.userId`, (`Client.professionalId`, `Client.phoneE164`), (`Reminder.appointmentId`, `Reminder.kind`), (`ProcessedWebhook.provider`, `externalId`).
- [ ] CA4 : couche d'accès « par professionnel » : chaque fonction de lecture ou d'écriture des données d'un professionnel exige son identifiant ; aucune fonction exportée ne lit `Client` ou `Appointment` sans ce filtre (hors fonctions réservées à la tâche planifiée et aux webhooks, nommées comme telles).
- [ ] CA5 : tests d'intégration « le professionnel A ne voit ni ne modifie rien de B » sur chaque fonction de la couche d'accès.
- [ ] CA6 : suppressions en cascade (partie 5.5 ; aucun écran ici), chacune testée : supprimer le `User` d'un professionnel supprime son `Professional`, ses créneaux, clients, rendez-vous, rappels, liens, compteurs et abonnements aux notifications ; supprimer un `Client` supprime ses rendez-vous, rappels et liens ; supprimer le `User` d'un client remet `Client.userId` à vide sans toucher aux fiches.
- [ ] CA7 : la migration est rejouée sur une base vide en local par les tests d'intégration (et en CI dès le ticket 031) ; `pnpm db:migrate` l'applique en local.
- [ ] CA8 : jeu de données de démonstration (`pnpm db:seed`) : **trois professionnels fictifs, un par thème** (A, B, C), avec des plages en visio et sur place, des clients et rendez-vous fictifs (aucune donnée réelle), utilisé par les tests de bout en bout et les captures.
- [ ] CA9 : tests automatiques ajoutés ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : base vide, insertion refusée
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom en alphabet arabe et latin, très long ; numéro étranger
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible.

## Hors périmètre
- Les écrans et la logique métier (tickets 003, 004 et suivants).
- Le statut `NO_SHOW` existe dans le type mais n'est utilisé nulle part (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : schéma complet posé dès ce ticket ; une modification ultérieure du schéma passe par une nouvelle migration dans le ticket qui en a besoin, signalée dans sa partie « Réalisation ».
- 2026-12-14, PO : question 5 posée au porteur (visio et sur place pour un même professionnel) ; recommandation : un mode par plage horaire (`WeeklyAvailability.mode`, recopié sur le rendez-vous). À trancher **avant** ce ticket, car le schéma est posé en une fois.
- 2026-12-14, porteur : question 5 tranchée — « Oui, par plage horaire » (décision 20.4). Thème par professionnel, A par défaut (décision 19). Corriger et supprimer : oui (décision 20.3).
- 2026-12-14, architecte : schéma complété en conséquence (CA1 bis, CA6, CA8 ; architecture parties 5.2 et 5.5 ; ADR 007). `ProcessedWebhook.kind` ajouté pour compter les messages libres sans garder leur texte (décision du PO, ticket 021-d).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
