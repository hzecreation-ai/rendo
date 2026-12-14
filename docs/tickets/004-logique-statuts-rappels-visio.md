# Ticket 004 — Logique métier : statuts, rappels à planifier, fenêtre de visio, compteurs

- **Statut** : terminé — fusionné dans develop (2026-12-14)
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
- [x] CA1 : transitions de statut d'un rendez-vous : `BOOKED` → `CONFIRMED` ; `BOOKED`/`CONFIRMED` → `CANCELLED` (par le client ou le professionnel) ; toute autre transition refusée ; `COMPLETED` calculé après l'heure de fin pour un rendez-vous non annulé ; `NO_SHOW` jamais produit.
- [x] CA2 : rappels à planifier pour un rendez-vous : `DAY_BEFORE` à 24 h avant, `HOUR_BEFORE` à 60 min avant ; un rappel dont l'heure est passée est `SKIPPED` ; le nombre de rappels est un réglage (défaut : deux).
- [x] CA3 : annulation par le professionnel : rappels restants → `SKIPPED` ; message `CANCELLED_BY_PROFESSIONAL` à créer seulement si le rendez-vous n'a pas commencé (règle de la partie 5.2).
- [x] CA4 : réponse au rappel : « Je confirme » → `CONFIRMED` ; « J'annule » → `CANCELLED` par le client ; réponse sur un rendez-vous passé ou déjà annulé → ignorée avec une raison.
- [x] CA5 : fenêtre d'accès à la visio : de 15 min avant le début à 30 min après la fin (valeurs par défaut réglables) ; fonction « l'accès est-il ouvert maintenant ? ».
- [x] CA6 : choix du modèle WhatsApp d'un rappel selon le mode du rendez-vous (`rappel_visio` ou `rappel_sur_place`) et la langue du rendez-vous ; un interrupteur `VIDEO_VISIBLE` (faux par défaut) force `rappel_sur_place` tant que la visio n'est pas rendue visible (ticket 022-z).
- [x] CA7 : compteurs d'usage : agrégation par professionnel et par mois ; `isOverMonthlyCap()` existe et répond toujours « non » tant qu'aucun plafond n'est fixé.
- [x] CA8 : couverture ≥ 90 % des lignes ; cas limites testés (rendez-vous réservé 3 h avant : `DAY_BEFORE` `SKIPPED`, `HOUR_BEFORE` planifié ; réservé 30 min avant : les deux `SKIPPED`) ; suite complète verte.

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
- 2026-12-14, PO (recette) : réponse au rappel (« Je confirme » ou « J'annule ») **ignorée dès l'heure de début**, avec la raison `APPOINTMENT_PAST` : accepté [P] (S-021). Raisons : même borne que le message d'annulation, règle simple ; à partir de l'heure de début, le rendez-vous se règle directement entre le professionnel et son client (il a son numéro). Risque assumé : un client qui appuie sur « J'annule » à 18 h 05 croit avoir annulé, et le professionnel ne le voit pas. À mesurer pendant le pilote (ticket 021-d).
- 2026-12-14, PO (recette) : quand le **client** annule, les rappels restants sont aussi sautés (`SKIPPED`) : accepté [P] (S-022). Un rappel pour un rendez-vous annulé serait une erreur pour le client.
- 2026-12-14, PO (recette) : rappel « la veille » = **24 h avant l'instant** du rendez-vous (ADR 006, S-005), et non « la veille à la même heure » : accepté [P] (S-018). Conséquence connue : pour un client dont le pays change d'heure dans ces 24 h, le rappel arrive une heure plus tôt ou plus tard à sa montre (R-R02 : 9 h au lieu de 10 h à Paris) ; sans effet au Maroc. Les textes des rappels ne disent donc jamais « demain » ni « dans une heure », mais la date et l'heure (ticket 021-c).
- 2026-12-14, PO (recette) : le professionnel qui annule **après l'heure de début** : le domaine le permet sans message au client, accepté ; mais l'écran P6 ne propose **pas** le bouton « Annuler » une fois l'heure de début atteinte (ticket 018) [P] (S-023). Raisons : un message « votre rendez-vous est annulé » qui arrive pendant la séance n'aide plus le client ; sans `NO_SHOW` en V1, ce bouton servirait à noter un client absent et fausserait le nombre d'« annulés par le professionnel » ; à la dernière minute, le professionnel prévient son client directement (son numéro est sur P6).
- 2026-12-14, PO (recette) : valeurs confirmées : 24 h et 60 min avant (décision du porteur 17.6, S-005) ; visio ouverte 15 min avant (temps d'autoriser caméra et micro et de vérifier le son) et jusqu'à 30 min après la fin (séance qui déborde, reconnexion après une coupure) (S-006) [P]. La fermeture empêche d'entrer ou de revenir ; elle ne doit pas couper net une séance en cours (ticket 022-b).
- 2026-12-14, PO (recette) : statut `COMPLETED` dès l'heure de fin, `NO_SHOW` jamais produit ; un rappel dû exactement maintenant reste à envoyer ; deux rappels par défaut, réglage sous forme de liste ; `rappel_sur_place` tant que la visio est cachée : acceptés [P] (S-024, S-025).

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

## Revue + QA (14/12/2026)

**Verdict : vert**. Les huit critères sont tenus, valeurs conformes à S-005 et S-006, fonctions pures et bien testées ; aucun bloquant. Recette PO à faire sur les points listés plus bas.

### Suite complète
- Commande : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3114 pnpm test:e2e` (worktree `rdv-pro-004-qa`, branche `qa/004`).
- Résultat sur la branche du développeur : `pnpm check` vert (format, lint, types ; tests : racine 30, domain 83, db 2, web 10 ; build) ; `pnpm test:e2e` 16 réussis, 0 échec.
- Après les tests ajoutés par la QA : domain 89 tests, 0 échec ; couverture du paquet 100 % des lignes, 98,57 % des branches (seule branche non couverte : `professionalId ?? ""` de `usage-counters.ts:56`) ; suite complète rejouée verte (voir plus bas).
- Aucun test instable observé.

### Critères d'acceptation
- CA1 : ✅ `appointment-status.test.ts` (4 transitions permises, 8 refusées, `COMPLETED` à la milliseconde de fin, `NO_SHOW` jamais produit) ; lecture de `transitionStatus` (statut effectif utilisé comme départ).
- CA2 : ✅ `reminder-schedule.test.ts` + `reference-cases.test.ts` ; 24 h = 1 440 min, 60 min (S-005) ; défaut = deux rappels ; réglage = liste.
- CA3 : ✅ `cancellation.test.ts` + R-L03 ; message dû à l'instant de l'annulation, jamais sauté (architecture 5.2).
- CA4 : ✅ `reminder-reply.test.ts` + R-L04 ; quatre raisons d'ignorer.
- CA5 : ✅ `video-access.test.ts` (bornes à la milliseconde, réglages à zéro, réglages invalides) ; 15 min / 30 min (S-006).
- CA6 : ✅ `reminder-template.test.ts` ; `VIDEO_VISIBLE` faux par défaut force `rappel_sur_place`.
- CA7 : ✅ `usage-counters.test.ts` ; `MONTHLY_USAGE_CAP` = `null`, réponse « non » même pour un usage énorme.
- CA8 : ✅ couverture 100 % des lignes (seuil 90 %) ; 3 h avant, 30 min avant, 1 min, 1 an testés ; suite complète verte.

Cas recalculés à la main par la QA (rejoués en test, `reference-cases.test.ts`) :
- R-R01 : RDV le 10/01/2027 de 18 h à 19 h au Maroc (UTC+0) = 18 h–19 h UTC → veille 09/01 18 h UTC, une heure avant 10/01 17 h UTC ; visio de 17 h 45 à 19 h 30.
- R-R02 : RDV le 28/03/2027 à 10 h heure de Paris (UTC+2 ce jour-là) = 8 h UTC → rappel de la veille le 27/03 à 8 h UTC, soit **9 h** à Paris (UTC+1). Conforme à l'ADR 006 (« 24 h avant l'instant »).
- R-L01 : réservé exactement 24 h avant → veille `PLANNED` ; 1 ms plus tard → `SKIPPED`.

### Conditions de vérification
- Thème, police agrandie, petit écran, hors ligne, conditions d'usage réelles : sans objet (aucun écran).
- États d'erreur (transitions refusées) : ✅ ; valeurs extrêmes (1 min, 1 an, bornes à la milliseconde, usage d'un million) : ✅.

### Revue de code
Bloquant :
- (aucun)

Important (pas à corriger dans ce ticket ; à reporter) :
- **Fusion avec le ticket 003** (pour le tech-lead) : essai de fusion `git merge-tree` des deux branches → **conflit dans `packages/domain/src/index.ts`** (les deux ajoutent une ligne au même endroit ; garder les deux lignes). Pas de collision de noms à l'export, mais deux types identiques : `AvailabilityMode` (003) et `AppointmentMode` (004), `DisplayLocale` (003) et `MessageLocale` (004), tous deux `"VIDEO" | "IN_PERSON"` et `"fr" | "ar"`. À unifier par un petit ticket de rangement après les deux fusions (un type, l'autre en alias), pour qu'ils ne divergent pas.
- **Pour le ticket 021-c** : `getRemindersToSkip` ne saute que les rappels `PLANNED`. Si la tâche planifiée relance un rappel `FAILED` (champ `attempts` 0 à 3), ce rappel ne serait pas sauté par une annulation. La tâche devra relire le statut du rendez-vous avant **chaque** envoi (et ne rien envoyer pour un rendez-vous annulé). À écrire dans les critères de 021-c.

Mineur :
- `docs/architecture.md` 6.1 écrit « `DAY_BEFORE` à J-1 même heure », alors que l'ADR 006, S-005 et le code disent « 24 h avant l'instant » ; les deux diffèrent seulement pour un client dont le fuseau change d'heure (R-R02). Phrase à aligner par l'architecte.
- `usage-counters.ts:56` : la clé `professionalId ?? ""` confondrait un identifiant vide avec « sans professionnel » ; sans effet réel (identifiants UUID). `quantity` n'est pas contrôlée (négative, `NaN`) ; les événements viennent de notre propre code. Rien à faire maintenant.
- Pureté : aucun accès à l'horloge, au hasard, à `process` ni à la console ; aucun import hors du paquet. Conventions de nommage respectées (`…At`, `…Min`, `is…`/`has…`/`can…`, commentaires en français).
- Commits (`git log develop..feature/004-statuts-rappels-visio --format=%B`) : format `type(portée): résumé`, `Ticket : 004`, aucune mention d'IA ni de co-auteur.

### Avis sur les choix déclarés par le développeur
- « Passé » = « commencé » pour la réponse au rappel : cohérent avec la borne du message d'annulation (5.2) et sans risque (un « Je confirme » tardif est simplement ignoré). **À confirmer en recette PO.**
- Rappels sautés aussi quand le client annule : seul comportement sensé (un rappel pour un rendez-vous annulé serait une erreur) ; découle de 6.1. **À confirmer en recette PO**, recommandation : accepter.
- Nombre de rappels sous forme de liste : bon choix technique (défaut = deux ; ne préjuge pas de celui qu'on garderait). Rien à trancher.
- Plafond par type d'usage, dépassement strict (`>`) : acceptable comme forme provisoire, sans effet tant que le plafond vaut `null`. Forme et borne (strict ou « atteint ») à décider avec le plafond, après le pilote.
- `AppointmentMode` défini ici : voir « Important » (fusion avec 003).
- Annulation permise pendant la séance, sans message au client : conforme aux statuts de 5.2 ; la décision d'afficher le bouton revient au ticket 018.

### Points pour la recette PO
1. Réponse au rappel ignorée dès l'heure de début (point 2 du développeur).
2. Rappels restants sautés quand le client annule (point 3).
3. Client à l'étranger au changement d'heure : le rappel de la veille arrive une heure plus tôt ou plus tard en heure locale (R-R02, 9 h au lieu de 10 h) ; conforme à l'ADR 006, à connaître.
4. Annulation par le professionnel pendant la séance : permise, sans message au client (point 4).

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `packages/domain/src/reminders/reference-cases.test.ts` (6 tests) : R-R01 (Maroc), R-R02 (Paris au changement d'heure), R-L01 (exactement 24 h avant), R-L02 (rendez-vous déjà commencé), R-L03 (annulation 1 ms avant le début), R-L04 (réponse 1 ms avant le début et à l'heure de début).
- `docs/tests.md` : partie « Statuts, rappels, visio et compteurs (ticket 004) ».

### Contre-épreuves
- `reminder-schedule.ts` : `dueAt < now` → `<=` → « un rappel dû exactement maintenant reste planifié… » échoue ; annulée.
- `cancellation.ts` : condition `!hasStarted` retirée → « une fois le rendez-vous commencé : aucun message d'annulation » échoue ; annulée.
- `video-access.ts` : `now < closesAt` → `<=` → « à 2027-01-10T11:30:00Z, l'accès ouvert vaut false » et « réglables, zéro compris » échouent ; annulée.
- `reminder-template.ts` : interrupteur `isVideoVisible` ignoré → les deux tests « visio cachée (défaut) → rappel_sur_place » échouent ; annulée.
- `reminder-schedule.ts` : `DAY_BEFORE` à 23 h → R-R01, R-R02, R-L01 échouent ; annulée.
- `git diff` vide après chaque annulation.

### Non vérifié
- Rien sur appareil : sans objet (aucun écran, aucun envoi réel).
- Comportement réel de la tâche planifiée et du webhook WhatsApp : hors périmètre (021-c).

## Recette PO (14/12/2026)
**Verdict : accepté avec réserves**, **sur dossier** (lecture du ticket, de la revue + QA et des cas recalculés R-R01, R-R02, R-L01 à R-L04 ; aucun écran, aucun envoi réel, pas d'appareil).
- Comportement : juste. Transitions conformes à l'architecture (5.2) ; rappels à 24 h et 60 min, rappel dont l'heure est passée non envoyé ; message d'annulation seulement avant l'heure de début et jamais sauté ; réponses tardives ignorées avec une raison ; fenêtre de visio 15 min / 30 min ; modèle `rappel_sur_place` tant que la visio est cachée ; plafond sans effet. Les quatre points soumis au PO sont acceptés (partie « Décisions »).
- Textes : aucun texte visible dans ce ticket. Contrainte reportée aux textes des rappels (021-c) : jamais « demain » ni « dans une heure ».
- Utile à l'utilisateur dans ses conditions d'usage réelles : oui ; le professionnel n'a rien à faire pour que les rappels partent ou s'arrêtent, et le client n'en reçoit pas pour un rendez-vous annulé.
- Sources : S-005 et S-006 déjà au registre ; ajoutés le 2026-12-14 : S-018 (rappel de la veille = 24 h avant l'instant), S-021 à S-025.
- Suite (réserves, écrites dans les tickets qui les reprennent, dépôt principal, branche `docs/recette-003-004`) :
  - **018** : pas de bouton « Annuler » une fois l'heure de début atteinte ; le numéro du client reste visible.
  - **021-c** : relire le statut du rendez-vous avant **chaque** envoi, y compris un nouvel essai après un échec ; textes des rappels avec la date et l'heure, jamais « demain » ni « dans une heure ».
  - **021-d** : réponses ignorées notées avec leur raison, comptables pendant le pilote.
  - **022-b** : la fermeture de l'accès (fin + 30 min) empêche d'entrer ou de revenir, sans couper net une séance en cours.
  - Pour l'architecte (pas une réserve métier) : aligner `docs/architecture.md`, 6.1 (« `DAY_BEFORE` à J-1 même heure ») sur l'ADR 006 et S-005 (« 24 h avant l'instant »).

## PR
**PR locale** (pas de dépôt distant), revue par le tech-lead le 2026-12-14 : diff `develop...feature/004-statuts-rappels-visio`.

- **Forme** : un seul ticket ; 6 commits au format `type(portée): résumé` avec `Ticket : 004` ; aucune mention d'IA ni de co-auteur ; aucun secret ni chemin du poste ; fichiers dans le périmètre (`packages/domain/src/appointments/`, `reminders/`, `video/`, `usage/`, un bloc dans `packages/domain/src/index.ts`, `docs/tests.md`, ce ticket). Écart de nom de branche justifié et corrigé dans la fiche.
- **Mise à jour** : `git merge develop` (sans rebase), après la fusion du ticket 003. Deux conflits, résolus en gardant les deux côtés :
  - `packages/domain/src/index.ts` : bloc `export * from "./slots"` (003) puis bloc des exports du 004. Aucun nom exporté en double (listes comparées ; `tsc` vert).
  - `docs/tests.md` (non annoncé par la QA) : partie 003 en § 3, partie 004 numérotée § 4, modèle de section en § 5 ; ligne « Historique » réunie.
- **Vérifications** : CI non exécutée (pas de dépôt distant) ; la suite locale fait foi. Après la mise à jour, `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint 0 avertissement, types ; tests racine 30, domain 171 (003 et 004 réunis), db 2, web 10 ; couverture `domain` 100 % des lignes, 98,19 % des branches, seuil 90 % ; build).
- **4 conditions** : (1) revue + QA verte écrite dans le ticket : oui ; (2) CI : sans dépôt distant, suite locale verte ; (3) changement visible : sans objet (aucun écran) ; (4) accord du porteur : non applicable (PR locale). Recette PO : acceptée avec réserves, réserves reportées dans les tickets concernés (fusion `docs/recette-003-004`).
- **Points suivis** : doublons de types `AppointmentMode`/`AvailabilityMode` et `MessageLocale`/`DisplayLocale`, statut en texte libre côté 003 : ticket 038. Relance d'un rappel `FAILED` après annulation : critère reporté au ticket 021-c par la recette.
- **Décision** : **approuvée**, fusionnée dans `develop` le 2026-12-14 (`git merge --no-ff`).
