# Ticket 032-a — Les trois thèmes et l'identité du produit : jetons, polices et mécanisme

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #15)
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
- 2026-12-15, architecte, après la revue + QA (détail : ADR 007, « Complément du 2026-12-15 ») :
  1. **Budget de polices : 100 Ko par page, confirmé, mesuré sur le corps des fichiers seulement** (sans les en-têtes HTTP, qui dépendent de l'hébergeur). Pas de marge à 110 Ko : la page d'exemple charge déjà les quatre fichiers de Plex Sans Arabic, donc un vrai écran ne peut dépasser qu'en ajoutant un alphabet, et ça, le test doit le signaler. La graisse 600 de Plex Sans Arabic est gardée (sans elle, faux gras dans Encre en arabe). Un échec futur se tranche par l'architecte, jamais en relevant le seuil sans décision écrite. **Retouche dans ce ticket** (`e2e/tests/themes.spec.ts`) :
     - ligne 102 : `bytes: sizes.responseBodySize + sizes.responseHeadersSize,` devient `bytes: sizes.responseBodySize,` ;
     - ligne 32 (commentaire) : « Budget de polices par page : corps des fichiers, sans en-têtes HTTP (ADR 007, complément du 2026-12-15) » ; ligne 33 `FONT_BUDGET_BYTES = 100 * 1024` inchangée ;
     - noter dans « Réalisation » les poids ainsi mesurés (corps seuls) par jeu et par langue.
  2. **Encre en arabe : une seule famille** (Plex Sans Arabic) : écart au CA4 accepté et désormais la règle. Actée dans `docs/design/themes.md` partie 7 (point 8), l'ADR 007 et l'architecture (partie 11).
  3. **Nom de l'autre langue en police du système** (avis du designer du 2026-12-15) : confirmé, avec une variable commune `--font-system` dans `common.css` (pas un jeton par thème) ; **fait au 032-b**, rien à changer ici.
  4. Reportés au **032-b** : composant de chargement commun (icône + texte qui passe à la ligne), fond de `<html>` aux couleurs du jeu, vérification « un seul `ThemeScope` par page ».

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

## Revue + QA (15/12/2026)

**Verdict : vert.** Les quatre jeux sont complets et conformes à `themes.md` et à la maquette, les garde-fous échouent quand on casse le code, la suite complète passe ; trois points restent à trancher par l'architecte et le designer (aucun ne bloque la fusion).

### Suite complète
- `pnpm install --frozen-lockfile`, `pnpm check` : vert (format, lint, types, build). Tests unitaires et d'intégration : racine 55, i18n 22, domain 171, db 88, web 56 = **392 réussis**, 0 échec.
- `E2E_PORT=3180 pnpm test:e2e` : avant l'ajout QA **209 réussis, 63 sautés, 0 échec** (mêmes chiffres que le développeur) ; après l'ajout QA **212 réussis, 60 sautés, 0 échec**.
- Sauts vérifiés un par un : captures sans `CAPTURES_DIR` (32, voulu) ; mesure des polices hors Chromium téléphone (24, justifié : Playwright ne donne la taille transférée que dans Chromium, et le format ordinateur donnerait les mêmes fichiers) ; mesure de largeur dans WebKit (2, simple relevé) ; Tab sous Safari (2, existant au 007). **Un saut n'était pas justifié** : « polices pas encore arrivées » (3 projets) ne dépend pas de la mesure du réseau ; sorti du bloc par la QA, il passe dans les quatre projets, Safari compris.

### Critères d'acceptation
- CA1 : ✅ quatre fichiers sous `[data-theme="…"]`, 32 jetons chacun ; valeurs de B et C relues une à une contre `themes.md` partie 3, valeurs de `brand` contre la planche « brand » de `elements-de-base.html` : identiques. Couleurs communes une seule fois (`common.css`).
- CA2 : ✅ `ThemeScope` composant serveur, sans `"use client"` ni script ; e2e : HTML reçu porte `data-theme` et une seule balise `theme-color` dans `<head>`, couleurs et arrondis appliqués avec JavaScript coupé ; valeur inconnue → `clay`.
- CA3 : ✅ six familles par `next/font`, `preload: false`, `display: "swap"`, 400 et 600 (600 seul pour les titres de l'identité) ; fichiers servis par notre site (test d'origine) ; licences OFL notées et datées dans `fonts.ts`. Polices bloquées : texte lisible (T-08, quatre projets).
- CA4 : ✅ une famille par jeu et par langue, mesures refaites identiques ; seuil 100 Ko inscrit, **à confirmer par l'architecte** (voir plus bas). Écart assumé : Encre en arabe n'utilise qu'une famille au lieu de deux.
- CA5 : ✅ complétude par jeu, liste = `@theme`, couleurs communes ; contre-épreuves rouges.
- CA6 : ✅ 20 paires de texte et 7 de non-texte par jeu, couleurs communes une fois ; un échec nomme le jeu et la paire (vu en contre-épreuve).
- CA7 : ✅ `--color-*: initial` et `--font-*: initial` ; CSS construit vérifié (`font-semibold`, `border-transparent` toujours générés, aucune palette par défaut) ; garde-fou contre les couleurs en dur rouge en contre-épreuve.
- CA8 : ✅ page d'exemple dans les quatre jeux, `fr` et `ar` ; choix par l'adresse limité à cette page, valeur filtrée par liste blanche (`isThemeSet`), donc pas d'injection dans le lien de langue.
- CA9 : ✅ e2e à 320 px / 200 %, quatre jeux × deux langues, et captures relues ; police la plus large : Readex Pro (B), confirmé par la mesure (fr 742 px, ar 630 px).
- CA10 : ✅ axe sans violation critique ou sérieuse dans les quatre jeux × deux langues × quatre projets ; 24 captures relues ; **validation du porteur sur les captures encore à faire**.

### Conditions de vérification
- Quatre jeux : ✅ ; police agrandie : ✅ (simulée à 200 %) ; petit écran et ordinateur : ✅ ; polices pas arrivées : ✅ ; français et arabe : ✅ ; contrastes en plein jour : ✅ (calculés) ; une seule police téléchargée : ✅ ; thème sombre, états vide / erreur / chargement : sans objet.

### Captures (`docs/captures/032-a/`, 24 images)
Relues : couleurs, arrondis et polices justes dans les quatre jeux ; arabe bien de droite à gauche, trait des messages du bon côté ; titres de l'identité du produit en Fraunces, sections en police du système comme prévu. Défauts visibles, tous à 320 px / 200 % seulement (mineurs) :
- le bouton « Enregistrement… » se coupe au milieu du mot (« Enregistr / ement… ») en B et dans d'autres jeux : comportement du bouton depuis le 007 (coupure des mots), inévitable à cette taille, mais à faire juger par le designer ;
- « Chargement… » : les points de suspension partent seuls sur la ligne suivante en B (effet de la correction `[overflow-wrap:anywhere]`).

### Revue de code
Bloquant :
- (aucun)

Important :
- `e2e/tests/themes.spec.ts` (seuil `FONT_BUDGET_BYTES`) — Encre en arabe à 98,8 Ko pour un seuil de 100 Ko : 1,2 Ko de marge, en-têtes HTTP compris (ils changeront chez l'hébergeur) et sur une page d'exemple sans chiffres. Le premier vrai écran arabe en Encre risque de faire échouer le test sans régression réelle. **Avis QA** : l'architecte fixe le seuil en sachant cela ; soit mesurer le corps seul avec une marge (par exemple 110 Ko), soit garder 100 Ko et décider dès maintenant la piste « une seule graisse de Plex Sans Arabic » plutôt qu'au premier échec.
- `apps/web/src/app/(app)/exemples/elements-de-base/page.tsx:117` — le débordement de « Chargement… » est corrigé sur la page d'exemple seulement : il n'existe pas encore de composant « chargement » partagé, donc chaque écran qui recopiera ce motif (icône + mot) aura le même débordement en B à 200 %. **Avis QA** : créer un petit composant commun (icône + texte qui passe à la ligne) au premier ticket d'écran qui affiche un chargement, ou au 032-b ; à noter dans ce ticket-là.

Mineur :
- `apps/web/src/no-hardcoded-colors.test.ts` — ne voit pas les couleurs nommées (`color: white`, `style={{ color: "red" }}`) ; les classes `bg-white` n'existent plus, le risque est faible. À compléter si un cas apparaît.
- `apps/web/src/components/theme-scope.tsx` — « un seul `ThemeScope` par page » n'est qu'un commentaire ; le test e2e (une seule balise `theme-color`) ne couvre que la page d'exemple. Acceptable tant que le 032-b pose le thème une seule fois par mise en page.
- Fond de `<html>` hors du bloc du thème : déjà signalé par le développeur, à faire au 032-b.

### Avis QA sur les points ouverts du développeur
- **Seuil de 100 Ko** : voir « Important » ; à l'architecte.
- **Accent et « jour en cours » de l'identité du produit** repris d'Argile (lilas pâle / prune ; prune plein / blanc) : raisonnable, contrastes vérifiés (prune sur lilas 8,7:1), et aucune page du produit n'a d'agenda. À faire confirmer par le designer, sans bloquer.
- **Encre en arabe, une seule famille** : d'accord. IBM Plex Sans Arabic contient les lettres latines dessinées pour aller avec Plex Sans ; l'écart évite un téléchargement et ne change pas l'apparence de façon visible sur les captures. À faire acter par le designer (le ticket et `themes.md` partie 7 parlent de deux familles).
- **« Chargement… » corrigé seulement sur la page d'exemple** : voir « Important ».
- **63 tests sautés** : 60 justifiés, 3 corrigés par la QA (voir « Suite complète »).
- **Proposition « العربية » en police du système** (pages françaises de A et B) : bonne piste, gain de 23 à 31 Ko sur les pages en français ; changement visible d'un élément validé, donc au designer et à l'architecte.

### Petites corrections faites par la QA (commit séparé)
- Aucune correction du code du ticket.

### Tests ajoutés par la QA
- `e2e/tests/themes.spec.ts`, « polices pas encore arrivées (CA3) » : test sorti du bloc de mesure du réseau ; il tourne maintenant dans les quatre projets (commit `test(032-a): police de secours vérifiée dans les quatre navigateurs`).

### Contre-épreuves
- `bg-[#a63d1f]` dans `components/ui/button.tsx` → « aucun fichier de src/ … n'écrit de couleur » rouge (« code hexadécimal « #a63d1f » »).
- `--radius-tag` retiré de `ink.css` → « le jeu « ink » définit exactement les jetons de référence » rouge.
- `--color-text-muted` de B passé à `#9a99b0` → contraste rouge, 3 paires nommées (« night-saffron : --color-text-muted sur --color-bg = 2.60:1 »…).
- Couleur de barre de `brand` changée → test de la barre rouge.
- `--color-extra` ajouté à `@theme` → test de la liste `@theme` rouge.
- `var(--font-cairo)` ajouté au texte courant de `brand`, site reconstruit → test e2e des polices rouge en `fr` et `ar` (« Cairo » reçu en plus).
- Tout annulé, `git diff` vide, site reconstruit avant la suite finale.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur, Chrome) ; vraie taille de texte du système (simulée à 200 %) ; mode sombre forcé par le téléphone.
- Poids des polices dans Safari (non mesurable par Playwright).
- Validation des captures par le porteur (condition de fusion).

## Captures validées par le porteur (15/12/2026)
Le porteur a vu les captures des quatre jeux (Argile, Nuit et safran, Encre, identité du produit), téléphone en français et ordinateur en arabe (`docs/captures/032-a/`) : « Oui, c'est bon ». Toujours **non vérifié sur appareil**.

Retouche du chef de projet après la décision de l'architecte du 2026-12-15 : le budget de polices mesure le corps des fichiers seulement (`e2e/tests/themes.spec.ts`) ; commentaire de `brand.css` mis à jour (accent et jour en cours confirmés par le designer).

## Recette PO (JJ/MM/AAAA)

## PR
