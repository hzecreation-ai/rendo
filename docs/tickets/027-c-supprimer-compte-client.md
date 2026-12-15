# Ticket 027-c — Le client supprime son compte (depuis « Mes rendez-vous », écran C7)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a, 027-b ; maquette de la confirmation sur C7 validée
- **Besoins** : décision 20.3 (« le client supprime le sien ») ; loi 09-08, droit d'effacement ; architecture parties 5.5, 7.1 (C7), 9.3 ; ADR 005
- **Recette PO** : requise (textes de la confirmation, ce qui reste chez les professionnels)
- **Branche** : `feature/027-c-supprimer-compte-client`

## Besoin (porteur)
« Corriger et supprimer : Oui. [...] le client supprime le sien » (décision 20.3).

## Objectif
Un client connecté supprime son compte depuis « Mes rendez-vous », après une confirmation qui explique que ses rendez-vous restent chez chaque professionnel. Son compte de connexion disparaît.

## Critères d'acceptation
- [ ] CA1 : action secondaire « Supprimer mon compte » sur C7 ; confirmation qui dit l'effet : le compte et la connexion sont effacés ; les rendez-vous restent chez chaque professionnel, à qui l'on peut demander de les effacer ; jamais en un seul clic.
- [ ] CA2 : effet dans une seule transaction : `User` du client et ses sessions supprimés ; `Client.userId` remis à vide sur toutes ses fiches ; aucun rendez-vous n'est annulé ni supprimé ; aucun message n'est envoyé.
- [ ] CA3 : après la suppression, le client est déconnecté et revient sur une page d'information (identité du produit) ; un nouveau code WhatsApp crée un compte neuf, qui se relie de nouveau aux fiches portant ce numéro (règle du ticket 027-a).
- [ ] CA4 : seul le client connecté supprime son propre compte ; un professionnel connecté n'accède pas à cette action (deux usages séparés, fiche parent 027).
- [ ] CA5 : derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (transaction, liens remis à vide, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (C7 est commun à plusieurs professionnels), avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande envoyée deux fois
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : client relié à 10 professionnels
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `clientAppointments.deleteAccount` | à fixer par le PO (fr, ar) | ☐ |
| `clientAppointments.deleteConfirm.question` / `.effect` / `.yes` / `.no` | à fixer par le PO | ☐ |
| `clientAccount.deleted` | à fixer par le PO | ☐ |

## Hors périmètre
- Effacer les fiches et rendez-vous chez les professionnels : chacun le fait depuis la fiche du client (ticket 035).
- Changement de numéro (limite acceptée en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO (avis) : « Supprimer mon compte » sur « Mes rendez-vous » supprime le compte de connexion et défait le lien avec les fiches ; les fiches restent chez chaque professionnel, qui peut les supprimer.
- 2026-12-14, architecte : un sous-ticket à part plutôt qu'un ajout à 027-b, pour garder 027-b de taille S.
- 2026-12-15, architecte (décision 33, ticket 040) : un même numéro vérifié = un seul `User`, qui peut porter à la fois un espace professionnel et des fiches client. Si ce `User` a un `Professional`, « Supprimer mon compte » sur C7 **ne supprime pas le `User`** : il remet seulement `Client.userId` à vide sur ses fiches (le professionnel supprime son compte depuis P11, ticket 036). Test à ajouter. Sans objet tant que 040 n'est pas fait, mais à coder dès ici pour ne pas y revenir.
- 2026-12-15, PO (décision 34 du porteur) : après la suppression, l'adresse e-mail et le numéro du client sont **libérés** : un nouveau code (WhatsApp ou e-mail) crée un compte neuf (S-027). La confirmation dit « votre compte et vos moyens de connexion sont effacés », sans détailler.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
