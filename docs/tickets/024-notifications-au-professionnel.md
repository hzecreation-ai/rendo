# Ticket 024 — Notifications au professionnel : réservation, confirmation, annulation

- **Statut** : à faire
- **Taille** : M
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 006 (conclusions de l'essai), 015, 020, 021-d, 021-e, 023 ; identité visuelle validée ; maquette de l'entrée « Notifications » des Réglages et de la demande d'autorisation validée ; clés de notification (VAPID) générées et saisies par le porteur dans la recette
- **Besoins** : précision « notification sur le téléphone du professionnel quand un client réserve, confirme ou annule » ; périmètre point 3 (« il le voit aussitôt ») ; architecture parties 5.2 (`PushSubscription`), 7.2 (notifications, P9), 8.3 ; ADR 001
- **Recette PO** : requise (textes des notifications, moment de la demande d'autorisation)
- **Maquette** : `docs/design/maquettes/notifications.html` et `.md` (designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/024-notifications`

## Besoin (porteur)
« Notification sur le téléphone du professionnel quand un client réserve, confirme ou annule » (décision 17.8).

## Objectif
Le professionnel active les notifications depuis ses Réglages ; il reçoit alors une notification quand un client réserve, confirme depuis le rappel, ou annule (depuis le rappel ou l'écran C4). Un appui sur la notification ouvre le rendez-vous (P6).

## Critères d'acceptation
- [ ] CA1 : interface `PushSender` dans `packages/integrations` (bibliothèque `web-push` 4.0.0) et son faux ; aucun envoi réel en test.
- [ ] CA2 : P9 : entrée « Notifications » ; la demande d'autorisation du navigateur n'est déclenchée que par un geste du professionnel, jamais au chargement ; état affiché (activées, refusées avec la marche à suivre, non disponibles).
- [ ] CA3 : abonnement enregistré (`PushSubscription`) pour l'utilisateur connecté ; plusieurs appareils possibles ; abonnement expiré (réponse 404 ou 410) supprimé.
- [ ] CA4 : envoi déclenché par : réservation (ticket 015), « Je confirme » et « J'annule » (021-d), annulation depuis C4 (021-e) ; jamais pour une action du professionnel lui-même.
- [ ] CA5 : contenu de la notification : sans numéro de téléphone ; nom du client et heure dans le fuseau du professionnel ; langue du professionnel ; appui → P6 du rendez-vous.
- [ ] CA6 : l'envoi ne bloque ni ne fait échouer l'action qui le déclenche (envoi après l'enregistrement, erreurs journalisées).
- [ ] CA7 : essai réel en recette : sur le téléphone Android du porteur (Chrome, puis l'appli du ticket 025 si elle existe), notification reçue écran verrouillé ; sur iPhone avec le site ajouté à l'écran d'accueil si un iPhone est disponible (sinon noté).
- [ ] CA8 : tests (déclencheurs, contenu, abonnement expiré, Playwright `fr` et `ar` sur l'écran de réglage, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) pour l'entrée « Notifications » des Réglages : 6 captures en matrice réduite, axe dans chaque thème (ADR 007) ; icône de la notification : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : téléphone hors réseau puis de retour
- [x] États vide, chargement, erreur : autorisation refusée, navigateur sans notifications
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom de client très long ; 20 réservations en une minute
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel hors du bureau
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proSettings.notifications.title` / `.enable` / `.enabled` / `.denied` / `.unsupported` | à fixer par le PO (fr, ar) | ☐ |
| `push.booked.title` / `push.booked.body` | à fixer par le PO | ☐ |
| `push.confirmed.title` / `push.confirmed.body` | à fixer par le PO | ☐ |
| `push.cancelled.title` / `push.cancelled.body` | à fixer par le PO | ☐ |

## Hors périmètre
- Notifications au client (il est prévenu par WhatsApp).
- Notifications par e-mail ou SMS (non prévues).

## Questions au porteur
Aucune.

## Décisions

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
