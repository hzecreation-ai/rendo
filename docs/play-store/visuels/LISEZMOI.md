# Visuels de la fiche Play Store (ticket 026-b)

*Rédigé par le designer le 2026-12-24, complété par le développeur le même jour. Image de présentation et icône : **validées par le porteur le 2026-12-24**, dessins à ne plus changer. Captures : **à valider par le porteur**.*

| Fichier | Contenu | État |
|---|---|---|
| `image-de-presentation.svg` | Source de l'image de présentation, sans police ni ressource externe | validée |
| `image-de-presentation.png` | Rendu 1 024 × 500 | validé |
| `icone-512.png` | Copie de `apps/web/public/icons/rendo-maskable-512.png` | validée |
| `fr/1-agenda.png` à `fr/6-visio.png`, mêmes noms dans `ar/` | Six écrans par langue, dans l'ordre de la fiche du Play Store (fiche 026-b, « Décisions ») | à valider |

## 0. Refaire les images

| Images | Commande |
|---|---|
| Image de présentation et icône | `pnpm --filter @rdv/e2e play-store:graphics` |
| Les douze captures | `pnpm --filter @rdv/e2e play-store:captures` (base locale démarrée ; construit le site) |
| Contrôle des dimensions, du format et du poids | `pnpm exec vitest run tests/play-store-visuals.test.ts` (compris dans `pnpm check`) |

- `CAPTURES_DIR=<dossier>` écrit les captures ailleurs, pour comparer avant de remplacer. `E2E_PORT` et `E2E_SKIP_BUILD=1` : comme pour `pnpm test:e2e`.
- Les captures montrent toujours le **mardi 16 mars 2027 à 9 h 50** : heure arrêtée, réglée par `CAPTURE_INSTANT` dans `e2e/scripts/play-store-captures.mjs`. Changer de jour : prendre un mardi.
- Les noms, les rendez-vous et la semaine sont dans `e2e/tests/captures-play-store.spec.ts`.
- Refaire les douze images sur un même poste : une partie du texte de la visio utilise la police du système.
- **Regarder chaque image avant de la versionner** : le dépôt est public.

## 1. Exigences de Google Play (CA1)

Sources, lues le 2026-12-24 :
- **[A]** aide de Google Play, « Add preview assets » : `https://support.google.com/googleplay/android-developer/answer/9866151?hl=en`
- **[B]** Android Developers, « Google Play icon design specifications » : `https://developer.android.com/distribute/google-play/resources/icon-design-specifications`

| | Icône | Image de présentation | Captures de téléphone |
|---|---|---|---|
| Dimensions | 512 × 512 px [A, B] | 1 024 × 500 px [A] | Chaque côté de 320 à 3 840 px ; le grand côté fait au plus 2,3 fois le petit [A] |
| Format | PNG 32 bits [A, B], sRGB [B] | JPEG ou PNG 24 bits [A] | JPEG ou PNG 24 bits [A] |
| Transparence | Canal alpha admis [A] ; fond sans transparence conseillé [B] | Aucun canal alpha [A] | Aucun canal alpha [A] |
| Poids | 1 024 Ko au plus [A, B] | Non trouvé dans la page | 8 Mo au plus par image [A] |
| Nombre | 1, obligatoire [A] | 1, obligatoire [A] | De 2 à 8 [A] ; au moins 4 en 1 080 × 1 920 px (portrait) pour pouvoir être mise en avant [A] |

- **Icône** [B] : carré plein, sans coins arrondis ni ombre portée. Google Play ajoute lui-même l'ombre et l'arrondi (30 % de la taille).
- **Image de présentation** [A] : éléments importants près du centre, décor sur les bords ; ni marque dominante semblable à l'icône, ni détails fins, ni fond blanc, noir ou gris foncé, ni appareil dessiné, ni marque d'un tiers sans autorisation, ni badge de Google Play.
- **Texte de remplacement** [A] : conseillé pour chaque image, 140 caractères au plus, sans commencer par « image de ».

**Non lu à la source** :
- les pages ont été lues par un outil qui en extrait le texte : leurs schémas n'ont pas été vus. Le texte parle de zones coupées (« cutoff zones ») **sans donner de mesure**. Les marges ci-dessous sont donc un choix du designer ;
- le poids maximal de l'image de présentation : voir ce qu'affiche la Play Console à l'envoi ;
- le caractère obligatoire ou non des captures de tablette : la page les présente comme possibles, sans exigence relevée. À confirmer dans la Play Console (026).

## 2. Image de présentation

**L'idée** : le nom « Rendo » entouré d'un trait de stylo, comme on entoure un jour dans son carnet. Les points sur les bords sont les autres jours.

- **Pas l'icône à côté du nom** : le trait reprend le geste du logo, mais il entoure le nom et non un point. C'est un prolongement de l'icône, comme Google le conseille.
- **Fond prune `#5B2A63`**, nom et trait crème `#F6F1E9` (9,5:1, `docs/design/logo.md`). L'image se détache du blanc de Google Play et complète l'icône, qui est crème.
- **Points** en lilas pâle `#EFE4F0` à 28 % : décor, sans information.
- **Même image en français et en arabe**, sans autre texte (décision du PO du 2026-12-24).

**Rognage** (calculé sur les tracés) :
- 170 px retirés à gauche et à droite, 40 px en haut et en bas : le nom et le trait restent entiers ;
- carré central de 500 × 500 px : le nom reste entier (x de 275 à 749), le trait est coupé sur les côtés.

**Petite taille** : à 256 px de large, les capitales font environ 27 px de haut.

### Consignes de rendu
1. Rendre `image-de-presentation.svg` à **1 024 × 500 px exactement**, échelle 1, sans marge ajoutée ni arrondi.
2. Exporter en **PNG 24 bits, sans canal alpha**, sRGB. Si l'outil écrit un canal alpha, l'aplatir sur `#5B2A63`.
3. Contrôler : dimensions, absence d'alpha, et couleur `#5B2A63` aux quatre coins.
4. Regarder le rendu à 1 024 et à 256 px de large, puis avec les deux rognages ci-dessus, avant de le montrer au porteur.
5. Ne pas retoucher le tracé du nom : c'est celui de `WORDMARKS.fr` (`apps/web/src/components/product-wordmark.tsx`).

## 3. Icône

**Réemploi sans nouveau dessin** de `apps/web/public/icons/rendo-maskable-512.png` (ticket 023, dessin `installMaskable` de `apps/web/scripts/build-icons.mjs`).

- Fond **crème `#F6F1E9` jusqu'aux bords**, trait prune `#5B2A63`, aucun texte (décision 29).
- **Pourquoi celle-ci** : carré plein, sans coins arrondis ni ombre, comme Google le demande. C'est aussi le dessin de l'appli installée.
- **Ne pas prendre `rendo-512.png`** : ses coins sont déjà arrondis et transparents.

### Consignes
1. Copier le fichier tel quel sous `icone-512.png` : ni marge, ni arrondi, ni ombre en plus.
2. Contrôler : 512 × 512 px, PNG 32 bits, 1 024 Ko au plus, quatre coins opaques en `#F6F1E9`.
3. Si le fichier du 023 n'est pas en 32 bits, le réencoder sans changer le dessin.

## 4. Captures : format à viser

**1 080 × 1 920 px** en portrait (écran de 432 × 768 px à l'échelle 2,5), PNG 24 bits sans alpha, sans légende ni cadre de téléphone.

## 5. Textes de remplacement (fixés par le PO le 2026-12-24 ; arabe à relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `playStore.featureGraphic.alt` | Le nom Rendo entouré d'un trait de stylo, comme un jour dans un carnet, sur fond prune. | اسم Rendo محاط بخط قلم، كما نحيط يومًا في مفكرة، على خلفية بنفسجية داكنة. |

À saisir dans la Play Console. Ces textes ne sont pas dans les fichiers de traduction du site.

## 6. Non vérifié

Le designer n'a pas vu le rendu de `image-de-presentation.svg` : places et marges sont calculées. Le développeur l'a regardé à 1 024 px, la QA à 256 px de large et avec les deux rognages (2026-12-24) : le nom reste entier et lisible. Le rendu dans la Play Console n'a pas été vu.
