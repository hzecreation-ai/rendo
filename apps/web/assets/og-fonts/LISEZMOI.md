# Polices de l'image d'aperçu du lien (ticket 017)

Fichiers `ttf` **statiques** lus par `apps/web/src/link-preview/preview-fonts.ts` pour dessiner l'image d'aperçu
(`ImageResponse` de Next.js refuse le `woff2` de `next/font` et dessine une police variable dans sa graisse par
défaut). Licence OFL : copier le fichier de licence de chaque famille à côté de ses fichiers.

| Famille | Fichiers attendus | Usage |
|---|---|---|
| Cairo | `Cairo-Regular.ttf`, `Cairo-SemiBold.ttf` | thème A « Argile » |
| Readex Pro | `ReadexPro-Regular.ttf`, `ReadexPro-SemiBold.ttf` | thème B « Nuit et safran » |
| IBM Plex Sans | `IBMPlexSans-Regular.ttf`, `IBMPlexSans-SemiBold.ttf` | thème C « Encre », initiales latines |
| IBM Plex Sans Arabic | `IBMPlexSansArabic-Regular.ttf`, `IBMPlexSansArabic-SemiBold.ttf` | thème C « Encre », initiales arabes |
| Fraunces | `Fraunces-Regular.ttf`, `Fraunces-SemiBold.ttf` | image générique du produit |

Tant qu'un fichier manque, aucune police n'est cherchée sur Internet : des initiales latines prennent la police
par défaut du moteur (Geist, fournie avec Next.js) ; des initiales arabes donnent l'image générique du produit.
Après l'ajout ou le changement d'un fichier, augmenter `PREVIEW_IMAGE_DESIGN_VERSION`
(`apps/web/src/link-preview/preview-version.ts`).
