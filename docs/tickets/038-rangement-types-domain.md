# Ticket 038 — Rangement des types en double dans `packages/domain`

- **Statut** : en revue
- **Taille** : S
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 002, 003, 004 (fusionnés dans `develop`)
- **Besoins** : aucun besoin nouveau ; rangement technique relevé par les passes « revue + QA » des tickets 003 et 004 (parties « Important ») et par la recette PO du ticket 003 (point « Pour le tech-lead »)
- **Recette PO** : sans objet (aucune règle, valeur ni texte ne change)
- **Branche** : `feature/038-rangement-types-domain`

## Besoin (porteur)
Aucun besoin du porteur : ticket de rangement demandé par le tech-lead le 2026-12-14, à la fusion des tickets 003 et 004, développés en parallèle. Sans lui, deux types qui disent la même chose peuvent finir par diverger, et une erreur de statut passerait sans que les types la voient.

## Objectif
Chaque notion n'a qu'**un** type dans `packages/domain`, aligné sur les énumérations du modèle de données (ticket 002, `packages/db/prisma/schema.prisma`), et le statut d'un rendez-vous n'est plus un texte libre dans le calcul des créneaux.

## Critères d'acceptation
- [ ] CA1 : mode visio ou sur place : un seul type, `AppointmentMode` (`"VIDEO" | "IN_PERSON"`, mêmes valeurs que l'énumération `AppointmentMode` du ticket 002) ; `AvailabilityMode` (`slots/free-slots.ts`, ticket 003) est retiré ou devient un simple alias déclaré `type AvailabilityMode = AppointmentMode` (au choix du développeur, choix écrit dans « Réalisation »).
- [ ] CA2 : langue : un seul type pour `"fr" | "ar"`, mêmes valeurs que l'énumération `Locale` du ticket 002 ; `DisplayLocale` (`slots/format-time.ts`, 003) et `MessageLocale` (`reminders/reminder-template.ts`, 004) en deviennent des alias ou disparaissent. Le type gardé est rangé à un endroit neutre du paquet (pas dans `slots/` ni dans `reminders/`).
- [ ] CA3 : `ExistingAppointment.status` (`slots/free-slots.ts`) est typé avec le statut du ticket 004 (`AppointmentStatus`) au lieu de `string` ; seul `CANCELLED` libère toujours un créneau (comportement inchangé, tests existants verts).
- [ ] CA4 : valeurs alignées sur le ticket 002 : chaque type gardé a exactement les valeurs de l'énumération Prisma correspondante, à une exception près, voulue et commentée dans le code : `AppointmentStatus` du domaine contient en plus `COMPLETED`, statut **calculé** et jamais enregistré (ticket 004, CA1). Un test (ou une vérification de types) échoue si une valeur est ajoutée d'un seul côté, sans que `packages/domain` importe `packages/db` (architecture, partie 4 : le domaine ne dépend de rien).
- [ ] CA5 : aucun nom exporté deux fois par `packages/domain/src/index.ts` ; les noms retirés ne sont utilisés nulle part ailleurs (`apps/`, `packages/db`).
- [ ] CA6 : aucun changement de comportement : mêmes tests, aucun test retiré ni assoupli ; couverture de `domain` ≥ 90 % des lignes ; suite complète verte (`pnpm check`, puis `pnpm test:e2e`).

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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
