# BUG-005 — Le logo de Rendo n'est pas celui décidé dans l'espace du professionnel (menu, barre du haut, mise en route)

- **Statut** : en revue (16/12/2026)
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

## Tests
- Unitaires : `apps/web/src/styles/themes/logo-tokens.test.ts` (10 tests) : `--logo-mark` et `--logo-text` définis une seule fois sur `:root` avec les valeurs de `logo.md`, jamais ailleurs (thèmes, `globals.css`) ; `logo.css` importé ; polices Fraunces / Noto Naskh Arabic, aucune police de thème ; contraste ≥ 7:1 du symbole et du nom sur `--color-nav-bg`, `--color-surface` et `--color-bg` des quatre jeux ; ni `bg-primary`, `text-primary` ni `font-heading` dans le composant et le symbole ; arche provisoire absente du menu et de l'en-tête.
- Bout en bout, nouveau `e2e/tests/logo-espace-pro.spec.ts` :
  - agenda, trois thèmes × fr et ar sur un même compte (thème changé en base), quatre projets (Chromium et WebKit, téléphone et ordinateur) : symbole `rgb(91, 42, 99)`, nom `rgb(42, 24, 48)`, Fraunces ou Noto Naskh Arabic en 600, jamais Cairo, Readex ni Plex, valeurs identiques dans les trois thèmes (CA2, CA3) ; nom « روندو » en arabe, symbole à droite, non retourné, caché au lecteur d'écran (CA4) ; lien vers `/pro`, nom accessible « Rendo, votre agenda » / « روندو، جدول مواعيدكم » (CA5) ; symbole visible sur téléphone et ordinateur (CA1, CA6) ; plus d'arche ; axe sans erreur critique ni sérieuse (Chromium) (CA8) ;
  - « Votre lien » : le logo ramène à l'agenda ;
  - P2, trois thèmes × fr et ar : mêmes vérifications, logo **pas un lien**, axe (CA5, CA8) ; P3 : même logo, pas un lien ;
  - 360 px : symbole visible ; 320 px et police à 200 %, agenda et P2, fr et ar : symbole ≥ 24 px (et qui grandit avec le texte), nom ni coupé, ni sur deux lignes, ni terminé par « … », aucun défilement de côté (CA6, CA7) ;
  - poids des polices de l'agenda (voir plus haut).
- Tests existants mis à jour sans les affaiblir : `agenda-jour.spec.ts` et `votre-lien.spec.ts` (nom accessible arabe du lien : « روندو، جدول مواعيدكم »).
- Captures : `e2e/tests/captures-bug005.spec.ts` (seulement avec `CAPTURES_DIR`), rangées dans `docs/captures/BUG-005/` (non versionné) : agenda sur ordinateur (menu sur le côté) et sur téléphone (barre du haut), trois thèmes, fr et ar ; en-tête de la mise en route (P2) sur ordinateur et téléphone, trois thèmes, fr et ar ; 320 px à 200 % en Encre, fr et ar. Pas de captures « avant » (le défaut est décrit dans « Obtenu »).
- Résultats du 16/12/2026 : `pnpm check` vert (web 272, domain 359, db 136, i18n 55, integrations 8 ; build réussi) ; `pnpm test:e2e` complet (port 3220) : 1246 réussis, 590 sautés, 12 échecs, tous dans WebKit et par dépassement du temps en fin de série (`votre-lien.spec.ts` :422, :488 ×3, :516 ; `agenda-jour.spec.ts` :590 ; `theme-du-professionnel.spec.ts` :63), pendant que d'autres agents compilaient ; rejoués seuls (WebKit téléphone et ordinateur) : **18 réussis, 0 échec**. Nouveau `logo-espace-pro.spec.ts` : 21 réussis, 7 sautés (voulus : mesures limitées à Chromium).

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test logo-tokens.test.ts` ; depuis `e2e/`, le site construit : `pnpm exec playwright test logo-espace-pro`.
- Sur l'appareil de test (**non vérifié sur appareil**) : `pnpm dev`, se connecter comme professionnel ; regarder le haut du menu sur ordinateur et la barre du haut sur le téléphone, en français puis en arabe ; changer de thème (`pnpm db:seed` donne un professionnel par thème) : le logo ne bouge pas ; ouvrir la mise en route (nouveau compte) : même logo, qui n'est pas un lien.

## Fichiers modifiés
- `apps/web/src/components/product-logo.tsx` (nouveau)
- `apps/web/src/styles/themes/logo.css` (nouveau), `apps/web/src/app/globals.css`
- `apps/web/src/app/(app)/pro/(espace)/menu-frame.tsx`, `setup-header.tsx`, `profil/page.tsx`, `creneaux/page.tsx`
- `apps/web/src/landing/landing-page.tsx`, `apps/web/src/landing/landing-metadata.ts`, `apps/web/src/components/not-found-view.tsx` (hors de l'espace du professionnel : même composant, demandé par la règle)
- `packages/i18n/src/messages/fr/product.json`, `ar/product.json` (nouveaux), `messages/index.ts`, `fr/landing.json`, `ar/landing.json` (clé `logo.name` retirée), `ar/proSpace.json`
- Tests : `apps/web/src/styles/themes/logo-tokens.test.ts` (nouveau), `e2e/tests/logo-espace-pro.spec.ts` (nouveau), `e2e/tests/captures-bug005.spec.ts` (nouveau), `e2e/tests/agenda-jour.spec.ts`, `e2e/tests/votre-lien.spec.ts`

### Points d'attention pour la revue
- Le dépassement du budget de polices en arabe (ci-dessus) : décision de l'architecte attendue avant la fusion.
- Textes `product.name` et `proSpace.homeLink` (ar) : recette PO.
- Le composant unique touche aussi la page de présentation et la page « introuvable » : vérifier que leur logo n'a pas bougé (tests `presentation.spec.ts` et `adresse-inconnue.spec.ts`).
- Zone de protection (≈ 14 px demandés) : sur téléphone, 20 px avant le logo, 16 px au moins après (marge du lien et écart de la barre), environ 17 px au-dessus et au-dessous ; à vérifier sur les captures.

## Revue + QA (JJ/MM/AAAA)
