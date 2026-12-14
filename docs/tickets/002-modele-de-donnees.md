# Ticket 002 — Modèle de données et cloisonnement entre professionnels

- **Statut** : en revue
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
- [x] CA1 : schéma Prisma 7 dans `packages/db` avec toutes les entités de la partie 5.2 (y compris `Reminder` avec le type `CANCELLED_BY_PROFESSIONAL`, `UsageEvent`, `PushSubscription`, `ProcessedWebhook` avec son champ `kind`, `AccessLink`) ; tables de connexion générées depuis la configuration Better Auth (plugins e-mail OTP, numéro de téléphone, Google) ; identifiants UUID ; instants en `timestamptz`.
- [x] CA1 bis (ajouté le 2026-12-14) : énumération `Theme` (`CLAY`, `NIGHT_SAFFRON`, `INK`) et colonne `Professional.theme` obligatoire, **par défaut `CLAY`** (ADR 007) ; `Professional.deletionRequestedAt` facultatif ; `WeeklyAvailability.mode` (`VIDEO` / `IN_PERSON`) obligatoire ; **pas** de `Professional.defaultMode` (le mode est porté par la plage, décision 20.4) ; `Appointment.mode` reste sur le rendez-vous.
- [x] CA2 : migration qui active `btree_gist` et crée la contrainte d'exclusion : deux rendez-vous non annulés d'un même professionnel ne se chevauchent pas ; test d'intégration : la seconde insertion échoue avec une erreur reconnue et traduite en erreur métier « créneau pris ».
- [x] CA3 : contraintes d'unicité : `Professional.slug`, `Professional.userId`, (`Client.professionalId`, `Client.phoneE164`), (`Reminder.appointmentId`, `Reminder.kind`), (`ProcessedWebhook.provider`, `externalId`).
- [x] CA4 : couche d'accès « par professionnel » : chaque fonction de lecture ou d'écriture des données d'un professionnel exige son identifiant ; aucune fonction exportée ne lit `Client` ou `Appointment` sans ce filtre (hors fonctions réservées à la tâche planifiée et aux webhooks, nommées comme telles).
- [x] CA5 : tests d'intégration « le professionnel A ne voit ni ne modifie rien de B » sur chaque fonction de la couche d'accès.
- [x] CA6 : suppressions en cascade (partie 5.5 ; aucun écran ici), chacune testée : supprimer le `User` d'un professionnel supprime son `Professional`, ses créneaux, clients, rendez-vous, rappels, liens, compteurs et abonnements aux notifications ; supprimer un `Client` supprime ses rendez-vous, rappels et liens ; supprimer le `User` d'un client remet `Client.userId` à vide sans toucher aux fiches.
- [x] CA7 : la migration est rejouée sur une base vide en local par les tests d'intégration (et en CI dès le ticket 031) ; `pnpm db:migrate` l'applique en local.
- [x] CA8 : jeu de données de démonstration (`pnpm db:seed`) : **trois professionnels fictifs, un par thème** (A, B, C), avec des plages en visio et sur place, des clients et rendez-vous fictifs (aucune donnée réelle), utilisé par les tests de bout en bout et les captures.
- [x] CA9 : tests automatiques ajoutés ; suite complète verte.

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

## Réalisation (développeur, 14/12/2026)

### Ce qui a été fait
- **Schéma complet** (`schema.prisma`) et **première migration** `20261214162014_init` : 13 tables (4 de connexion Better Auth + les 9 de la partie 5.2), 11 énumérations, identifiants UUID (`@db.Uuid`), instants en `timestamptz(3)`. CA1 bis respecté : `Theme` (`CLAY` par défaut), `deletionRequestedAt` facultatif, `WeeklyAvailability.mode` obligatoire sans valeur par défaut, pas de `defaultMode`, `Appointment.mode` sur le rendez-vous.
- **Ajouté à la main dans la migration** (Prisma ne sait pas le décrire ; `prisma migrate dev` relancé ensuite : « Already in sync », aucune dérive) : `CREATE EXTENSION btree_gist` ; contrainte d'exclusion `Appointment_no_overlap` (`professionalId =`, `tstzrange(startsAt, endsAt, '[)') &&`, `WHERE status <> 'CANCELLED'`) ; vérifications `CHECK` : fin après début du rendez-vous, numéro E.164 (`^\+[1-9][0-9]{7,14}$`), jour 0 à 6, heures « HH:MM » (« 24:00 » accepté en fin), début avant fin de plage, durée > 0, tentatives 0 à 3, quantité ≥ 0.
- **Cloisonnement renforcé dans la base** : clé étrangère composée `Appointment(clientId, professionalId) → Client(id, professionalId)` : un rendez-vous ne peut pas viser le client d'un autre professionnel, même par erreur de code.
- **Couche d'accès** `forProfessional(db, professionalId)` : profil (`getProfile`, `updateProfile` — le `slug` n'est jamais modifiable), plages (`list/create/deleteWeeklyAvailability`), clients (`listClients`, `getClient`, `findOrCreateClient`, `deleteClient`), rendez-vous (`listAppointments`, `listClientAppointments`, `getAppointment`, `createAppointment`, `updateAppointmentStatus`). Chaque requête filtre sur `professionalId` ; un identifiant d'un autre professionnel se comporte comme un identifiant inexistant (`null` en lecture, `RecordNotFoundError` en écriture) ; les champs sont recopiés un à un (un champ en trop n'atteint pas la base). Plus `findProfessionalByUserId` (lecture de `Professional` d'après la session). Aucune fonction « tâche planifiée » ou « webhook » n'existe encore.
- **Erreur métier « créneau pris »** : `SlotTakenError`, levée par `createAppointment` et `updateAppointmentStatus` quand PostgreSQL renvoie `23P01` (code trouvé dans `meta.driverAdapterError.cause.originalCode` avec Prisma 7.10.1, cherché sans dépendre du chemin exact).
- **Tests d'intégration sur une base jetable** : avant chaque lancement des tests de `@rdv/db`, une base `rdv_test_run_<horodatage>_<aléa>` est créée sur le PostgreSQL de test, `prisma migrate deploy` y rejoue toutes les migrations, puis elle est supprimée à la fin. Plusieurs worktrees peuvent donc tester en même temps sans se gêner.
- **Jeu de démonstration** `pnpm db:seed` : A « Salma Idrissi » (`demo-salma`, `CLAY`, fr), B « Karim Alaoui » (`demo-karim`, `NIGHT_SAFFRON`, fr), C « ياسمين التازي » (`demo-yasmine`, `INK`, ar) ; chacun avec des plages en visio et sur place, 3 clients (dont un nom arabe, un nom très long, un client à Paris et un à Toronto) et 4 ou 5 rendez-vous (passés, à venir, confirmés, annulés par le client ou le professionnel), calculés à partir de la date du jour et toujours dans une plage du bon mode. Données fictives : e-mails `@example.com`, numéros +212 6 00 00 0x xx, plage française réservée à la fiction (06 39 98), plage nord-américaine 555-01xx. Relançable : il efface puis recrée seulement les trois comptes de démonstration. Refusé si `NODE_ENV=production`.
- **Garde-fou Better Auth** (`apps/web/src/auth-tables.test.ts`) : compare les champs attendus par `getAuthTables` de Better Auth 1.7.30 (plugins `emailOTP`, `phoneNumber`, fournisseur Google) aux colonnes du client Prisma généré.

### Écarts
- **Tables de connexion écrites à la main, pas générées par l'outil de Better Auth** : son outil en ligne de commande n'est pas installé (`pnpm add` demande confirmation). Les champs ont été relevés avec `getAuthTables` de la bibliothèque installée, et le test ci-dessus vérifie qu'il n'en manque aucun.
- **`User.email` obligatoire et unique** (comme Better Auth le génère), alors que la partie 5.2 écrit `email?`. Better Auth exige un e-mail ; pour un client connecté par WhatsApp, le plugin « numéro de téléphone » en fabrique un technique (`getTempEmail`, ticket 027-a). À trancher par l'architecte si on préfère une colonne facultative.
- **Ajouts non listés en 5.2**, pour l'intégrité : `User.image` et `updatedAt` (Better Auth) ; `ProcessedWebhook.id` (clé primaire UUID, l'unicité porte sur `provider` + `externalId`) ; unicité de `Reminder.waMessageId`, `AccessLink.tokenHash`, `PushSubscription.endpoint`, `Appointment.videoRoomName` ; unicité `Client(id, professionalId)` (cible de la clé composée) ; index de lecture ; vérifications `CHECK` ci-dessus.
- **Énumérations choisies ici** : `Locale` = `fr` / `ar` (codes de langue, en minuscules comme dans les traductions) ; `WebhookProvider` = `WHATSAPP` / `LIVEKIT` ; `WebhookEventKind` = les quatre exemples de 5.2 (un nouveau type demandera une migration) ; `AppointmentStatus` = `BOOKED`, `CONFIRMED`, `CANCELLED`, `NO_SHOW` (`COMPLETED` est calculé, jamais enregistré).
- **CA8, « utilisé par les tests de bout en bout et les captures »** : le jeu est prêt, mais aucun test de bout en bout ne s'en sert encore (aucun écran n'existe) ; ce sera aux tickets d'écran de le charger.
- **CA7, en CI** : à brancher au ticket 031. Le compte de la base de test doit avoir le droit de créer une base (`CREATEDB`), ce qui est le cas de l'utilisateur du service PostgreSQL de CI habituel et du conteneur local.
- Hors du paquet `db` : un seul fichier de test ajouté dans `apps/web` (`auth-tables.test.ts`), seul endroit où Better Auth est installé. `packages/domain` n'est pas touché.

### Fichiers modifiés
- `packages/db/prisma/schema.prisma` ; `packages/db/prisma/migrations/migration_lock.toml` ; `packages/db/prisma/migrations/20261214162014_init/migration.sql`
- `packages/db/src/professional-scope.ts`, `errors.ts`, `demo-data.ts`, `seed.ts`, `index.ts`, `testing.ts` (base jetable et aides), `vitest-global-setup.ts`
- `packages/db/src/schema.int.test.ts`, `professional-scope.int.test.ts`, `cascade.int.test.ts`, `demo-data.int.test.ts`, `errors.test.ts`, `index.test.ts`
- `packages/db/scripts/seed.mjs`, `packages/db/vitest.config.ts`, `packages/db/package.json` (script `db:seed`), `package.json` (script `db:seed`)
- `apps/web/src/auth-tables.test.ts`

### Comment tester
1. `docker compose up -d db` (base partagée déjà lancée), `.env.local` à la racine avec `DATABASE_URL=postgresql://…@localhost:5433/rdv`.
2. `pnpm db:migrate` : applique la migration sur `rdv` ; relancé, il répond « Already in sync ».
3. `pnpm db:seed` (deux fois de suite) : « Jeu de démonstration chargé : trois professionnels… », sans erreur ni doublon.
4. `pnpm --filter @rdv/db test` : 7 fichiers, 66 tests (crée puis supprime sa base jetable) ; `pnpm --filter @rdv/web test auth-tables.test.ts`.
5. Suite complète : `pnpm check` (vert : 30 + 7 + 66 + 16 tests, build compris) puis `pnpm test:e2e` (16 tests verts).

### Points d'attention pour la revue
- **Garde-fou CA4** : `packages/db/src/index.test.ts` fige la liste des fonctions exportées par `@rdv/db` ; toute nouvelle fonction oblige à modifier ce test, donc à se demander si elle respecte le filtre. `Prisma` (espace de noms du client généré) est maintenant exporté, pour ses types et pour le test Better Auth.
- **Ticket 008 (connexion)** : régler Better Auth pour laisser la base créer des UUID (`advanced.database.generateId`, valeur à vérifier dans la documentation 1.7) et garder dans `auth-tables.test.ts` la même liste de plugins que la vraie configuration.
- **`pnpm db:seed` charge le TypeScript avec Vite** (`createServer` + `createServerModuleRunner`, sans port ouvert), parce qu'aucun exécuteur TypeScript n'est installé et que le client Prisma généré n'est pas lisible directement par Node. `vite` est une dépendance de la racine du dépôt, pas de `@rdv/db` : à déclarer dans `@rdv/db` si on préfère (demande un `pnpm add`).
- **`CLAUDE.md`, « Commandes exactes »** : la commande `pnpm db:seed` est à ajouter au tableau (déjà autorisée par `pnpm db:*` dans `.claude/settings.json`). Je n'ai pas modifié `CLAUDE.md`.
- Une base jetable peut rester si un lancement de tests est interrompu brutalement (nom `rdv_test_run_…`) ; `dropTestDatabase` refuse tout autre nom.
- Conditions de vérification : base vide (listes vides, migration sur base neuve), insertion refusée (chevauchement, client d'un autre professionnel, plages et numéros mal formés, doublons) ; valeurs extrêmes : nom arabe + latin de plus de 500 caractères, numéros marocain, français, canadien et de 15 chiffres. Les autres conditions (thème, police, écran, réseau) sont sans objet : aucun écran.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
