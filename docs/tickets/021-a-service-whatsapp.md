# Ticket 021-a — Service WhatsApp : interface, faux et signature des webhooks

- **Statut** : à faire
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 001
- **Besoins** : périmètre point 4 ; architecture parties 4 (`integrations`), 8.1, 9.3, 11 (services externes) ; ADR 004
- **Recette PO** : sans objet
- **Branche** : `feature/021-a-service-whatsapp`

## Besoin (porteur)
« WhatsApp : en direct avec Meta, sans intermédiaire » (décision 17.4). Le travail ne doit pas attendre l'ouverture des comptes Meta.

## Objectif
`packages/integrations` contient un client WhatsApp Cloud API derrière une interface, et un faux qui le remplace partout en local, en test et en recette. Aucun appel réel n'est fait dans ce ticket.

## Critères d'acceptation
- [ ] CA1 : interface `WhatsAppClient` : envoyer un modèle (nom, langue, variables du corps, variable du bouton lien) et recevoir l'identifiant du message ; erreurs typées (numéro sans WhatsApp, limite atteinte, refus, panne).
- [ ] CA2 : implémentation réelle écrite d'après la documentation officielle de Meta (version de l'API et date de vérification notées en commentaire et dans « Réalisation ») ; délai d'attente ; jamais appelée en test.
- [ ] CA3 : faux : garde les messages envoyés (pour les tests), écrit dans le journal un résumé avec numéro masqué, peut simuler chaque erreur.
- [ ] CA4 : fonction de vérification de la signature `X-Hub-Signature-256` des webhooks (clé secrète de l'appli) ; tests : signature juste acceptée, fausse ou absente refusée.
- [ ] CA5 : fonction de lecture d'un webhook en événements typés : réponse par bouton (`button.payload`, `context.id`), statut de livraison (`sent`, `delivered`, `read`, `failed`), message libre ; exemples de charges tirés de la documentation officielle, rejoués en test.
- [ ] CA6 : `integrations` ne dépend que de `domain` (règle ESLint) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : délai dépassé
- [x] États vide, chargement, erreur : chaque erreur typée
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : variables en arabe, nom très long
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Envoi planifié (021-c), route de webhook (021-d), branchement réel (021-z).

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
