# Ticket 022-d — Boutons « Rejoindre la visio » : rappel, écran C4, écran P6

- **Statut** : à faire
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 018, 021-c, 021-e, 022-c ; maquettes des écrans C4 et P6 (bouton visio) validées
- **Besoins** : périmètre point 5 ; règle de conception 2 ; architecture parties 7.1 (C4), 7.2 (P6), 8.1 (bouton lien du rappel) ; ADR 003, 004
- **Recette PO** : requise (moment où le bouton apparaît, textes)
- **Branche** : `feature/022-d-boutons-visio`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel » (règle de conception 2).

## Objectif
Pour un rendez-vous en visio, le bouton « Rejoindre la visio » devient l'action principale sur C4 (client) et P6 (professionnel) pendant la fenêtre d'accès, et le rappel utilise le modèle `rappel_visio` ; tout reste derrière l'interrupteur `VIDEO_VISIBLE`.

## Critères d'acceptation
- [ ] CA1 : C4 et P6 : pendant la fenêtre d'accès d'un rendez-vous en visio, « Rejoindre la visio » est l'action principale (« Annuler » passe en second) ; avant, l'heure d'ouverture est indiquée.
- [ ] CA2 : rappel : avec l'interrupteur vrai, un rendez-vous en visio reçoit `rappel_visio` avec son lien `JOIN_VIDEO` ; avec l'interrupteur faux, `rappel_sur_place` (test des deux).
- [ ] CA3 : P5 (agenda) : un rendez-vous en visio dont la fenêtre est ouverte est signalé et mène à P6 en un geste.
- [ ] CA4 : tests (deux positions de l'interrupteur, avant / pendant / après la fenêtre, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite de C4 et P6 avec le bouton, axe dans chaque thème (ADR 007)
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
| `clientAppointment.joinVideo` / `proAppointment.joinVideo` | à fixer par le PO (fr, ar) | ☐ |
| `appointment.videoOpensAt` (« la visio ouvre à … ») | à fixer par le PO | ☐ |
| `proAgenda.videoOpenNow` | à fixer par le PO | ☐ |

## Hors périmètre
- Branchement réel et essais sur appareils (022-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : `rappel_visio` garde **trois boutons** (« Je confirme », « J'annule », « Rejoindre la visio »), tous visibles ; le lien vers C4 est dans le texte du message (ticket 021-c, S-007).
- 2026-12-17, designer : maquette des boutons prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html`, partie 6 (C4 avant, pendant et après le début de la fenêtre ; P6 ordinateur et téléphone ; étiquette « Visio ouverte » dans l'agenda) et fiche `c5-visio.md` (partie 2.5, critères 14 à 17, textes proposés à fixer par le PO). Question 3 au porteur (« Je confirme » disparaît dans la fenêtre) dans `docs/design/maquettes/LISEZMOI.md`.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
