# BUG-006 — Les initiales d'un nom arabe diffèrent entre P2, C1 et l'aperçu du lien (« نادية التازي » : « ن ت » sur P2, « ن ا » ailleurs)

- **Statut** : revue + QA verte, à fusionner (contre-vérification du 16/12/2026)
- **Gravité** : mineure (aucune donnée faussée ; la pastille que le professionnel voit en remplissant son profil n'est pas celle que voient ses clients, et presque tous les noms de famille arabes à article donnent « ا »)
- **Taille** : S
- **Étape** : 4
- **Trouvé le** : 16/12/2026, par le PO en préparant le ticket 017 (avis `docs/revues/2026-12-16-initiales-nom-arabe-po.md`) ; correction lancée avec l'accord du porteur le 16/12/2026
- **Tickets liés** : 009 (P2, aperçu du profil), 014 (C1), 015 (C2), 017 (image de l'aperçu du lien, CA2 ter) ; `docs/sources.md`, ligne S-039 [P]
- **Branche** : `fix/BUG-006-initiales-nom-arabe`

## Étapes pour reproduire
1. Sur P2 (ordinateur), taper le nom « نادية التازي » : l'aperçu montre « ن ت ».
2. Enregistrer, puis ouvrir la page du professionnel `/{lien}` (C1) : la pastille montre « ن ا ».
3. Coller le lien dans WhatsApp : l'image de l'aperçu montre aussi « ن ا ».

## Attendu
Une seule règle pour toutes les pastilles (P2, C1, C2, image de l'aperçu 017), celle de l'avis PO du 2026-12-16 (S-039 [P]) :

1. On découpe le nom affiché en mots (espaces). Un mot sans lettre (« - », « 2 », emoji) est sauté. **Les chiffres ne sont jamais pris.**
2. **Article arabe collé « ال »** : si un mot en lettres arabes commence par « ال » et a au moins une lettre après, on prend la lettre qui suit l'article (« التازي » → « ت »).
3. **« عبد » suivi d'un autre mot** : les deux mots forment un seul prénom ; ce prénom donne « ع », et le mot suivant fournit la seconde initiale.
4. On garde la première lettre des **deux premiers noms** ainsi obtenus ; une seule si le nom n'a qu'un mot (ou que « عبد X »).
5. **Écriture** : dès qu'une des deux initiales est arabe, elles sont séparées d'une espace (« ن ت », « C ك ») ; sinon, collées et en capitales (« NT »).
6. **Noms en lettres latines : aucune particule n'est sautée** (« El », « Al », « Ait », « Ben », « Ou », « Abdel »).

| Nom affiché | Initiales |
|---|---|
| نادية التازي | ن ت |
| ياسمين العلوي | ي ع |
| عبد الله بنعلي | ع ب |
| عبد الرحيم | ع |
| سلمى | س |
| فاطمة الزهراء بناني | ف ز (limite acceptée) |
| Nadia Tazi | NT |
| Salma El Idrissi | SE |
| Ahmed Ait Benhaddou | AA |
| Fatima-Zahra Bennani | FB |
| Coach كريم | C ك |
| Studio 2 | S |

Limites acceptées (avis PO) : prénom composé arabe en deux mots (« فاطمة الزهراء » → « ف ز ») ; « أبو » et les autres préfixes non traités ; aucune lettre arabe transformée (« أحمد » → « أ »).

## Obtenu
Lecture de code : deux fonctions de `packages/domain/src/professional/` divergent.

| Point | `initialsOf` (C1, C2, aperçu 017) | `getDisplayInitials` (P2) |
|---|---|---|
| Article arabe « ال » | gardé : « نادية التازي » → « ن ا » | sauté : « ن ت » |
| Chiffres | sautés (« Studio 2 » → « S ») | pris (« S2 ») |
| Nom mêlant latin et arabe | collé : « Coach كريم » → « Cك » | séparé : « C ك » |

## Piste
`initialsOf` applique la règle ci-dessus ; `getDisplayInitials` disparaît et P2 appelle `initialsOf`. L'adresse de l'image d'aperçu ne dépend que du nom, du thème et de la langue : augmenter `PREVIEW_IMAGE_DESIGN_VERSION` pour que les nouveaux partages prennent les nouvelles initiales.

## Correction
- `packages/domain/src/professional/initials.ts` : `initialsOf` réécrite selon la règle (mots sans lettre sautés, chiffres jamais pris, article « ال » sauté sur un mot arabe d'au moins trois lettres, « عبد » + mot suivant = un seul prénom, espace dès qu'une initiale est arabe, lettres non arabes en capitales). Seule règle des pastilles.
- `packages/domain/src/professional/profile.ts` : `getDisplayInitials` supprimée (et ses tests dans `profile.test.ts`).
- `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx` : l'aperçu de P2 appelle `initialsOf`.
- `apps/web/src/link-preview/preview-version.ts` : `PREVIEW_IMAGE_DESIGN_VERSION` passe de 2 à 3. La version de l'adresse de l'image est le SHA-256 du nom, du thème, de la langue et de cette constante : elle **ne change pas d'elle-même** quand la règle des initiales change. Le commentaire de la constante dit désormais de l'augmenter aussi à chaque changement de `initialsOf`.
- Ne change pas : le dessin de l'image, les polices, les textes visibles (aucune clé nouvelle), C1/C2 (même appel à `initialsOf`).

## Tests
- `packages/domain/src/professional/initials.test.ts` : tout le tableau d'exemples de l'avis PO (12 cas, rouges avant pour « ن ت », « ي ع », « ع ب », « ع », « ف ز », « C ك »), plus : article sur le premier mot, « ال » sans lettre après, « أحمد » gardé tel quel, « عبد » seul ou en dernier, particules latines (« Ben », « Abdel »), chiffres/emojis/vides, nom mêlé, autre alphabet.
- `packages/domain/src/link-preview/link-preview.test.ts` : cases de l'image pour « نادية التازي » (« ن », « ت ») et « Coach كريم » (« C », « ك »).
- `apps/web/src/link-preview/font-coverage.test.ts` : pour chaque thème, les initiales des 12 noms de l'avis et « rendo.ma » sont dans la police qui les dessine (pas d'image générique de secours pour ces noms).
- e2e `e2e/tests/votre-profil.spec.ts` : l'aperçu de P2 montre « ن ت » pour « نادية التازي » ; nouveau `e2e/tests/initiales-pastille.spec.ts` : pastille de C1 pour « نادية التازي » (« ن ت »), « عبد الله بنعلي » (« ع ب »), « Salma El Idrissi » (« SE »), quatre navigateurs.
- Les tests de 017 ne figeaient déjà plus « ن ا » (`preview-image-store.test.ts` utilise « ن س », `link-preview.test.ts` « نادية سلمي ») : rien à changer.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/domain test initials.test.ts` ; `pnpm --filter @rdv/web test font-coverage` ; depuis `e2e/` : `pnpm test:e2e votre-profil initiales-pastille apercu-du-lien`.
- Captures : `CAPTURES_DIR=… pnpm exec playwright test captures-bug006 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` (dossier `docs/captures/BUG-006`, non versionné).
- Sur l'appareil de test : sur P2 (ordinateur), taper « نادية التازي » → « ن ت » dans l'aperçu ; ouvrir sa page sur le téléphone → « ن ت » dans la pastille.

## Fichiers modifiés
- `packages/domain/src/professional/initials.ts`, `initials.test.ts`
- `packages/domain/src/professional/profile.ts`, `profile.test.ts`
- `packages/domain/src/link-preview/link-preview.test.ts`
- `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx`
- `apps/web/src/link-preview/preview-version.ts`, `font-coverage.test.ts`
- `e2e/tests/votre-profil.spec.ts`, `e2e/tests/initiales-pastille.spec.ts` (nouveau), `e2e/tests/captures-bug006.spec.ts` (nouveau)
- `docs/tickets/BUG-006-initiales-nom-arabe.md`

## Réalisation (16/12/2026, développeur)
- **Fait** : règle unique S-039 dans `initialsOf` ; `getDisplayInitials` supprimée, P2 sur `initialsOf` ; version du dessin de l'aperçu 2 → 3 ; tests du domaine avec le tableau de l'avis ; couverture des polices vérifiée par un test ; e2e de P2 et C1.
- **Suite** : `pnpm check` vert (format, lint, types ; tests : domain 414, db 148, web 340, i18n 74, integrations 8, racine 55, soit 1 039 ; build). e2e liés au ticket (décision 43) avec `E2E_PORT=3320` : `votre-profil`, `apercu-du-lien`, `initiales-pastille`, `theme-du-professionnel`, `choisir-un-creneau` → 334 réussis, 58 sautés (sautés prévus : aperçu P2 sur téléphone, projets sans vues, etc.), 0 échec. La suite e2e complète est laissée à la CI.
- **Captures** (`docs/captures/BUG-006/`, Argile, Chromium) : `p2-ordinateur-argile-nom-arabe/latin`, `c1-telephone-…`, `c1-ordinateur-…`, `apercu-argile-nom-arabe/latin`. « نادية التازي » donne « ن ت » sur les trois (P2, C1, image) ; « Nadia Tazi » donne « NT ». L'image locale porte « localhost:3320 » au lieu de « rendo.ma » (domaine lu dans la configuration, normal en local).
- **Conditions de vérification** : thème (Argile en captures, couverture des polices testée dans les trois), petit écran (C1 téléphone en capture), police agrandie et axe de P2 (e2e existants verts). Aucun texte visible nouveau ; pas d'état vide/erreur/chargement touché.
- **Points d'attention pour la revue** :
  - Un aperçu **déjà partagé** garde l'ancienne image (ancienne adresse) : limite acceptée par l'ADR 007. Tous les professionnels changent d'adresse d'image (version 3), même ceux dont les initiales ne changent pas : une image de plus à dessiner une fois chacun, négligeable.
  - Nom mêlé (« Coach كريم ») : l'image passe désormais en deux cases (écriture « arabe »), la première initiale (« C ») à droite, comme pour un nom arabe ; police arabe du thème, qui a aussi le latin (test de couverture).
  - Lettre « ـ » (tatweel, allongement) : elle compte comme une lettre pour le moteur Unicode ; un mot qui commencerait par elle donnerait « ـ ». Cas improbable, non traité (rien dans l'avis PO). → **traité ensuite**, voir ci-dessous.
  - Non vérifié sur l'appareil de test (téléphone du porteur) ni dans WhatsApp réel.

### Corrections après la revue + QA rouge (16/12/2026, développeur)
- **Important, ordre des initiales d'un nom mêlé** : les pastilles suivent le sens du nom, comme le nom lui-même. `dir="auto"` sur les trois pastilles HTML (`profile-form.tsx` pour P2, `[slug]/page.tsx` pour C1, `booking-header.tsx` pour C2/C3). Dans l'image, `row-reverse` seulement si la **première** initiale est arabe, par la nouvelle fonction du domaine `areInitialsRightToLeft` (`packages/domain/src/link-preview/link-preview.ts`). Résultat, partout (page fr et ar, image) : « Coach كريم » → « C » à gauche ; « كريم Coach » → « ك » à droite ; nom arabe → première lettre à droite. `PREVIEW_IMAGE_DESIGN_VERSION` 3 → 4.
- **Mineur, allongement « ـ » (U+0640)** : retiré des lettres d'un mot avant de chercher l'initiale (« نادية الـتازي » → « ن ت »).
- **Mineur, e2e de P2** : il vérifie le texte exact de la pastille (« NT », puis « Studio 2 » → « S », que l'ancienne fonction de P2 donnait « S2 », puis « ن ت ») et son `dir="auto"`.
- **Tests ajoutés** : `initials.test.ts` (allongement, 4 cas) ; `link-preview.test.ts` (`areInitialsRightToLeft`) ; `preview-image.test.tsx` (dans chaque thème, « M ن » et « ن M » mettent « M » à gauche, mesuré en pixels ; contre-épreuve : avec `row-reverse` forcé, 3 échecs) ; `e2e/tests/initiales-pastille.spec.ts` (positions des deux lettres mesurées dans la pastille de C1, pages fr et ar, « نادية التازي », « Coach كريم », « كريم Coach », Chromium et WebKit, téléphone et ordinateur).
- **Suite** : `pnpm check` vert (domain 416, db 148, web 340, i18n 74, integrations 8, racine 55, soit 1 041 ; build). e2e liés, `E2E_PORT=3320` : `votre-profil`, `apercu-du-lien`, `initiales-pastille`, `choisir-un-creneau`, `reserver-sans-compte` → 407 réussis, 93 sautés, 0 échec.
- **Captures** refaites (`docs/captures/BUG-006/`, Argile) avec en plus « Coach كريم » (`…-nom-mele`) : P2, C1 (téléphone, ordinateur) et image montrent « C » à gauche, « ك » à droite ; « نادية التازي » : « ن » à droite partout.
- **Fichiers en plus** : `packages/domain/src/link-preview/link-preview.ts`, `apps/web/src/link-preview/preview-image.tsx`, `preview-image.test.tsx`, `apps/web/src/app/(app)/[slug]/page.tsx`, `apps/web/src/booking/booking-header.tsx`.
- Toujours non vérifié sur le téléphone du porteur ni dans WhatsApp réel. BUG-008 non touché.

## Revue + QA (16/12/2026)

**Verdict : rouge** (un point à corriger, petit). La règle S-039 est juste sur tout le tableau de l'avis PO et sur les cas limites, `getDisplayInitials` a bien disparu ; mais pour un nom mêlé (« Coach كريم », exemple de l'avis), la pastille de la page et l'image d'aperçu ne mettent pas les deux lettres dans le même ordre.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types ; tests domain 414, db 148, web 340, i18n 74, integrations 8, racine 55, soit 1 039 ; build).
- e2e liés (décision 43), `E2E_PORT=3330` : `votre-profil`, `apercu-du-lien`, `initiales-pastille`, `choisir-un-creneau`, `reserver-sans-compte` → 383 réussis, 93 sautés, 0 échec. Suite e2e complète laissée à la CI.

### Critères (attendu de la fiche)
- Règle S-039, tableau de l'avis PO (12 noms) : ✅ test unitaire, un cas par ligne.
- Cas limites (essai QA, fonction appelée directement) : ✅ « ال » seul → « ا » ; « عبد » seul → « ع » ; « عبد عبد » → « ع » ; « عبد الله عبد الرحيم » → « ع ع » ; « عبدالله بنعلي » (collé) → « ع ب » ; « Abd الله » → « A ل » (règle « عبد » seulement en arabe, conforme) ; marques de direction U+200E, U+200F, U+061C (BUG-003), espace insécable, espaces multiples → « ن ت » ; « نادية-التازي » → « ن » ; « O'Brien Smith » → « OS » ; « Jean-Pierre » → « J » ; « 2 3 4 » → vide ; emoji composé « 💇‍♀️ Salon Nora » → « SN » ; « آمنة الأمين » → « آ أ » (lettres gardées telles qu'écrites, conforme à l'avis).
- Une seule fonction : ✅ `getDisplayInitials` n'existe plus nulle part (code et tests) ; P2 (`profile-form.tsx`), C1 (`[slug]/page.tsx`), C2/C3 (`booking-header.tsx`) et l'image (`preview-image-store.ts`) appellent `initialsOf`.
- Même affichage sur P2, C1 et l'image : ✅ pour les noms arabes et latins (captures du développeur et mesures QA) ; ❌ ordre des lettres d'un nom mêlé (voir « Important »).
- `PREVIEW_IMAGE_DESIGN_VERSION` à 3 : ✅ justifié. La version de l'adresse est un SHA-256 du nom, du thème, de la langue et de cette constante : sans la monter, un professionnel « نادية التازي » garderait l'ancienne image « ن ا » en mémoire des messageries. Le nouveau commentaire de la constante le dit.
- Tests non affaiblis : ✅ les cas de `getDisplayInitials` supprimés sont repris dans `initials.test.ts` (emoji, vide, un mot) ; « Studio 2 » → « S » et « Cك » → « C ك » changent par décision du PO ; l'ancienne attente « ن ا » est remplacée par la nouvelle règle.

### Ordre visuel des deux lettres (mesure QA)
Positions des lettres mesurées dans la page (Chromium téléphone et ordinateur, WebKit téléphone), fr et ar :
- « نادية التازي » : « ن » à droite, « ت » à gauche, partout (pastille fr et ar, image). ✅
- « Coach كريم » : pastille en français « C » à **gauche** ; pastille en arabe « C » à droite ; image (fr comme ar) « C » à **droite**.
- « كريم Coach » : pastille en français « ك » à **gauche** (alors que le nom lui-même s'écrit de droite à gauche, « كريم » à droite) ; pastille en arabe et image : « ك » à droite.

### Conditions de vérification
- Thème : Argile en captures ; couverture des polices testée dans les trois thèmes. ✅
- Petit écran : C1 téléphone (captures et mesure). ✅ (défaut d'alignement du nom hors périmètre : BUG-008)
- Police agrandie, axe : e2e existants de P2 et C1 verts. ✅
- Hors ligne, états vide/erreur/chargement : sans objet (aucun état touché).

### Revue de code
Bloquant :
- (aucun)

Important :
- `apps/web/src/link-preview/preview-image.tsx` (`flexDirection: "row-reverse"`) et les trois pastilles HTML (`[slug]/page.tsx`, `booking-header.tsx`, `profile-form.tsx`, `<span>` sans `dir`) — ordre des initiales d'un nom mêlé différent entre la pastille de la page française (P2, C1, C2) et l'image d'aperçu : « Coach كريم » donne « C » à gauche sur la page, à droite sur l'image. C'est un exemple du tableau de l'avis PO, et le but du bug est que toutes les pastilles montrent la même chose. Correction proposée (à confirmer par le designer s'il le souhaite) : **suivre le sens du nom**, comme le nom lui-même (`<p dir="auto">`) : `dir="auto"` sur les trois `<span>` de pastille, et dans l'image `row-reverse` seulement quand la **première** initiale est arabe (sinon `row`). Résultat : « Coach كريم » → « C » à gauche partout ; « كريم Coach » et noms arabes → première lettre à droite partout. Ajouter un test de l'ordre des cases de l'image pour un nom mêlé et un e2e qui mesure la position des deux lettres sur C1 (fr et ar).

Mineur :
- `packages/domain/src/professional/initials.ts` (`LETTER = /\p{L}/gu`) — le caractère d'allongement « ـ » (U+0640) compte comme une lettre : « نادية الـتازي » (article suivi d'un allongement, écriture décorative courante) donne « ن ـ », un trait seul dans la pastille, et l'image tombe sur l'image générique (« ـ » n'est pas de l'écriture arabe pour Unicode → `initialsScript` = `other`). Correction d'une ligne : retirer « ـ » des lettres d'un mot avant le reste (`.filter((letter) => letter !== "ـ")`), plus un test.
- `e2e/tests/votre-profil.spec.ts` — l'ajout « ن ت » sur P2 passait déjà avec l'ancienne fonction (elle sautait aussi l'article) : il ne prouve pas que P2 appelle `initialsOf`. Un nom qui distingue les deux règles (« Studio 2 » → « S », pas « S2 », en vérifiant le texte exact de la pastille) le prouverait.
- « ß » est mis en capitale en « SS » (« ß straße » → « SSS ») : comportement d'avant, sans conséquence pour des noms marocains ; noté seulement.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- Aucun test versionné. Essais temporaires (non commités) : cas limites de `initialsOf` ; mesure des positions des lettres dans la pastille de C1 (Chromium téléphone et ordinateur, WebKit téléphone, fr et ar, trois noms).

### Contre-épreuves
- Article « ال » non sauté (`hasArticle` forcé à faux dans `initials.ts`) → 5 tests de `initials.test.ts` échouent.
- Règle « عبد » retirée → 2 échecs.
- Espace seulement si les **deux** initiales sont arabes (`every` au lieu de `some`) → 3 échecs.
- Toutes annulées, `git diff` vide. Pas de contre-épreuve e2e (il aurait fallu reconstruire le site) ; le test e2e de C1 « ن ت » aurait échoué avec l'ancienne règle de C1 (« ن ا »).

### Hors périmètre
- BUG-008 (créé) : sur téléphone, un nom écrit dans l'autre sens que la page (nom arabe sur la page française, nom latin ou mêlé sur la page arabe) s'aligne à l'autre bout de la bande, loin de la pastille et du métier (C1, et C2 par lecture du code). Constaté sur la capture `c1-telephone-argile-nom-arabe` et par mesure (environ 190 px de vide).

### Non vérifié
- Non vérifié sur le téléphone du porteur ni dans WhatsApp réel (image d'aperçu).
- C2 et C3 : pastille vérifiée par lecture du code (même appel), pas par un e2e propre.
- Arabe relu par un locuteur natif.

## Contre-vérification de la revue + QA (16/12/2026)

**Verdict : vert.** Les trois remarques sont corrigées (65463ca) ; plus aucun écart d'ordre entre la pastille et l'image.

- Diff 2fc56a2..65463ca relu : `dir="auto"` sur les trois pastilles (P2, C1, C2/C3) ; image en `row-reverse` seulement si la première initiale est arabe (`areInitialsRightToLeft`, dans le domaine, testée) ; allongement « ـ » retiré avant la recherche de l'initiale (« عبـد الله » se lit aussi « عبد ») ; `PREVIEW_IMAGE_DESIGN_VERSION` à 4, justifié (le dessin d'un nom mêlé change) ; e2e de P2 désormais probant (texte exact, « Studio 2 » → « S ») ; nouveaux e2e qui mesurent l'ordre des lettres dans la pastille de C1.
- `pnpm check` : vert, 1 041 tests (domain 416, db 148, web 340, i18n 74, integrations 8, racine 55), build compris.
- e2e liés, `E2E_PORT=3330` (`votre-profil`, `apercu-du-lien`, `initiales-pastille`, `choisir-un-creneau`, `reserver-sans-compte`) : 407 réussis, 93 sautés, 0 échec.
- Mesure QA refaite (position des lettres dans la pastille de C1, Chromium et WebKit, téléphone et ordinateur, pages fr et ar) : « Coach كريم » → « C » à gauche partout ; « كريم Coach » → « ك » à droite partout ; « نادية التازي » → « ن » à droite partout. Image : même ordre, prouvé par le test en pixels de `preview-image.test.tsx` (« M ن », « ن M », trois thèmes) et par la capture `apercu-argile-nom-mele` (« C » à gauche).
- Captures du développeur (Argile, `nom-mele`) : P2, C1 téléphone et image montrent « C ك » dans le même ordre, le « C » à gauche.
- Contre-épreuve : `areInitialsRightToLeft` qui renvoie toujours vrai → 3 tests de `preview-image.test.tsx` échouent (un par thème) ; annulée, `git diff` vide.
- Reste ouvert, hors périmètre : BUG-008 (nom loin de la pastille sur téléphone). Non vérifié : téléphone du porteur, WhatsApp réel, arabe relu par un locuteur natif.
