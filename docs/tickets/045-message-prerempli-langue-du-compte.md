# Ticket 045 — Message prérempli de « Votre lien » dans la langue du compte

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 020 (fusionné)
- **Besoins** : PRO-2
- **Recette PO** : requise
- **Branche** : `fix/045-message-prerempli-langue-du-compte`

## Besoin (porteur)
Réserve R1 de la recette PO du ticket 020 (18/12/2026). Le message que le professionnel envoie à ses clients depuis P4 doit suivre la langue choisie sur son compte (`Professional.locale`), comme l'aperçu du lien. Aujourd'hui il suit la langue de l'interface (cookie) : un professionnel qui a changé de langue sur la page de connexion, ou qui utilise un autre navigateur, peut voir un aperçu en français et un message en arabe.

## Objectif
Le message prérempli de P4 est toujours écrit dans la langue du compte, quelle que soit la langue de l'interface.

## Critères d'acceptation
- CA1 : le message prérempli de P4 (bouton WhatsApp et texte à copier) est écrit dans `Professional.locale`, quelle que soit la langue de l'interface.
- CA2 : l'interface de P4 reste dans la langue de l'interface.
- CA3 : test e2e : interface en arabe, compte en français → message en français, aperçu en français ; et l'inverse.

Aucun texte nouveau. Pas de question au porteur.

## Réalisation
<!-- À remplir par le développeur. -->

## Revue + QA
<!-- À remplir par l'agent qa. -->

## Recette PO
<!-- À remplir par le product-owner. -->

## PR
<!-- À remplir. -->
