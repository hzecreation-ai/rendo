# Ticket 020 — Réglages du professionnel (écran P9)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 010, 011, 016-a (menu ; découpage du 016 le 2026-12-15) ; identité visuelle validée ; maquette de l'écran P9 validée
- **Besoins** : périmètre points 1, 2 et 7 ; règle de conception 3 ; architecture partie 7.2 (P9)
- **Recette PO** : requise (textes)
- **Branche** : `feature/020-reglages`

## Besoin (porteur)
« Une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser » (décision 7) : retrouver facilement ses créneaux, son lien et sa langue.

## Objectif
Depuis la navigation, le professionnel ouvre ses Réglages : modifier ses créneaux (P3), revoir et partager son lien (P4), changer de langue, se déconnecter. D'autres entrées s'ajoutent ensuite, chacune par son ticket : « Thème » (032-z), « Votre compte » (034, 036), « Notifications » (024), « Confidentialité » (037). La liste est conçue pour les recevoir sans refaire l'écran.

## Critères d'acceptation
- [ ] CA1 : écran P9 conforme à la maquette : une liste d'entrées, une action par sous-écran.
- [ ] CA2 : « Vos créneaux » ouvre P3 ; « Enregistrer » y revient aux Réglages ; les rendez-vous déjà pris ne sont pas modifiés par un changement de créneaux.
- [ ] CA3 : « Votre lien » ouvre P4.
- [ ] CA4 : changement de langue (`fr` / `ar`) : l'interface bascule aussitôt ; la langue du professionnel est enregistrée (elle sert à l'aperçu du lien et au message prérempli).
- [ ] CA5 : déconnexion (remplace le lien provisoire du ticket 008).
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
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
| `proSettings.title` | à fixer par le PO (fr, ar) | ☐ |
| `proSettings.slots` / `proSettings.link` / `proSettings.language` / `proSettings.logout` | à fixer par le PO | ☐ |

## Hors périmètre
- Notifications (ticket 024).
- Modifier le nom ou le métier (ticket 034), supprimer son compte (036), choisir son thème (032-z), page de confidentialité (037).
- Abonnement et paiement.

## Questions au porteur
Aucune propre à ce ticket.

## Décisions
- 2026-12-14, PO : ticket placé à l'étape 7, avant les notifications (024 en dépend).
- 2026-12-14, PO : « Votre compte » (modifier le nom affiché et le métier, supprimer le compte) recommandé au porteur (question 4) : sans lui, une faute de frappe dans le nom reste dans tous les rappels WhatsApp. S'il l'accepte, c'est un ticket à part ajouté par l'architecte.

- 2026-12-15, PO (décision 38 du porteur, ticket 011-b) : l'entrée « Votre lien » des Réglages (CA3) **s'ajoute** au bouton « Votre lien de réservation » de l'agenda (consigne datée dans la fiche 016) ; elle ne le remplace pas. P4 n'a plus qu'une version (sans étape, sans « Aller à votre agenda »). P3 ouvert depuis les Réglages ne montre plus de bandeau « Étape 2 sur 2 ».

- 2026-12-15, architecte : reprend la seconde moitié du CA6 du ticket 010. P3 s'ouvre sous les Réglages avec `context="settings"`, déjà accepté par le formulaire et l'action du 010. À faire ici : la page sous les Réglages avec sa barre de titre et le lien retour (libellé « Retour aux réglages », clé à fixer par le PO, fr et ar) ; le squelette de chargement (`common.loading`, état 3a de la maquette P3) ; le retour aux Réglages après l'enregistrement, qui remplace l'adresse provisoire, avec l'affichage de `proSlots.saved` ; `proSlots.existingUnchanged` visible (état 3h). Tests e2e fr et ar, axe.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
