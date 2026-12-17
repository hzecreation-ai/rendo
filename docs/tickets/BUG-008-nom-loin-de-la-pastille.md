# BUG-008 — Sur téléphone, un nom écrit dans l'autre sens que la page s'aligne loin de la pastille (en-tête de C1 et C2)

- **Statut** : corrigé — fusionné dans develop (2026-12-17, PR #48) ; captures validées par le porteur le 2026-12-17
- **Gravité** : mineure (rien de faux ni de caché ; l'en-tête paraît décousu : le nom part à l'autre bout de la bande, loin de la pastille et du métier)
- **Trouvé le** : 16/12/2026, signalé par le développeur du BUG-006, confirmé par la revue + QA du BUG-006
- **Tickets liés** : 014 (C1), 015 (C2, C3), BUG-006
- **Branche** : `fix/BUG-008-nom-pastille` (nom donné au lancement de la correction)

## Étapes pour reproduire
1. Créer un professionnel nommé « نادية التازي », métier « Coach ».
2. Ouvrir sa page `/{lien}` en français sur un téléphone (Pixel 7, 412 px).
3. Regarder la bande du haut ; refaire en arabe avec un nom latin ou mêlé (« Coach كريم »).

## Attendu
Le nom et le métier restent groupés à côté de la pastille, comme sur ordinateur et comme sur l'aperçu de P2, quel que soit le sens d'écriture du nom.

## Obtenu
Reproduit dans Chromium et WebKit (téléphone), mesures de la revue + QA du BUG-006 :
- page en français, « نادية التازي » : pastille de 24 à 60 px, nom de 254 à 332 px (aligné à droite de la bande), métier « Coach » à gauche, sous lui rien ; environ 190 px de vide entre la pastille et le nom.
- page en arabe, « Coach كريم » : pastille à droite (bord à 396 px), nom de 95 à 176 px, à gauche, collé au lien « Français ».
- ordinateur (carte de gauche) : correct, le nom reste sous la pastille.

## Piste
`apps/web/src/app/(app)/[slug]/page.tsx` : le nom est un `<p dir="auto">` dans un bloc `grow basis-[10em]` qui prend toute la largeur restante ; `dir="auto"` aligne le texte au début de **son** sens (à droite pour un nom arabe sur une page française). Même structure dans `apps/web/src/booking/booking-header.tsx` (`flex-1`), donc C2 et C3 (lecture de code, non mesuré). Piste : garder `dir="auto"` (utile à l'ordre des lettres, BUG-003) mais aligner le texte sur le sens de la page (`text-start` ne suffit pas, il suit `dir` ; par ex. `text-align` explicite selon la langue de la page, ou envelopper le nom dans un `<bdi>` à l'intérieur d'un `<p>` sans `dir`). À faire confirmer par le designer.

## Correction
- **Cause** : le nom et le métier étaient des `<p dir="auto">`. `dir="auto"` donne au paragraphe le sens de son texte ; un paragraphe arabe aligne donc son texte à droite, même sur une page française (et un texte latin à gauche sur une page arabe). Sur téléphone, la colonne du nom prend toute la largeur restante de la bande (`grow` sur C1, `flex-1` sur C2) : le nom partait à l'autre bout, loin de la pastille. Sur la carte de C1 à l'ordinateur, la colonne est étroite et le défaut ne se voyait que si le métier, plus large, était dans l'autre sens que le nom (mesuré par le nouveau test : « مدرب » 79 px à droite du début de la carte sous « Coach كريم »).
- **Correction** (C1 `apps/web/src/app/(app)/[slug]/page.tsx`, C2 et C3 `apps/web/src/booking/booking-header.tsx`) : les paragraphes n'ont plus de `dir` (ils suivent le sens de la page, donc commencent près de la pastille) et le texte est dans un `<bdi dir="auto">` (isolé : l'ordre des lettres d'un nom écrit dans l'autre sens ou mêlé est gardé, BUG-003 ; « Coach كريم » se lit toujours « Coach » puis « كريم »). C'est la piste de la fiche.
- **Ne change pas** : textes, pastille et ses initiales (BUG-006), tailles, couleurs. Un nom écrit dans le sens de la page s'affiche exactement comme avant (captures « fr-nom-latin » identiques au pixel près avant/après).
- **Hors périmètre, non touché** : l'aperçu de P2 (`profile-form.tsx`, des `<span dir="auto">` en colonne qui se resserrent sur le texte) n'a pas montré le défaut.

## Tests
- Nouveau `e2e/tests/nom-pres-de-la-pastille.spec.ts` : pour « نادية التازي », « Coach كريم » et « Nadia Tazi » (avec un métier dans l'autre sens pour le nom mêlé), en fr et en ar, sur C1 et C2 : chaque ligne du nom et du métier (`Range.getClientRects()`, regroupées par ligne) commence à moins de 24 px de la pastille (de son bord de fin quand le texte est à côté, de son bord de début quand il est dessous, comme sur la carte de C1 à l'ordinateur ; du début de la bande quand la pastille est cachée par la police très grande). Téléphone : taille de l'appareil, 320 px, 320 px à 200 % ; ordinateur : sa taille.
  - **Avant la correction** : rouge dans chromium-phone, chromium-desktop et webkit-phone (15 tests sur 18 ; ex. C1 412 px, page fr, « نادية التازي » à 194 px de la pastille ; C2 ordinateur, page fr, 390 px). Seul « Nadia Tazi » sur la page fr passait.
  - **Après** : 24 sur 24 dans les quatre projets (chromium et webkit, téléphone et ordinateur).
- `e2e/tests/choisir-un-creneau.spec.ts` (« nom et métier très longs… ») : le contrôle « rien n'est coupé » mesure désormais le paragraphe du nom (le texte est dans un `<bdi>`, élément en ligne sans largeur propre) ; le contrôle `dir="auto"` porte sur le `<bdi>`.
- `pnpm check` : vert (format, lint, types ; tests unitaires et d'intégration : racine 55, i18n 104, domain 419, integrations 82, db 159, jobs 2, web 338, soit 1 159 ; build).
- e2e liés au ticket (décision 43), `E2E_PORT=3430` : `choisir-un-creneau`, `reserver-sans-compte`, `initiales-pastille`, `nom-pres-de-la-pastille`, quatre projets → 309 réussis, 87 sautés (prévus, hors de ce ticket), 0 échec. La suite complète est laissée à la CI.

## Captures (avant / après)
Dossiers `docs/captures/BUG-008/avant/` et `docs/captures/BUG-008/apres/` (non versionnés, copiés aussi dans le dossier principal du dépôt pour ne pas disparaître avec le worktree). Chromium, thème Argile (l'alignement ne dépend pas du thème) :
- `{c1|c2}-{telephone-375px|telephone-320px-200pc|ordinateur}-argile-{fr-nom-arabe|ar-nom-mele|ar-nom-latin|fr-nom-latin}.png` ;
- à regarder d'abord : `c1-telephone-375px-argile-fr-nom-arabe.png` (avant : « نادية التازي » collé au lien « العربية », « Coach » seul près de la pastille ; après : nom et métier groupés près de la pastille) et `c2-telephone-375px-argile-ar-nom-mele.png` ;
- `…-fr-nom-latin` : témoin, identique avant/après.
Commande : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-bug008 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` (nouveau `e2e/tests/captures-bug008.spec.ts`, sauté sans `CAPTURES_DIR`).

## Comment tester
- Test ciblé : depuis `e2e/`, `pnpm exec playwright test nom-pres-de-la-pastille` (site construit).
- Sur l'appareil de test : ouvrir la page d'un professionnel au nom arabe sur le téléphone du porteur, langue française. **Non vérifié sur appareil.**

## Fichiers modifiés
- `apps/web/src/app/(app)/[slug]/page.tsx` (en-tête de C1)
- `apps/web/src/booking/booking-header.tsx` (en-tête de C2 et C3)
- `e2e/tests/nom-pres-de-la-pastille.spec.ts` (nouveau)
- `e2e/tests/choisir-un-creneau.spec.ts` (mesure sur le paragraphe du nom)
- `e2e/tests/captures-bug008.spec.ts` (nouveau, captures sur demande)
- `docs/tickets/BUG-008-nom-loin-de-la-pastille.md`

## Réalisation (17/12/2026, développeur)
- **Fait** : voir « Correction » et « Tests ».
- **Conditions de vérification** : petit écran (320 px, 375 px, appareils), police à 200 %, fr et ar, ordinateur ; thème : Argile seulement (aucune règle de thème touchée) ; hors ligne, vide, chargement : non concernés.
- **Points d'attention pour la revue** :
  - Avis du designer demandé par la fiche (« À faire confirmer par le designer ») : non obtenu ; la solution est celle proposée par la fiche (`<bdi>` dans un `<p>` sans `dir`).
  - C3 partage l'en-tête de C2 (`BookingHeader`) : corrigé par le même changement, non mesuré à part par le test.
  - Un nom très long dans l'autre sens que la page qui passe à la ligne : ses lignes s'alignent au début de la page (vérifié par le test sur chaque ligne).

## Revue + QA (17/12/2026)

**Verdict : vert.** Cause confirmée, correction minimale et conforme à `principes.md` (isolement par `<bdi>`), aucun changement pour un nom écrit dans le sens de la page ; le nouveau test aurait attrapé le défaut.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types ; unitaires et intégration : racine 55, i18n 104, domain 419, integrations 82, db 159, jobs 2, web 338, soit 1 159, 0 échec ; build).
- e2e liés aux écrans touchés (décision 43), `E2E_PORT=3490` : `choisir-un-creneau`, `reserver-sans-compte`, `initiales-pastille`, `nom-pres-de-la-pastille`, quatre projets (chromium et webkit, téléphone et ordinateur) → 309 réussis, 87 sautés (prévus), 0 échec, aucun test instable vu. Suite e2e complète laissée à la CI.

### Vérification du défaut et de la correction
- Cause : confirmée. `dir="auto"` sur le `<p>` donne au paragraphe le sens de son texte, donc son alignement ; la colonne prenant toute la largeur restante (`grow` sur C1, `flex-1` sur C2 et C3), un nom dans l'autre sens partait à l'autre bout.
- Correction : `<p>` sans `dir` (aligné sur la page) et texte dans `<bdi dir="auto">` (isolé, ordre des lettres gardé). Mêmes changements dans `page.tsx` (C1) et `booking-header.tsx` (C2 et C3). Pastille, initiales, tailles et couleurs inchangées.
- Pas de régression à taille normale : les captures témoins « fr-nom-latin » (nom dans le sens de la page) sont **identiques octet pour octet** avant et après, à toutes les tailles, sur C1 et C2 ; C1 ordinateur identique aussi pour les autres noms (colonne étroite).
- fr et ar : vérifié par le test sur les trois noms, dans les deux langues, quatre projets.
- Trois thèmes : le test et les captures sont en Argile seulement ; la correction ne touche ni couleur ni police ni règle de thème, et l'alignement ne dépend pas du thème. Jugé suffisant.
- Lecteur d'écran : `<bdi>` n'a pas de rôle et n'ajoute aucun texte ; le contenu lu du paragraphe reste exactement le nom (`toHaveText(displayName)` sur `header p` dans le nouveau test). `<bdi>` est déjà utilisé pour le nom dans la phrase d'aide de C2 et dans C3. Pas de lecture cassée attendue ; non essayé avec un vrai lecteur d'écran.

### Captures relues (`docs/captures/BUG-008/`, dossier non versionné du worktree du développeur)
- `c1-telephone-375px-argile-fr-nom-arabe.png` : avant, « نادية التازي » collé au lien « العربية » à droite, « Coach » seul près de la pastille ; après, nom et métier groupés juste à côté de la pastille. Montre bien la correction.
- `c2-telephone-375px-argile-ar-nom-mele.png` (après) : « Coach كريم » et « مدرب » groupés à gauche de la pastille (page arabe), « Coach » avant « كريم » dans l'ordre de lecture.
- 18 captures changent, 6 sont identiques (témoins et C1 ordinateur), comme attendu.

### Cohérence avec `docs/design/` (à la place de l'avis du designer)
- `principes.md` : « Mots latins dans une phrase arabe … isolés (`<bdi>` ou `unicode-bidi: isolate`) » : la correction applique exactement cette règle.
- Maquette C1 (« nom arabe sur page française : `dir="auto"` ») : toujours respectée, `dir="auto"` est porté par le `<bdi>`.
- Les maquettes C1 et C2 placent le nom et le métier à côté de la pastille : c'est ce que montrent les captures après correction. Conforme.

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `e2e/tests/nom-pres-de-la-pastille.spec.ts` : la pastille est trouvée par le premier `span[aria-hidden='true']` de l'en-tête ; si un autre élément décoratif est ajouté avant elle, la mesure portera sur le mauvais élément. À rendre plus précis le jour où l'en-tête change (pas maintenant).
- C3 (`/merci`) partage `BookingHeader` mais n'est pas mesuré par le test : couvert par lecture seulement.
- `choisir-un-creneau.spec.ts` : l'adaptation (mesure sur le paragraphe parent du `<bdi>`) est juste ; le contrôle `dir="auto"` porte maintenant sur le `<bdi>`.

### Contre-épreuves
- `page.tsx` et `booking-header.tsx` remis comme sur `develop`, site reconstruit : `nom-pres-de-la-pastille` **rouge** dans chromium-phone et chromium-desktop (ex. C1 412 px, page fr, « نادية التازي » à 194 px de la pastille ; C2 ordinateur 390 px ; C1 ordinateur « مدرب » 79 px ; « Coach كريم » 176 px). Correction rétablie, `git diff` vide, site reconstruit, test rejoué : 12 sur 12 verts.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- (aucun ; cas TB8-01 et contre-épreuve ajoutés à `docs/tests.md`, partie 7.16)

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur) ni sur iPhone.
- Lecteur d'écran réel (TalkBack, VoiceOver) : non essayé.
- Thèmes Nuit et safran et Encre : pas de capture ni de test dédiés (sans incidence attendue).
- C3 : pas de mesure automatique.
