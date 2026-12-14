# Ticket 002 — Modèle de données et cloisonnement entre professionnels

- **Statut** : terminé — fusionné dans develop (2026-12-14)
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

## Revue + QA (14/12/2026)

**Verdict : vert.** Schéma, migration et couche d'accès conformes ; chaque critère a sa preuve ; un défaut de concurrence mineur trouvé dans `findOrCreateClient` (BUG-001, à corriger avant le ticket 015) ; quatre écarts à faire trancher par l'architecte (voir « Important »).

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3112 pnpm test:e2e`, dans le worktree QA `qa/002` (base Docker partagée, port 5433).
- Avant les ajouts QA : vert ; 30 + 7 + 66 (`@rdv/db`, 7 fichiers) + 16 tests ; build compris ; e2e 16/16.
- Après les ajouts QA : vert ; 30 (architecture) + 7 (`domain`) + **72 réussis, 1 ignoré** (`db` ; l'ignoré est le reproducteur de BUG-001) + 16 (`web`) ; e2e 16/16. Le test « réservations simultanées » rejoué seul 5 fois : 5 fois vert.

### Critères d'acceptation
- CA1 : ✅ lecture du schéma et de la migration (13 tables, 11 énumérations, `Reminder.kind` avec `CANCELLED_BY_PROFESSIONAL`, `UsageEvent`, `PushSubscription`, `ProcessedWebhook.kind`, `AccessLink`) ; UUID et `timestamptz` vérifiés en base (`schema.int.test.ts`) ; tables Better Auth vérifiées par `auth-tables.test.ts` (écrites à la main : voir « Important »).
- CA1 bis : ✅ `Theme` à trois valeurs, colonne `NOT NULL DEFAULT 'CLAY'` (vérifié par Prisma **et** par une insertion SQL brute, test QA) ; `deletionRequestedAt` facultatif ; `WeeklyAvailability.mode` obligatoire sans défaut (insertion sans mode refusée) ; pas de `defaultMode` ; `Appointment.mode` gardé quand la plage change.
- CA2 : ✅ `btree_gist` + `Appointment_no_overlap` (`[)`, hors `CANCELLED`) ; seconde insertion → `SlotTakenError` ; **deux réservations lancées en même temps** : une passe, l'autre reçoit « créneau pris » (test QA) ; `NO_SHOW` garde le créneau (test QA).
- CA3 : ✅ les cinq unicités demandées, testées une à une (`schema.int.test.ts`).
- CA4 : ✅ chaque fonction de `forProfessional` filtre sur `professionalId` (lecture du code) ; liste des exports figée (`index.test.ts`). Réserve : `getDb()` et `createDbClient()` restent exportés et donnent un accès sans filtre (voir « Important »).
- CA5 : ✅ les 14 fonctions (`getProfile`, `updateProfile`, 3 pour les plages, 4 pour les clients, 5 pour les rendez-vous) plus `findProfessionalByUserId` ont leur test « A ne voit ni ne modifie rien de B » ; la QA a ajouté les champs en trop (`professionalId`, `status`, `startsAt`, `id`, `userId`) sur `findOrCreateClient`, `createAppointment`, `updateAppointmentStatus`, `updateProfile`.
- CA6 : ✅ trois cascades de la partie 5.5 testées (`cascade.int.test.ts`) ; lecture des `ON DELETE` de la migration conforme (`SET NULL` pour `Client.userId`, `UsageEvent` gardé quand un client est supprimé).
- CA7 : ✅ chaque lancement des tests crée une base vide, y rejoue `migrate deploy`, la supprime (aucune base `rdv_test_run_…` restante après la passe) ; absence de dérive vérifiée à la main : `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma` sur une base migrée → « empty migration ». `pnpm db:migrate` **non lancé** sur la base partagée `rdv` (consigne) ; CI : ticket 031.
- CA8 : ✅ `pnpm db:seed` lancé deux fois sur une base jetable QA : 3 professionnels (`demo-salma` CLAY fr, `demo-karim` NIGHT_SAFFRON fr, `demo-yasmine` INK ar), visio et sur place chez chacun, 3 clients et 4 ou 5 rendez-vous chacun, sans doublon ; refus avec `NODE_ENV=production` ; une `DATABASE_URL` posée garde la priorité sur `.env.local`. Données fictives : e-mails `example.com`, numéros français 06 39 98 et nord-américain 555-01xx réservés à la fiction (voir « Mineur » pour les numéros marocains). Pas encore utilisé par un test de bout en bout (écart déclaré, normal).
- CA9 : ✅ suite complète verte.

### Conditions de vérification
- Thème, police agrandie, petit écran, hors ligne, conditions d'usage : sans objet (aucun écran).
- États vide / erreur : ✅ listes vides pour un professionnel sans données ; insertions refusées (chevauchement, client d'un autre professionnel, plages et numéros mal formés, doublons, tentatives > 3).
- Valeurs extrêmes : ✅ nom arabe + latin de plus de 500 caractères ; numéros marocain, français, canadien, 15 chiffres ; 16 chiffres refusé.

### Revue de code
Bloquant :
- (aucun)

Important (à trancher par l'architecte, aucun ne bloque la fusion) :
- **Tables de connexion écrites à la main** : acceptable ; `auth-tables.test.ts` compare les **noms** de champs à `getAuthTables` (types, caractère obligatoire et unicité ne sont pas comparés). Au ticket 008, confirmer avec la vraie configuration et le générateur de Better Auth s'il est installé ; garder la liste des plugins du test égale à la configuration réelle.
- **Identifiants UUID et Better Auth** : Better Auth fabrique par défaut ses propres identifiants (texte non UUID) ; avec `@db.Uuid`, ses insertions échoueront tant que `advanced.database.generateId` n'est pas réglé (ticket 008). À écrire dans le ticket 008 comme critère.
- **`User.email` obligatoire et unique** (5.2 dit `email?`) : cohérent avec Better Auth, mais l'ADR 005 rejette l'e-mail pour le client (option 8) ; un client WhatsApp aura une adresse technique fabriquée (`getTempEmail`). À décider : garder (recommandé, moins de friction avec Better Auth) en notant dans 5.2 et l'ADR 005 que cette adresse n'est ni montrée ni utilisée pour écrire, ou rendre la colonne facultative.
- **Accès sans filtre encore exportés** : `getDb()` / `createDbClient()` (ticket 001) permettent à `apps/web` d'écrire `getDb().client.findMany()` sans filtre. CA4 est tenu par convention et par la liste figée des exports, pas par un outil. Proposition : règle de lint (par ex. `no-restricted-syntax` sur `.client.` / `.appointment.` hors de `packages/db`) ou ne plus exporter `getDb` mais une fabrique `forProfessional` déjà reliée.

Mineur :
- `packages/db/src/professional-scope.ts:158` — `findOrCreateClient` n'est pas sûr en cas d'appels simultanés (erreur `P2002`) : **BUG-001**, reproducteur désactivé ajouté.
- `packages/db/scripts/seed.mjs` — `vite` n'est pas déclaré dans `@rdv/db` (trouvé à la racine) : fonctionne, à déclarer si le paquet doit rester autonome. `db:seed` à ajouter au tableau « Commandes exactes » du `CLAUDE.md` (chef de projet).
- `migration.sql:357` — `"startLocal" < "endLocal"` compare des textes avec le classement de la base (`en_US.utf8`) ; juste pour le format « HH:MM » imposé juste au-dessus, mais `COLLATE "C"` le rendrait indépendant du classement. Pas de contrainte sur `cancelledAt`/`cancelledBy` cohérents avec `CANCELLED` (laissé à `domain`, acceptable).
- Numéros marocains de démonstration `+212 6 00 00 0x xx` : aucune plage « fiction » officielle au Maroc, donc rien ne garantit qu'ils ne sont pas attribués. Sans risque tant que les messages de recette ne partent qu'aux numéros déclarés chez Meta et que le jeu est refusé en production ; à garder en tête au ticket des rappels.
- `index.ts:2` — commentaire « Dépend de `@rdv/domain` (types) seulement » : rien n'est encore importé de `domain`.
- `docs/tests.md` : les branches 003 et 004 ajoutent aussi leur section juste après la partie 2 ; conflit de fusion simple attendu (garder les trois sections).

Préparation de la fusion avec 003 et 004 (`packages/domain`) : **aucune différence de valeurs**. Mode `VIDEO`/`IN_PERSON` (003 `AvailabilityMode`, 004 `AppointmentMode`) ; statuts 004 = `BOOKED`, `CONFIRMED`, `CANCELLED`, `NO_SHOW` + `COMPLETED` calculé, absent de l'énumération Prisma comme prévu (le type de `domain` est plus large : un `COMPLETED` passé à `updateAppointmentStatus` est refusé par TypeScript, ce qui est voulu) ; `CancelledBy`, `ReminderKind`, `ReminderStatus`, `UsageKind`, langues `fr`/`ar` identiques. Mêmes noms de types dans `@rdv/db` et `@rdv/domain` (`AppointmentStatus`, `AppointmentMode`, `CancelledBy`, `ReminderKind`, `ReminderStatus`, `UsageKind`) : importer l'un ou l'autre explicitement ; un test de correspondance des valeurs serait utile au premier ticket qui relie les deux.

### Petites corrections faites par la QA (commit séparé)
- Aucune.

### Tests ajoutés par la QA
- `schema.int.test.ts` : « deux réservations simultanées du même créneau : une seule passe, l'autre reçoit « créneau pris » » ; « un rendez-vous NO_SHOW garde son créneau occupé » ; « la base elle-même met CLAY par défaut, même pour une ligne écrite hors de Prisma ».
- `professional-scope.int.test.ts` : bloc « champs en trop (QA) » (3 tests) ; reproducteur désactivé « BUG-001 : findOrCreateClient simultané… ».

### Contre-épreuves
- Filtre `...owned` retiré de `getClient` → « getClient : la fiche de B est introuvable pour A » échoue (`expected { … } to be null`) ; annulée.
- Contrainte `Appointment_no_overlap` retirée de la migration (rejouée sur la base jetable) → 5 tests du chevauchement échouent, dont « deux réservations simultanées » ; annulée.
- `createAppointment` qui recopie tout l'objet (`{ professionalId, ...appointment }`) → « … ignorent un professionalId glissé » échoue ; annulée.
- Défaut de la colonne `theme` passé à `'INK'` dans la migration → les tests du développeur **restent verts** (Prisma remplit lui-même `@default(CLAY)`) ; le test QA ajouté échoue ; annulée.
- Reproducteur BUG-001 activé → échoue (`P2002`) ; remis en `it.skip`.
- `git diff` vide après chaque contre-épreuve.

### Non vérifié
- `pnpm db:migrate` sur la base partagée `rdv` (consigne : ne pas y appliquer de migration) ; remplacé par `migrate deploy` + `migrate diff` sur une base jetable.
- Fonctionnement réel avec Better Auth (aucune configuration avant le ticket 008).
- Migration en CI (ticket 031). Aucun essai sur appareil : sans objet, aucun écran.

## Recette PO
Sans objet (aucun texte visible, aucune valeur métier nouvelle).

## PR
**PR locale** (pas de dépôt distant), revue par le tech-lead le 2026-12-14 : diff `develop...feature/002-modele-de-donnees`.

- **Forme** : un seul ticket (plus la fiche `BUG-001`, défaut trouvé par la QA, justifiée) ; 9 commits au format `type(portée): résumé` avec `Ticket : 002` ; aucune mention d'IA ni de co-auteur ; aucun secret (seul `DATABASE_URL=postgresql://…` masqué dans « Comment tester ») ni chemin du poste ; fichiers dans le périmètre (`packages/db/`, `apps/web/src/auth-tables.test.ts`, script `db:seed` dans les deux `package.json`, `docs/tests.md`, ce ticket).
- **Mise à jour** : `git merge develop` (sans rebase), après les fusions de 003, 004 et 038. Un conflit dans `docs/tests.md`, résolu en gardant toutes les sections : 003 reste § 3, 004 § 4 (numéros déjà cités dans leurs tickets), 002 devient § 5, modèle de section § 6 ; ligne « Historique » réunie.
- **Vérifications** : CI non exécutée (pas de dépôt distant ; migration en CI au ticket 031) ; la suite locale fait foi. Après la mise à jour, `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint 0 avertissement, types ; tests racine 30, domain 171, db 72 réussis et 1 ignoré (reproducteur désactivé de BUG-001, voulu), web 16 ; couverture `domain` 100 % des lignes ; build).
- **4 conditions** : (1) revue + QA verte écrite dans le ticket : oui ; (2) CI : sans dépôt distant, suite locale verte ; (3) changement visible : sans objet (aucun écran) ; (4) accord du porteur : non applicable (PR locale). Recette PO : sans objet.
- **Points suivis, non corrigés ici** : BUG-001 (`findOrCreateClient` simultané, à corriger avant le ticket 015) ; les quatre écarts « Important » de la revue + QA (tables Better Auth écrites à la main, identifiants UUID et Better Auth, `User.email` obligatoire, `getDb()` sans filtre encore exporté) sont laissés à l'architecte ; alignement des types de `domain` sur les énumérations de ce ticket : ticket 038.
- **Décision** : **approuvée**, fusionnée dans `develop` le 2026-12-14 (`git merge --no-ff`).
