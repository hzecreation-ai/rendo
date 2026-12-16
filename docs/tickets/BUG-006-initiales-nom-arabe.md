# BUG-006 — Les initiales d'un nom arabe diffèrent entre P2, C1 et l'aperçu du lien (« نادية التازي » : « ن ت » sur P2, « ن ا » ailleurs)

- **Statut** : en revue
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
  - Lettre « ـ » (tatweel, allongement) : elle compte comme une lettre pour le moteur Unicode ; un mot qui commencerait par elle donnerait « ـ ». Cas improbable, non traité (rien dans l'avis PO).
  - Non vérifié sur l'appareil de test (téléphone du porteur) ni dans WhatsApp réel.

## Revue + QA (JJ/MM/AAAA)
