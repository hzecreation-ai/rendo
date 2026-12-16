# Ticket 021-c — Tâche planifiée : envoi des rappels dus et du message d'annulation

- **Statut** : à faire
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 004, 005, 015, 018, 021-a, 021-b
- **Besoins** : périmètre point 4 ; précisions « deux rappels » et « quand le professionnel annule » ; architecture parties 5.2, 6.1, 8.1 (hors réseau, 3 tentatives), 10 ; ADR 002, 004, 006
- **Recette PO** : requise (variables des modèles : nom du professionnel, date, heure du Maroc dite en clair)
- **Branche** : `feature/021-c-envoi-des-rappels`

## Besoin (porteur)
« Le rappel part tout seul par WhatsApp » (décision 16.4) ; « Le professionnel n'a rien à faire : le rappel part tout seul » (`docs/besoins.md`, parcours 2).

## Objectif
Toutes les 5 minutes, la tâche planifiée envoie les messages dus (`Reminder` `PLANNED` dont l'heure est passée) : rappels de la veille et d'une heure avant, et messages d'annulation par le professionnel. Chaque envoi est tracé et compté. En recette, les envois vont au faux.

## Critères d'acceptation
- [ ] CA1 : script `apps/jobs` lancé toutes les 5 minutes (déjà prévu dans `render.yaml`) ; sélection `FOR UPDATE SKIP LOCKED` : deux exécutions simultanées n'envoient jamais deux fois le même message (test d'intégration).
- [ ] CA2 : variables du message calculées sur le serveur : nom du professionnel, date et heure **à l'heure du Maroc** avec la mention « heure du Maroc » (texte `time.oneZone` du ticket 003), quel que soit le fuseau enregistré du client (décision 25) ; langue du rendez-vous.
- [ ] CA3 : modèle choisi par la règle du ticket 004 (`rappel_sur_place` tant que la visio n'est pas visible) ; pour `rappel_visio`, lien personnel `JOIN_VIDEO` créé (ticket 021-b) et passé en variable du bouton ; pour chaque rappel, lien personnel `MANAGE` (écran C4) créé et placé selon la décision du ticket 021-e (corps du message ou bouton lien).
- [ ] CA4 : avant l'envoi, le rendez-vous est revérifié : annulé ou passé → `SKIPPED` (sauf le message d'annulation). Cette vérification est refaite avant **chaque** envoi, y compris un nouvel essai après un échec : un rappel en échec puis rendez-vous annulé n'est jamais envoyé (test) (recette PO du ticket 004, 2026-12-14 ; `getRemindersToSkip` ne saute que les rappels `PLANNED`).
- [ ] CA5 : succès → `SENT`, `sentAt`, `waMessageId` ; un `UsageEvent` `WA_UTILITY` (refId = id du `Reminder`) ; échec → nouvel essai au passage suivant, 3 tentatives au plus sur 30 minutes, puis `FAILED` avec `errorCode` ; numéro sans WhatsApp → `FAILED` sans nouvel essai.
- [ ] CA6 : un message dû depuis plus longtemps que sa raison d'être (rappel « une heure avant » après le début du rendez-vous) → `SKIPPED`.
- [ ] CA7 : journaux sans numéro complet ni jeton.
- [ ] CA8 : tests (faux client WhatsApp, horloge simulée : veille, une heure avant, annulation, échec puis réussite, trois échecs, double exécution) ; suite complète verte ; en recette, les messages du faux apparaissent dans le journal du serveur.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : Meta injoignable
- [x] États vide, chargement, erreur : aucun message dû ; erreurs de Meta
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 500 messages dus au même passage ; nom en arabe
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche) : variables en `fr` et `ar`

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| Modèle `rappel_sur_place` (fr, ar) : corps et boutons « Je confirme », « J'annule » | à fixer par le PO, vouvoiement, catégorie utilitaire sans contenu promotionnel | ☐ |
| Modèle `rappel_visio` (fr, ar) : corps et boutons « Je confirme », « J'annule », « Rejoindre la visio » | à fixer par le PO | ☐ |
| Modèle `annulation_par_le_professionnel` (fr, ar) : corps, sans bouton | à fixer par le PO | ☐ |
| Format de l'heure dans le message | texte `time.oneZone` du ticket 003 (« 17 h 00 (heure du Maroc, GMT) »), dit une fois dans le message, précédé de la date au Maroc (« mardi 19 janvier ») ; texte exact du message à fixer avec les modèles | ☐ |

## Hors périmètre
- Réception des réponses (021-d) ; branchement réel (021-z).
- SMS de secours, rappels depuis le numéro du professionnel (partie 13.4).
- Heure du client à l'étranger (décision 25) : le rappel donne l'heure du Maroc à tous les clients.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, designer : textes proposés des trois modèles (fr, ar), variables, clés de traduction et règles de Meta dans `docs/design/maquettes/messages-whatsapp.md`, **à fixer par le PO** (six questions, partie 6). Écart signalé avec la décision du PO du 2026-12-14 : Meta refuse un corps de message qui finit par une variable ; le lien de C4 est donc **avant-dernier** (dernière ligne : « Pour toute question, contactez directement votre professionnel. »), et « Ce numéro ne lit pas les messages. » va dans le pied du modèle. Le texte du modèle d'annulation est aussi montré au professionnel avant qu'il annule (P6, ticket 018).
- 2026-12-15, chef de projet (revue + QA du ticket 008) : brancher dans la tâche planifiée la purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`, `packages/db`), écrite au ticket 008 et appelée par rien pour l’instant.
- 2026-12-14, PO : le lien personnel `MANAGE` (écran C4) est placé **dans le texte** des deux modèles de rappel, en fin de message, sur une ligne à part ; **pas de bouton lien de plus**. Raison [F] : au-delà de trois boutons, WhatsApp n'en montre que deux et cache les autres derrière « Voir toutes les options » ; le bouton « Rejoindre la visio » ne serait plus à un geste (S-007). Pas de lien dans `annulation_par_le_professionnel`.
- 2026-12-14, PO : les deux modèles de rappel disent que ce numéro n'envoie que des rappels et ne lit pas les messages, et invitent à contacter directement le professionnel (S-008). Texte exact fixé juste avant le développement.
- 2026-12-14, PO : le texte de `rappel_sur_place` ne mentionne jamais le lieu (« sur place ») : il sert aussi aux rendez-vous en visio tant que la visio est cachée (ticket 004, CA6).
- 2026-12-14, PO (recette des tickets 003 et 004) : les modèles de rappel donnent **la date et l'heure** du rendez-vous, jamais « demain », « ce soir » ni « dans une heure » [P] (S-018). Raisons : le rappel de la veille part 24 h avant l'instant (ADR 006) et peut tomber le même jour à la montre d'un client dont le pays change d'heure ; la tâche passe toutes les 5 minutes et un nouvel essai peut partir jusqu'à 30 minutes plus tard. Heure écrite avec les textes `time.*` du ticket 003 (le Maroc toujours en clair) ; aucun nom de fuseau d'`Intl`.
- 2026-12-14, PO : décision 25 du porteur appliquée. Les rappels et le message d'annulation donnent la date et l'heure **du Maroc**, avec `time.oneZone` (« 17 h 00 (heure du Maroc, GMT) ») ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » ni de date dans le calendrier du client (CA2 et « Textes exacts » réécrits) [P] (S-026). La règle « date et heure, jamais demain ni dans une heure » reste (S-018) : la tâche peut envoyer jusqu'à 30 minutes en retard, et un client hors du Maroc lit le message à une autre heure que la sienne.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
