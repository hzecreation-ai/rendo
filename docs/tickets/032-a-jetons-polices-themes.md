# Ticket 032-a — Les trois thèmes et l'identité du produit : jetons, polices et mécanisme

- **Statut** : en revue
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : 032
- **Dépendances** : 007, 039 (mise en page de l'application déplacée dans `app/(app)/`) ; système de thèmes du designer validé par le porteur (thèmes A, B, C) ; identité du produit validée par le porteur (couleurs et police ; le logo peut venir plus tard)
- **Besoins** : décision 19 ; principe « Multi site » ; accessibilité « courante » ; architecture parties 4, 7, 11 ; ADR 007, 001
- **Recette PO** : sans objet (aucun texte nouveau ; l'apparence est validée par le porteur sur les captures)
- **Branche** : `feature/032-a-themes-jetons-polices`

## Besoin (porteur)
« Toutes ces directions proposées doivent être au choix via un menu thème » (décision 19). Avant d'en proposer le choix, chaque thème doit exister, être lisible et léger.

## Objectif
Les quatre jeux de valeurs (A « Argile », B « Nuit et safran », C « Encre », identité du produit) existent ; un composant serveur applique l'un d'eux à une partie de page ; les polices ne sont téléchargées que pour le thème affiché ; les contrastes de chaque jeu sont vérifiés automatiquement. Les éléments de base du ticket 007 s'affichent juste dans les quatre jeux.

## Critères d'acceptation
- [x] CA1 : fichiers `styles/themes/clay.css`, `night-saffron.css`, `ink.css`, `brand.css` dans `apps/web`, chacun sous `[data-theme="…"]`, avec **tous** les jetons sémantiques du système du designer (les valeurs A existent déjà depuis le ticket 007) ; couleurs d'état communes.
- [x] CA2 : composant serveur `ThemeScope` (nom indicatif) qui pose `data-theme` et la couleur de barre du navigateur (`theme-color`) ; aucun script dans le navigateur ; un test prouve que le HTML reçu porte déjà le bon thème (pas de clignotement).
- [x] CA3 : polices Cairo, Readex Pro, IBM Plex Sans, IBM Plex Sans Arabic (et celle du produit si elle est différente) chargées par `next/font`, servies par notre site, `preload: false`, `display: 'swap'`, latin et arabe, deux graisses (400 et 600) ou police variable si plus légère ; licences vérifiées (date notée) ; chaque jeu fixe `--font-body` (texte courant) et `--font-heading` (grands titres ; égale à `--font-body` dans les trois thèmes ; Fraunces et Noto Naskh Arabic dans l'identité du produit, dont le texte courant reste en police du système, `identite-du-produit.md`).
- [x] CA4 : test Playwright de réseau : sur la page d'exemple dans chaque jeu et chaque langue, **une seule famille** de police est téléchargée (C en arabe : Plex Arabic et Plex Sans) ; poids transféré noté par jeu et par langue dans « Réalisation » ; seuil du budget (proposition : 100 Ko) confirmé ou corrigé avec l'architecte, puis inscrit dans le test.
- [x] CA5 : test unitaire de complétude : chaque jeu définit exactement la même liste de jetons. **Liste de référence** : `docs/design/themes.md`, partie 3 (mise à jour le 2026-12-14), soit les couleurs propres au thème, `--radius-control`, **`--radius-button`**, `--radius-slot`, `--radius-tag`, `--radius-card`, `--radius-avatar`, `--shadow-card`, `--nav-active-mark`, `--color-today-*`, **`--font-body`**, **`--font-heading`** ; les couleurs communes de la partie 4 sont définies une fois (`common.css`) et vérifiées une fois. Le test compare aussi cette liste aux jetons déclarés dans `@theme` (`globals.css`) : un jeton déclaré mais absent d'un jeu, ou l'inverse, fait échouer le test.
- [x] CA6 : test unitaire de contraste (formule WCAG 2) sur les paires déclarées par le designer, pour chaque jeu : texte ≥ 4,5:1 ; bords de champs, cases et contour du focus ≥ 3:1. Un échec indique le jeu et la paire.
- [x] CA7 : palette et polices par défaut de Tailwind vidées (`--color-*: initial`, `--font-*: initial`) ; test qui refuse un code couleur en dur hors des fichiers de thème.
- [x] CA8 : la page d'exemple interne du ticket 007 montre les éléments de base dans les quatre jeux, en `fr` et `ar` (toujours absente en production).
- [x] CA9 : police agrandie à 200 % : sur la page d'exemple, rien n'est coupé dans aucun des quatre jeux (`fr` et `ar`, 320 px) ; le thème dont la police est la plus large est noté (il sert ensuite aux essais à 200 % de chaque écran, ADR 007).
- [x] CA10 : contrôle axe dans les quatre jeux sans violation critique ou sérieuse ; captures (matrice réduite de l'ADR 007, plus l'identité du produit) jointes à la PR et validées par le porteur ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) et l'identité du produit : c'est l'objet du ticket
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : polices pas encore arrivées (texte lisible avec la police du téléphone)
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : libellés longs en arabe dans la police la plus large
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : contrastes en plein jour
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Réseau lent : une seule police téléchargée

## Textes exacts
Aucun texte visible nouveau.

## Hors périmètre
- Lire le thème du professionnel et l'appliquer aux pages (032-b) ; menu « Thème » (032-z).
- Choix libre des couleurs ou des polices, logo téléversé, thème sombre (ADR 007, partie 13.4 de l'architecture).

## Questions au porteur
Aucune (il valide le système de thèmes et l'identité du produit avec le designer, avant ce ticket).

## Décisions
- 2026-12-14, architecte : noms des thèmes dans le code : `CLAY`, `NIGHT_SAFFRON`, `INK` ; dans le CSS : `clay`, `night-saffron`, `ink`, et `brand` pour l'identité du produit (ADR 007).
- 2026-12-14, architecte (après la revue + QA du ticket 007 ; ADR 007, « Complément du 2026-12-14 », point 3) : noms des jetons confirmés. `--font-body` est le nom officiel de la police du texte courant (et non `--font-family`) ; `--radius-button` et `--font-heading`, ajoutés par la maquette « Éléments de base », entrent dans la liste de chaque jeu : dans les trois thèmes `--radius-button` = `--radius-control` et `--font-heading` = `--font-body` ; dans l'identité du produit, boutons en pilule (champs à 12 px) et titres en Fraunces / Noto Naskh Arabic. `themes.md` partie 3 mis à jour ; CA3 et CA5 précisés. Le ticket 007 a déjà posé ces jetons pour le thème A (`clay.css`).
- 2026-12-14, architecte : la police de l'identité du produit n'est chargée que par les mises en page qui l'utilisent (page de présentation, ticket 033 ; pages du produit de `(app)`) ; une mise en page racine par famille de pages permet de ne pas déclarer les polices des thèmes sur la page de présentation (ADR 007, complément, point 1).

## Réalisation (développeur, 15/12/2026)

### Ce qui est fait
- **Quatre jeux de valeurs** (CA1) : `clay.css` (déjà là), `night-saffron.css`, `ink.css`, `brand.css`, chacun sous `[data-theme="…"]`, avec les 32 jetons de `themes.md` partie 3 ; couleurs communes inchangées dans `common.css`. Valeurs reprises de `themes.md` et de la maquette `elements-de-base.html` (planche « brand » pour l'identité du produit). Jour en cours de B : indigo clair / indigo / bord indigo (planche `direction-b.html`).
- **`ThemeScope`** (CA2) : composant serveur qui pose `data-theme` et `<meta name="theme-color">` (fond du jeu), que React place dans `<head>`. Aucun script. Couleurs de barre dans `styles/themes/theme-sets.ts` (identifiants `clay`, `night-saffron`, `ink`, `brand`, défaut `clay`), vérifiées égales à `--color-bg` de chaque fichier.
- **Polices** (CA3) : Cairo, Readex Pro, IBM Plex Sans, IBM Plex Sans Arabic (400 et 600), Fraunces et Noto Naskh Arabic (600 seul, titres de l'identité du produit), par `next/font`, `preload: false`, `display: "swap"`, servies par notre site. La mise en page `(app)` déclare les six variables (`ALL_FONT_VARIABLES`) ; seule la famille du jeu affiché est téléchargée. Licences : OFL pour les six familles, vérifié le 15/12/2026 dans les fiches `METADATA.pb` du dépôt google/fonts.
- **Palette et polices de Tailwind vidées** (CA7) : `--color-*: initial`, `--font-*: initial` dans `@theme` (les graisses `font-semibold` restent : autre espace de noms, vérifié dans le CSS construit).
- **Page d'exemple** (CA8) : `/exemples/elements-de-base?theme=night-saffron` (`ink`, `brand` ; `clay` par défaut et pour toute valeur inconnue). Choix par l'adresse **seulement sur cette page interne**, toujours absente en production. Le lien de langue garde le jeu.

### Mesures
- **Polices transférées** (Chromium, page d'exemple, en-têtes compris) :

| Jeu | fr | ar |
|---|---|---|
| A Argile (Cairo) | 2 fichiers, 64,2 Ko | 2 fichiers, 64,2 Ko |
| B Nuit et safran (Readex Pro) | 2 fichiers, 54,2 Ko | 2 fichiers, 54,2 Ko |
| C Encre | Plex Sans : 1 fichier, 40,0 Ko | Plex Sans Arabic : 4 fichiers, **98,8 Ko** |
| Identité du produit | Fraunces : 1 fichier, 18,4 Ko | Noto Naskh Arabic : 2 fichiers, 68,5 Ko |

  Cairo, Readex Pro et Plex Sans sont servies en police variable par Google (un fichier pour 400 et 600) ; Plex Sans Arabic n'existe qu'en graisses fixes (un fichier par graisse et par alphabet).
- **Seuil du budget** : 100 Ko inscrit dans le test, **à confirmer par l'architecte** (je n'ai pas pu le consulter). Encre en arabe est à 98,8 Ko, juste sous le seuil.
- **Une seule famille partout**, y compris Encre en arabe : Plex Sans Arabic contient aussi les lettres latines de Plex Sans, donc Plex Sans n'est pas téléchargée dans une page arabe (le ticket en prévoyait deux). Les pages arabes d'Encre utilisent seulement Plex Sans Arabic (`[data-theme="ink"]:lang(ar)`).
- **Police la plus large** (CA9) : **B « Nuit et safran » (Readex Pro)**, en fr comme en ar (libellé long sur une ligne à 16 px : fr 742 px contre 625 à 684 ; ar 630 px contre 517 à 565). Elle sert aux essais à 200 % des écrans suivants, comme le prévoyait l'ADR 007.

### Fichiers modifiés
- `apps/web/src/styles/themes/night-saffron.css`, `ink.css`, `brand.css` (nouveaux) ; `clay.css` (commentaires).
- `apps/web/src/styles/themes/theme-sets.ts` (identifiants des jeux, couleurs de barre), `css-tokens.ts` (lecture des jetons), `contrast.ts` (formule WCAG 2) : nouveaux.
- `apps/web/src/components/theme-scope.tsx` (nouveau).
- `apps/web/src/fonts.ts` (six familles), `apps/web/src/app/globals.css` (imports, palette vidée), `apps/web/src/app/(app)/layout.tsx` (variables des six polices).
- `apps/web/src/app/(app)/exemples/elements-de-base/page.tsx` : `ThemeScope`, jeu choisi par `?theme=`, et le mot « Chargement… » peut passer à la ligne (il débordait à 320 px / 200 % avec Readex Pro).
- Tests unitaires : `apps/web/src/styles/themes/theme-tokens.test.ts` (complétude CA5 : chaque jeu = liste de référence, liste = `@theme`, couleurs communes une fois ; contrastes CA6 ; couleur de barre), `apps/web/src/no-hardcoded-colors.test.ts` (CA7).
- Tests e2e : `e2e/tests/themes.spec.ts` (nouveau), `e2e/tests/captures-themes.spec.ts` (nouveau, ne tourne que si `CAPTURES_DIR` est donné), `e2e/tests/support/page-checks.ts` (axe et mise en page, sortis de `elements-de-base.spec.ts`, qui les importe désormais ; aucun test changé).

### Paires de contraste vérifiées (CA6)
Pour chaque jeu, texte ≥ 4,5:1 : texte sur fond, surface, fond du menu, sélection douce ; texte secondaire sur fond, surface, fond du menu ; texte sur l'action et sur son survol ; texte de marque sur fond, surface, fond du menu, sélection douce ; texte sur accent ; pastille d'initiales ; jour en cours ; framboise sur fond et surface ; texte sur fond d'erreur et de réussite. Non-texte ≥ 3:1 : bord des champs sur fond, surface, fond du menu ; focus sur fond et surface ; action pleine sur fond et surface. Couleurs communes vérifiées une fois (statuts, danger). Tout passe ; un échec nomme le jeu et la paire.

### Résultat de la suite (15/12/2026)
- `pnpm check` : vert. Tests unitaires et d'intégration : racine 55, i18n 22, domain 171, db 88, web 56 (37 avant, +19) = **392 réussis**.
- `E2E_PORT=3170 pnpm test:e2e` : **209 réussis, 63 sautés, 0 échec** (avant : 102 réussis, 2 sautés). Sautés : captures sans `CAPTURES_DIR` (32), mesures de polices hors Chromium téléphone (27), mesure de largeur dans WebKit (2), Tab sous Safari (2, existant).

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e`.
2. Tests ciblés : `pnpm --filter @rdv/web test theme-tokens.test.ts` ; `pnpm --filter @rdv/e2e exec playwright test themes` (après `pnpm build`).
3. À l'œil : `pnpm dev`, puis `/exemples/elements-de-base?theme=clay` (ou `night-saffron`, `ink`, `brand`), en fr et en ar avec le lien de langue.
4. Captures : `CAPTURES_DIR=<dossier> pnpm --filter @rdv/e2e exec playwright test captures-themes --project=chromium-phone --project=chromium-desktop`. Faites le 15/12/2026 dans `docs/captures/032-a/` (dossier non versionné) : 4 jeux × fr/ar × téléphone/ordinateur, plus 320 px à 200 % pour chaque jeu et chaque langue (24 images). **À faire valider par le porteur.**

### Points d'attention pour la revue
- **Accent et jour en cours de l'identité du produit** : non dessinés par le designer (aucune page du produit n'a d'agenda). Valeurs reprises du modèle d'Argile (accent = lilas pâle / prune ; jour en cours = prune plein / blanc), à confirmer par le designer.
- **Budget 100 Ko** : à confirmer par l'architecte ; Encre en arabe est à 98,8 Ko sur la page d'exemple. Pistes s'il faut gagner : une seule graisse de Plex Sans Arabic sur les pages client.
- **Proposition (non faite)** : en français, le mot « العربية » du lien de langue fait télécharger le fichier arabe de la police du thème (A : +30,7 Ko, B : +22,8 Ko) pour un seul mot. L'écrire dans la police du système ramènerait A et B à un seul fichier sur les pages en français. C'est un changement visible d'un élément de base validé : au designer et à l'architecte de décider. Dans Encre en français, ce mot est déjà en police du système (Plex Sans n'a pas de lettres arabes).
- `subsets` de `next/font` ne règle que le préchargement : Next déclare tous les alphabets de chaque famille, et le navigateur ne télécharge que ceux des caractères affichés (vérifié dans le CSS construit et par le test réseau).
- La page « introuvable » (`global-not-found.tsx`) reste en Argile : son passage à l'identité du produit est prévu au 032-b (décision du 15/12/2026 au ticket 039).
- Le fond de `<html>` autour du bloc `ThemeScope` n'a pas la couleur du thème (visible seulement en tirant la page au-delà du bord sur téléphone) : à voir au 032-b, qui pose le thème sur les mises en page.
- **Non vérifié sur appareil** (téléphone Android du porteur) ; rendu quand le téléphone assombrit lui-même les pages, non vérifié.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
