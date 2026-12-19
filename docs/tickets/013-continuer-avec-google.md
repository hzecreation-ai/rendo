# Ticket 013 — « Continuer avec Google » pour le professionnel

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 005, 008 ; identité visuelle validée ; maquette de l'écran P1 validée ; identifiant de connexion Google (projet Google Cloud) créé par le porteur, clés saisies par lui dans la recette
- **Besoins** : périmètre point 1 ; règle de conception 1 ; architecture parties 7.2 (P1), 8.3 ; ADR 005
- **Recette PO** : requise (texte du bouton, écran d'autorisation Google)
- **Branche** : `feature/013-continuer-avec-google`

## Besoin (porteur)
« Google ou code par e-mail pour le professionnel » (décision 17.7). C'est l'action principale de P1 : une inscription en un clic.

## Objectif
Sur P1, le bouton « Continuer avec Google » devient l'action principale (le code par e-mail reste proposé) ; le compte est créé à la première connexion avec le nom et l'e-mail seulement.

## Critères d'acceptation
- [ ] CA1 : fournisseur Google de Better Auth configuré, portée « nom + e-mail » seulement.
- [ ] CA2 : P1 conforme à la maquette : « Continuer avec Google » en action principale, code par e-mail en second.
- [ ] CA3 : même adresse e-mail déjà inscrite par code → même compte (pas de doublon) ; règle testée.
- [ ] CA4 : le bouton n'apparaît que si les clés Google sont présentes (sinon P1 reste comme au ticket 008) ; test des deux cas.
- [ ] CA5 : refus ou annulation chez Google → retour sur P1 avec un message clair.
- [ ] CA6 : pas-à-pas pour le porteur dans `docs/deploiement.md` (créer le projet, l'écran d'autorisation, les adresses de retour de la recette) ; vérifié dans la documentation officielle de Google le jour du ticket, avec la date ; aucune clé dans le dépôt.
- [ ] CA7 : essai réel en recette par le porteur, sur ordinateur et téléphone ; tests automatiques (sans appel réel à Google) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (P1 ne prend jamais un thème de professionnel, ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proLogin.continueWithGoogle` | à fixer par le PO (fr, ar), selon les règles de marque de Google | ☐ |
| `proLogin.orEmail` | à fixer par le PO | ☐ |
| `proLogin.error.googleCancelled` | à fixer par le PO | ☐ |

## Hors périmètre
- Autres fournisseurs (Apple, Facebook) : non prévus.
- Publication de l'écran d'autorisation Google pour tous les utilisateurs : ticket 028 (demande un nom de domaine, une page d'accueil, ticket 033, et une page de confidentialité, ticket 037).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO (décision 34 du porteur) : rien ne change sur P1 ni dans la portée demandée à Google (nom et e-mail seulement : on ne demande **pas** le numéro à Google). Sur P2, le nom reste prérempli, mais le numéro WhatsApp est à taper (ticket 009) : P2 n'est plus un simple « Continuer » ; le chronométrage du ticket 011 en tient compte.
- 2026-12-15, architecte (décision 34, unicité de l'adresse ; ADR 005, complément 2) : l'adresse est toujours rangée en minuscules sans espaces (crochet et contrainte posés au ticket 009). Test d'intégration à ajouter ici : une adresse renvoyée par Google avec des majuscules ouvre le **même** compte que le code par e-mail de la même adresse en minuscules (aucun second `User`).
- 2026-12-15, chef de projet (revue + QA du ticket 008) : ce ticket retouche l’écran P1 ; y corriger les remarques mineures de la QA du 008 : focus perdu après « Changer d’adresse e-mail » (doit revenir sur le champ de l’adresse) ; « espace » coupé par `hyphens-auto` en français à 200 % dans Chromium ; les deux liens de l’étape 2 décalés de 4 px ; annonce « nouveau code envoyé » à rendre lisible par les lecteurs d’écran (zone `aria-live`).
- 2026-12-19, PO (recette du 040-b, réserve) : ajouter un test d'intégration : un compte né sur P1 par un code WhatsApp, dont l'adresse a été prouvée sur P2 (`attachProvenEmail`), est ouvert par « Continuer avec Google » avec cette adresse, sans second `User` (040-b, CA5, non testé faute de ce ticket). P1 a désormais deux formulaires de code (e-mail, WhatsApp) sous Google : un seul affiché à la fois (040-b, CA2).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
