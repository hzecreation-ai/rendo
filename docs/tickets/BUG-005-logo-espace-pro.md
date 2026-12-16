# BUG-005 — Le logo de Rendo n'est pas celui décidé dans l'espace du professionnel (menu, barre du haut, mise en route)

- **Statut** : corrigé — fusionné dans develop (2026-12-16, PR #30) ; recette PO des textes à faire
- **Gravité** : cosmétique (rien ne casse, mais l'identité décidée par le porteur n'est pas respectée)
- **Trouvé le** : 16/12/2026, par le porteur (« le logo n'apparaît pas comme on a décidé »)
- **Tickets liés** : 016-a (menu de l'espace du professionnel), 011-b (lien « Rendo » vers l'agenda, CA6 ; en-tête de la mise en route), 033 (logo de la page de présentation), décision 29 de `docs/decisions.md`
- **Branche** : `fix/BUG-005-logo-espace-pro`
- **Règle à appliquer** : `docs/design/logo.md`, partie « Dans l'espace du professionnel (ajout du 2026-12-16) » (emplacements, tailles, arabe, variables `--logo-mark` / `--logo-text`, polices, textes, **critères d'acceptation 1 à 8**) ; `docs/design/maquettes/p5-agenda.md`, 2.7 (précision du 2026-12-16) ; `docs/design/themes.md`, partie 5 (ligne « Logo de Rendo dans l'en-tête de l'espace du professionnel »).

## Étapes pour reproduire
1. Se connecter comme professionnel, ouvrir l'agenda sur ordinateur, dans chacun des trois thèmes.
2. Regarder le haut du menu ; passer en arabe ; réduire la fenêtre à la taille d'un téléphone.
3. Ouvrir la mise en route (P2 « Votre profil » ou P3 « Vos créneaux »).

## Attendu
Le logo décidé (décision 29) : symbole « jour entouré » en prune `#5B2A63` et nom en encre prune `#2A1830`, en Fraunces 600 (« Rendo ») ou Noto Naskh Arabic 600 (« روندو » sur une page en arabe), identique dans les trois thèmes, visible sur téléphone comme sur ordinateur et dans l'en-tête de la mise en route.

## Obtenu
Lecture de code (`apps/web/src/app/(app)/pro/(espace)/menu-frame.tsx`, `setup-header.tsx`), constat du porteur :
- menu : une **arche provisoire** dans la couleur du thème (`bg-primary`) à côté de « Rendo », **cachée sur téléphone** ; nom dans la police des titres du thème (`font-heading` : Cairo, Readex Pro ou IBM Plex) ;
- mise en route : la même arche et « Rendo » ;
- en arabe : le nom reste « Rendo », et le nom accessible du lien est « Rendo، جدول مواعيدكم ».

## Piste
Un seul composant de logo pour tout le site, qui reprend `apps/web/src/landing/logo-symbol.tsx`, avec ses propres couleurs (`--logo-mark`, `--logo-text`, définies une seule fois hors des jeux de thèmes) et ses propres polices ; nom tiré d'une nouvelle clé `product.name`. Le menu, la barre du haut et l'en-tête de la mise en route l'utilisent ; jamais `bg-primary`, `text-primary` ni `font-heading` pour le logo.

## Textes (clés ; proposés par le designer dans `logo.md`, **à relire par le PO**, arabe à faire relire par un locuteur natif)
| Clé | Français | Arabe | Remarque |
|---|---|---|---|
| `product.name` *(nouvelle)* | Rendo | روندو | Nom affiché dans le logo. Remplace `landing.logo.name`. |
| `proSpace.homeLink` *(existante)* | Rendo, votre agenda | روندو، جدول مواعيدكم | Seul l'arabe change. |

## Correction
Réalisée le 16/12/2026 (développeur), selon `docs/design/logo.md`, partie « Dans l'espace du professionnel ».

Ce qui change :
- **Un seul composant de logo** pour tout le site, `apps/web/src/components/product-logo.tsx` (`ProductLogo`) : symbole `LogoSymbol` (repris tel quel de `apps/web/src/landing/logo-symbol.tsx`) puis le nom, écart de 0,55 em, symbole de 1,6 em (jamais moins de 24 px), nom sans retour à la ligne. Ni lien ni nom accessible dans le composant : l'élément autour s'en charge. Il est utilisé par le menu et la barre du haut de l'espace du professionnel, l'en-tête de la mise en route (P2, P3), **et aussi** par l'en-tête et le pied de la page de présentation et par la page « introuvable » (la règle demande un seul composant pour tout le site ; rendu inchangé sur ces pages : mêmes couleurs, même police ; seul l'écart symbole-nom passe de 8 px à 0,55 em, soit 10 à 11 px).
- **Couleurs et polices propres au logo** : `apps/web/src/styles/themes/logo.css` (importé par `globals.css`) définit une seule fois, sur `:root`, `--logo-mark: #5b2a63` et `--logo-text: #2a1830` ; aucun jeu de thème ne les redéfinit. Classes `.product-logo` (nom : `--logo-text`, Fraunces 600, police à empattements du système en secours ; `:lang(ar)` → Noto Naskh Arabic 600) et `.product-logo-mark` (symbole : `--logo-mark`), dans la couche `components`. Plus aucun `bg-primary`, `text-primary` ni `font-heading` pour le logo.
- **Menu** (`menu-frame.tsx`) : l'arche provisoire est retirée ; le logo complet est un lien vers l'agenda (nom accessible `proSpace.homeLink`), **visible aussi sur téléphone**. Rien d'autre ne change dans le menu.
- **Mise en route** (`setup-header.tsx`, `profil/page.tsx`, `creneaux/page.tsx`) : le logo complet, **sans lien**, dans un paragraphe de 48 px de haut ; nouveau paramètre `productName`.
- **Textes** : nouvelle clé `product.name` (fichiers `packages/i18n/src/messages/{fr,ar}/product.json`, déclarés dans `messages/index.ts`) ; `landing.logo.name` est **supprimée** (next-intl ne sait pas faire pointer une clé sur une autre) et ses trois usages lisent `product.name` (logo de la présentation, page « introuvable », `siteName` de l'aperçu du lien : valeurs identiques). Arabe de `proSpace.homeLink` : « روندو، جدول مواعيدكم ». **À relire par le PO** (arabe à faire relire par un locuteur natif).

Ce qui ne change pas : la place et la taille des entrées du menu, les couleurs et polices du thème partout ailleurs, le contour de focus (celui du thème), les titres d'onglet (« … · Rendo », hors périmètre).

### Poids des polices (mesuré le 16/12/2026, Chromium téléphone, agenda, cache vide, corps des fichiers)
| Thème | fr : total (dont logo Fraunces) | ar : total (dont logo Noto Naskh Arabic) |
|---|---|---|
| Argile | 50,6 Ko (17,7 Ko) | **118,1 Ko** (55,3 Ko) |
| Nuit et safran | 48,4 Ko (17,7 Ko) | **108,2 Ko** (55,3 Ko) |
| Encre | 57,0 Ko (17,7 Ko) | **151,4 Ko** (55,3 Ko) |

**Point bloquant à trancher par l'architecte avant la fusion** (ADR 007, complément du 2026-12-15) :
1. La règle « **une seule famille de police par page** » n'est plus tenue dans l'espace du professionnel : la police du thème **plus** celle du logo (choix du designer, `logo.md`).
2. Le **budget de 100 Ko par page** est dépassé **en arabe dans les trois thèmes** (+8 à +51 Ko), par le seul fichier arabe de Noto Naskh Arabic 600 (55,3 Ko pour écrire quatre lettres). En français, le budget est tenu. L'ADR dit « ne jamais relever le seuil sans décision écrite » : je ne l'ai pas relevé.
   Pistes (à décider, non faites) : (a) le **nom dessiné en tracés** (fichiers définitifs prévus par `logo.md`) : plus aucune police à télécharger pour le logo ; (b) un **sous-ensemble** de la police limité aux lettres de « روندو » et « Rendo » (quelques Ko), servi par `next/font/local` ; (c) relever le seuil pour l'espace du professionnel (décision datée).
   Le test `logo-espace-pro.spec.ts` vérifie strictement : les deux familles attendues et rien d'autre, la part du thème ≤ 100 Ko partout, le total ≤ 100 Ko en français ; le dépassement en arabe est **noté** (annotation « au-delà du budget (BUG-005) ») sans faire échouer le test, en attendant la décision. À durcir dès qu'elle est prise.

### Décision de l'architecte (16/12/2026) — point bloquant tranché
Écrite dans l'ADR 007, « Complément du 2026-12-16 ». **Le nom du logo est dessiné en tracés SVG** (piste a, sous la forme de tracés **provisoires générés aujourd'hui depuis les polices du logo**, à remplacer plus tard par les fichiers du designer). Les deux règles de l'ADR 007 **ne changent pas** : une seule famille de police par page, 100 Ko au plus, en `fr` et en `ar`. Seuil **non relevé**. Aucun choix du porteur nécessaire : les lettres sont celles de la décision 29 ; il les verra sur les captures (condition 3 de fusion).

**Consigne au développeur** (dans ce ticket, même branche) :
1. **Sources des tracés** : fichiers officiels du dépôt `google/fonts` : `ofl/fraunces/Fraunces[SOFT,WONK,opsz,wght].ttf` et `ofl/notonaskharabic/NotoNaskhArabic[wght].ttf`. Axes : `wght` = 600 ; pour Fraunces, les autres axes (`opsz`, `SOFT`, `WONK`) aux valeurs de la police que sert le site aujourd'hui (`next/font`, poids 600 seul) — à confirmer par la comparaison du point 4.
2. **Outil** : **harfbuzzjs** (licence MIT), qui met en forme l'arabe (lettres liées, ordre de droite à gauche) — un outil sans mise en forme donnerait des lettres arabes isolées, donc faux. Le lancer **une fois, hors du dépôt** (dossier temporaire, `pnpm dlx` ou `npm i` dans ce dossier) : **aucune nouvelle dépendance** dans `package.json` ni dans le fichier de verrouillage. Étapes : `hb.shape` sur « Rendo » (latin, gauche à droite) et « روندو » (arabe, droite à gauche), puis `font.glyphToPath` par glyphe, décalé par les avances et décalages de `getGlyphPositions`, axe vertical retourné (`scale(1,-1)` : les contours de police ont l'axe vers le haut). Régler les axes par `font.setVariations` (à confirmer dans la référence d'API de harfbuzzjs). Fusionner en **un seul `path` par langue**, coordonnées arrondies à l'entier (unités de la police).
3. **Code** : un composant `apps/web/src/components/product-wordmark.tsx` (nom libre, fichier en kebab-case) avec deux variantes `fr` / `ar`, choisies par la langue de la page (prop, pas de lecture de cookie) ; `ProductLogo` l'utilise à la place du texte. SVG `aria-hidden="true" focusable="false"`, `fill="currentColor"` (la couleur reste `--logo-text`), **aucun élément `<text>`**, jamais retourné en arabe. `viewBox` vertical = de l'ascendante à la descendante de la police (`hhea`), hauteur du SVG = (ascendante − descendante) / unités par em, **en `em`** : le nom garde la taille actuelle et grandit avec la police choisie par la personne. Le **nom reste lisible par la machine** : `<span class="sr-only">{name}</span>` (clé `product.name`) à côté du SVG, pour l'en-tête de la mise en route qui n'est pas un lien ; le lien du menu garde son nom accessible `proSpace.homeLink`. En tête du fichier, un commentaire de provenance : police, version (champ `head`/`name` du fichier), axes, outil et date, mention « tracés provisoires, à remplacer par les fichiers du designer (logo.md, Fichiers à livrer) », et les deux lignes de copyright : « Copyright 2018 The Fraunces Project Authors », « Copyright 2022 The Noto Project Authors », sous licence SIL Open Font License 1.1.
4. **Comparaison** : avant de retirer le texte, capture du logo en texte (police chargée) et en tracés, à 18 px et à la taille de la page de présentation, `fr` et `ar`, superposées : aucune différence visible de forme ni de place. Jointes aux captures du ticket.
5. **Nettoyage** : dans `logo.css`, retirer les règles `font-family` / `font-weight` de `.product-logo` et `.product-logo:lang(ar)` (plus de texte à habiller ; le `sr-only` prend la police de la page, déjà téléchargée). Ne pas toucher `fonts.ts` : Fraunces et Noto Naskh Arabic restent les polices des **titres** de l'identité du produit (page de présentation, P1, pages communes). La partie « Police » de `logo.md` (« Comment le coder ») et l'état « Police pas encore chargée » sont à mettre à jour par le designer (signalé au chef de projet), pas dans ce ticket.
6. **Licence** : rien à ajouter au site pour l'OFL : un dessin fait avec une police n'est pas soumis à la licence (FAQ OFL 1.1, 1.13) ; aucun fichier de police n'est ajouté ni modifié. Le commentaire de provenance suffit.

**Tests à durcir** (strictement, plus d'annotation ni d'échec toléré) :
- `logo-espace-pro.spec.ts`, poids des polices de l'agenda (Chromium, cache vide, corps des fichiers), **trois thèmes × `fr` et `ar`** : (1) **une seule famille** téléchargée, celle du thème ; (2) **aucune requête** de fichier Fraunces ni Noto Naskh Arabic (repérées par les `@font-face` de `--font-fraunces` / `--font-naskh-arabic`, pas par le nom du fichier, haché) ; (3) **total ≤ 100 Ko** partout. Attendu : `fr` 30,7 à 39,3 Ko ; `ar` 52,9 à 96,1 Ko. Même vérification sur P2 (mise en route), dans le thème A, `fr` et `ar`.
- Le logo (remplace la vérification « Fraunces ou Noto Naskh Arabic en 600 », sans affaiblir CA2 à CA4) : le nom est un SVG sans `<text>` ; son remplissage calculé est `rgb(42, 24, 48)` dans les trois thèmes ; variante `ar` sur une page arabe, `fr` sinon ; SVG non retourné (pas de `transform` d'inversion, symbole à droite en arabe) ; le texte `sr-only` vaut « Rendo » / « روندو » ; aucune police de thème ni du logo sur le logo.
- À 320 px et police à 200 % : le nom en tracés grandit avec le texte (hauteur en `em`), n'est ni coupé ni sur deux lignes, aucun défilement de côté (CA7 inchangé).
- `logo-tokens.test.ts` : le composant du nom ne contient aucun élément `<text>` et porte le commentaire de provenance ; `logo.css` ne fixe plus de `font-family` pour le logo.
- Page de présentation (`presentation.spec.ts`) : son budget de polices est inchangé ou plus bas ; si un test y lisait la police du nom du logo, le remplacer par la vérification SVG ci-dessus.

### Mise en œuvre de la décision : nom en tracés (développeur, 16/12/2026)
- **Composant** `apps/web/src/components/product-wordmark.tsx` (`ProductWordmark`) : variantes `fr` (« Rendo ») et `ar` (« روندو »), choisies par la langue de la page passée en paramètre (`ProductLogo` reçoit désormais `locale` ; menu, P2, P3, page de présentation, page « introuvable » la lui donnent). Un SVG `aria-hidden="true" focusable="false"`, `fill="currentColor"` (donc `--logo-text`), **un seul `path` par langue**, aucun `<text>`, jamais retourné. `viewBox` : largeur = avance du mot, hauteur = ascendante − descendante de la police (`hhea`) ; taille en `em` (fr : 3,141 × 1,233 em ; ar : 2,11 × 1,703 em) : même place que le texte d'avant, et il grandit avec la police choisie. Le nom lisible par la machine est un `<span class="sr-only">` (clé `product.name`) dans `ProductLogo` ; les liens gardent leur nom accessible.
- **logo.css** : plus de `font-family` ni `font-weight` pour le logo. `fonts.ts` inchangé.
- **Source et outil : écart avec la consigne, à valider.** Aucune dépendance ajoutée, rien téléchargé. harfbuzzjs n'est pas dans `node_modules` (ni fontkit, ni opentype.js) : je n'ai pas pris les fichiers variables de `google/fonts` ni harfbuzzjs. À la place :
  - **polices** : les fichiers que le site sert déjà (construits par `next/font` dans `.next/static/media`) : Fraunces SemiBold, « Version 1.000;[b76b70a41] », alphabet latin ; Noto Naskh Arabic SemiBold, « Version 2.021 », alphabet arabe (instances statiques à 600, celles que voyait le porteur) ;
  - **mise en forme** : le Chromium de Playwright (déjà installé), qui utilise HarfBuzz : chaque nom imprimé en PDF, puis glyphes, positions (crénage, attache des lettres arabes, point du ن placé par la police) et contours TrueType lus dans le PDF par un petit script Node sans dépendance, hors du dépôt. Unités : 1/1000 d'em (au lieu des unités de la police ; écart d'arrondi ≤ 0,02 px à 18 px).
  - Commentaire de provenance en tête du fichier (polices, versions, axes, outil, date, « tracés provisoires… », copyrights, OFL 1.1). Le champ copyright du fichier Fraunces dit « 2020 » ; j'ai gardé « 2018 » demandé par l'ADR et noté « le fichier indique 2020 ».
- **Comparaison superposée** (texte en rouge, tracés en bleu, moitié transparents ; police chargée), à 18 px, 20 px (taille de la page de présentation sur ordinateur) et 120 px, fr et ar : `comparaison-{fr,ar}-{18,20,120}px.png` dans `docs/captures/BUG-005/`. **Aucune différence visible** de forme ni de place ; même largeur de boîte au 1/30 de pixel près. Arabe : lettres bien liées (ن attaché à د, ر و و isolées comme dans le texte), point du ن au même endroit. À 18 et 20 px, environ 37 à 41 % des pixels encrés diffèrent légèrement : lissage du texte (calé sur la grille des pixels) contre lissage d'un dessin, sans écart visible ; à 120 px, 5 à 7 %.
- **Poids des polices mesuré après** (Chromium téléphone, cache vide, corps des fichiers ; une seule famille, aucune requête Fraunces ni Noto Naskh Arabic) : agenda fr 32,9 Ko (Argile), 30,7 Ko (Nuit et safran), 39,3 Ko (Encre) ; ar 62,8, 52,9 et 96,1 Ko ; P2 en Argile 32,9 Ko (fr), 62,8 Ko (ar). Conforme aux valeurs attendues par l'ADR.
- **Tests durcis** :
  - `logo-espace-pro.spec.ts` : poids **strict** (une seule famille, celle du thème ; aucune requête de fichier des `@font-face` des familles de `--font-fraunces` et `--font-naskh-arabic` ; ≤ 100 Ko) sur l'agenda (trois thèmes × fr et ar) et sur P2 (Argile, fr et ar) ; plus d'annotation tolérée. Logo : le nom est un SVG à un seul chemin, sans `<text>`, remplissage calculé `rgb(42, 24, 48)` identique dans les trois thèmes, variante `ar` sur une page arabe et `fr` sinon, aucune transformation ni `scale` d'inversion sur le symbole, le nom et leurs parents, aucun texte visible dans le logo, texte caché « Rendo » / « روندو », hauteur = hauteur en em × taille du texte ; à 320 px et 200 % : texte du logo à 36 px, nom dessiné à sa hauteur en em, ni hors de l'écran ni rogné, aucun défilement de côté.
  - `logo-tokens.test.ts` (12 tests) : `logo.css` sans `font-family` ni `font-weight` ; `product-wordmark.tsx` sans `<text>` ni police, `fill="currentColor"`, un chemin par langue, commentaire de provenance ; `ProductLogo` garde le texte caché `product.name`.
  - `presentation.spec.ts` : le logo a deux dessins cachés au lecteur d'écran (symbole et nom), variante de la langue, sans `<text>`. Son budget de polices est inchangé (Fraunces ou Noto Naskh Arabic restent les polices des titres).
- **À signaler au designer** (consigne de l'architecte, point 5) : la partie « Police » de `logo.md` (« Comment le coder ») et l'état « Police pas encore chargée » sont à mettre à jour.

## Tests
- Unitaires : `apps/web/src/styles/themes/logo-tokens.test.ts` (10 tests) : `--logo-mark` et `--logo-text` définis une seule fois sur `:root` avec les valeurs de `logo.md`, jamais ailleurs (thèmes, `globals.css`) ; `logo.css` importé ; aucune police pour le logo (depuis la décision de l'architecte) ; contraste ≥ 7:1 du symbole et du nom sur `--color-nav-bg`, `--color-surface` et `--color-bg` des quatre jeux ; ni `bg-primary`, `text-primary` ni `font-heading` dans le composant et le symbole ; arche provisoire absente du menu et de l'en-tête.
- Bout en bout, nouveau `e2e/tests/logo-espace-pro.spec.ts` :
  - agenda, trois thèmes × fr et ar sur un même compte (thème changé en base), quatre projets (Chromium et WebKit, téléphone et ordinateur) : symbole `rgb(91, 42, 99)`, nom dessiné en tracés rempli de `rgb(42, 24, 48)` (vérifications détaillées dans « Mise en œuvre de la décision »), valeurs identiques dans les trois thèmes (CA2, CA3) ; nom « روندو » en arabe, symbole à droite, non retourné, caché au lecteur d'écran (CA4) ; lien vers `/pro`, nom accessible « Rendo, votre agenda » / « روندو، جدول مواعيدكم » (CA5) ; symbole visible sur téléphone et ordinateur (CA1, CA6) ; plus d'arche ; axe sans erreur critique ni sérieuse (Chromium) (CA8) ;
  - « Votre lien » : le logo ramène à l'agenda ;
  - P2, trois thèmes × fr et ar : mêmes vérifications, logo **pas un lien**, axe (CA5, CA8) ; P3 : même logo, pas un lien ;
  - 360 px : symbole visible ; 320 px et police à 200 %, agenda et P2, fr et ar : symbole ≥ 24 px (et qui grandit avec le texte), nom ni coupé, ni sur deux lignes, ni terminé par « … », aucun défilement de côté (CA6, CA7) ;
  - poids des polices de l'agenda (voir plus haut).
- Tests existants mis à jour sans les affaiblir : `agenda-jour.spec.ts` et `votre-lien.spec.ts` (nom accessible arabe du lien : « روندو، جدول مواعيدكم »).
- Captures : `e2e/tests/captures-bug005.spec.ts` (seulement avec `CAPTURES_DIR`), rangées dans `docs/captures/BUG-005/` (non versionné) : agenda sur ordinateur (menu sur le côté) et sur téléphone (barre du haut), trois thèmes, fr et ar ; en-tête de la mise en route (P2) sur ordinateur et téléphone, trois thèmes, fr et ar ; 320 px à 200 % en Encre, fr et ar. Pas de captures « avant » (le défaut est décrit dans « Obtenu »).
- Résultats du 16/12/2026, après le passage en tracés : `pnpm check` vert (web 274, domain 359, db 136, i18n 55, integrations 8 ; build réussi) ; `pnpm test:e2e` complet (port 3220) : 1258 réussis, 593 sautés, 1 échec sans lien avec le logo (`reserver-sans-compte.spec.ts:201`, WebKit téléphone : l'adresse de la page tirée au hasard contenait « 612 », que le test interdit dans l'adresse ; test fragile déjà présent), réussi quand il est rejoué seul. `logo-espace-pro.spec.ts`, `presentation.spec.ts` et `adresse-inconnue.spec.ts` : 206 réussis, 62 sautés (voulus), 0 échec.
- Résultats précédents (nom en texte), même jour : `pnpm check` vert (web 272, domain 359, db 136, i18n 55, integrations 8 ; build réussi) ; `pnpm test:e2e` complet (port 3220) : 1246 réussis, 590 sautés, 12 échecs, tous dans WebKit et par dépassement du temps en fin de série (`votre-lien.spec.ts` :422, :488 ×3, :516 ; `agenda-jour.spec.ts` :590 ; `theme-du-professionnel.spec.ts` :63), pendant que d'autres agents compilaient ; rejoués seuls (WebKit téléphone et ordinateur) : **18 réussis, 0 échec**. Nouveau `logo-espace-pro.spec.ts` : 21 réussis, 7 sautés (voulus : mesures limitées à Chromium).

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test logo-tokens.test.ts` ; depuis `e2e/`, le site construit : `pnpm exec playwright test logo-espace-pro`.
- Sur l'appareil de test (**non vérifié sur appareil**) : `pnpm dev`, se connecter comme professionnel ; regarder le haut du menu sur ordinateur et la barre du haut sur le téléphone, en français puis en arabe ; changer de thème (`pnpm db:seed` donne un professionnel par thème) : le logo ne bouge pas ; ouvrir la mise en route (nouveau compte) : même logo, qui n'est pas un lien.

## Fichiers modifiés
- `apps/web/src/components/product-logo.tsx` (nouveau), `apps/web/src/components/product-wordmark.tsx` (nouveau, nom en tracés)
- `apps/web/src/styles/themes/logo.css` (nouveau), `apps/web/src/app/globals.css`
- `apps/web/src/app/(app)/pro/(espace)/menu-frame.tsx`, `setup-header.tsx`, `profil/page.tsx`, `creneaux/page.tsx`
- `apps/web/src/landing/landing-page.tsx`, `apps/web/src/landing/landing-metadata.ts`, `apps/web/src/components/not-found-view.tsx` (hors de l'espace du professionnel : même composant, demandé par la règle)
- `packages/i18n/src/messages/fr/product.json`, `ar/product.json` (nouveaux), `messages/index.ts`, `fr/landing.json`, `ar/landing.json` (clé `logo.name` retirée), `ar/proSpace.json`
- Tests : `apps/web/src/styles/themes/logo-tokens.test.ts` (nouveau), `e2e/tests/logo-espace-pro.spec.ts` (nouveau), `e2e/tests/captures-bug005.spec.ts` (nouveau), `e2e/tests/agenda-jour.spec.ts`, `e2e/tests/votre-lien.spec.ts`, `e2e/tests/presentation.spec.ts`

### Points d'attention pour la revue
- Budget de polices : tranché (nom en tracés) et **mis en œuvre** ; test strict vert. Source des tracés différente de la consigne (polices servies par le site et Chromium au lieu de `google/fonts` et harfbuzzjs, faute d'outil installé et sans rien télécharger) : à valider par l'architecte au vu des comparaisons.
- Textes `product.name` et `proSpace.homeLink` (ar) : recette PO.
- Le composant unique touche aussi la page de présentation et la page « introuvable » : vérifier que leur logo n'a pas bougé (tests `presentation.spec.ts` et `adresse-inconnue.spec.ts`).
- Zone de protection (≈ 14 px demandés) : sur téléphone, 20 px avant le logo, 16 px au moins après (marge du lien et écart de la barre), environ 17 px au-dessus et au-dessous ; à vérifier sur les captures.

## Revue + QA (16/12/2026)

**Verdict : vert.** Le logo de Rendo (symbole prune, nom encre prune dessiné en tracés) est le même dans les trois thèmes, en français et en arabe, sur ordinateur, sur téléphone et dans la mise en route ; le logo n'utilise aucune police et le budget de polices est tenu.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types ; web 283 réussis + 1 sauté, domain 386, db 136, i18n 55, integrations 8 ; build réussi).
- `pnpm test:e2e` complet (port 3240) : **1308 réussis, 667 sautés, 1 échec** : `votre-lien.spec.ts:516` (chromium-desktop, 320 px à 200 %, délai de 30 s dépassé en fin de série, pendant que d'autres agents compilaient). Rejoué seul, Chromium téléphone et ordinateur, 3 fois chacun : **6 réussis, 0 échec**. Le développeur l'avait déjà vu échouer par délai avant le passage en tracés ; pas lié au ticket.
- Après les ajouts de la QA, site reconstruit : `adresse-inconnue` + `logo-espace-pro`, quatre projets : **90 réussis, 18 sautés (voulus), 0 échec**.

### Critères d'acceptation (`logo.md`, « Dans l'espace du professionnel »)
- CA1 (logo complet partout, plus d'arche) : ✅ `logo-espace-pro.spec.ts` (menu, barre du haut, P2, P3) + captures.
- CA2 (couleurs `#5B2A63` / `#2A1830`, identiques d'un thème à l'autre) : ✅ valeurs calculées lues dans le navigateur, trois thèmes × fr/ar ; `logo-tokens.test.ts`.
- CA3 (police) : ✅ **remplacé par la décision de l'architecte** : nom en tracés SVG, aucune police (ni du thème ni du logo) ; vérifié par le test (SVG sans `<text>`, aucun texte visible) et par le test de poids.
- CA4 (arabe : « روندو », symbole à droite, non retourné) : ✅ test (variante `ar`, position, aucune transformation) ; à l'œil sur les comparaisons et les captures : lettres dans le bon ordre (ر à droite), ن lié à د avec son point, ر et و isolées comme dans le texte.
- CA5 (lien vers l'agenda, nom accessible, symbole caché ; pas de lien dans la mise en route) : ✅ test ; le texte caché `product.name` donne le nom au lecteur d'écran sur P2 et P3.
- CA6 (symbole visible à 360 px) : ✅ test + capture téléphone.
- CA7 (320 px à 200 %) : ✅ test (agenda et P2, fr et ar) + capture `agenda-320px-200pc-encre-ar.png` (logo seul sur la première ligne, rien de coupé).
- CA8 (axe) : ✅ agenda et P2, trois thèmes × fr/ar (Chromium).
- Décision de l'architecte, test de poids strict : ✅ une seule famille, aucune requête Fraunces ni Noto Naskh Arabic, ≤ 100 Ko ; mesuré à nouveau : agenda fr 32,9 / 30,7 / 39,3 Ko, ar 62,8 / 52,9 / 96,1 Ko (Argile / Nuit et safran / Encre).

### Conditions de vérification
- Trois thèmes : ✅ ; police à 200 % : ✅ ; petit écran (320 et 360 px) : ✅ ; arabe : ✅ ; thème sombre : sans objet (décision 22) ; réseau lent, chargement : le logo n'attend plus aucune police (tracés) ; erreur : sans objet.
- Présentation et page introuvable comparées à `develop` (QA ; Chromium ordinateur et téléphone, fr et ar ; code de `develop` reconstruit dans le worktree de la QA, puis remis) : différences de pixels **limitées à la boîte du logo**, rien d'autre ne bouge (hauteur d'en-tête identique, lien de 48 px). À l'œil : même logo ; l'écart symbole-nom passe de 8 à 10-11 px (0,55 em, conforme à `logo.md`) ; le nom, dessiné, est lissé en niveaux de gris au lieu du lissage du texte (un peu plus doux, sans différence de forme).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- **Source des tracés différente de la consigne** (polices servies par le site, mises en forme par Chromium et lues dans un PDF, au lieu des fichiers variables de `google/fonts` et de harfbuzzjs). **Jugé acceptable** : Chromium met en forme avec HarfBuzz, le même moteur que harfbuzzjs (lettres liées et ordre arabe corrects) ; les fichiers utilisés sont ceux que le porteur a vus (instances statiques 600) ; les superpositions `comparaison-{fr,ar}-{18,20,120}px.png` ne montrent aucun liseré rouge ni bleu, à 120 px comme à 18 px ; aucune dépendance ni fichier de police ajouté. En-tête de `product-wordmark.tsx` complet : polices, versions, axes, outil, date, « TRACÉS PROVISOIRES », deux lignes de copyright, OFL 1.1, FAQ 1.13. L'architecte peut en prendre acte d'une ligne dans cette fiche ; non bloquant.
- `not-found-view.tsx` : le symbole passe aussi de 1,5 em à 1,6 em (30 → 32 px) ; la fiche dit « seul l'écart symbole-nom passe de 8 px à 0,55 em ». Conforme à `logo.md` (un seul composant), mais la phrase de la fiche est incomplète.
- `logo.md`, partie « Comment le coder » (police) et état « Police pas encore chargée » : périmés depuis la décision de l'architecte ; au designer (déjà signalé).
- Textes `product.name` et `proSpace.homeLink` (ar) : recette PO ; arabe à relire par un locuteur natif.
- Sécurité et vie privée : rien à signaler (aucune donnée, aucune requête nouvelle). Architecture : composant unique dans `apps/web/src/components`, aucun import interne d'un autre paquet ; langue passée en paramètre, pas de lecture de cookie.

### Petites corrections faites par la QA (commit séparé)
- `e2e/tests/logo-espace-pro.spec.ts` : commentaire en double et périmé (« Nom ni coupé ni terminé par « … » ») au-dessus de `expectUncut`, retiré.

### Tests ajoutés par la QA
- `adresse-inconnue.spec.ts`, « {fr,ar} : 404, langue du visiteur… » : le logo de la page introuvable porte le nom dessiné de la langue de la page, aucun `<text>`, dessins cachés, symbole `rgb(91, 42, 99)`, nom `rgb(42, 24, 48)`, texte caché « Rendo » / « روندو » (la page utilise désormais le même composant et rien ne le vérifiait).
- `docs/tests.md`, partie 7.12 (TB5-01 à TB5-06).

### Contre-épreuves
- Mutation temporaire : `font-family: var(--font-fraunces), serif` sur `.product-logo` (`logo.css`) **et** `transform: scaleX(-1)` sur le nom arabe (`product-wordmark.tsx`), site reconstruit → `logo-espace-pro` (Chromium téléphone) : **4 échecs** (deux tests de poids : une famille de trop ; menu et P2 : transformation trouvée). Annulée, `git diff` vide, site reconstruit avant les tests suivants.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android et ordinateur du porteur) ; lecteur d'écran réel (seulement l'arbre d'accessibilité, par les tests) ; iPhone.
- Arabe « روندو » non relu par un locuteur natif.
- Comparaison avec `develop` faite dans Chromium seulement (pas WebKit).
