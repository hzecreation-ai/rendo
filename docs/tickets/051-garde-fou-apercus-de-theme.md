# Ticket 051 — Garde-fou des aperçus de thème (ThemePreviewScope réservé à P10)

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 032-z (fusionné)
- **Besoins** : ADR 007 (complément du 2026-12-18)
- **Recette PO** : sans objet
- **Branche** : `fix/051-garde-fou-apercus-de-theme`

## Besoin (porteur)
Avis de l'architecte sur le 032-z (`docs/revues/2026-12-18-032-z-avis-architecte.md`) : `ThemePreviewScope` est accepté à condition d'être réservé à P10, pour que la règle « un seul `ThemeScope` par page » reste vraie partout ailleurs.

## Objectif
Des tests empêchent d'utiliser les aperçus de thème hors de P10 et d'écrire une règle de thème qui oublierait de les exclure.

## Critères d'acceptation
- CA1 : un test refuse `ThemePreviewScope` ou `data-theme-preview` en dehors de `reglages/theme/`.
- CA2 : un test refuse toute règle CSS `:root:has([data-theme` sans l'exclusion `:not(:where([data-theme-preview]))`.
- CA3 : contre-épreuve écrite dans le ticket (chaque test échoue quand on enfreint la règle).

## Réalisation

## Revue + QA

## PR
