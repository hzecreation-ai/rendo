# Ticket 052 — Règle de lint : les liens de l'espace du professionnel passent par ProgressLink

- **Statut** : en cours
- **Taille** : XS
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 046 (fusionné)
- **Besoins** : ENF (simplicité, réseau mobile faible)
- **Recette PO** : non requise
- **Branche** : `fix/052-lint-progress-link`

## Besoin
Suggestion de la revue + QA du ticket 046, retenue par le PO le 2026-12-18 : un lien Next.js ajouté plus tard dans l'espace du professionnel sans `ProgressLink` n'aurait pas de barre de chargement, et le problème « j'appuie et rien ne bouge » reviendrait en silence. À faire avant le pilote.

## Objectif
Une règle de lint refuse l'import de `next/link` dans `apps/web/src/app/(app)/pro/(espace)/` et renvoie vers `ProgressLink`.

## Critères d'acceptation
- CA1 : `pnpm lint` échoue sur un import de `next/link` dans l'espace du professionnel, avec un message qui cite `ProgressLink`.
- CA2 : `progress-link.tsx` lui-même et les autres parties du site ne sont pas concernés.
- CA3 : contre-épreuve écrite dans la fiche (import ajouté puis retiré).

## Réalisation

## Revue + QA

## PR
