# Ticket 007 — Français et arabe, mise en page et éléments de base

- **Statut** : à faire
- **Taille** : M
- **Étape** : 3 — Le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 001 ; identité visuelle validée par le porteur (`docs/design/`) ; composants de base décrits par le designer (boutons, champs, messages)
- **Besoins** : périmètre point 7 (français et arabe) ; règle de conception 3 ; accessibilité « courante » ; architecture parties 2, 3.3, 7, 10 ; ADR 001
- **Recette PO** : requise (textes communs, choix de langue)
- **Branche** : `feature/007-langues-mise-en-page`

## Besoin (porteur)
« Français et arabe dès le lancement » (décision 13.5) ; « Vouvoiement partout » (décision 15.4) ; « une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser » (décision 7).

## Objectif
Chaque écran futur s'appuie sur une base commune : langue `fr` ou `ar` (droite à gauche) choisie et retenue, couleurs et polices de l'identité visuelle, et quelques éléments accessibles réutilisables. Aucun écran métier dans ce ticket.

## Critères d'acceptation
- [ ] CA1 : next-intl configuré dans `apps/web` avec `fr` et `ar` ; `<html lang dir>` posé par le serveur ; langue choisie retenue (cookie) ; langue proposée au premier passage selon le navigateur, `fr` par défaut.
- [ ] CA2 : messages dans `packages/i18n`, **un fichier par écran** (espace de noms), en `fr` et `ar`, pour que deux tickets menés en parallèle n'écrivent pas dans le même fichier ; test qui échoue si une clé existe dans une langue et pas dans l'autre.
- [ ] CA3 : couleurs, polices (dont une police arabe lisible), tailles et espacements de l'identité visuelle traduits en réglages Tailwind ; propriétés logiques seulement (début / fin), aucune marge gauche / droite physique (règle de lint ou test).
- [ ] CA4 : éléments de base : bouton principal, bouton secondaire, champ de saisie avec étiquette et message d'erreur, message d'information, sélecteur de langue ; zones à toucher ≥ 48 px ; contrastes conformes à l'identité visuelle ; noms lisibles par les lecteurs d'écran.
- [ ] CA5 : page d'exemple interne (non liée depuis le produit, absente en production) qui montre ces éléments en `fr` et `ar`, pour la revue et la recette.
- [ ] CA6 : police agrandie à 200 % : rien n'est coupé ni superposé sur la page d'exemple (test Playwright avec capture en format téléphone et ordinateur, `fr` et `ar`).
- [ ] CA7 : contrôle axe sans violation critique ou sérieuse ; navigation au clavier avec contour de focus visible.
- [ ] CA8 : tests automatiques ajoutés ; suite complète verte ; captures `fr` / `ar`, téléphone / ordinateur jointes à la PR et validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (seulement si l'identité visuelle validée en prévoit deux)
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
Aucune (l'identité visuelle est validée avec le designer).

## Décisions

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
