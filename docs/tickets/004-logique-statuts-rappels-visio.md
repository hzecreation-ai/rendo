# Ticket 004 — Logique métier : statuts, rappels à planifier, fenêtre de visio, compteurs

- **Statut** : en revue
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 001
- **Besoins** : périmètre points 4, 5 et précisions « deux rappels » et « quand le professionnel annule » ; architecture parties 5.2 (statuts), 6.1 ; ADR 003, 004, 006
- **Recette PO** : requise (fenêtre d'accès à la visio, heures des rappels)
- **Branche** : `feature/004-statuts-rappels-visio`

## Besoin (porteur)
« Deux rappels, la veille et une heure avant » et « quand le professionnel annule, le client reçoit automatiquement un message WhatsApp » (décision 17, points 6 et 12).

## Objectif
`packages/domain` contient, en fonctions pures testées, les règles qui seront utilisées par la réservation, les rappels, l'annulation et la visio.

## Critères d'acceptation
- [ ] CA1 : transitions de statut d'un rendez-vous : `BOOKED` → `CONFIRMED` ; `BOOKED`/`CONFIRMED` → `CANCELLED` (par le client ou le professionnel) ; toute autre transition refusée ; `COMPLETED` calculé après l'heure de fin pour un rendez-vous non annulé ; `NO_SHOW` jamais produit.
- [ ] CA2 : rappels à planifier pour un rendez-vous : `DAY_BEFORE` à 24 h avant, `HOUR_BEFORE` à 60 min avant ; un rappel dont l'heure est passée est `SKIPPED` ; le nombre de rappels est un réglage (défaut : deux).
- [ ] CA3 : annulation par le professionnel : rappels restants → `SKIPPED` ; message `CANCELLED_BY_PROFESSIONAL` à créer seulement si le rendez-vous n'a pas commencé (règle de la partie 5.2).
- [ ] CA4 : réponse au rappel : « Je confirme » → `CONFIRMED` ; « J'annule » → `CANCELLED` par le client ; réponse sur un rendez-vous passé ou déjà annulé → ignorée avec une raison.
- [ ] CA5 : fenêtre d'accès à la visio : de 15 min avant le début à 30 min après la fin (valeurs par défaut réglables) ; fonction « l'accès est-il ouvert maintenant ? ».
- [ ] CA6 : choix du modèle WhatsApp d'un rappel selon le mode du rendez-vous (`rappel_visio` ou `rappel_sur_place`) et la langue du rendez-vous ; un interrupteur `VIDEO_VISIBLE` (faux par défaut) force `rappel_sur_place` tant que la visio n'est pas rendue visible (ticket 022-z).
- [ ] CA7 : compteurs d'usage : agrégation par professionnel et par mois ; `isOverMonthlyCap()` existe et répond toujours « non » tant qu'aucun plafond n'est fixé.
- [ ] CA8 : couverture ≥ 90 % des lignes ; cas limites testés (rendez-vous réservé 3 h avant : `DAY_BEFORE` `SKIPPED`, `HOUR_BEFORE` planifié ; réservé 30 min avant : les deux `SKIPPED`) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : transitions refusées
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : rendez-vous dans 1 min, dans 1 an
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible.

## Hors périmètre
- Envoi réel des messages (ticket 021-c) ; salle de visio (ticket 022) ; plafond mensuel (fixé après le pilote).
- Marquer un rendez-vous comme manqué (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : rappels à **24 h avant** et **60 minutes avant** validés (décision du porteur 17.6) ; conséquence acceptée : un rendez-vous pris moins de 24 h à l'avance n'a que le rappel d'une heure avant (S-005).
- 2026-12-14, PO : fenêtre d'accès à la visio **de 15 minutes avant le début à 30 minutes après la fin** validée [P] (S-006).

## Réalisation (développeur, 14/12/2026)

Fonctions pures dans `packages/domain`, sans base ni réseau, toutes exportées par `src/index.ts`. Aucune ne lit l'horloge : l'instant `now` est toujours passé en paramètre.

| CA | Fonction(s) | Règle |
|---|---|---|
| CA1 | `transitionStatus`, `canTransition`, `getEffectiveStatus`, `hasStarted` | `BOOKED` → `CONFIRMED` ; `BOOKED`/`CONFIRMED` → `CANCELLED` (auteur gardé) ; le reste refusé (`TRANSITION_NOT_ALLOWED` avec le statut de départ). `COMPLETED` calculé dès l'heure de fin pour un rendez-vous non annulé ; un rendez-vous terminé ne change plus. `NO_SHOW` jamais produit. |
| CA2 | `planReminders`, `REMINDER_OFFSET_MIN`, `DEFAULT_REMINDER_SETTINGS` | `DAY_BEFORE` = début − 1 440 min, `HOUR_BEFORE` = début − 60 min ; `SKIPPED` si l'heure d'envoi est déjà passée (un rappel dû exactement maintenant reste `PLANNED`). Le réglage est la liste des rappels (défaut : les deux) ; leur nombre = la longueur de la liste. |
| CA3 | `planCancellation`, `getRemindersToSkip` | Rappels encore `PLANNED` → à sauter ; message `CANCELLED_BY_PROFESSIONAL` `PLANNED`, dû à l'instant de l'annulation, seulement si le professionnel annule **avant l'heure de début** ; le message d'annulation n'est jamais sauté. |
| CA4 | `handleReminderReply` | « Je confirme » → `CONFIRMED` ; « J'annule » → plan d'annulation par le client. Ignorée avec une raison : `APPOINTMENT_CANCELLED`, `APPOINTMENT_PAST`, `ALREADY_CONFIRMED`, `TRANSITION_NOT_ALLOWED` (statut inattendu). |
| CA5 | `getVideoAccessWindow`, `isVideoAccessOpen`, `checkVideoAccess`, `DEFAULT_VIDEO_ACCESS_SETTINGS` | Ouverte de début − 15 min (compris) à fin + 30 min (exclu) ; réglages négatifs ou non finis → `RangeError`. `checkVideoAccess` (pour 022-b) refuse avec `NOT_VIDEO`, `CANCELLED`, `TOO_EARLY` ou `CLOSED` et renvoie toujours l'heure d'ouverture et de fermeture. |
| CA6 | `selectReminderTemplate`, `DEFAULT_IS_VIDEO_VISIBLE` (= faux) | Visio et interrupteur vrai → `rappel_visio` ; sinon `rappel_sur_place` ; `CANCELLED_BY_PROFESSIONAL` → `annulation_par_le_professionnel` ; langue = celle du rendez-vous (`fr`/`ar`). |
| CA7 | `aggregateMonthlyUsage`, `getUsageMonth`, `isOverMonthlyCap`, `MONTHLY_USAGE_CAP` (= aucun) | Totaux par professionnel (ou sans professionnel) et par mois UTC `AAAA-MM`. `isOverMonthlyCap()` répond « non » tant que le plafond vaut `null`. |
| CA8 | tests | 53 nouveaux tests ; couverture du paquet : 100 % des lignes, 98,6 % des branches. Cas limites : réservé 3 h avant, 30 min avant, 1 min avant, 1 an avant ; bornes à la milliseconde. |

### Fichiers modifiés
- `packages/domain/src/appointments/appointment-status.ts` (+ `.test.ts`)
- `packages/domain/src/appointments/cancellation.ts` (+ `.test.ts`)
- `packages/domain/src/reminders/reminder-schedule.ts` (+ `.test.ts`)
- `packages/domain/src/reminders/reminder-reply.ts` (+ `.test.ts`)
- `packages/domain/src/reminders/reminder-template.ts` (+ `.test.ts`)
- `packages/domain/src/video/video-access.ts` (+ `.test.ts`)
- `packages/domain/src/usage/usage-counters.ts` (+ `.test.ts`)
- `packages/domain/src/index.ts` (un bloc d'exports ajouté à la fin)
- ce ticket (statut, branche, réalisation)

### Comment tester
- `pnpm --filter @rdv/domain test` (83 tests du paquet, couverture affichée).
- Suite complète, le 14/12/2026 : `pnpm check` vert (format, lint, types ; tests : racine 30, domain 83, db 2, web 10 ; build) puis `pnpm test:e2e` vert (16 tests, lancé avec `E2E_PORT=3104` pour ne pas gêner les autres worktrees).

### Points d'attention pour la revue
1. **Branche** : le ticket indiquait `feature/004-logique-statuts-rappels` ; la branche créée sur consigne du chef de projet est `feature/004-statuts-rappels-visio` (champ « Branche » corrigé).
2. **« Rendez-vous passé » pour une réponse au rappel (CA4)** : interprété comme « commencé » (dès l'heure de début), même borne que le message d'annulation. Une réponse pendant la séance est donc ignorée. À confirmer en recette PO.
3. **Annulation par le client** : les rappels restants passent aussi à `SKIPPED` (le ticket ne l'écrit que pour le professionnel, mais envoyer un rappel pour un rendez-vous annulé n'a pas de sens). À confirmer en recette PO.
4. **Annulation après le début** : permise par les statuts tant que l'heure de fin n'est pas atteinte (sans message au client) ; refusée ensuite (`COMPLETED`). Les écrans (ticket 018) décideront s'ils proposent ce bouton pendant la séance.
5. **Réglage du nombre de rappels** : c'est la liste des rappels (`kinds`), pas un nombre, pour ne pas choisir à la place du PO lequel garder s'il n'en reste qu'un.
6. **Plafond** : `isOverMonthlyCap(usage, cap)` accepte déjà un plafond par type d'usage (dépassement strict) pour être testable ; sa forme réelle (en nombre de messages, en minutes, en dirhams) sera fixée après le pilote. Mois compté en UTC (= heure du Maroc).
7. **Fusion avec le ticket 003** : `AppointmentMode` (`VIDEO`/`IN_PERSON`) est défini ici dans `appointments/appointment-status.ts`. Si le 003 définit son propre type de mode, il faudra n'en garder qu'un à la fusion (exports de `index.ts` en double sinon).
8. Le lien avec l'interrupteur `VIDEO_VISIBLE` (variable d'environnement) se fera dans `apps/` : le domaine reçoit seulement un booléen, faux par défaut.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
