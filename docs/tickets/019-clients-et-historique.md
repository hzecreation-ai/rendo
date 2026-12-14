# Ticket 019 — Clients, historique et nombre de rendez-vous (écrans P7 et P8)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 5 — Tes rendez-vous et tes clients
- **Ticket parent** : aucun
- **Dépendances** : 016 ; identité visuelle validée ; maquettes des écrans P7 et P8 validées
- **Besoins** : périmètre point 6 ; principe « statistiques et historique » ; architecture parties 5.2 (statistiques calculées à la volée), 7.2 (P7, P8), 9.3
- **Recette PO** : requise (quels nombres afficher, périodes, textes)
- **Branche** : `feature/019-clients-historique`

## Besoin (porteur)
« Statistique on le garde, historique de rdv pour quel client... » (décision 9) ; « Le professionnel retrouve l'historique par client et le nombre de ses rendez-vous » (décision 16.6).

## Objectif
Le professionnel voit la liste de ses clients avec le nombre de rendez-vous de chacun et le nombre total de ses rendez-vous ; en ouvrant un client, il voit son historique (passés et à venir) et ses nombres.

## Critères d'acceptation
- [ ] CA1 : écran P7 conforme à la maquette : liste des clients (nom, nombre de rendez-vous, dernier ou prochain rendez-vous) ; action principale : ouvrir un client.
- [ ] CA2 : nombre total de rendez-vous du professionnel, par période et par statut (périodes et statuts fixés par le PO dans ce ticket) ; calculé par requête, sans table dédiée.
- [ ] CA3 : écran P8 conforme à la maquette : nom, numéro, nombre de rendez-vous par statut, liste des rendez-vous passés et à venir ; action principale : voir un rendez-vous (P6).
- [ ] CA4 : seuls les clients et rendez-vous du professionnel connecté (test « A ne voit rien de B »).
- [ ] CA5 : listes longues utilisables (pagination ou chargement progressif) ; tri stable.
- [ ] CA6 : un rendez-vous passé non annulé compte comme « passé » (`COMPLETED` calculé) ; `NO_SHOW` n'apparaît jamais.
- [ ] CA7 : tests automatiques (comptages calculés à la main sur le jeu de démonstration, cloisonnement, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : aucun client
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 1 000 clients, client avec 200 rendez-vous, client avec zéro rendez-vous à venir
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proClients.title` | à fixer par le PO (fr, ar) | ☐ |
| `proClients.empty` | à fixer par le PO | ☐ |
| `proClients.appointmentCount` (pluriel ICU) | à fixer par le PO | ☐ |
| `proClients.totals.*` | à fixer par le PO | ☐ |
| `proClient.title` / `proClient.upcoming` / `proClient.past` | à fixer par le PO | ☐ |

## Hors périmètre
- Graphiques ou tableau de bord détaillé : « le détail des statistiques sera défini avec les fonctionnalités » (`docs/besoins.md`, partie 5).
- Notes sur le client, motif (jamais gardés, partie 9.1).
- Supprimer un client : voir la question posée au porteur dans `docs/tickets/LISEZMOI.md`.

## Questions au porteur
Aucune propre à ce ticket.

## Décisions

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
