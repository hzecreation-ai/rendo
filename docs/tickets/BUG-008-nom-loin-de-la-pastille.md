# BUG-008 — Sur téléphone, un nom écrit dans l'autre sens que la page s'aligne loin de la pastille (en-tête de C1 et C2)

- **Statut** : à corriger
- **Gravité** : mineure (rien de faux ni de caché ; l'en-tête paraît décousu : le nom part à l'autre bout de la bande, loin de la pastille et du métier)
- **Trouvé le** : 16/12/2026, signalé par le développeur du BUG-006, confirmé par la revue + QA du BUG-006
- **Tickets liés** : 014 (C1), 015 (C2, C3), BUG-006
- **Branche** : `fix/BUG-008-nom-loin-de-la-pastille`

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

## Tests
Test qui doit échouer avant : e2e (Chromium téléphone, fr et ar) qui mesure l'écart horizontal entre le bord de fin de la pastille et le début du texte du nom (< 24 px), pour « نادية التازي » en français et « Coach كريم » en arabe, sur C1 et C2.

## Comment tester
- Test ciblé :
- Sur l'appareil de test : ouvrir la page d'un professionnel au nom arabe sur le téléphone du porteur, langue française.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
