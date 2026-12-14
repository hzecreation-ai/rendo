# Ticket 038 — Rangement des types en double dans `packages/domain`

- **Statut** : terminé — fusionné dans develop (2026-12-14)
- **Taille** : S
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 002, 003, 004 (fusionnés dans `develop`)
- **Besoins** : aucun besoin nouveau ; rangement technique relevé par les passes « revue + QA » des tickets 003 et 004 (parties « Important ») et par la recette PO du ticket 003 (point « Pour le tech-lead »)
- **Recette PO** : sans objet (aucune règle, valeur ni texte ne change)
- **Branche** : `feature/038-rangement-types`

## Besoin (porteur)
Aucun besoin du porteur : ticket de rangement demandé par le tech-lead le 2026-12-14, à la fusion des tickets 003 et 004, développés en parallèle. Sans lui, deux types qui disent la même chose peuvent finir par diverger, et une erreur de statut passerait sans que les types la voient.

## Objectif
Chaque notion n'a qu'**un** type dans `packages/domain`, aligné sur les énumérations du modèle de données (ticket 002, `packages/db/prisma/schema.prisma`), et le statut d'un rendez-vous n'est plus un texte libre dans le calcul des créneaux.

## Critères d'acceptation
- [x] CA1 : mode visio ou sur place : un seul type, `AppointmentMode` (`"VIDEO" | "IN_PERSON"`, mêmes valeurs que l'énumération `AppointmentMode` du ticket 002) ; `AvailabilityMode` (`slots/free-slots.ts`, ticket 003) est retiré ou devient un simple alias déclaré `type AvailabilityMode = AppointmentMode` (au choix du développeur, choix écrit dans « Réalisation »).
- [x] CA2 : langue : un seul type pour `"fr" | "ar"`, mêmes valeurs que l'énumération `Locale` du ticket 002 ; `DisplayLocale` (`slots/format-time.ts`, 003) et `MessageLocale` (`reminders/reminder-template.ts`, 004) en deviennent des alias ou disparaissent. Le type gardé est rangé à un endroit neutre du paquet (pas dans `slots/` ni dans `reminders/`).
- [x] CA3 : `ExistingAppointment.status` (`slots/free-slots.ts`) est typé avec le statut du ticket 004 (`AppointmentStatus`) au lieu de `string` ; seul `CANCELLED` libère toujours un créneau (comportement inchangé, tests existants verts).
- [x] CA4 : valeurs alignées sur le ticket 002 : chaque type gardé a exactement les valeurs de l'énumération Prisma correspondante, à une exception près, voulue et commentée dans le code : `AppointmentStatus` du domaine contient en plus `COMPLETED`, statut **calculé** et jamais enregistré (ticket 004, CA1). Un test (ou une vérification de types) échoue si une valeur est ajoutée d'un seul côté, sans que `packages/domain` importe `packages/db` (architecture, partie 4 : le domaine ne dépend de rien).
- [x] CA5 : aucun nom exporté deux fois par `packages/domain/src/index.ts` ; les noms retirés ne sont utilisés nulle part ailleurs (`apps/`, `packages/db`).
- [x] CA6 : aucun changement de comportement : mêmes tests, aucun test retiré ni assoupli ; couverture de `domain` ≥ 90 % des lignes ; suite complète verte (`pnpm check`, puis `pnpm test:e2e`).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

Sans objet : aucun écran, aucun comportement modifié.

## Textes exacts
Aucun texte visible.

## Hors périmètre
- Toute nouvelle règle métier ou valeur ; tout changement des fonctions des tickets 003 et 004 au-delà des types.
- Le modèle de données lui-même (ticket 002) : on aligne le domaine sur lui, pas l'inverse. Si un écart semble justifié, le signaler à l'architecte au lieu de modifier `schema.prisma`.
- Les autres points mineurs des revues 003 et 004 (`now` invalide, commentaire des fuseaux à décalage fixe, clé `professionalId ?? ""`).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, tech-lead : ticket créé à la fusion de 003 et 004 dans `develop`. Doublons relevés : `AvailabilityMode` (003) / `AppointmentMode` (004) ; `DisplayLocale` (003) / `MessageLocale` (004) ; statut du rendez-vous en texte libre dans 003 (`ExistingAppointment.status: string`). À lancer **après** la fusion du ticket 002 (en vérification), pour s'aligner sur ses énumérations telles que fusionnées.

## Réalisation (développeur, 14/12/2026)

Branche réelle : `feature/038-rangement-types` (nom donné au lancement ; le ticket indiquait `feature/038-rangement-types-domain`).

Ce qui a été fait, critère par critère :
- **CA1** : `AvailabilityMode` est **retiré** (choix du développeur : pas d'alias, pour qu'il n'existe qu'un nom). `WeeklyAvailabilityRange.mode` et `FreeSlot.mode` utilisent `AppointmentMode` (`appointments/appointment-status.ts`).
- **CA2** : nouveau type `Locale` (`"fr" | "ar"`, même nom que l'énumération Prisma) dans `packages/domain/src/locale/locale.ts`, exporté par `src/index.ts`. `DisplayLocale` et `MessageLocale` sont **retirés** ; `format-time.ts` et `reminder-template.ts` utilisent `Locale`.
- **CA3** : `ExistingAppointment.status` est typé `AppointmentStatus` ; la constante `CANCELLED_STATUS` aussi. Le filtre (`status !== "CANCELLED"`) n'a pas changé.
- **CA4** : commentaires d'alignement sur `AppointmentMode`, `AppointmentStatus` (exception `COMPLETED` expliquée) et `Locale`. Garde-fou : `packages/db/src/domain-enums.test.ts` (test sans base, côté `db`, qui a le droit de lire `domain` ; `domain` n'importe rien). Il échoue :
  - si une valeur est ajoutée ou retirée **dans `schema.prisma`** : échec de `pnpm test` (comparaison des valeurs à l'exécution) et de `pnpm typecheck` (`expectTypeOf`) ;
  - si une valeur est ajoutée ou retirée **dans le domaine** : échec de `pnpm typecheck` (listes `satisfies Record<…>` et `expectTypeOf`).
  - Vérifié à la main dans les deux sens (ajout temporaire de `"PHONE"` au mode du domaine → 2 erreurs de types ; ajout temporaire de `en` dans l'énumération Prisma générée → test rouge), puis remis en état (`prisma generate`).
- **CA5** : `src/index.ts` n'exporte chaque nom qu'une fois ; aucun usage des noms retirés dans `apps/`, `packages/db`, `packages/integrations`, `e2e/`.
- **CA6** : aucun fichier de test du domaine modifié ; aucun test retiré ni assoupli.

### Fichiers modifiés
- `packages/domain/src/locale/locale.ts` (nouveau)
- `packages/domain/src/index.ts`
- `packages/domain/src/appointments/appointment-status.ts` (commentaires seulement)
- `packages/domain/src/slots/free-slots.ts`, `slots/format-time.ts`, `slots/index.ts`
- `packages/domain/src/reminders/reminder-template.ts`
- `packages/db/src/domain-enums.test.ts` (nouveau)

### Comment tester
1. Suite complète : `pnpm check`, puis `pnpm test:e2e` → vert.
   Résultat le 14/12/2026 : `pnpm check` vert (racine 30 tests ; `domain` 171 tests, couverture des lignes 100 % ; `db` 75 réussis + 1 sauté, le test BUG-001 déjà désactivé ; `web` 16) ; `E2E_PORT=3138 pnpm test:e2e` : 16 réussis.
2. Tests ciblés : `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/db test domain-enums`.
3. Sur l'appareil de test : sans objet (aucun écran).

### Points d'attention pour la revue
- `Locale` porte le même nom côté domaine et côté `@rdv/db` (comme `AppointmentMode` et `AppointmentStatus`, déjà en double de nom avant ce ticket). Un fichier qui a besoin des deux devra en renommer un à l'import (`import type { Locale as DomainLocale }`).
- `slots/free-slots.ts` importe maintenant un type de `appointments/` (dépendance interne au paquet, comme `reminders/` et `video/` le faisaient déjà).
- Hors périmètre, à décider par le tech-lead : `CancelledBy`, `ReminderKind`, `ReminderStatus` et `UsageKind` du domaine recopient eux aussi des énumérations Prisma ; ils sont alignés aujourd'hui mais pas couverts par le garde-fou. Les ajouter à `domain-enums.test.ts` serait un petit ticket.

## Revue + QA (14/12/2026)

**Verdict : vert**. Les doublons sont retirés, le statut n'est plus un texte libre, le garde-fou d'alignement échoue bien dans les deux sens, et aucun comportement ni aucune attente de test n'a changé.

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3139 pnpm test:e2e` (worktree `qa/038`, base partagée sur le port 5433, aucune migration appliquée).
- Résultat (après les ajouts de la QA) : `pnpm check` vert ; racine 30 tests ; `domain` 171 (couverture des lignes 100 %, 178/178 ; branches 98,19 %) ; `db` 79 réussis + 1 sauté (BUG-001, déjà désactivé) ; `web` 16. E2E : 16 réussis.
- Avant / après : sur `develop`, racine 30, `domain` 171, `db` 72 + 1 sauté, `web` 16. Sur la branche du développeur : `db` 75 + 1 (+3 tests d'alignement), le reste identique. Avec la QA : `db` 79 + 1 (+4).

### Critères d'acceptation
- CA1 : ✅ `AvailabilityMode` retiré (sans alias, choix écrit) ; `WeeklyAvailabilityRange.mode` et `FreeSlot.mode` en `AppointmentMode` (lecture du diff ; recherche : plus aucun usage dans le code).
- CA2 : ✅ `Locale` dans `packages/domain/src/locale/locale.ts` (endroit neutre), exporté une fois ; `DisplayLocale` et `MessageLocale` retirés, plus aucun usage dans le code.
- CA3 : ✅ `ExistingAppointment.status: AppointmentStatus` ; filtre `!== "CANCELLED"` inchangé ; tests des créneaux inchangés et verts. Les statuts Prisma (sans `COMPLETED`) restent acceptés, ce sont un sous-ensemble.
- CA4 : ✅ commentaires d'alignement et exception `COMPLETED` expliquée ; `domain` n'importe rien de `db` (le test vit dans `db`). Garde-fou `packages/db/src/domain-enums.test.ts` : contre-épreuves ci-dessous.
- CA5 : ✅ `index.ts` n'exporte chaque nom qu'une fois (`pnpm typecheck` vert, un doublon via `export *` serait signalé) ; aucun nom retiré utilisé dans `apps/`, `packages/`, `e2e/` (seulement cités dans les tickets).
- CA6 : ✅ `git diff develop...feature/038-rangement-types` ne touche **aucun** fichier de test existant (un seul fichier de test, ajouté) ; nombres de tests identiques hors ajouts ; couverture `domain` 100 % des lignes ; suite complète verte.

### Conditions de vérification
Sans objet : aucun écran ni comportement modifié.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `domain-enums.test.ts` : une valeur ajoutée **côté domaine** seulement n'est vue que par `pnpm typecheck` (le test passe à l'exécution, car les listes `satisfies Record<…>` sont des copies). Suffisant, `pnpm check` et la CI lancent le typecheck ; c'est écrit dans `docs/tests.md`.
- `Locale`, `AppointmentMode`, `AppointmentStatus` portent le même nom dans `@rdv/domain` et `@rdv/db` : un fichier qui importe les deux devra en renommer un (déjà signalé par le développeur ; acceptable).
- En-tête du ticket : branche corrigée en `feature/038-rangement-types` (fait par la QA).

### Point ouvert : autres énumérations recopiées
Avis : à couvrir, l'ajout est petit et sans risque (test seulement, mêmes valeurs aujourd'hui). Fait par la QA : `CancelledBy`, `ReminderKind`, `ReminderStatus`, `UsageKind` ajoutés au garde-fou. `Theme`, `AccessLinkPurpose`, `WebhookProvider`, `WebhookEventKind` n'ont pas de copie dans le domaine aujourd'hui : rien à couvrir.

### Petites corrections faites par la QA (commit séparé)
- Branche réelle dans l'en-tête du ticket.

### Tests ajoutés par la QA
- `domain-enums.test.ts` : « CancelledBy / ReminderKind / ReminderStatus / UsageKind : mêmes valeurs des deux côtés » (liste exhaustive `satisfies Record<…>`, `expectTypeOf` et comparaison des valeurs à l'exécution).

### Contre-épreuves
- `"en"` ajouté à `Locale` du domaine → `pnpm typecheck` de `db` rouge (`satisfies` et `toEqualTypeOf`) ; annulé, `git diff` vide.
- `"EXPIRED"` ajouté à `AppointmentStatus` du domaine → `pnpm typecheck` rouge ; annulé, `git diff` vide.
- `PHONE` ajouté à `AppointmentMode` dans `schema.prisma`, puis `pnpm db:generate` → test rouge (« expected [ 'IN_PERSON', 'VIDEO' ] to deeply equal [ 'IN_PERSON', 'PHONE', 'VIDEO' ] ») et typecheck rouge ; annulé, client régénéré, test vert, `git diff` vide.
- Sur les ajouts de la QA : `"QUEUED"` ajouté à `ReminderStatus` du domaine → typecheck rouge ; `SMS` ajouté à `UsageKind` dans `schema.prisma` + `pnpm db:generate` → test rouge ; annulés, client régénéré, `git diff` vide.

### Non vérifié
- CI distante (aucune PR ouverte à ce stade).
- Appareil de test : sans objet (aucun écran).

## Recette PO
Sans objet.

## PR
**PR locale** (pas de dépôt distant), revue par le tech-lead le 2026-12-14 : diff `develop...feature/038-rangement-types`.

- **Forme** : un seul ticket ; 6 commits au format `type(portée): résumé` avec `Ticket : 038` ; aucune mention d'IA ni de co-auteur ; aucun secret ni chemin du poste ; fichiers dans le périmètre (`packages/domain/src/`, un test ajouté dans `packages/db/src/domain-enums.test.ts`, `docs/tests.md`, ce ticket). Aucun test existant modifié.
- **Fond** : les six critères étaient vérifiés un à un par la revue + QA (✅) mais leurs cases n'avaient pas été cochées ; cochées par le tech-lead sur cette base. Le garde-fou ajouté par la QA (`CancelledBy`, `ReminderKind`, `ReminderStatus`, `UsageKind`) reste dans le périmètre (test seulement). Architecture respectée : `domain` n'importe rien de `db`.
- **Mise à jour** : la branche contenait déjà `develop` (`git merge develop` : « Already up to date »).
- **Vérifications** : CI non exécutée (pas de dépôt distant) ; la suite locale fait foi. `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint 0 avertissement, types ; tests racine 30, domain 171, db 79 réussis et 1 sauté (BUG-001, voulu), web 16 ; couverture `domain` 100 % des lignes ; build).
- **4 conditions** : (1) revue + QA verte écrite dans le ticket : oui ; (2) CI : sans dépôt distant, suite locale verte ; (3) changement visible : sans objet (aucun écran) ; (4) accord du porteur : non applicable (PR locale). Recette PO : sans objet.
- **Décision** : **approuvée**, fusionnée dans `develop` le 2026-12-14 (`git merge --no-ff`).
