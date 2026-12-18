# Ticket 021-d — Réception des réponses au rappel et des statuts de livraison

- **Statut** : en cours
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 021-a, 021-c
- **Besoins** : périmètre point 4 ; architecture parties 5.2 (`ProcessedWebhook`, `Reminder`), 6.1 (réponse au rappel), 8.1, 9.3 ; ADR 004
- **Recette PO** : requise (règles : réponse sur un rendez-vous passé ou annulé)
- **Branche** : `feature/021-d-reponses-au-rappel`

## Besoin (porteur)
« Le client répond directement au rappel, et le professionnel voit la réponse » (`docs/besoins.md`, partie 8, point 9).

## Objectif
La route `/api/webhooks/whatsapp` reçoit les événements de Meta : un appui sur « Je confirme » confirme le rendez-vous, un appui sur « J'annule » l'annule et libère le créneau ; les statuts de livraison mettent à jour le `Reminder`.

## Critères d'acceptation
- [ ] CA1 : route de vérification de l'abonnement (jeton de vérification) et route de réception ; signature vérifiée (021-a) avant toute lecture ; signature fausse → refus, rien n'est traité.
- [ ] CA2 : idempotence : un même événement reçu deux fois n'est traité qu'une fois (`ProcessedWebhook`) ; test.
- [ ] CA3 : réponse par bouton reliée au rappel par `context.id` = `waMessageId` ; « Je confirme » → `CONFIRMED` (`confirmedAt`) ; « J'annule » → `CANCELLED` par le client, rappels restants `SKIPPED`, créneau libre ; aucun message n'est renvoyé au client.
- [ ] CA4 : réponse sur un rendez-vous passé ou déjà annulé → ignorée et notée (journal sans numéro complet) ; « Je confirme » après « J'annule » → ignoré. « Passé » = heure de début atteinte (`handleReminderReply` du ticket 004). Chaque réponse ignorée est notée avec sa raison (`APPOINTMENT_PAST`, `APPOINTMENT_CANCELLED`, `ALREADY_CONFIRMED`…) et le bouton appuyé, de façon à pouvoir compter pendant le pilote les « J'annule » arrivés après le début (recette PO du ticket 004, S-021).
- [ ] CA5 : statuts `sent`, `delivered`, `read`, `failed` → statut du `Reminder` (jamais de retour en arrière, par ex. `READ` puis `DELIVERED` reste `READ`) ; `failed` → `FAILED` avec `errorCode`.
- [ ] CA6 : messages libres du client : non traités en V1 ; on garde seulement la trace de l'événement (`ProcessedWebhook`), sans le contenu du message (moins de données personnelles) — à confirmer par le PO, voir « Décisions ».
- [ ] CA7 : point d'accroche prévu pour la notification au professionnel (ticket 024), sans dépendance à ce ticket.
- [ ] CA8 : la route répond vite à Meta (traitement court, aucun appel réseau sortant pendant la réponse).
- [ ] CA9 : tests avec des charges tirées de la documentation officielle ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : charge mal formée, rappel inconnu
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 100 événements dans une même requête ; événements dans le désordre
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible (les libellés des boutons sont dans les modèles du ticket 021-c).

## Hors périmètre
- Répondre aux messages libres (partie 13.3 de l'architecture : laissé au PO, sans nouvelle fonction).
- Notification au professionnel (ticket 024).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : l'architecture (partie 8.1) dit « messages libres enregistrés » sans table prévue ; proposition : ne garder que la trace de l'événement, pas le texte. À confirmer par le PO avant le développement.
- 2026-12-14, PO : **confirmé** — pour un message libre, on garde seulement la trace de l'événement (pour l'idempotence et le comptage), **jamais son texte** : personne ne le lit en V1 et il peut contenir des données personnelles, voire de santé (principe de données « adéquates, pertinentes et non excessives » de la loi 09-08). **Pas de réponse automatique** en V1 : Meta fait payer les messages de service depuis le 2026-10-01. Le client est prévenu dans le texte des rappels (ticket 021-c) [P] (S-008).
- 2026-12-14, architecte : la trace d'un message libre est une ligne `ProcessedWebhook` de type `INBOUND_TEXT` (champ `kind` ajouté au schéma, ticket 002) : ni le texte, ni le numéro ; le nombre de messages libres reçus se compte par requête (architecture 5.2 et 8.1).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
