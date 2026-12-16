# Ticket 021-b — Liens personnels du rendez-vous (jetons) et purge quotidienne

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #40)
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 002, 004
- **Besoins** : périmètre points 4 et 5 (« un geste depuis le rappel ») ; architecture parties 5.2 (`AccessLink`), 9.3 ; ADR 005
- **Recette PO** : sans objet
- **Branche** : `feature/021-b-liens-personnels`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel » (règle de conception 2) : le client ouvre son rendez-vous ou sa visio depuis le rappel, sans se connecter.

## Objectif
Le serveur sait créer, pour un rendez-vous, un lien personnel (`MANAGE` vers `/rdv/{jeton}`, `JOIN_VIDEO` vers `/visio/{jeton}`), le vérifier et le faire expirer après le rendez-vous. Seul le hash du jeton est gardé.

## Critères d'acceptation
- [x] CA1 : jeton aléatoire de 128 bits au moins, encodé pour une adresse ; seul son hash est enregistré ; comparaison en temps constant.
- [x] CA2 : un jeton ne donne accès qu'à **son** rendez-vous et à **son** usage (`MANAGE` ou `JOIN_VIDEO`).
- [x] CA3 : expiration après la fin de la fenêtre d'accès du rendez-vous (ticket 004) ; jeton expiré ou inconnu → refus sans dire lequel des deux.
- [ ] CA4 : script de purge quotidienne dans `apps/jobs` (jetons expirés supprimés) ; programmé dans `render.yaml` une fois par jour. **Script fait ; programmation reportée au ticket 021-c** (décision de l'architecte du 2026-12-16 ci-dessous), activée sur la recette par le ticket « Passer la recette en payant ».
- [x] CA5 : le jeton n'apparaît jamais dans les journaux.
- [x] CA6 : tests (création, vérification, mauvais usage, expiration, purge) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : jeton expiré, inconnu, mal formé
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : jeton très long
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Écrans C4 (021-e) et C5 (022-c).

## Questions au porteur
Aucune.

## Décisions

- 2026-12-16, architecte (question du chef de projet sur le CA4) : **option b**. Pas de tâche planifiée dédiée à la purge : la tâche unique de `apps/jobs` (toutes les 5 minutes, ticket 021-c) lance `daily-purge` pendant l'heure de 03:00 GMT, avec la purge des compteurs de limitation de débit. Détail et raisons dans la fiche 021-c (« Décisions », 2026-12-16). Pour ce ticket : le CA4 est **accepté avec le script seul** (`runDailyPurge`, `pnpm --filter @rdv/jobs job:purge`, testé) ; la programmation est **reportée au 021-c**, qui remplace le bloc en commentaire `rendo-recette-purge` de `render.yaml` par le bloc unique `rendo-recette-jobs`. Le bloc en commentaire laissé par ce ticket peut rester tel quel jusque-là (il n'est pas actif) ; la phrase de `docs/deploiement.md` (« Passer la recette en payant », purge) est à aligner sur cette décision : une seule tâche planifiée, pas de 1 $/mois de plus. La revue + QA ne bloque pas le ticket sur ce point.

- 2026-12-15, architecte (après le ticket 032-b) : le hash du jeton est déjà en place dans `apps/web/src/server/access-token.ts` (SHA-256 en base64url) et lu par `findAccessLinkProfessional` (`@rdv/db`). Ici : déplacer `hashAccessToken` et la fabrication du jeton (`randomBytes(16).toString("base64url")`, 22 caractères) dans `packages/db` (fichier `access-links.ts`, exporté par `index.ts`), pour que la tâche planifiée `apps/jobs` utilise exactement le même hash ; `apps/web` l'importe de `@rdv/db` et `access-token.ts` est supprimé ; test : un jeton créé puis haché retrouve le thème par `findAccessLinkProfessional`. La comparaison en temps constant du CA1 est remplie par la recherche sur le hash dans un index unique : le noter, sans comparaison à part. Exception au cloisonnement : `docs/architecture.md`, partie 9.3.

## Réalisation (développeur, 16/12/2026)

Ce qui est fait, selon la décision de l'architecte du 2026-12-15 :
- **Jeton et hash** déplacés dans `@rdv/db` : `generateAccessToken()` (128 bits de `randomBytes`, base64url, 22 caractères) et `hashAccessToken(token)` (SHA-256 en base64url, ou `null` pour un texte qui ne peut pas être un jeton : vide, mal formé, plus de 128 caractères ; la base n'est alors pas interrogée). `apps/web/src/server/access-token.ts` et son test sont supprimés ; le web importe de `@rdv/db`.
- **Création** : `createAccessLinkForJob(db, appointmentId, purpose)` (réservée à la tâche planifiée, nommée comme telle, ticket 002, CA4) lit les heures du rendez-vous, tire un jeton, enregistre **seulement le hash** et l'expiration, et rend le jeton en clair une seule fois (pour le message). Rendez-vous inconnu : `RecordNotFoundError`. Chaque appel crée un nouveau jeton (aucun ne peut être relu).
- **Expiration** (CA3) : règle pure dans `@rdv/domain`, `getAccessLinkExpiresAt` = fin de la fenêtre d'accès du ticket 004 (fin du rendez-vous + 30 min), même règle pour `MANAGE` et `JOIN_VIDEO` ; `isAccessLinkValid` (refusé à partir de l'heure d'expiration, comprise), aussi utilisé par `findAccessLinkProfessional`.
- **Vérification** (CA2, CA3) : `findAccessLinkAppointment(db, tokenHash, purpose, now)` rend `{ appointmentId }` ou `null` (inconnu, expiré ou autre usage : même réponse). Exception au cloisonnement de la partie 9.3 de l'architecture (nom en `findAccessLink…`). Les écrans C4 et C5 (021-e, 022-c) liront le reste à partir de là.
- **Temps constant** (CA1) : pas de comparaison à part ; la recherche se fait sur le hash dans l'index unique `AccessLink.tokenHash` (noté dans le commentaire de `access-links.ts`).
- **Purge** (CA4) : `deleteExpiredAccessLinks(db, now)` dans `@rdv/db` ; tâche `daily-purge` dans `apps/jobs` (`runDailyPurge`), lancée par `pnpm --filter @rdv/jobs job:purge` (lanceur `apps/jobs/scripts/run-job.mjs`, même chargeur Vite que `db:seed`, aucune dépendance ajoutée). Journal : une seule ligne avec le nombre de liens effacés.
- **Journaux** (CA5) : aucun `console` dans `access-links.ts` ; la purge ne journalise qu'un nombre ; en cas d'échec, le lanceur n'écrit que le type et le message de l'erreur (aucun jeton n'y figure : la purge ne manipule que des dates).
- **Aucune migration** : le modèle `AccessLink` du ticket 002 suffit. Aucune variable d'environnement nouvelle (la tâche ne lit que `DATABASE_URL`).

**CA4 partiellement fait** : la programmation dans `render.yaml` est écrite **en commentaire** (bloc `rendo-recette-purge`, tous les jours à 03:00 GMT). Raison : la recette est encore en offre gratuite, qui n'a pas de tâche planifiée ; en créer une coûte au moins 1 $/mois et `docs/deploiement.md` réserve cette dépense au ticket « Passer la recette en payant », validé par le porteur. À activer à ce ticket (ou faire lancer la purge une fois par jour par la tâche des rappels du 021-c, sans tâche de plus). Noté dans `docs/deploiement.md`.

### Fichiers modifiés
- `packages/domain/src/appointments/access-link-expiry.ts` (+ test), `packages/domain/src/index.ts`
- `packages/db/src/access-links.ts` (+ `access-links.test.ts`, `access-links.int.test.ts`), `packages/db/src/index.ts`, `packages/db/src/index.test.ts` (liste des exports), `packages/db/src/public-lookups.ts`
- `apps/jobs/src/daily-purge.ts` (+ test), `apps/jobs/src/index.ts`, `apps/jobs/scripts/run-job.mjs`, `apps/jobs/package.json` (script `job:purge`)
- `apps/web/src/server/request-professional.ts`, `apps/web/src/server/request-professional.int.test.ts` ; supprimés : `apps/web/src/server/access-token.ts` et son test
- `render.yaml` (bloc en commentaire), `docs/deploiement.md`, `docs/tickets/021-rappels-whatsapp.md` (statut)

### Comment tester
- `pnpm --filter @rdv/db test access-links` (création, seul le hash enregistré, mauvais usage, autre rendez-vous, expiration à la milliseconde près, jeton inconnu, purge) ; `pnpm --filter @rdv/domain test access-link-expiry.test.ts` ; `pnpm --filter @rdv/jobs test`.
- Lancer la purge à la main : `pnpm --filter @rdv/jobs job:purge` (lit `.env.local`) → « Purge quotidienne : N lien(s) personnel(s) expiré(s) effacé(s). ». Essayé le 16/12/2026 sur une base jetable migrée : 0 effacé, code de sortie 0 ; tâche inconnue : message clair, code 1.
- Suite : `pnpm check` vert (1 085 tests : web 338, domain 419, db 159, i18n 104, racine 55, integrations 8, jobs 2) ; aucun test de bout en bout lié au ticket (rien de visible), suite e2e laissée à la CI (décision 43).

### Points d'attention pour la revue
- Durée de vie d'un lien `MANAGE` : la même que la visio (fin + 30 min). Après, le client ne peut plus ouvrir C4 depuis l'ancien rappel ; c'est la lecture du CA3.
- Plusieurs liens par rendez-vous et par usage (un par rappel) : pas de contrainte d'unicité ; tous restent valides jusqu'à l'expiration commune.
- Un lien d'un rendez-vous **annulé** reste techniquement valide jusqu'à son expiration : c'est à l'écran (021-e, 022-c) de montrer l'état « annulé » (`checkVideoAccess` refuse déjà la visio d'un rendez-vous annulé).
- Pas d'index sur `AccessLink.expiresAt` (purge une fois par jour sur une petite table) : à ajouter si la table grossit.
- La purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`) reste au ticket 021-c, comme prévu ; elle pourrait rejoindre `daily-purge`.

## Revue + QA (16/12/2026)

**Verdict : vert.** Liens sûrs (128 bits, hash seul, réponse unique `null`), expiration cohérente avec le ticket 004, purge testée ; CA4 accepté avec le script seul (décision de l'architecte du 2026-12-16).

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check` (décision 43 : e2e laissés à la CI, aucun écran touché ; aucune page `/rdv` ni `/visio` n'existe encore).
- Résultat : vert, 1 085 tests, 0 échec (racine 55, i18n 104, domain 419, integrations 8, db 159, jobs 2, web 338) ; format, lint, types et build verts.

### Critères d'acceptation
- CA1 : ✅ `randomBytes(16)` en base64url (22 caractères) ; seul le SHA-256 est enregistré (test d'intégration : la ligne ne contient pas le jeton) ; « temps constant » rempli par la recherche sur le hash dans l'index unique `AccessLink.tokenHash` (décision de l'architecte du 2026-12-15). Le rejet précoce d'une forme invalide ne révèle que la forme, qui est publique.
- CA2 : ✅ un lien ne rend que l'identifiant de son rendez-vous, et seulement pour son usage (tests unitaire et d'intégration).
- CA3 : ✅ expiration = `closesAt` de `getVideoAccessWindow` (ticket 004, fin + 30 min) ; refus à l'instant exact, comme `checkVideoAccess` ; `findAccessLinkProfessional` passe par la même règle `isAccessLinkValid` ; inconnu, expiré, autre usage → `null`.
- CA4 : ✅ pour le script (`runDailyPurge`, `deleteExpiredAccessLinks` en `lte`, `pnpm --filter @rdv/jobs job:purge` essayé sur une base jetable : 2 expirés effacés, le valide gardé, code 0). ⏸ Programmation : constatée **en commentaire** dans `render.yaml` (bloc `rendo-recette-purge`, inactif) ; reportée au 021-c par l'architecte, non bloquant.
- CA5 : ✅ aucun `console` dans `access-links.ts` ; la purge journalise un nombre ; échec du lanceur : type + message seulement (essayé : base absente, tâche inconnue).
- CA6 : ✅ création, vérification, mauvais usage, expiration à la milliseconde, purge ; suite verte.

### Conditions de vérification
- Thème, police agrandie, petit écran, hors ligne, usage réel : sans objet (rien de visible).
- États : jeton inconnu, expiré, mal formé, vide, très long (10 000 caractères) : ✅ (tests).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun pour ce ticket.) **À reprendre au 021-c** : `apps/jobs/scripts/run-job.mjs` importe `vite`, qui n'est déclaré qu'en dépendance de développement à la racine (même schéma que `packages/db/scripts/seed.mjs`). Si la tâche Render installe sans les dépendances de développement (`NODE_ENV=production`), le lanceur ne démarre pas. Vérifier à l'activation du bloc `rendo-recette-jobs`.

Mineur :
- `access-links.ts` : `expiresAt` est figé à la création du lien. Si un jour un rendez-vous peut être déplacé, les anciens liens garderont l'ancienne expiration (ou il faudra les recréer). Sans objet aujourd'hui (pas de déplacement dans la première version).
- En cas d'échec Prisma, le message journalisé par le lanceur contient le chemin du fichier source et un extrait de code (aucun jeton ni donnée de client) ; acceptable dans les journaux de Render.
- Rendez-vous annulé : ses liens restent valides jusqu'à l'expiration ; c'est aux écrans C4 et C5 (021-e, 022-c) de montrer l'état « annulé » (noté par le développeur).
- Dépendances entre modules respectées : `domain` sans Node (règle d'expiration pure), `db` → `domain`, `jobs` → `db`, `web` → `db` ; plus aucune référence à `access-token.ts`.

### Petites corrections faites par la QA (commit séparé)
- `docs/deploiement.md` : la phrase sur la purge est alignée sur la décision de l'architecte du 2026-12-16 (une seule tâche planifiée, pas de 1 $/mois de plus), comme le demandait cette décision.

### Tests ajoutés par la QA
- Aucun : la couverture du développeur suffit (voir `docs/tests.md`, 7.17).

### Contre-épreuves
- `isAccessLinkValid` en `<=` → 3 tests rouges (domaine : « refusé à partir de l'heure d'expiration » ; db : « expiré ou inconnu : même réponse », « findAccessLinkAppointment sans base ») ; annulée.
- `deleteExpiredAccessLinks` en `lt` → « efface les liens expirés seulement » rouge ; annulée.
- contrôle `link.purpose !== purpose` retiré de `findAccessLinkAppointment` → 2 tests rouges (CA2) ; annulée. `git diff` vide après chaque essai.

### Non vérifié
- Programmation réelle sur Render (reportée au 021-c ; recette en offre gratuite).
- Lancement du lanceur avec la base partagée `rdv` (volontairement : essai fait sur une base jetable, supprimée ensuite).
- Suite de bout en bout : laissée à la CI (décision 43), aucun écran touché.

## Recette PO (JJ/MM/AAAA)

## PR
