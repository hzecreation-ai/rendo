# Ticket 021 — Rappels WhatsApp avec « Je confirme / J'annule » (fiche parent)

- **Statut** : à faire
- **Besoins** : périmètre point 4 ; précisions « deux rappels » et « quand le professionnel annule » ; architecture parties 5.2 (`Reminder`, `AccessLink`, `UsageEvent`, `ProcessedWebhook`), 6.1, 7.1 (C4), 8.1, 9.3, 10 ; question 12
- **ADR** : 004 (rappels WhatsApp), 005 (liens personnels), 006 (heures)

## Besoin (porteur)
« Rappel avec "je confirme / j'annule" : indispensable dès la première version, par WhatsApp en priorité » (décision 13.9) ; « Le rappel part tout seul par WhatsApp, avec "je confirme / j'annule" » (décision 16.4) ; « Rappels : deux par rendez-vous, la veille et une heure avant » (décision 17.6) ; « Quand le professionnel annule : le client reçoit automatiquement un message WhatsApp » (décision 17.12).

## Ce que tu pourras faire à la fin
Quand un client réserve, il reçoit tout seul un rappel WhatsApp la veille et une heure avant, avec deux boutons « Je confirme » et « J'annule ». Tu vois sa réponse dans ton agenda. Si tu annules un rendez-vous, ton client reçoit un message WhatsApp. Le client peut aussi ouvrir son rendez-vous depuis le rappel pour l'annuler.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Statut |
|---|---|---|---|---|
| 021-a | Service WhatsApp : interface, faux, signature des webhooks | rien (caché) | S | terminé (PR #39) |
| 021-b | Liens personnels du rendez-vous (jetons) et purge quotidienne | rien (caché) | S | terminé, PR #40 |
| 021-c | Tâche planifiée : envoi des rappels dus et du message d'annulation | rien (caché : envoi vers le faux) | M | terminé, PR #55 |
| 021-d | Réception des réponses (boutons) et des statuts de livraison | rien (caché) | M | terminé, PR #66 |
| 021-e | Écran C4 « Votre rendez-vous » (lien du rappel) | rien (caché : lien seulement dans les rappels) | S | terminé, PR #50 |
| 021-f | Réponse du client et état des rappels visibles dans l'agenda | rien (caché derrière l'interrupteur) | S | terminé, PR #70 |
| 021-y | Modèles WhatsApp décrits dans le dépôt, commandes de dépôt et d'état (ajouté le 2026-12-24, architecte ; sans compte) | rien | M | terminé, PR #124 |
| 021-z | **Rendre visible** : branchement réel Meta, modèles validés, essai sur ton téléphone | les rappels partent vraiment | S | à faire |

## Comment la fonction reste cachée
- Variable d'environnement `WHATSAPP_MODE` = `fake` (défaut en local, en test et en recette) : tous les envois vont au faux, qui les garde en mémoire pour les tests et les écrit dans le journal du serveur (numéro masqué). `real` n'est posé qu'au ticket 021-z.
- Interrupteur `REMINDERS_VISIBLE` = faux : l'agenda n'affiche pas l'état des rappels (021-f).
  - *Précisé le 2026-12-16 (architecte, S-046)* : il règle aussi P6 (aperçu du message d'annulation et phrases d'envoi, ticket 018). Lu dans `apps/web/src/server/feature-flags.ts` comme `AGENDA_VIEWS_VISIBLE` (ADR 008 § 6) ; défaut du code **faux, définitivement** ; posé à `true` sur Render **seulement avec `WHATSAPP_MODE=real`** (recette au 021-z, production au 028). La tâche planifiée ne le lit pas (021-c).
- Test qui garantit qu'en `fake`, aucun appel réseau vers Meta n'est possible.

## Décisions communes à tous les sous-tickets
- 2026-12-14, architecte : un numéro WhatsApp de la plateforme ; modèles « utilitaires » `rappel_visio`, `rappel_sur_place`, `annulation_par_le_professionnel`, et « authentification » `code_connexion` (ticket 027), en `fr` et `ar`, vouvoiement ; textes fixés par le PO.
- 2026-12-14, architecte : tant que la visio n'est pas rendue visible (ticket 022-z), tous les rappels utilisent `rappel_sur_place` (sans bouton « Rejoindre la visio ») — règle du ticket 004, CA6.
- 2026-12-14, architecte : le message d'annulation est un `Reminder` de type `CANCELLED_BY_PROFESSIONAL` (partie 5.2), envoyé par la même tâche planifiée.
- 2026-12-14, architecte : les essais réels se font d'abord avec le **numéro de test fourni par Meta**, qui n'envoie qu'à quelques numéros déclarés (dont celui du porteur) ; la vérification de l'entreprise et le numéro dédié ne sont nécessaires qu'à la mise en production (ticket 028). À revérifier dans la documentation Meta au ticket 021-z, avec la date.

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant », décision 15.5). Rappel : la formalité CNDP reste une obligation (transfert des numéros vers Meta).
