# Ticket 049 — Nom et métier : champ qui s'agrandit à 200 % (P2 et P11)

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 034 (fusionné)
- **Besoins** : accessibilité « courant »
- **Recette PO** : requise
- **Branche** : `fix/049-champ-nom-metier-qui-grandit`

## Besoin (porteur)
Réserve de la recette PO du ticket 034 (18/12/2026) : à 320 px et police à 200 %, le nom long défile dans son champ (on ne voit que « Professionne… »), ce qui gêne pour repérer une faute de frappe. P2 et P11 partagent le même composant : à corriger ensemble.

## Objectif
Le nom et le métier se lisent en entier dans leur champ, même avec une police très agrandie.

## Critères d'acceptation
- CA1 : à 320 px et police à 200 %, fr et ar, un nom de 60 caractères et un métier de 80 caractères se lisent **en entier** dans leur champ (le champ passe à la ligne et grandit), sans défilement de côté de la page.
- CA2 : la touche Entrée **n'ajoute pas** de retour à la ligne : elle envoie le formulaire, comme aujourd'hui ; un retour à la ligne collé est remplacé par une espace.
- CA3 : mêmes règles qu'aujourd'hui (2 à 60 / 0 à 80, espaces retirés, `dir="auto"`, compteur, erreurs, `aria-describedby`) ; un seul composant pour P2 et P11.
- CA4 : à taille normale, rendu inchangé (une ligne) ; axe sans violation sérieuse dans les trois thèmes ; captures 320 px / 200 % fr et ar avant et après.

## Réalisation

## Revue + QA

## Recette PO

## PR
