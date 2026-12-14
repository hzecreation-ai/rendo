# Ticket 011 — Votre lien de réservation à partager (écran P4)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 010 ; identité visuelle validée ; maquette de l'écran P4 validée
- **Besoins** : périmètre points 1 et 2 ; règle de conception 1 ; architecture partie 7.2 (P4, chronométrage P1 → P4)
- **Recette PO** : requise (texte du message partagé, chronométrage « deux minutes »)
- **Branche** : `feature/011-votre-lien`

## Besoin (porteur)
« Lien de réservation à partager : indispensable dès la première version » (décision 13.8) ; « Il reçoit son lien de réservation à partager » (décision 16.2).

## Objectif
Le professionnel voit son lien de réservation et le partage sur WhatsApp en un geste (ou le copie). Le parcours complet P1 → P4 tient en deux minutes.

## Critères d'acceptation
- [ ] CA1 : écran P4 conforme à la maquette ; action principale « Partager sur WhatsApp », action secondaire « Copier le lien » avec confirmation visible et annoncée au lecteur d'écran.
- [ ] CA2 : « Partager sur WhatsApp » ouvre WhatsApp (appli sur téléphone, WhatsApp Web sur ordinateur) avec un message prérempli contenant le lien, dans la langue du professionnel ; sur téléphone, le partage natif du système est proposé s'il existe (choix du designer).
- [ ] CA3 : le lien affiché est l'adresse complète de la page C1 du professionnel (`/{slug}`), construite à partir de l'adresse du site (variable d'environnement), jamais en dur.
- [ ] CA4 : depuis P4, accès à l'agenda (écran provisoire si 016 n'est pas fusionné).
- [ ] CA5 : test de bout en bout « prêt en deux minutes » : P1 → P2 → P3 (proposition prête cochée) → P4 sans erreur, en `fr` et `ar` ; le PO chronomètre le parcours à la main en recette (objectif : moins de 2 minutes pour un nouveau venu) et note le temps.
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : copie refusée par le navigateur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : lien long
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proLink.title` | à fixer par le PO (fr, ar) | ☐ |
| `proLink.shareWhatsApp` | à fixer par le PO | ☐ |
| `proLink.copy` / `proLink.copied` | à fixer par le PO | ☐ |
| `proLink.shareMessage` (message prérempli, avec le lien) | à fixer par le PO | ☐ |
| `proLink.goToAgenda` | à fixer par le PO | ☐ |

## Hors périmètre
- Code QR, partage Instagram dédié : non prévus dans le périmètre.
- Aperçu du lien dans WhatsApp (ticket 017).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : CA5 précisé — le chronométrage « deux minutes » est fait **par le porteur ou un proche qui découvre l'appli**, sur la recette, en `fr` puis en `ar` ; le temps est noté dans ce ticket. Le PO ne manipule pas d'appareil : il relit le temps noté lors de sa recette.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
