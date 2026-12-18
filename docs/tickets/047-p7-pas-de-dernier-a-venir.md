# Ticket 047 — P7 : pas de « Dernier » avec une date à venir

- **Statut** : en revue
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 019 (fusionné)
- **Besoins** : PRO-6
- **Recette PO** : requise
- **Branche** : `fix/047-p7-pas-de-dernier-a-venir`

## Besoin (porteur)
Réserve de la recette PO du ticket 019 (18/12/2026) : un client dont le seul rendez-vous est un annulé à venir affiche « Dernier : {date future} », ce qui se lit comme une erreur. Règle S-057 précisée : « à défaut, le dernier annulé **déjà commencé** ; s'il n'y en a aucun, pas de ligne de date ».

## Objectif
« Dernier » n'affiche jamais une date à venir.

## Critères d'acceptation
- CA1 : un client sans rendez-vous non annulé dont tous les annulés commencent après maintenant affiche seulement l'étiquette `proClients.cancelledOnly` (« 1 annulé »), sans ligne « Dernier » ni « aujourd'hui à {heure} ».
- CA2 : s'il a aussi des annulés déjà commencés, « Dernier : {jour} » montre le plus récent de ceux-là.
- CA3 : l'ordre de la liste ne change pas (ce client reste classé avec les « autres », d'après le début de son dernier annulé) ; aucun nouveau texte.
- CA4 : test du domaine (`clientLineMomentOf`) pour les trois cas : annulé à venir seul, annulé à venir + annulé passé, annulé aujourd'hui avant l'heure.
- Reporter la précision de S-057 dans `docs/sources.md`.

## Réalisation
Fait le 2026-12-18 (développeur).

- **Règle** : `clientLineMomentOf` (`packages/domain/src/clients/client-list.ts`) prend, à défaut d'un non annulé déjà commencé, le dernier annulé **déjà commencé** (nouveau champ `lastPastCancelledStartsAt` de `ClientActivity`) ; s'il n'y en a aucun, pas de ligne de date (CA1, CA2). « Déjà commencé » = début ≤ maintenant, comme pour `lastStartedAt`.
- **Ordre inchangé** (CA3) : `sortClientActivities` ne passe plus par `clientLineMomentOf` ; il classe toujours les « autres » d'après `lastStartedAt`, à défaut `lastCancelledStartsAt` (dernier annulé, même à venir). Aucun texte nouveau.
- **Requête** : `listClientActivities` (`packages/db/src/professional-scope.ts`) calcule aussi `lastPastCancelledStartsAt` (`max(startsAt)` des annulés avec début ≤ maintenant), dans la même requête groupée.
- **S-057** précisée dans `docs/sources.md` (ligne et historique).
- P8 non touchée (BUG-018 en parallèle).

Fichiers : `packages/domain/src/clients/client-list.ts` (+ `.test.ts`), `packages/db/src/professional-scope.ts`, `packages/db/src/client-list.int.test.ts`, `apps/web/src/server/clients/load-clients.test.ts` (champ ajouté au jeu), `e2e/tests/vos-clients.spec.ts` (test « ticket 047 »), `e2e/tests/captures-047.spec.ts` (nouveau), `docs/sources.md`.

Tests :
- Domaine (CA4) : annulé à venir seul → rien ; annulé à venir + annulé passé → « Dernier » = le passé ; annulé aujourd'hui plus tard que maintenant → rien ; ordre : un client « que des annulés à venir » reste classé d'après son annulé.
- Intégration : dernier annulé et dernier annulé déjà commencé (borne « commence maintenant » = commencé ; plus tard aujourd'hui = à venir).
- E2E (`vos-clients.spec.ts`, 4 navigateurs) : lignes lues « Karim Tahiri, 1 annulé », « Leila Berrada, 2 annulés, Dernier : {jour -5} », « Omar Benali, 1 annulé » (annulé dans 30 min), ordre inchangé, axe, mise en page.
- `pnpm check` vert ; e2e `vos-clients` + `supprimer-un-client` : 132 passés (`E2E_PORT=3461`).

Comment tester : sur P7, un client dont le seul rendez-vous est annulé et à venir n'affiche que l'étiquette grise « 1 annulé ».

Captures (non versionnées) : `docs/captures/047/`, 8 images `avant-…` et `apres-…` (P7 Argile, fr et ar, téléphone et ordinateur). Depuis `e2e/`, le site construit : `CAPTURES_DIR=../docs/captures/047 CAPTURES_PREFIX=avant|apres pnpm exec playwright test captures-047 --project=chromium-phone --project=chromium-desktop`.

Points d'attention pour la revue :
- Deux champs proches : `lastCancelledStartsAt` (ordre) et `lastPastCancelledStartsAt` (affichage) ; volontaire pour garder l'ordre (CA3).
- Sur les captures téléphone en page entière, la barre du bas (fixe) recouvre une ligne au milieu : effet de la capture pleine page, pas de l'écran.
- Non vérifié sur appareil ; thèmes B et C, police 200 % et 320 px non refaits (aucun changement de mise en page : une ligne de date en moins).

## Revue + QA

## Recette PO

## PR
