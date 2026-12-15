# Ticket 032-a — Les trois thèmes et l'identité du produit : jetons, polices et mécanisme

- **Statut** : à faire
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
- [ ] CA1 : fichiers `styles/themes/clay.css`, `night-saffron.css`, `ink.css`, `brand.css` dans `apps/web`, chacun sous `[data-theme="…"]`, avec **tous** les jetons sémantiques du système du designer (les valeurs A existent déjà depuis le ticket 007) ; couleurs d'état communes.
- [ ] CA2 : composant serveur `ThemeScope` (nom indicatif) qui pose `data-theme` et la couleur de barre du navigateur (`theme-color`) ; aucun script dans le navigateur ; un test prouve que le HTML reçu porte déjà le bon thème (pas de clignotement).
- [ ] CA3 : polices Cairo, Readex Pro, IBM Plex Sans, IBM Plex Sans Arabic (et celle du produit si elle est différente) chargées par `next/font`, servies par notre site, `preload: false`, `display: 'swap'`, latin et arabe, deux graisses (400 et 600) ou police variable si plus légère ; licences vérifiées (date notée) ; chaque jeu fixe `--font-body` (texte courant) et `--font-heading` (grands titres ; égale à `--font-body` dans les trois thèmes ; Fraunces et Noto Naskh Arabic dans l'identité du produit, dont le texte courant reste en police du système, `identite-du-produit.md`).
- [ ] CA4 : test Playwright de réseau : sur la page d'exemple dans chaque jeu et chaque langue, **une seule famille** de police est téléchargée (C en arabe : Plex Arabic et Plex Sans) ; poids transféré noté par jeu et par langue dans « Réalisation » ; seuil du budget (proposition : 100 Ko) confirmé ou corrigé avec l'architecte, puis inscrit dans le test.
- [ ] CA5 : test unitaire de complétude : chaque jeu définit exactement la même liste de jetons. **Liste de référence** : `docs/design/themes.md`, partie 3 (mise à jour le 2026-12-14), soit les couleurs propres au thème, `--radius-control`, **`--radius-button`**, `--radius-slot`, `--radius-tag`, `--radius-card`, `--radius-avatar`, `--shadow-card`, `--nav-active-mark`, `--color-today-*`, **`--font-body`**, **`--font-heading`** ; les couleurs communes de la partie 4 sont définies une fois (`common.css`) et vérifiées une fois. Le test compare aussi cette liste aux jetons déclarés dans `@theme` (`globals.css`) : un jeton déclaré mais absent d'un jeu, ou l'inverse, fait échouer le test.
- [ ] CA6 : test unitaire de contraste (formule WCAG 2) sur les paires déclarées par le designer, pour chaque jeu : texte ≥ 4,5:1 ; bords de champs, cases et contour du focus ≥ 3:1. Un échec indique le jeu et la paire.
- [ ] CA7 : palette et polices par défaut de Tailwind vidées (`--color-*: initial`, `--font-*: initial`) ; test qui refuse un code couleur en dur hors des fichiers de thème.
- [ ] CA8 : la page d'exemple interne du ticket 007 montre les éléments de base dans les quatre jeux, en `fr` et `ar` (toujours absente en production).
- [ ] CA9 : police agrandie à 200 % : sur la page d'exemple, rien n'est coupé dans aucun des quatre jeux (`fr` et `ar`, 320 px) ; le thème dont la police est la plus large est noté (il sert ensuite aux essais à 200 % de chaque écran, ADR 007).
- [ ] CA10 : contrôle axe dans les quatre jeux sans violation critique ou sérieuse ; captures (matrice réduite de l'ADR 007, plus l'identité du produit) jointes à la PR et validées par le porteur ; suite complète verte.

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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
