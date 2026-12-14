# Ticket 032-z — Rendre visible les thèmes : menu « Thème » dans les Réglages (écran P10)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : 032
- **Dépendances** : 032-a, 032-b, 020 ; 014 (page du lien, pour l'aperçu) ; maquette de l'écran P10 validée
- **Besoins** : décision 19 ; règle de conception 3 ; architecture partie 7.2 (P10) ; ADR 007
- **Recette PO** : requise (textes, noms des thèmes affichés)
- **Branche** : `feature/032-z-menu-theme`

## Besoin (porteur)
« Toutes ces directions proposées doivent être au choix via un menu thème. L'idée est présentée d'une manière simple ! » (décision 19).

## Objectif
Depuis ses Réglages, le professionnel ouvre « Thème », voit les trois thèmes avec un aperçu de sa page, en choisit un et enregistre ; tout son espace et les pages de ses clients changent aussitôt.

## Critères d'acceptation
- [ ] CA1 : entrée « Thème » dans P9 ; écran P10 conforme à la maquette : trois choix (A « Argile », B « Nuit et safran », C « Encre ») avec un aperçu rendu dans chaque thème (chaque aperçu sous son propre `ThemeScope`) ; thème actuel indiqué ; une action principale « Enregistrer ».
- [ ] CA2 : enregistrement : `Professional.theme` mis à jour pour le professionnel connecté seulement (test « A ne peut pas changer le thème de B ») ; valeur hors liste refusée.
- [ ] CA3 : effet immédiat : l'espace du professionnel s'affiche dans le nouveau thème ; cache des pages de ses clients invalidé, `/{slug}` s'affiche dans le nouveau thème à l'ouverture suivante (test de bout en bout).
- [ ] CA4 : aucun rendez-vous, aucun lien, aucun texte n'est modifié par un changement de thème.
- [ ] CA5 : choix utilisable au clavier et au lecteur d'écran (groupe de boutons radio étiqueté) ; le choix n'est pas porté par la couleur seule (nom du thème écrit).
- [ ] CA6 : la fonction devient visible : le test « aucune route ne modifie le thème » de la fiche parent est remplacé par les tests de ce ticket.
- [ ] CA7 : tests automatiques (Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur ; essai sur l'appareil du porteur en recette : il change de thème et ouvre sa page sur son téléphone.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : enregistrement qui échoue sans perdre le choix
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom du professionnel très long dans les aperçus
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proSettings.theme` (entrée dans les Réglages) | à fixer par le PO (fr, ar) | ☐ |
| `proTheme.title` / `proTheme.intro` | à fixer par le PO | ☐ |
| `proTheme.name.clay` / `.nightSaffron` / `.ink` (« Argile », « Nuit et safran », « Encre ») | à fixer par le PO (noms du designer, traduction arabe) | ☐ |
| `proTheme.current` | à fixer par le PO | ☐ |
| `proTheme.save` / `proTheme.saved` | à fixer par le PO | ☐ |

## Hors périmètre
- Choix libre des couleurs et des polices, logo, thème sombre (partie 13.4 de l'architecture).
- Choix du thème pendant l'inscription : un nouveau compte reçoit A (décision 19.2) ; le parcours « prêt en deux minutes » ne s'allonge pas.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : placé à l'étape 7 avec les Réglages (020), dont il dépend ; il peut être développé plus tôt, en même temps que 020, pour occuper une attente.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
