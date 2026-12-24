# Ticket 029-b — Contrôle axe de tous les écrans, dans les trois thèmes

- **Statut** : à faire
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 029
- **Dépendances** : 027-x, 040-y
- **Besoins** : accessibilité « courante » (`CLAUDE.md`) ; architecture partie 11 ; ADR 007
- **Recette PO** : sans objet
- **Branche** : `feature/029-b-axe-tous-les-ecrans`

## Besoin (porteur)
Accessibilité de niveau « courant » (choix du 2026-12-14).

## Objectif
On sait, écran par écran et thème par thème, que le contrôle automatique ne trouve aucune violation critique ou sérieuse. Réalisé par l'agent `qa`.

## Périmètre
Dresser l'inventaire des contrôles existants (une quarantaine de specs appellent déjà `blockingAxeViolations`), puis **combler les trous** seulement.

Écrans : C1 à C7, P1 à P11, page de présentation, « Confidentialité », `/suppression-compte`, écrans « introuvable » et « lien expiré ». Écrans à thème dans « Argile », « Nuit et safran » et « Encre ».

## Fichiers concernés
- `e2e/tests/axe-tous-les-ecrans.spec.ts` (nouveau, pour les trous)
- `e2e/tests/support/page-checks.ts` (`blockingAxeViolations`), lu et non modifié
- `docs/tests.md` : tableau écran × thème × langue → spec

## Critères d'acceptation
- [ ] CA1 : le tableau couvre chaque écran, avec le nom de la spec ; aucune case vide sans raison écrite.
- [ ] CA2 : chaque écran à thème contrôlé dans les trois thèmes ; `fr` et `ar` au moins une fois par écran ; téléphone et ordinateur quand la mise en page diffère.
- [ ] CA3 : états contrôlés aussi : formulaire en erreur, encadré de confirmation ouvert, liste vide, C3 avec la proposition de compte, P2 avec le code.
- [ ] CA4 : aucune violation critique ou sérieuse ; sinon fiche `BUG-NNN` et test reproducteur désactivé. Aucune règle d'axe désactivée pour faire passer un test.
- [ ] CA5 : `pnpm check` et `pnpm test:e2e` verts ; durée ajoutée à la CI notée.

## Tests attendus
Ceux du CA1 au CA3. `toHaveTitle` avant chaque analyse, police et thème chargés (`docs/tests.md`, partie 1.2). Contre-épreuve : un contraste abîmé exprès fait échouer le test.

## Sécurité
Sans objet (données fictives).

## Changement visible
Non. Aucune capture.

## Travail en parallèle
- Avec 029-a : ne pas toucher `e2e/playwright.config.ts` ; utiliser les marques existantes, ou celle du 029-a s'il est fusionné.
- `docs/tests.md` : partie propre.

## Conditions de vérification
- [x] Dans les trois thèmes (A, B, C) et l'identité du produit
- [x] États vide, chargement, erreur
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur

## Textes exacts
Aucun.

## Hors périmètre
- Clavier, police à 200 %, TalkBack, VoiceOver à la main (029). axe ne remplace pas ces essais.
- Corriger les défauts.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : reprend le CA2 du 029.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
