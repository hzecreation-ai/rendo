# Ticket 009 — Votre profil : nom affiché et métier (écran P2)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 008 ; identité visuelle validée ; maquette de l'écran P2 validée
- **Besoins** : périmètre points 1 et 2 ; principe « pas de métier privilégié » ; architecture parties 5.2 (`Professional`), 7.2 (P2)
- **Recette PO** : requise (textes, règle du lien)
- **Branche** : `feature/009-votre-profil`

## Besoin (porteur)
« Il faut pas se concentrer sur un métier. Le métier sera qu'une propriété du pro pour l'instant. » (décision 4).

## Objectif
Après sa première connexion, le professionnel indique son nom affiché et son métier (texte libre), puis continue vers « Vos créneaux ». Son lien de réservation (`slug`) est créé à ce moment, unique.

## Critères d'acceptation
- [ ] CA1 : écran P2 conforme à la maquette : deux champs, une action principale « Continuer ».
- [ ] CA2 : nom affiché obligatoire ; métier en texte libre, facultatif ou obligatoire selon le PO ; aucun choix de métier dans une liste, aucune règle qui dépend du métier.
- [ ] CA3 : saisie en alphabet arabe et latin acceptée ; longueurs maximales fixées et testées.
- [ ] CA4 : `slug` créé automatiquement, unique, en lettres latines minuscules, chiffres et tirets ; un nom sans lettre latine (écrit en arabe) reçoit un `slug` court généré ; collision → suffixe ; mots réservés (`connexion`, `rdv`, `visio`, `api`, `mes-rendez-vous`…) refusés. Règle testée.
- [ ] CA5 : fuseau du professionnel = `Africa/Casablanca` par défaut ; langue = langue de l'interface au moment de l'inscription.
- [ ] CA6 : un professionnel qui a déjà un profil et revient sur P2 est redirigé vers l'agenda.
- [ ] CA7 : tests automatiques (règle du `slug`, parcours Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long, nom avec emoji, nom en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proProfile.title` | à fixer par le PO (fr, ar) | ☐ |
| `proProfile.nameLabel` | à fixer par le PO | ☐ |
| `proProfile.professionLabel` | à fixer par le PO | ☐ |
| `proProfile.professionHint` (exemples de métiers, sans en privilégier un) | à fixer par le PO | ☐ |
| `proProfile.continue` | à fixer par le PO | ☐ |

## Hors périmètre
- Photo, logo, couleur, adresse du lieu (partie 13.4 et 5.1 de l'architecture).
- Choix ou modification du lien par le professionnel : non prévu dans le périmètre.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : métier **facultatif**, texte libre [P] ; s'il est vide, C1 et l'aperçu du lien n'affichent que le nom (S-009).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
