# Ticket 006 — Essai : notifications, caméra et micro dans l'appli Android

- **Statut** : à faire
- **Taille** : M
- **Étape** : 2 — Premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001 ; site accessible en HTTPS depuis le téléphone : 005 (recommandé) ou tunnel temporaire (voir « Questions au porteur »)
- **Besoins** : précision « notification sur le téléphone du professionnel » ; périmètre points 5 et 7 ; architecture parties 7.2 (notifications), 12.2, 13.2 (deux doutes à lever) ; ADR 001
- **Recette PO** : sans objet
- **Branche** : `feature/006-essai-appli-android` (branche d'essai : **jamais fusionnée** ; seules les conclusions sont gardées)

## Besoin (porteur)
« Le pro […] utilise aussi l'app mobile quand il est en dehors du bureau » (décision 15.2) ; « Notification sur le téléphone du professionnel quand un client réserve, confirme ou annule » (décision 17.8).

## Objectif
Avant de construire les notifications et l'appli Android, prouver sur le vrai téléphone Android du porteur que, dans une appli Trusted Web Activity générée par Bubblewrap :
1. une notification Web Push envoyée par le serveur s'affiche (délégation de notifications de la TWA), appli fermée comprise ;
2. la caméra et le micro peuvent être autorisés et s'affichent dans une page de l'appli (aperçu local suffisant ; une vraie salle LiveKit si un projet LiveKit d'essai existe, sinon un serveur LiveKit local de développement).

## Critères d'acceptation
- [ ] CA1 : page d'essai minimale (non traduite, sans design) : bouton « s'abonner aux notifications », bouton « afficher la caméra et le micro ».
- [ ] CA2 : appli d'essai générée par Bubblewrap 1.28.1, signée avec une clé **d'essai** jetable (jamais la clé de publication du porteur), lien site ↔ appli vérifié (`/.well-known/assetlinks.json`), installée directement sur le téléphone du porteur (pas par le Play Store).
- [ ] CA3 : résultat noté pour chaque cas : notification reçue appli ouverte / en arrière-plan / fermée ; demande d'autorisation des notifications ; caméra avant, micro, autorisation refusée puis redonnée.
- [ ] CA4 : version de JDK et de SDK Android demandée par Bubblewrap 1.28.1 notée (point 13.2).
- [ ] CA5 : les clés VAPID d'essai sont générées localement, gardées hors du dépôt, et supprimées à la fin de l'essai.
- [ ] CA6 : conclusion écrite dans la partie « Réalisation » : « ça marche », « ça marche avec telle limite » ou « ça ne marche pas » pour chacun des deux doutes ; l'architecte met à jour la partie 13.2 de l'architecture et, si besoin, propose un plan B au porteur.
- [ ] CA7 : rien ne reste en ligne après l'essai : si la recette sert, la branche d'essai y est déployée à la main puis la recette revient sur `develop` ; si un tunnel sert, il est fermé. La page d'essai n'est pas fusionnée dans `develop`.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone Android du porteur
- [x] Hors ligne / réseau lent : notification reçue sur réseau mobile, appli fermée
- [x] États vide, chargement, erreur : autorisation refusée
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel hors du bureau, sur réseau mobile

## Textes exacts
Aucun (page d'essai).

## Hors périmètre
- Les vraies notifications (ticket 024) et la vraie appli Android (ticket 025).
- L'iPhone (le professionnel sur iPhone passe par le site ajouté à l'écran d'accueil ; essai iPhone au ticket 022-z pour la visio).

## Questions au porteur
- Pour cet essai, le site doit être joignable en HTTPS depuis ton téléphone pendant quelques heures. *Recommandation : utiliser l'environnement de recette (ticket 005), qui servira ensuite à toutes tes vérifications. Autre possibilité, si tu veux faire l'essai avant d'ouvrir Render : un « tunnel » temporaire (un lien provisoire vers l'ordinateur de travail, fermé juste après l'essai), qui demande ton accord car il rend la page visible de l'extérieur.* **Par défaut : la recette (005).**

## Décisions

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
