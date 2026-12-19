# Ticket 023 — Site installable : icône, plein écran, page hors ligne (PWA)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 007, 032-a ; identité du produit validée (icône de l'appli) ; nom du produit choisi (nom affiché sous l'icône) ; maquette de la page « hors ligne » validée
- **Besoins** : périmètre point 7 (appli mobile) ; décision « iPhone : le professionnel ajoute le site à son écran d'accueil » ; architecture parties 3.1, 5.3 (rien hors ligne), 7.2 ; ADR 001
- **Recette PO** : requise (nom, icône, texte hors ligne)
- **Maquette** : `docs/design/maquettes/site-installable.html` et `.md` (designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/023-site-installable`

## Besoin (porteur)
« Le pro […] utilise aussi l'app mobile quand il est en dehors du bureau » (décision 15.2) ; « le professionnel sur iPhone ajoute le site à son écran d'accueil » (décision 17.2).

## Objectif
Le site peut être ajouté à l'écran d'accueil (Android et iPhone) avec son icône et s'ouvre en plein écran ; sans réseau, une page simple l'explique. C'est aussi la base de l'appli Android (ticket 025) et des notifications (ticket 024).

## Critères d'acceptation
- [ ] CA1 : manifeste (nom, nom court, icônes à toutes les tailles demandées, y compris « masquable », couleurs, adresse de départ = agenda du professionnel, affichage plein écran) ; icônes Apple pour l'écran d'accueil de l'iPhone.
- [ ] CA2 : service worker **minimal** : page « hors ligne » seulement ; aucune donnée métier mise en cache (partie 5.3) ; mise à jour du service worker sans bloquer l'utilisateur.
- [ ] CA3 : la page de réservation C1 reste dans son budget de performance (le service worker n'alourdit pas le premier chargement).
- [ ] CA4 : critères d'installation de Chrome remplis (vérifiés par Lighthouse) ; essai : ajout à l'écran d'accueil sur le téléphone Android du porteur, et sur un iPhone si disponible (sinon noté).
- [ ] CA5 : tests automatiques (manifeste valide, page hors ligne) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit : manifeste, icônes, couleurs du manifeste et page « hors ligne » (une seule appli pour tous les professionnels, ADR 007) ; la couleur de barre de chaque page reste celle de son jeu (032-b)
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
| `manifest.name` / `manifest.shortName` | à fixer par le PO (dépend du nom du produit) | ☐ |
| `offline.title` / `offline.body` / `offline.retry` | à fixer par le PO (fr, ar) | ☐ |

## Hors périmètre
- Données disponibles hors ligne (exclu, partie 5.3).
- Invitation à installer affichée au professionnel : non prévue dans le périmètre.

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
