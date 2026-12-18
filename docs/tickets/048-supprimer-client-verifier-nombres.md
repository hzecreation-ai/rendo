# Ticket 048 — Supprimer un client : vérifier les nombres au moment du « Oui »

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 035 (fusionné)
- **Besoins** : PRO-6
- **Recette PO** : requise
- **Branche** : `fix/048-supprimer-client-verifier-nombres`

## Besoin (porteur)
Réserve de la recette PO du ticket 035 (18/12/2026) : une réservation arrivée entre l'ouverture de l'encadré et « Oui » est effacée sans être annoncée. Le client vient de recevoir la confirmation de sa réservation et personne ne l'a prévenu.

## Objectif
L'encadré dit toujours la vérité au moment où le professionnel confirme.

## Critères d'acceptation
- CA1 : l'encadré envoie avec « Oui » le nombre de rendez-vous à venir qu'il affichait ; le serveur le recompte sous le verrou des réservations, dans la même transaction.
- CA2 : si le nombre a changé, **rien n'est supprimé** ; l'encadré reste ouvert avec les nouveaux nombres et une ligne en tête, annoncée au lecteur d'écran : `proClient.deleteConfirm.changed` = « Un rendez-vous vient d'être réservé. Vérifiez, puis confirmez de nouveau. » / « تم حجز موعد للتو. تحقّقوا ثم أكّدوا من جديد. » (arabe à relire par un locuteur natif).
- CA3 : sans JavaScript, même règle (la page de confirmation se réaffiche avec les nouveaux nombres).
- CA4 : un rendez-vous passé, annulé ou terminé entre-temps ne bloque pas (seul le nombre « à venir » est comparé) ; double envoi toujours sans effet en plus.
- CA5 : test d'intégration (réservation insérée entre l'affichage et l'envoi → rien d'effacé) et e2e fr et ar.

## Réalisation

## Revue + QA

## Recette PO

## PR
