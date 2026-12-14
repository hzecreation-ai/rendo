# ADR 004 — Rappels par WhatsApp

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : périmètre point 4 « le rappel part tout seul par WhatsApp, avec je confirme / j'annule » ; point 5 (visio depuis le rappel) ; décisions 13.4 et 13.9. ADR liées : 003, 005.
- **Ticket** : à créer au découpage (rappels).

## Contexte
Le rappel doit partir sans action du professionnel, sur WhatsApp, avec deux réponses en un geste ; le professionnel voit la réponse ; pour une visio, le rappel ouvre la salle. Coût inclus dans l'abonnement ; il faut compter les messages par professionnel. Le client n'a pas forcément de compte et n'a jamais écrit au numéro : seuls les **modèles de message** validés par Meta peuvent lui être envoyés.

Documentation vérifiée le 2026-12-14 :
- Tarifs : facturation par message livré depuis le 2025-07-01 ; le Maroc a ses propres tarifs depuis le 2026-10-01 (hausse des tarifs marketing, utilitaire et authentification ; nouveau tarif « authentification internationale ») ; les messages utilitaires envoyés dans la fenêtre de 24 h sont payants depuis le 2026-10-01 ; 1 000 messages de service gratuits par mois et par numéro ; changements seulement au 1er jour d'un trimestre avec un mois de préavis (prochain : 2027-01-01) ; paliers de volume pour l'utilitaire et l'authentification — https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- Montant Maroc : utilitaire et authentification **0,023 USD**, marketing 0,0414 USD, authentification internationale 0,0811 USD — Gupshup, intermédiaire officiel : https://partner-docs.gupshup.io/changelog/october-2026 ; Gallabox affiche 0,0264 (= 0,023 + 15 % de marge) : https://docs.gallabox.com/pricing-and-billing/whatsapp-pricing/rate-card.md [grille Meta elle-même NON LUE : chargée dynamiquement]
- Boutons des modèles : 10 au maximum, dont 10 « réponse rapide », 2 « lien » ; un bouton lien accepte une variable en fin d'adresse ; réponses rapides groupées à part ; modèle mêlant réponse rapide et autre bouton non affiché sur WhatsApp ordinateur — https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components
- Réponse par bouton : webhook `messages` de type `button` (`button.payload`, `button.text`) et `context.id` = identifiant du message d'origine — https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/button
- Limites : 250 destinataires différents par 24 h pour un nouveau portefeuille ; passage à 2 000 par vérification de l'entreprise ou 2 000 messages de qualité en 30 jours, puis 10 000, 100 000, illimité ; limite partagée par tous les numéros du portefeuille — https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits
- Démarrage : compte Facebook ou Meta, inscription développeur, appli Meta, portefeuille d'entreprise, compte WhatsApp Business, numéro, utilisateur système avec jeton permanent — https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started
- Vérification d'entreprise : justificatifs d'identité légale, d'adresse, nom et numéro identiques au profil — liste officielle dans l'aide Meta [NON LUE] ; résumé d'intermédiaire : https://docs.360dialog.com/docs/resources/meta-business-verification
- Intermédiaires : Twilio ajoute 0,005 USD par message entrant ou sortant — https://www.twilio.com/en-us/whatsapp/pricing ; 360dialog 49 € par mois et par numéro, sans marge par message — https://360dialog.com/pricing
- SMS vers le Maroc par plateforme internationale : 0,16 à 0,25 USD (notes de recherche du 2026-12-13) [NON REVÉRIFIÉ].

## Options
1. **WhatsApp Cloud API de Meta, en direct** : **retenue**. Aucun surcoût ; documentation complète ; le porteur ouvre les comptes et fait vérifier son entreprise (il le ferait aussi via un intermédiaire).
2. **Par un intermédiaire (Twilio, 360dialog, Gupshup…)** : aide à l'ouverture et tableau de bord, mais + 0,005 USD par message (+ 22 % chez Twilio) ou 49 €/mois (≈ 540 DH, plus que tout l'hébergement). Rejetée pour le pilote ; possible plus tard si un service d'assistance devient utile.
3. **SMS** : 7 à 10 fois plus cher, pas de boutons. Rejeté (hors périmètre comme secours).
4. **Numéro WhatsApp propre à chaque professionnel** : chaque professionnel ferait vérifier son entreprise ; beaucoup plus lourd. Rejeté pour la V1 (question 9 des entretiens de terrain).

## Décision
- **Un numéro WhatsApp de la plateforme**, au nom du produit ; le nom du professionnel figure dans le texte du rappel.
- **Modèles** (catégorie « utilitaire », sans contenu promotionnel pour ne pas être reclassés en « marketing », plus cher), en `fr` et `ar`, au vouvoiement ; textes fixés par le PO :
  - `rappel_visio` : nom du professionnel, date, heure avec fuseau ; boutons réponse rapide « Je confirme », « J'annule » ; bouton lien « Rejoindre la visio » (`https://<domaine>/visio/{jeton}`).
  - `rappel_sur_place` : mêmes informations ; boutons « Je confirme », « J'annule ».
  - `code_connexion` (catégorie « authentification ») pour la connexion du client (ADR 005).
- Nombre de rappels : réglage ; par défaut **deux** (la veille et une heure avant), selon la question 6.
- **Envoi** : la tâche planifiée (toutes les 5 minutes) envoie les rappels dus, garde l'identifiant du message (`waMessageId`), compte un `UsageEvent`.
- **Réception** : webhook `/api/webhooks/whatsapp` ; signature `X-Hub-Signature-256` vérifiée ; idempotence par identifiant d'événement ; le bouton est relié au rappel par `context.id` ; mise à jour du statut du rendez-vous et notification au professionnel. Statuts de livraison (`sent`, `delivered`, `read`, `failed`) enregistrés.
- Messages libres reçus : enregistrés, non traités en V1.
- Recette : numéro de test fourni par Meta.

## Choix du porteur
Questions 4 (direct ou intermédiaire), 5 (au nom de qui), 6 (nombre de rappels), 9 (nom du produit, qui devient le nom affiché sur WhatsApp) et 12 (message au client quand le professionnel annule : un modèle « utilitaire » de plus si la réponse est oui) de `docs/architecture.md`, partie 13.

**Réponse du porteur (2026-12-14)** : « Je valide tout ». Question 4 : en direct avec Meta. Question 5 : comptes au nom de sa structure légale si elle existe, sinon à son nom. Question 6 : deux rappels, la veille et une heure avant. Question 9 : nom du produit à choisir avant le ticket « rappels WhatsApp ». Question 12 : oui, le client reçoit un message WhatsApp automatique quand le professionnel annule ; un quatrième modèle « utilitaire », `annulation_par_le_professionnel`, s'ajoute donc aux trois de la partie « Décision ».

## Conséquences
- \+ Environ 0,23 DH par rappel ; boutons natifs ; réponse visible aussitôt.
- \+ Le bouton « Rejoindre la visio » tient la règle « un geste depuis le rappel ».
- − Dépendance forte à Meta (tarifs revus chaque trimestre ; hausse de 475 % au 2026-10-01).
- − Démarches à la charge du porteur (structure légale, justificatifs, numéro dédié, carte de paiement en dollars).
- − 250 destinataires par 24 h tant que l'entreprise n'est pas vérifiée : suffisant pour le pilote seulement.
- − Le modèle avec boutons mixtes ne s'affiche pas sur WhatsApp ordinateur.
- Garde-fou : tests du webhook (signature fausse refusée, doublon ignoré, bouton sur rendez-vous annulé ignoré) avec un faux client WhatsApp ; aucun appel réel à Meta en test.
