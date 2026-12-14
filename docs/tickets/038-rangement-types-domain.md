# Ticket 038 — Rangement des types en double dans `packages/domain`

- **Statut** : en cours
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester
1. Suite complète : `pnpm check`, puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/domain test`.
3. Sur l'appareil de test : sans objet.

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
