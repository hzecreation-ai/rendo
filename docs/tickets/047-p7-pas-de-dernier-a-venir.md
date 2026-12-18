# Ticket 047 — P7 : pas de « Dernier » avec une date à venir

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #76)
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

## Revue + QA (18/12/2026)

**Verdict : vert**. « Dernier » ne montre plus de date à venir, l'ordre de la liste est inchangé ; aucun défaut trouvé.

### Suite complète
- Commande : `pnpm check` (worktree `qa/047`) ; e2e liés : `E2E_PORT=3481 pnpm test:e2e vos-clients`.
- Résultat : format, lint, types et build verts ; tests unitaires et d'intégration 1 859 passés, 0 échec (racine 71, i18n 161, domain 529, integrations 130, db 262, web 666, jobs 40) ; e2e `vos-clients` 72 passés sur les 4 navigateurs, 0 échec, 0 instable.

### Critères d'acceptation
- CA1 : ✅ test du domaine (annulé à venir seul → rien) ; e2e « ticket 047 » (Karim, Omar : sr-only « 1 annulé » seul, aucun « Dernier » ni « aujourd ») ; captures avant/après fr et ar, téléphone et ordinateur.
- CA2 : ✅ domaine (annulé à venir + annulé passé → le passé) ; intégration (le plus récent des commencés, pas le plus ancien) ; e2e Leila « Dernier : {jour -5} ».
- CA3 : ✅ `sortClientActivities` classe toujours d'après `lastStartedAt ?? lastCancelledStartsAt` ; test du domaine dédié et ordre lu en e2e ; aucune clé de texte ajoutée (lu dans le diff).
- CA4 : ✅ trois cas dans `client-list.test.ts`.
- S-057 : ✅ précisée dans `docs/sources.md` (ligne et historique).

### Conditions de vérification
- Thème A, fr et ar, téléphone et ordinateur : ✅ (captures du développeur relues). Thèmes B et C, police 200 %, 320 px : non refaits (une ligne en moins, aucune classe ni texte touchés ; les tests de disposition existants de `vos-clients` passent). États vide/erreur : sans objet.

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- Cloisonnement : la nouvelle colonne est dans la même requête groupée, jointure et `WHERE` toujours filtrés par `professionalId` ; rien à redire.
- Bornes : « commencé » = `startsAt <= now`, cohérent avec `lastStartedAt` ; borne testée en intégration (début = maintenant → commencé).
- La page calcule son propre `new Date()` pour « aujourd'hui » (déjà le cas avant 047) ; écart de quelques millisecondes avec celui de la requête, sans effet visible.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- (aucun : couverture suffisante) ; cas T047-01 ajouté à `docs/tests.md` (7.32).

### Contre-épreuves
1. `clientLineMomentOf` remis sur `lastCancelledStartsAt` → les 3 tests du domaine du ticket échouent ; annulé.
2. Requête : `<= now` → `< now` pour `lastPastCancelledStartsAt` → le test d'intégration échoue (reçoit le 10/03 au lieu du 15/03 12:00) ; annulé.
3. Tri remis sur la date affichée (`clientLineMomentOf`) → le test d'ordre du ticket échoue ; annulé.
`git diff` vide après chaque annulation.

### Non vérifié
- Non vérifié sur appareil (téléphone Android, appli).
- Thèmes B et C, police 200 % et 320 px non refaits à la main (voir plus haut).

## Recette PO
18/12/2026, **sur dossier** (fiche, revue + QA, ligne S-057 de `docs/sources.md`, captures avant/après fr et ar, téléphone et ordinateur).

**Verdict : accepté.**
- La règle S-057 précisée est respectée : « Dernier » ne montre plus de date à venir. Avant : Karim « Dernier : lundi 21 décembre » ; après : seulement « 1 annulé ». Leila montre maintenant son annulé passé (« Dernier : dimanche 13 décembre ») au lieu du 20 décembre à venir (CA1, CA2). L'arabe suit la même règle (« آخر موعد » absent pour كريم et عمر).
- Ordre de la liste inchangé, aucun texte nouveau (CA3) : rien à relire côté textes.
- Lecture métier : une ligne sans date pour un client qui n'a que des annulés à venir est juste et prudente ; le professionnel voit l'essentiel (« 1 annulé ») sans fausse information.
- Non vérifié sur appareil (comme noté par la QA) ; sans réserve bloquante, une ligne de date en moins ne change pas la mise en page.

## PR
