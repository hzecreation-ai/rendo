# BUG-018 — Fiche d'un client (P8) : la plage horaire des rendez-vous déborde à 320 px avec la police à 200 %

- **Statut** : corrigé — fusionné dans develop (18/12/2026, PR #78)
- **Gravité** : mineure
- **Trouvé le** : 18/12/2026, par le développeur du ticket 035
- **Tickets liés** : 019 (écran P8), 035
- **Branche** : `fix/BUG-018-p8-plage-horaire-deborde-320px`

## Étapes pour reproduire
1. Ouvrir la fiche d'un client qui a des rendez-vous (P8), en français.
2. Largeur 320 px, police du navigateur à 200 %.
3. Regarder les lignes de rendez-vous (« À venir » et l'historique).

## Résultat attendu
La plage horaire passe à la ligne sans dépasser la carte, sans mot coupé (critère « aucun texte coupé » de la maquette P8).

## Résultat obtenu
La plage horaire des lignes de rendez-vous déborde de la carte. Le test 320 px du ticket 035 écarte ces lignes pour cette raison.

## Correction
Réalisée le 18/12/2026.

**Cause** : sur P8, la plage horaire (`<bdi>` de chaque ligne) était toujours `whitespace-nowrap`. À 320 px et police
à 200 %, « 16 h 00 – 17 h 00 » (environ 270 px) ne tient pas dans la zone de texte de la ligne (190 px) : elle
sortait de la carte en français. En arabe, « 16:00 – 17:00 » empiétait déjà d'environ 2 px sur la marge intérieure
de la carte, sans en sortir.

**Correction** (`apps/web/src/app/(app)/pro/(espace)/clients/[id]/page.tsx`) : sous 21 em (largeur du cadre), la
plage devient un bloc en ligne qui peut passer à la ligne (`@max-[21em]/frame:inline-block` et
`@max-[21em]/frame:whitespace-normal`). Elle reste entière quand elle tient, sur sa propre ligne au besoin ; sinon
elle passe à la ligne autour du tiret (« 16 h 00 – » / « 17 h 00 »). Chaque heure reste entière : les espaces de
« 16 h 00 » sont insécables, et l'arabe n'a pas d'espace dans « 16:00 ». Au-dessus de 21 em, rien ne change.

**Agenda P5** : il n'utilise pas le même composant (`agenda-day-list.tsx`) et passait déjà à la ligne sous 21 em
(`@max-[21em]/frame:whitespace-normal`). Non modifié ; ses tests 320 px / 200 % (jour et semaine) repassés : verts.

**Tests** (`e2e/tests/supprimer-un-client.spec.ts`) :
- nouveau bloc « fiche d'un client : lignes de rendez-vous à 320 px et police à 200 % (BUG-018) », fr et ar :
  chaque morceau de texte des lignes (jour, plage, étiquettes, mode) reste dans la zone de texte de sa ligne (hors
  marge intérieure), aucun mot coupé dans « À venir » ni dans l'historique, `layoutProblems` vide. Il échouait avant
  la correction en français (« 16 h 00 – 17 h 00 » hors de la carte, chromium et webkit) ;
- test 320 px du 035 (« … encadré ouvert : rien de coupé ») réactivé sur les lignes : la feuille de style qui
  cachait « À venir » et « Historique » est retirée.

**Captures** avant/après (hors Git) : `docs/captures/BUG-018/avant/` et `docs/captures/BUG-018/apres/`, fiche
entière à 320 px et 200 %, fr et ar (téléphone chromium et webkit ; « après » aussi en format ordinateur réduit à
320 px). Pour les refaire : `CAPTURES_DIR=<dossier> E2E_PORT=3471 pnpm exec playwright test supprimer-un-client
-g BUG-018` depuis `e2e/`, le site construit (`pnpm --filter @rdv/web build:e2e`).

**Comment tester** : `pnpm --filter @rdv/web build:e2e`, puis depuis `e2e/` :
`E2E_PORT=3471 pnpm exec playwright test supprimer-un-client`. À la main : fiche d'un client avec des rendez-vous,
largeur 320 px, police du navigateur à 200 %, en français puis en arabe.

**Résultats** : `pnpm check` vert (1 854 tests : web 666, domain 525, db 261, i18n 161, integrations 130, autre paquet
71, jobs 40) ; e2e `supprimer-un-client` 68/68 sur les quatre projets (chromium et webkit, téléphone et ordinateur) ;
agenda 320 px : 4/4.

**Points d'attention pour la revue** :
- en arabe, la plage passe désormais à la ligne (« 16:00 – » / « 17:00 ») à 320 px et 200 %, alors qu'elle
  tenait de justesse en empiétant sur la marge : choix voulu, à valider sur les captures ;
- non vérifié sur l'appareil de test (téléphone du porteur) ; suite e2e complète laissée à la CI (décision 43).

## Revue + QA (18/12/2026)

**Verdict : vert**. La plage horaire des lignes de P8 passe à la ligne autour du tiret sous 21 em, sans sortir de
la carte ni couper une heure ; rien ne change au-dessus de 21 em ; l'agenda P5 n'est pas touché.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert, 1 854 tests (web 666, domain 525, db 261, i18n 161,
  integrations 130, autre paquet 71, jobs 40), 0 échec ; format, lint, types et build verts.
- e2e liés (`E2E_PORT=3501`, site construit par `build:e2e`) : `supprimer-un-client`, `vos-clients`, `agenda-jour`,
  `agenda-semaine` sur tous les projets : 307 réussis, 41 sautés (sauts prévus par projet), 0 échec. Le reste de la
  suite e2e est laissé à la CI (décision 43).
- Bloc BUG-018 rejoué 3 fois sur les quatre projets : 24/24.

### Critères (résultat attendu de la fiche)
- Plage à la ligne sans dépasser la carte, fr : ✅ test BUG-018 (chromium et webkit, téléphone et ordinateur) et
  capture « après » (« 16 h 00 – » / « 17 h 00 »).
- Arabe : ✅ plus d'empiètement sur la marge intérieure ; capture « après » : « 16:00 – » / « 17:00 », lu de gauche
  à droite dans l'ordre début puis fin.
- Aucun mot coupé : ✅ `brokenWords` sur « À venir » et l'historique ; heures entières (espaces insécables en
  français, vérifié dans `formatTimeOfDay` ; pas d'espace dans « 16:00 »).
- Test 320 px du 035 vérifiant de nouveau les lignes : ✅ feuille de style d'exclusion retirée, test vert.
- Au-dessus de 21 em : ✅ par lecture (classes seulement sous `@max-[21em]/frame`, `whitespace-nowrap` gardé) ; tests
  ordinateur de `vos-clients` et `supprimer-un-client` verts.
- Agenda P5 : ✅ composant distinct non modifié ; tests 320 px / 200 % de `agenda-jour` et `agenda-semaine` verts.

### Conditions de vérification
- Petit écran 320 px et police à 200 % : ✅ ; fr et ar (RTL) : ✅ ; thème : Argile dans le nouveau test, Nuit et
  safran dans celui du 035 : ✅ ; hors ligne, états vide/erreur/chargement : sans objet (CSS seulement).

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `e2e/tests/supprimer-un-client.spec.ts` : la ligne de commentaire « Chaque morceau de texte visible… » dépasse
  110 colonnes (Prettier ne replie pas les commentaires ; d'autres lignes du fichier font de même). Sans effet.
- Le sélecteur `[aria-hidden=true] bdi` est redondant avec `[aria-hidden=true]` (les rectangles de ligne du parent
  couvrent déjà la plage) ; sans effet sur ce que le test prouve.
- Arabe, plage repliée : la seconde heure s'aligne à droite sous la première (rendu correct et lisible) ; à regarder
  par le porteur sur les captures, comme le signale le développeur.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- (aucun) ; ligne T035-12 ajoutée dans `docs/tests.md`, partie 7.33.

### Contre-épreuves
- Classes `@max-[21em]/frame:inline-block @max-[21em]/frame:whitespace-normal` retirées de la `<bdi>` de
  `clients/[id]/page.tsx`, site reconstruit → 6 échecs sur téléphone chromium et webkit : BUG-018 fr et ar
  (`escaping` non vide) et test 320 px du 035 en fr (`layoutProblems`) ; annulé, `git diff` vide, site reconstruit,
  tests de nouveau verts.

### Non vérifié
- Non vérifié sur l'appareil de test (téléphone du porteur, police système agrandie).
- Arabe non relu par un locuteur natif (aucun texte changé).
- Suite e2e complète : laissée à la CI.
