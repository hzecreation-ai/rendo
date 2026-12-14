# Ticket 035 — Supprimer un client (depuis sa fiche, écran P8)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 019 ; maquette de la confirmation sur P8 validée
- **Besoins** : décision 20.3 (« le professionnel [...] supprime un client ») ; loi 09-08, droit d'effacement (avis du PO) ; architecture parties 5.5, 7.2 (P8), 9.3
- **Recette PO** : requise (textes de la confirmation, règle pour les rendez-vous à venir)
- **Branche** : `feature/035-supprimer-un-client`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). C'est aussi ce que le professionnel fera quand un client lui demande d'effacer ses données (avis du PO).

## Objectif
Sur la fiche d'un client, le professionnel peut supprimer ce client après une confirmation qui redit l'effet ; la fiche, ses rendez-vous et leurs messages disparaissent.

## Critères d'acceptation
- [ ] CA1 : action secondaire « Supprimer ce client » sur P8 ; confirmation sur le même écran qui dit ce qui sera effacé (nombre de rendez-vous, dont à venir) ; jamais en un seul clic.
- [ ] CA2 : effet dans une seule transaction : fiche `Client`, ses rendez-vous, leurs messages (`Reminder`) et liens personnels (`AccessLink`) supprimés ; les `UsageEvent` restent ; le compte du client, s'il existe, n'est pas touché.
- [ ] CA3 : rendez-vous à venir : supprimés **sans message** au client (règle à confirmer par le PO, voir « Décisions ») ; leurs créneaux redeviennent libres ; un lien personnel déjà envoyé mène à la page « lien expiré ».
- [ ] CA4 : seul le professionnel de la fiche peut la supprimer (test « A ne supprime rien chez B ») ; double envoi → un seul effet.
- [ ] CA5 : après la suppression, retour à la liste des clients (P7) avec un message de confirmation annoncé au lecteur d'écran ; les compteurs du professionnel sont recalculés.
- [ ] CA6 : un client supprimé qui réserve de nouveau est une nouvelle fiche, sans historique.
- [ ] CA7 : tests automatiques (transaction, cloisonnement, Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007) ; bouton qui détruit bien distinct de l'action principale, en particulier dans le thème A
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : suppression envoyée deux fois
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : client avec 200 rendez-vous ; client sans rendez-vous
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proClient.delete` | à fixer par le PO (fr, ar) | ☐ |
| `proClient.deleteConfirm.question` / `.effect` (avec le nombre de rendez-vous) / `.yes` / `.no` | à fixer par le PO | ☐ |
| `proClient.deleted` | à fixer par le PO | ☐ |

## Hors périmètre
- Exporter les données d'un client (non prévu).
- Supprimer un seul rendez-vous (l'annulation existe, ticket 018).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : proposition pour les rendez-vous à venir d'un client supprimé : supprimés sans message (le client a souvent demandé lui-même l'effacement) ; la confirmation le dit. **À confirmer par le PO** avant le développement ; l'autre possibilité est d'annuler d'abord avec le message WhatsApp habituel.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
