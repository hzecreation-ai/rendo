# Ticket 046 — Indicateur de chargement commun au menu du professionnel

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 019 (fusionné) ; forme de l'indicateur fixée par le designer (planches 3c et 4a à mettre à jour)
- **Maquette** : 2026-12-18 — forme proposée par le designer, **direction A (la barre seule) validée par le porteur le 2026-12-18** : `docs/design/maquettes/indicateur-de-chargement.md` (fine barre de 4 px en haut de la fenêtre, couleur du thème ; l'écran d'avant reste affiché ; plus de squelette au changement d'écran) ; planches refaites : `p7-clients.html` 3c et `p8-fiche-client.html` 4a. Points pour le PO : annonce `common.loading` seulement après 1 s d'attente ; CA3 précisé (même lien sans effet, autre lien = le dernier compte).
- **Besoins** : ENF (simplicité, réseau mobile faible)
- **Recette PO** : requise
- **Branche** : `feature/046-indicateur-de-chargement`

## Besoin (porteur)
Réserve de la recette PO du ticket 019 (18/12/2026). Le professionnel utilise l'appli hors du bureau, sur un réseau mobile parfois faible : appuyer sur « Clients » sans que rien ne bouge pousse à appuyer de nouveau ou à croire l'appli en panne. À faire avant le pilote.

## Objectif
Un signe de chargement commun apparaît dès qu'on change d'écran dans l'espace du professionnel, sans squelette qui bloque la page.

## Critères d'acceptation
- CA1 : après un appui sur une entrée du menu (Agenda, Clients, Votre lien, Réglages) ou sur une ligne de P5, P7 ou P8, un signe de chargement visible apparaît en moins de 200 ms tant que l'écran suivant n'est pas affiché (forme fixée par le designer) ; il est annoncé au lecteur d'écran (`common.loading`, clé existante).
- CA2 : aucun squelette ne remplace l'écran pendant une recherche ou un « Voir plus » ; une fiche introuvable répond toujours 404.
- CA3 : un second appui pendant le chargement ne lance pas une seconde navigation.
- CA4 : sans JavaScript, les pages restent utilisables (pas d'indicateur bloqué).
- CA5 : e2e avec réseau ralenti (Playwright) sur P7 et P8, fr et ar ; essai sur le téléphone Android du porteur en 3G.

## Réalisation

## Revue + QA

## Recette PO

## PR
