# Ticket 058 — Ne plus garder le fuseau horaire du client

- **Statut** : en cours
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
- [ ] CA1 : le champ caché `clientTimeZone` disparaît de C2 ; une réservation envoyée avec ce champ (page restée ouverte) est acceptée et la valeur ignorée.
- [ ] CA2 : plus aucun code du site, de la tâche planifiée ni du jeu de démonstration ne lit ou n'écrit ce champ.
- [ ] CA3 : dans `schema.prisma`, `clientTimeZone` reste, avec **`@ignore`** : absent du client Prisma, colonne inchangée. Le contrôle « schéma = migrations » de la CI (`prisma migrate diff`) reste vert ; pas de migration dans cette PR.
- [ ] CA4 : page « Confidentialité », `fr` et `ar` : ligne du fuseau (`privacy.section.data.client.4`) retirée, la suivante renumérotée sans trou, `LIST_ITEMS.clientData` ajusté, dates de mise à jour changées.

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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
