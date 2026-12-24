# Ticket 026-b — Captures et visuels de la fiche Play Store

- **Statut** : à faire
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : 026
- **Dépendances** : 027-x, 040-y
- **Besoins** : périmètre point 7 ; ADR 001, 007 ; `docs/design/identite-du-produit.md`
- **Recette PO** : requise (choix des écrans, textes éventuels)
- **Branche** : `feature/026-b-captures-et-visuels-play-store`

## Besoin (porteur)
« Donc tout doit être soigné » (décision 15.2). La fiche du Play Store est la première image de l'appli.

## Objectif
Les captures `fr` et `ar`, l'icône et l'image de présentation sont prêtes, aux dimensions de Google Play, et se refabriquent par une commande. Réalisé par le `designer-ux` et le `developpeur`.

## Périmètre
1. Spec de captures sur le jeu de démonstration, format téléphone, `fr` et `ar`.
2. Icône 512 × 512 et image de présentation 1 024 × 500, identité du produit.

## Fichiers concernés
- `e2e/tests/captures-play-store.spec.ts` (nouveau ; modèle : les `captures-*.spec.ts` existants, qui ne tournent qu'avec `CAPTURES_DIR`)
- `docs/play-store/visuels/` : fichiers retenus et leur source
- À lire : icônes du ticket 023, `docs/design/identite-du-produit.md`

## Critères d'acceptation
- [ ] CA1 : dimensions, nombre, format et poids relevés dans l'aide officielle de Google Play, date et adresse notées ; un contrôle vérifie la taille de chaque image.
- [ ] CA2 : écrans proposés, au PO de confirmer : agenda, créneaux, lien de réservation, page vue par le client, clients, visio. Même liste en `fr` et `ar`.
- [ ] CA3 : seulement des personnes fictives du jeu de démonstration ; aucun vrai numéro, aucune vraie adresse, aucun visage réel ; rien des outils de développement.
- [ ] CA4 : heure et date maîtrisées : deux lancements donnent les mêmes écrans.
- [ ] CA5 : la spec ne tourne ni dans `pnpm test:e2e` ni en CI sans `CAPTURES_DIR`.
- [ ] CA6 : icône et image de présentation lisibles en petit, sans mention des thèmes ; elles ne citent aucune marque d'un tiers.
- [ ] CA7 : images validées par le porteur ; `pnpm check` vert.

## Tests attendus
La spec elle-même, lancée en `chromium-phone`, et le contrôle des dimensions.

## Sécurité
Vérifier chaque image avant de la versionner : le dépôt est public.

## Changement visible
Pas dans le produit, mais **images publiques : validation du porteur obligatoire**.

## Travail en parallèle
Après 027-x et 040-y, sinon les captures sont à refaire. Compatible avec 026-a. Si un écran demande un interrupteur allumé, utiliser les serveurs existants de `e2e/playwright.config.ts` ; ne pas modifier ce fichier (029-a).

## Conditions de vérification
- [x] Petit écran : format téléphone
- [x] Français et arabe (droite à gauche)
- Autres : sans objet

## Textes exacts
### Textes à fixer par le PO
- Texte éventuel de l'image de présentation et légendes éventuelles des captures (`fr`, `ar`). Par défaut : **aucun texte ajouté**, seulement le nom du produit.

## Hors périmètre
- Textes de la fiche (026-a) ; mise en ligne (026) ; captures pour tablette, sauf si Google les exige.

## Questions au porteur
Aucune, hormis la validation des images.

## Décisions
- 2026-12-24, architecte : reprend la partie « captures, icône, image de présentation » du CA2 du 026.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
