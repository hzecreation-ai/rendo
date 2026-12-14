# Ticket 017 — Aperçu du lien quand il est collé dans WhatsApp ou Instagram

- **Statut** : à faire
- **Taille** : S
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 014, 032-b ; identité visuelle validée ; maquette de l'image d'aperçu validée (dans les trois thèmes et dans l'identité du produit pour l'aperçu générique)
- **Besoins** : périmètre point 2 ; décision 19 (page à l'image du professionnel) ; architecture parties 3.2 (aperçu du lien), 7, 13.2 (taille d'image acceptée par WhatsApp) ; ADR 001, 007
- **Recette PO** : requise (titre, description, image)
- **Branche** : `feature/017-apercu-du-lien`

## Besoin (porteur)
« Lien de réservation à partager » (décision 13.8) : le professionnel le colle dans WhatsApp ou Instagram ; un aperçu clair (nom, métier) donne confiance au client.

## Objectif
Quand le lien `/{slug}` est collé dans WhatsApp, un aperçu s'affiche avec le nom du professionnel, son métier et une image générée **aux couleurs de son thème** (ADR 007) ; l'aperçu générique (professionnel inconnu, page de présentation) est aux couleurs du produit.

## Critères d'acceptation
- [ ] CA1 : balises de titre, description et image (Open Graph) par professionnel, dans la langue du professionnel.
- [ ] CA2 : image générée par le serveur, poids et dimensions conformes à ce qu'accepte WhatsApp (vérifié sur la documentation officielle ou par essai, date notée) ; texte arabe correctement affiché dans l'image.
- [ ] CA2 bis : image dans les couleurs et les formes du thème du professionnel ; police du thème si l'arabe s'y affiche correctement (polices `ttf`, `otf` ou `woff` seulement pour `ImageResponse`, vérifié le 2026-12-14), sinon police du produit ; choix noté dans « Réalisation ».
- [ ] CA3 : professionnel inconnu → aperçu générique du produit (identité du produit).
- [ ] CA4 : aucune donnée de client dans l'aperçu.
- [ ] CA5 : essai réel en recette : lien collé dans WhatsApp sur le téléphone du porteur, et dans Instagram si possible ; captures jointes.
- [ ] CA6 : tests automatiques des balises ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [x] Dans les trois thèmes (A, B, C) : une image par thème en `fr` et en `ar`, plus l'aperçu générique ; essai réel dans WhatsApp au moins dans le thème A
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : aperçu dans WhatsApp sur téléphone et WhatsApp Web
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : professionnel sans métier, inconnu
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long dans l'image
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [ ] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent : image légère

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `preview.title` (avec le nom du professionnel) | à fixer par le PO (fr, ar) | ☐ |
| `preview.description` | à fixer par le PO | ☐ |
| `preview.generic.title` / `preview.generic.description` | à fixer par le PO (dépend du nom du produit) | ☐ |

## Hors périmètre
- Photo du professionnel (non prévue).
- Mettre à jour un aperçu déjà partagé quand le professionnel change de thème : WhatsApp garde l'image en mémoire (limite acceptée, ADR 007).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : l'aperçu du lien d'un professionnel suit son thème ; l'aperçu générique suit l'identité du produit (ADR 007).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
