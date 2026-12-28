# Fiches de décision d'architecture (ADR)

Ce dossier contient les **décisions techniques** du projet, une par fichier (`NNN-titre.md`, modèle : `docs/modeles/adr.md`). Elles sont écrites par l'`architecte` : le problème, les options, le choix et pourquoi.

**À ne pas confondre** avec le fichier **`docs/decisions.md`**, un cran plus haut : c'est le **journal des décisions du porteur**, datées, avec ses mots.

| | `docs/decisions.md` (le fichier) | `docs/decisions/` (ce dossier) |
|---|---|---|
| Ce qu'on y trouve | Ce que le porteur a décidé : produit, périmètre, ton, priorités | Comment on le construit : technologie, structure, services |
| Qui écrit | Le chef de projet, avec les mots du porteur | L'architecte |
| Forme | Un seul fichier, une entrée datée par décision | Un fichier par décision (ADR) |

Dernière ADR : [010 — Administration et abonnement](010-administration-et-abonnement.md) (état calculé depuis les dates, administration dans le même site ; proposée le 2026-12-28 ; tickets 059-a à 059-z).

Quand une ADR demande un choix au porteur, sa réponse est notée dans l'ADR (partie « Choix du porteur ») **et** dans le journal `docs/decisions.md`.
