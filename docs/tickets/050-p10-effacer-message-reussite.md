# Ticket 050 — P10 : effacer le message de réussite quand le choix change

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 032-z (fusionné)
- **Besoins** : règle de conception 3 (un écran, une action)
- **Recette PO** : requise
- **Branche** : `fix/050-p10-effacer-message-reussite`

## Besoin (porteur)
Réserve de la recette PO du ticket 032-z (18/12/2026), priorité basse : après « Appliquer », cocher une autre carte laisse « Thème … appliqué » au-dessus d'une autre carte cochée et d'un bouton « Appliquer ce thème » : deux messages qui se contredisent en apparence.

## Objectif
Le message de réussite disparaît dès que le choix change.

## Critères d'acceptation
- CA1 : après « Appliquer », cocher une autre carte fait disparaître le message `proTheme.applied`.
- CA2 : recocher la carte du thème actuel ne le fait pas revenir ; « C'est votre thème actuel. » s'affiche comme à l'arrivée.
- CA3 : le focus reste sur la carte cochée (pas de saut de focus quand le message disparaît) ; rien n'est annoncé par le lecteur d'écran à ce moment.
- CA4 : test Playwright `fr` et `ar` ; aucun texte nouveau.

## Réalisation

## Revue + QA

## Recette PO

## PR
