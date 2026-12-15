# Ticket 027-z — Rendre visible le compte client

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a, 027-b, 027-c, 027-d, 027-e (ajoutés le 2026-12-15, décision 34), 021-z (WhatsApp réel) ; maquette de l'écran C3 (proposition de compte) validée ; modèle `code_connexion` accepté par Meta
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture partie 7.1 (C3 : « proposition secondaire : créer un compte ») ; ADR 004, 005
- **Recette PO** : requise (texte de la proposition, essai réel)
- **Branche** : `feature/027-z-compte-client-visible`

## Besoin (porteur)
« Réserver sans compte est une option pour un premier rendez-vous » (`CLAUDE.md`) : après ce premier rendez-vous, le client peut avoir son compte.

## Objectif
Sur C3 « Rendez-vous réservé », une proposition secondaire invite le client à créer son compte ; le code arrive vraiment sur WhatsApp en recette ; le compte client devient visible.

## Critères d'acceptation
- [ ] CA1 : C3 : proposition secondaire « créer un compte » conforme à la maquette, qui ne remplace pas l'action principale « Terminé » ; numéro déjà prérempli avec celui de la réservation.
- [ ] CA2 : modèle `code_connexion` soumis à Meta en `fr` et `ar` (catégorie authentification) et accepté ; envoi réel en recette.
- [ ] CA3 : `CLIENT_ACCOUNT_VISIBLE=vrai` en recette.
- [ ] CA4 : essai réel noté : réservation chez deux professionnels de démonstration avec le numéro du porteur → création du compte depuis C3 → code reçu sur WhatsApp → C7 montre les deux rendez-vous ; en `fr` et `ar`.
- [ ] CA5 : tests mis à jour ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) pour la proposition sur C3 (thème du professionnel) : 6 captures en matrice réduite, axe dans chaque thème ; C6 et C7 en identité du produit (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : vrai WhatsApp, vrai téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `booking.done.createAccount` / `booking.done.createAccountHint` | à fixer par le PO (fr, ar) | ☐ |

## Hors périmètre
- Proposer le compte ailleurs que sur C3 (non prévu).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : à préciser par le designer avant ce ticket — un client qui revient doit pouvoir retrouver « Mes rendez-vous » (accès discret, par exemple depuis C4) ; aujourd'hui seule la page C3 y mène. Aucune fonction nouvelle : un simple lien.

- 2026-12-15, architecte (décision 34) : l'essai réel (CA4) ajoute un passage par l'e-mail : compte créé par e-mail → C7 vide → « Ajouter mon numéro WhatsApp » → code reçu → les rendez-vous apparaissent ; puis connexion par l'un et par l'autre dans le même compte. En recette, Resend n'écrit qu'à l'adresse du porteur (ticket 012) : l'essai se fait avec elle.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
