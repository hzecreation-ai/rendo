# Ticket 032 — Les thèmes : chaque professionnel a sa page à son image (fiche parent)

- **Statut** : terminé — tous les sous-tickets fusionnés dans develop (032-a PR #15, 032-b PR #19, 032-z PR #75)
- **Besoins** : décision 19 du porteur ; principe « Multi site » de `CLAUDE.md` ; périmètre point 7 ; accessibilité « courante » ; architecture parties 4, 5.2 (`Professional.theme`), 7, 11
- **ADR** : 007 (thèmes du professionnel, identité du produit et page de présentation)

## Besoin (porteur)
« Chaque pro doit avoir sa propre identité en personnalisant sa page ! Du coup je pense [que] toutes ces directions proposées doivent être au choix via un menu thème. » ; « De son outil en entier, [...] tous ses menus ! Et ce thème est appliqué aussi à ses clients ! » ; « en attribuant un thème par défaut (direction A) pour ensuite donner au pro [la possibilité] de modifier le thème » (décision 19).

## Ce que tu pourras faire à la fin
Dans tes Réglages, tu ouvres « Thème », tu vois tes pages dans les trois thèmes (« Argile », « Nuit et safran », « Encre ») et tu choisis le tien. Tout ton espace change aussitôt, et tes clients voient ta page de réservation, leurs rendez-vous et la visio dans ce même thème. Un nouveau compte commence avec « Argile ». Les pages du produit (présentation, connexion, confidentialité) gardent l'identité du produit.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Statut |
|---|---|---|---|---|
| 032-a | Les trois thèmes et l'identité du produit : jetons, polices, mécanisme `data-theme`, tests de contraste et de polices | rien (caché : tout le monde voit le thème A) | M | à faire |
| 032-b | Le thème suit le professionnel : lu par le serveur pour son espace et pour les pages de ses clients ; identité du produit ailleurs ; un professionnel de démonstration par thème | rien (caché : chaque compte est en A, personne ne peut en changer) | S | à faire |
| 032-z | **Rendre visible** : menu « Thème » (écran P10) dans les Réglages | le professionnel choisit son thème | S | à faire |

## Comment la fonction reste cachée
- Tant que 032-z n'est pas fusionné, aucun écran ne permet de changer `Professional.theme` : tous les comptes restent en `CLAY` (A), valeur par défaut posée en base (ticket 002).
- Les thèmes B et C n'existent que dans les données de démonstration (un professionnel fictif par thème) et sur la page d'exemple interne, absente en production (ticket 007).
- Test : aucune route ni action serveur ne modifie `theme` avant 032-z.

## Décisions communes à tous les sous-tickets
- 2026-12-14, architecte : mécanique fixée par l'ADR 007 (proposée) : variables CSS sémantiques, un jeu de valeurs par thème sous `[data-theme="clay" | "night-saffron" | "ink" | "brand"]`, attribut posé par le serveur ; polices servies par notre site, sans préchargement, une seule famille téléchargée par page ; colonne `Professional.theme` (`CLAY`, `NIGHT_SAFFRON`, `INK`), défaut `CLAY`.
- 2026-12-14, architecte : stratégie de test de l'ADR 007 : contrastes et complétude des jetons testés une fois pour tous les écrans ; puis, pour chaque écran, comportement testé dans le thème A, 6 captures en matrice réduite, axe dans les trois thèmes.
- 2026-12-14, architecte : les valeurs (couleurs, polices, arrondis, ombres, épaisseur des icônes) viennent du **système de thèmes du designer**, validé par le porteur ; aucune valeur n'est inventée par le développeur.

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »).
