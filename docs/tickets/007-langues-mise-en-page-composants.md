# Ticket 007 — Français et arabe, mise en page et éléments de base

- **Statut** : en cours
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 001 ; système de thèmes du designer validé par le porteur, au moins le thème A « Argile » (`docs/design/`) ; composants de base décrits par le designer (boutons, champs, messages)
- **Besoins** : périmètre point 7 (français et arabe) ; règle de conception 3 ; accessibilité « courante » ; décision 19 (thèmes) ; architecture parties 2, 3.3, 4, 7, 10 ; ADR 001, 007
- **Recette PO** : requise (textes communs, choix de langue)
- **Branche** : `feature/007-langues-mise-en-page`

## Besoin (porteur)
« Français et arabe dès le lancement » (décision 13.5) ; « Vouvoiement partout » (décision 15.4) ; « une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser » (décision 7).

## Objectif
Chaque écran futur s'appuie sur une base commune : langue `fr` ou `ar` (droite à gauche) choisie et retenue, **jetons sémantiques** (noms de rôle des couleurs, police, arrondis, ombres) avec les valeurs du thème A « Argile », et quelques éléments accessibles réutilisables. Les thèmes B, C et l'identité du produit s'ajoutent au ticket 032-a sans toucher aux éléments. Aucun écran métier dans ce ticket.

## Critères d'acceptation
- [ ] CA1 : next-intl configuré dans `apps/web` avec `fr` et `ar` ; `<html lang dir>` posé par le serveur ; langue choisie retenue (cookie) ; langue proposée au premier passage selon le navigateur, `fr` par défaut.
- [ ] CA2 : messages dans `packages/i18n`, **un fichier par écran** (espace de noms), en `fr` et `ar`, pour que deux tickets menés en parallèle n'écrivent pas dans le même fichier ; test qui échoue si une clé existe dans une langue et pas dans l'autre.
- [ ] CA3 : jetons **sémantiques** du système de thèmes (noms en anglais, par ex. `--color-primary`, `--radius-card`, `--font-body`) déclarés dans `@theme` sans `inline`, avec les valeurs du thème A dans `styles/themes/clay.css` sous `[data-theme="clay"]` (ADR 007) ; les éléments n'utilisent que ces noms de rôle, jamais une couleur en dur ; police du thème A (Cairo) servie par notre site selon l'ADR 007 (`next/font`, `preload: false`, `display: 'swap'`, latin et arabe, deux graisses) ; tailles et espacements du designer ; propriétés logiques seulement (début / fin), aucune marge gauche / droite physique (règle de lint ou test).
- [ ] CA4 : éléments de base : bouton principal, bouton secondaire, champ de saisie avec étiquette et message d'erreur, message d'information, sélecteur de langue ; zones à toucher ≥ 48 px ; contrastes conformes à l'identité visuelle ; noms lisibles par les lecteurs d'écran.
- [ ] CA5 : page d'exemple interne (non liée depuis le produit, absente en production) qui montre ces éléments en `fr` et `ar`, pour la revue et la recette.
- [ ] CA6 : police agrandie à 200 % : rien n'est coupé ni superposé sur la page d'exemple (test Playwright avec capture en format téléphone et ordinateur, `fr` et `ar`).
- [ ] CA7 : contrôle axe sans violation critique ou sérieuse ; navigation au clavier avec contour de focus visible.
- [ ] CA8 : tests automatiques ajoutés ; suite complète verte ; captures `fr` / `ar`, téléphone / ordinateur jointes à la PR et validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (seulement si l'identité visuelle validée en prévoit deux)
- [x] Thème A « Argile » seulement ; les trois thèmes et l'identité du produit au ticket 032-a (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : champ en erreur, bouton en cours d'envoi
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : libellés longs en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : lisible en plein jour sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent : polices et styles légers (pas de police téléchargée inutile)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `common.language.fr` | à fixer par le PO | ☐ |
| `common.language.ar` | à fixer par le PO | ☐ |
| `common.language.label` | à fixer par le PO (fr, ar) | ☐ |
| `common.error.generic` | à fixer par le PO (fr, ar) | ☐ |
| `common.loading` | à fixer par le PO (fr, ar) | ☐ |

## Hors périmètre
- Anglais (plus tard si besoin, décision 13.5).
- Les écrans eux-mêmes (tickets suivants).

## Questions au porteur
Aucune (le système de thèmes est validé avec le designer).

## Décisions
- 2026-12-14, architecte : depuis la décision 19, l'« identité visuelle » devient trois thèmes au choix du professionnel et une identité du produit. Ce ticket pose la base avec le thème A seulement (thème par défaut) ; le ticket 032-a ajoute B, C et l'identité du produit (ADR 007).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
