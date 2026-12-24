# Ticket 058 — Ne plus garder le fuseau horaire du client

- **Statut** : en revue (PR 1 ; la PR 2 attend la mise en ligne de la PR 1 en recette)
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : aucun
- **Dépendances** : 027-x
- **Besoins** : décision 25 (heures du Maroc seulement) ; architecture parties 5.2, 9 ; ADR 006 ; loi 09-08 (ne garder que l'utile)
- **Recette PO** : requise (page « Confidentialité »)
- **Branche** : `feature/058-ne-plus-garder-fuseau-client` (deux PR, voir « Base de recette »)

## Besoin (porteur)
« On va d'abord faire que pour le Maroc ! […] s'il y en a un [client à l'étranger], qu'il s'adapte à l'horaire pour l'instant ! » (décision 25). La fiche du Play Store dit que Rendo garde « seulement ce qu'il faut ».

## Objectif
Le site ne demande plus et ne garde plus le fuseau horaire du client, enregistré à chaque réservation et lu par aucun écran, message ni calcul.

## Critères d'acceptation
**PR 1 — ne plus enregistrer**
- [x] CA1 : le champ caché `clientTimeZone` disparaît de C2 ; une réservation envoyée avec ce champ (page restée ouverte) est acceptée et la valeur ignorée.
- [x] CA2 : plus aucun code du site, de la tâche planifiée ni du jeu de démonstration ne lit ou n'écrit ce champ.
- [x] CA3 : dans `schema.prisma`, `clientTimeZone` reste, avec **`@ignore`** : absent du client Prisma, colonne inchangée. Le contrôle « schéma = migrations » de la CI (`prisma migrate diff`) reste vert ; pas de migration dans cette PR.
- [x] CA4 : page « Confidentialité », `fr` et `ar` : ligne du fuseau (`privacy.section.data.client.4`) retirée, la suivante renumérotée sans trou, `LIST_ITEMS.clientData` ajusté, dates de mise à jour changées.

**PR 2 — effacer la colonne**
- [ ] CA5 : champ retiré de `schema.prisma` ; **nouvelle** migration `ALTER TABLE "Appointment" DROP COLUMN "clientTimeZone"`. Les anciennes migrations ne sont pas modifiées.
- [ ] CA6 : migration essayée sur une base qui contient des rendez-vous : aucun n'est perdu, les autres colonnes sont inchangées.

**Les deux**
- [ ] CA7 : `docs/play-store/securite-des-donnees.md` : fuseau retiré de *Other info* et de la partie 3, écart E4 marqué réglé. `docs/architecture.md` (5.2) et ADR 006 annotés, à la date de la fusion.
- [ ] CA8 : `pnpm check` et `pnpm test:e2e` verts, à chaque PR.

## Base de recette
Sur Render, en offre gratuite, la migration passe **pendant la construction**, alors que l'ancienne version du site est encore en ligne. Si la colonne disparaissait d'un coup, cette ancienne version, qui la lit et l'écrit, ne pourrait plus réserver ni ouvrir un rendez-vous jusqu'à la fin du déploiement ; en cas d'échec de construction, la panne durerait.
1. Fusionner la PR 1 ; attendre qu'elle soit **en ligne** en recette et faire une réservation d'essai.
2. Fusionner la PR 2 seulement ensuite : la version en ligne ne touche plus la colonne.

L'effacement des valeurs déjà gardées est définitif et voulu. Aucune dépense. À fusionner avant la production (028) si possible : elle n'aura alors jamais gardé cette donnée.

## Fichiers concernés
- PR 1 : `apps/web/src/booking/booking-form.tsx`, `booking-flow.ts` et son test, `booking-services.int.test.ts` ; `apps/web/src/app/(app)/[slug]/reserver/actions.ts` ; `packages/db/prisma/schema.prisma`, `packages/db/src/professional-scope.ts`, `demo-data.ts`, `testing.ts` et les `*.int.test.ts` qui posent ce champ ; `apps/jobs/src/send-due-reminders.int.test.ts` ; `packages/i18n/src/messages/{fr,ar}/privacy.json`, `apps/web/src/privacy/privacy-page.tsx` ; `e2e/tests/reserver-sans-compte.spec.ts`
- PR 2 : `schema.prisma`, `packages/db/prisma/migrations/` ; requêtes SQL des tests : `e2e/tests/helpers/database.ts`, `captures-048.spec.ts`, `supprimer-un-client.spec.ts`

## Tests attendus
- Réservation avec et sans le champ envoyé ; aucune valeur en base.
- `reserver-sans-compte.spec.ts` : les assertions sur `clientTimeZone` sont retirées ; celle du navigateur réglé sur Paris vérifie à la place que l'heure affichée reste celle du Maroc.
- `send-due-reminders.int.test.ts` : le cas « Europe/Paris » n'a plus d'objet ; garder un test que l'heure du message est celle du Maroc.
- Attente de prise en main de la page du BUG-010 (`data-hydrated`) : à garder.

## Sécurité
Une donnée personnelle de moins. Rien à journaliser.

## Changement visible
Une ligne de la page « Confidentialité » disparaît : une capture à valider par le porteur. L'écran C2 ne change pas.

## Travail en parallèle
Après 027-x (mêmes fichiers : `privacy.json`, `privacy-page.tsx`). Pas en même temps qu'un ticket qui touche C2 ou `schema.prisma`.

## Conditions de vérification
- [x] Français et arabe (droite à gauche)
- [x] Hors ligne / réseau lent : formulaire envoyé avant la prise en main de la page
- Autres : sans objet

## Textes exacts
Aucun nouveau : une ligne retirée.

## Hors périmètre
- Les fonctions de calcul des fuseaux de `packages/domain/src/slots/` et leurs tests **restent** (décision 25 : gardées pour plus tard).
- Le fuseau du professionnel (`Africa/Casablanca`), qui sert au calcul des créneaux.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte (question E4 du 026-a) : **retirer**. Aucun usage aujourd'hui ; si la diaspora est un jour servie, le fuseau pourra être redemandé à ce moment-là, et les anciens rendez-vous n'en auraient pas besoin. Remplace, pour la première version, le point « Fuseau du client » de l'ADR 006.
- 2026-12-24, architecte : deux PR et `@ignore`, pour les raisons de « Base de recette ». Comportement de `@ignore` avec `migrate diff` à confirmer par la CI de la PR 1.

## Réalisation (développeur, 24/12/2026) — PR 1 seulement

C2 n'envoie plus le fuseau, l'action serveur ne le lit plus, la couche d'accès et le jeu de démonstration ne l'écrivent plus. Dans `schema.prisma`, `clientTimeZone` porte `@ignore` : absent du client Prisma, colonne inchangée, aucune migration. La ligne du fuseau a disparu de « Confidentialité » (fr et ar), l'ancienne ligne 5 devient la 4.

### Fichiers modifiés
- Site : `booking-form.tsx`, `booking-flow.ts`, `reserver/actions.ts`, `privacy-page.tsx`, `privacy.json` (fr et ar)
- Base : `schema.prisma`, `professional-scope.ts`, `demo-data.ts` (fuseau retiré des clients fictifs), `testing.ts`
- Tests : unitaires et intégration de `apps/web`, `packages/db` et `apps/jobs` qui posaient le champ ; e2e `reserver-sans-compte`, `confidentialite`, `compte-client-google`, `proposition-compte-client` ; nouveau `captures-058`
- Documents : `securite-des-donnees.md` (E4 réglé), `architecture.md` (5.2, 6.2, 9.1), ADR 006, `tests.md` (7.73)

### Comment tester
Commandes de `docs/tests.md`, partie 7.73. Résultats du 24/12/2026 sur le poste :
- mise en forme, lint, types : verts ; unitaires et intégration : **3 073/3 073** (racine 114, i18n 237, domain 580, integrations 244, db 351, web 1 448, jobs 99) ;
- « schéma = migrations » sur une base neuve : « No difference detected », code 0. Contre-épreuve, champ retiré du schéma : colonne signalée, échec. Le comportement de `@ignore` attendu par l'architecte est donc confirmé sur le poste ; la CI reste à voir ;
- e2e liés : **453 verts, 39 sautés, 0 rouge** ;
- captures avant/après, fr et ar, téléphone et ordinateur : faites et relues.

### Points d'attention pour la revue
- **Date de « Confidentialité »** : « 26 décembre 2026 » dans les deux clés et les deux langues, parce que le 027-x, fusionné avant, prévoit le 25. **À ajuster au jour de la fusion**, avec trois tests e2e (`confidentialite`, `compte-client-google`, `proposition-compte-client`) et les annotations datées du 2026-12-26 (architecture, ADR 006, `securite-des-donnees.md`).
- Les tests lisent encore la colonne en SQL pour prouver qu'elle reste vide (`booking.int.test.ts`, `reserver-sans-compte.spec.ts`) : à retirer dans la PR 2, avec les requêtes SQL des aides e2e, laissées telles quelles comme prévu.
- Les valeurs déjà enregistrées restent en base jusqu'à la PR 2.
- CA7 est fait pour la PR 1 ; CA7 et CA8 restent décochés : ils portent sur les deux PR, et la suite complète passe en CI.
- La branche n'a pas la PR #128 (028-a), déjà dans `develop` : `git merge develop` à faire avant la PR.
- Non vérifié sur l'appareil de test.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
