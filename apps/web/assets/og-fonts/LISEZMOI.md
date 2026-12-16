# Polices de l'image d'aperçu du lien (ticket 017)

Fichiers `ttf` **statiques** lus par `apps/web/src/link-preview/preview-fonts.ts` pour dessiner l'image d'aperçu
(`ImageResponse` de Next.js refuse le `woff2` de `next/font` et dessine une police variable dans sa graisse par
défaut). Licence SIL Open Font License 1.1 : le texte de la licence de chaque famille est à côté de ses fichiers.

Téléchargés le 2026-12-16, avec l'accord du porteur (« oui télécharge les polices »), depuis les dépôts
officiels, à une version figée :

| Famille | Fichiers | Usage | Source (adresse exacte) |
|---|---|---|---|
| Cairo 3.116 | `Cairo-Regular.ttf`, `Cairo-SemiBold.ttf`, `Cairo-OFL.txt` | thème A « Argile » | `https://raw.githubusercontent.com/Gue3bara/Cairo/v3.116/fonts/ttf/Cairo-{Regular,SemiBold}.ttf` et `…/v3.116/OFL.txt` |
| Readex Pro | `ReadexPro-Regular.ttf`, `ReadexPro-SemiBold.ttf`, `ReadexPro-OFL.txt` | thème B « Nuit et safran » | `https://raw.githubusercontent.com/googlefonts/readexpro/563dfbb36ae45e52ec50829b016ce724ac2fca70/fonts/ttf/ReadexPro-{Regular,SemiBold}.ttf` et `…/OFL.txt` |
| IBM Plex Sans | `IBMPlexSans-Regular.ttf`, `IBMPlexSans-SemiBold.ttf`, `IBMPlex-OFL.txt` | thème C « Encre », initiales latines | `https://raw.githubusercontent.com/IBM/plex/ba3013d72a8419a22c758cc51c44e04ac7ea565b/packages/plex-sans/fonts/complete/ttf/IBMPlexSans-{Regular,SemiBold}.ttf` et `…/LICENSE.txt` (racine du dépôt) |
| IBM Plex Sans Arabic | `IBMPlexSansArabic-Regular.ttf`, `IBMPlexSansArabic-SemiBold.ttf` (licence : `IBMPlex-OFL.txt`) | thème C « Encre », initiales arabes | `https://raw.githubusercontent.com/IBM/plex/ba3013d72a8419a22c758cc51c44e04ac7ea565b/packages/plex-sans-arabic/fonts/complete/ttf/IBMPlexSansArabic-{Regular,SemiBold}.ttf` |
| Fraunces (taille optique 72 pt) | `Fraunces-Regular.ttf`, `Fraunces-SemiBold.ttf`, `Fraunces-OFL.txt` | image générique du produit | `https://raw.githubusercontent.com/undercasetype/Fraunces/7ccdec31c6028118dce3e47fe864e3744460371d/fonts/ttf/Fraunces72pt-{Regular,SemiBold}.ttf` (renommés) et `…/OFL.txt` |

Remarques :
- Le dépôt `google/fonts` ne publie plus que la version variable de Cairo, Readex Pro, IBM Plex Sans et
  Fraunces ; les fichiers statiques viennent donc des dépôts de leurs auteurs (ceux que cite `google/fonts`).
  Cairo n'existe en statique que jusqu'à la version 3.116 (le site affiche la 3.130 variable, mêmes dessins).
- Poids : 96 à 246 Ko par fichier (1,6 Mo en tout), lus seulement par le serveur, jamais envoyés au navigateur.
  Pas de réduction aux seules lettres utiles : chaque fichier est sous 300 Ko et il faudrait un outil de plus.

Aucune police n'est jamais cherchée sur Internet. Le moteur d'image de Next.js le ferait pour toute lettre absente
des polices fournies (chez Google Fonts, avec le texte dans l'adresse), sans option pour l'en empêcher : l'image
d'un professionnel n'est donc dessinée que si chaque lettre est dans la table `cmap` de la police du thème
(`apps/web/src/link-preview/font-coverage.ts`) ; sinon, ou si un fichier manque, c'est l'image générique (qui
n'écrit que « Rendo » et l'adresse du site, en ASCII, toujours dessinables).
Après l'ajout ou le changement d'un fichier, augmenter `PREVIEW_IMAGE_DESIGN_VERSION`
(`apps/web/src/link-preview/preview-version.ts`).
