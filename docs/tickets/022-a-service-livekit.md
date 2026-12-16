# Ticket 022-a — Service LiveKit : interface, faux, serveur local et webhooks

- **Statut** : en cours
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 001
- **Besoins** : périmètre point 5 ; architecture parties 4 (`integrations`), 8.2, 11 ; ADR 003
- **Recette PO** : sans objet
- **Branche** : `feature/022-a-service-livekit`

## Besoin (porteur)
Visio « intégrée, dans le navigateur, à deux, jamais enregistrée » (`CLAUDE.md`). Le travail ne doit pas attendre l'ouverture du compte LiveKit.

## Objectif
`packages/integrations` contient un client LiveKit derrière une interface (créer une salle de 2 personnes, délivrer un jeton d'accès court, lire un webhook signé), un faux pour les tests unitaires, et un serveur LiveKit local pour les tests de bout en bout.

## Critères d'acceptation
- [ ] CA1 : interface `VideoService` : créer une salle (nom aléatoire, 2 participants maximum, fermeture quand elle est vide), délivrer un jeton d'accès court pour une identité et une salle ; implémentation avec `livekit-server-sdk` 2.20.2.
- [ ] CA2 : lecture des webhooks LiveKit signés (`participant_joined`, `participant_left`, `room_finished`) ; signature fausse refusée ; tests avec des charges tirées de la documentation officielle (date notée).
- [ ] CA3 : faux pour les tests unitaires ; serveur LiveKit local ajouté à `docker-compose.yml` (service séparé, lancé à la demande) et utilisable par la CI pour les tests de bout en bout ; clés de développement publiques de ce serveur local seulement.
- [ ] CA4 : test qui échoue si une API d'enregistrement (« egress ») est importée quelque part dans le dépôt.
- [ ] CA5 : règle ESLint des dépendances respectée ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : service injoignable
- [x] États vide, chargement, erreur : signature fausse, salle pleine
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Règles d'accès (022-b), écran (022-c), compte LiveKit Cloud (022-z).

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
