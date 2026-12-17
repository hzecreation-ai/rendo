# Ticket 022-b — Accès à la salle de visio et comptage des minutes

- **Statut** : en cours
- **Taille** : M
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 004, 021-b, 022-a
- **Besoins** : périmètre point 5 ; décision « rappels et visio inclus dans l'abonnement » (compter l'usage) ; architecture parties 5.2, 6.1 (fenêtre d'accès, compteurs), 8.2, 9.3 ; ADR 003, 005
- **Recette PO** : requise (fenêtre d'accès : 15 min avant, 30 min après)
- **Branche** : `feature/022-b-acces-salle`

## Besoin (porteur)
« Rappels et visio inclus dans l'abonnement du professionnel, jamais facturés au client » (`CLAUDE.md`, décision 13.4) : il faut compter les minutes par professionnel pour fixer un plafond après le pilote.

## Objectif
Le serveur remet un jeton d'accès à la salle d'un rendez-vous en visio seulement pendant la fenêtre d'accès, au client qui présente son lien `JOIN_VIDEO` ou au professionnel connecté ; les minutes passées en salle sont comptées par professionnel.

## Critères d'acceptation
- [ ] CA1 : route serveur « entrer dans la salle » : vérifie le lien `JOIN_VIDEO` (021-b) ou la session du professionnel du rendez-vous ; rendez-vous en mode visio, non annulé, fenêtre ouverte (ticket 004) ; sinon refus avec une raison affichable (trop tôt avec l'heure d'ouverture, à l'heure du Maroc ; terminé, annulé, lien invalide).
- [ ] CA2 : salle créée à la première entrée (nom aléatoire gardé dans `videoRoomName`), 2 participants maximum ; une troisième personne est refusée.
- [ ] CA3 : jeton d'accès court (durée notée), identité « professionnel » ou « client » sans numéro de téléphone ; nom affiché = nom du professionnel ou nom saisi par le client.
- [ ] CA4 : route `/api/webhooks/livekit` : signature vérifiée, idempotence (`ProcessedWebhook`), minutes-participant calculées et enregistrées en `UsageEvent` `VIDEO_PARTICIPANT_MINUTES` pour le bon professionnel.
- [ ] CA5 : test « le professionnel A ne peut pas entrer dans la salle d'un rendez-vous de B ».
- [ ] CA6 : limitation de débit sur la route d'entrée.
- [ ] CA7 : tests (fenêtre, refus, salle pleine, comptage, webhook en double) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : LiveKit injoignable
- [x] États vide, chargement, erreur : trop tôt, trop tard, annulé, lien invalide
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : séance de 3 h, déconnexions et reconnexions répétées
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Les raisons de refus sont affichées par l'écran C5 (ticket 022-c).

## Hors périmètre
- Plafond mensuel (fixé après le pilote ; `isOverMonthlyCap()` répond toujours « non »).
- Séances de groupe, enregistrement (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO (recette du ticket 004) : la fermeture de l'accès (fin + 30 min) empêche d'**entrer** ou de **revenir** dans la salle ; elle ne coupe pas net une séance en cours à cette heure [P] (S-006). Si une limite de durée est techniquement nécessaire, elle est proposée par l'architecte et soumise au PO avant le développement (un coach ou un prof dont la séance déborde ne doit pas être coupé sans prévenir). À tester : participants toujours connectés à fin + 31 min.
- 2026-12-14, PO : décision 25 du porteur (le Maroc seulement) : l'heure d'ouverture renvoyée avec le refus « trop tôt » (CA1) est l'heure du Maroc, affichée par C5 (ticket 022-c) avec `time.oneZone` ; jamais convertie vers l'heure du client [P] (S-026). La fenêtre elle-même est calculée sur des instants et ne change pas.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
