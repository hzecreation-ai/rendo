# Ticket 029-b — Contrôle axe de tous les écrans, dans les trois thèmes

- **Statut** : en revue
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
- [x] CA1 : le tableau couvre chaque écran, avec le nom de la spec ; aucune case vide sans raison écrite.
- [x] CA2 : chaque écran à thème contrôlé dans les trois thèmes ; `fr` et `ar` au moins une fois par écran ; téléphone et ordinateur quand la mise en page diffère.
- [x] CA3 : états contrôlés aussi : formulaire en erreur, encadré de confirmation ouvert, liste vide, C3 avec la proposition de compte, P2 avec le code.
- [x] CA4 : aucune violation critique ou sérieuse ; sinon fiche `BUG-NNN` et test reproducteur désactivé. Aucune règle d'axe désactivée pour faire passer un test.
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

## Réalisation (agent qa, 24/12/2026)
Inventaire relevé à l'exécution, puis une spec pour les seuls trous : 8 tests, 100 analyses. Tableau complet : `docs/tests.md`, partie 7.76. Aucun code du produit modifié.

**Trous trouvés**
- Jamais contrôlés : page d'erreur imprévue, compte de professionnel supprimé, P6 et P8 introuvables, C1 sans créneau ou en erreur, C4 commencé ou passé, code faux, P11 en erreur, menu ouvert.
- Jamais en arabe : notifications de P9, « lien expiré » seul.
- Un thème manquant : P9 « Connexion par WhatsApp », code de P2, encadré d'annulation de C4, C4 ouvert depuis C7.

**Défauts**
- Produit : aucune violation critique ou sérieuse.
- Contrôle : axe ne lisait pas les contrastes de l'arabe en « Encre » et dans l'identité du produit, ni ceux de C1 sur ordinateur. Fiche **BUG-036**, trois tests désactivés. La nouvelle spec contourne le défaut ; les autres specs l'ont encore. Avec le contournement appliqué partout une fois : toujours aucune violation.

### Fichiers modifiés
- `e2e/tests/axe-tous-les-ecrans.spec.ts` (nouveau)
- `docs/tests.md` (7.76), `docs/tickets/BUG-036-contrastes-ignores-par-axe.md` (nouveau)

### Comment tester
`pnpm test:e2e axe-tous-les-ecrans`

### Résultats
- Mise en forme, lint, types : verts. Tests de la racine : 164 sur 164.
- Nouvelle spec : 8 sur 8, quatre lancements de suite ; 3 tests désactivés (BUG-036).
- Specs qui appellent l'aide, Chromium, aide modifiée le temps de la mesure : 1 797 réussis, 135 sautés, 1 échec, `presentation` « affichage principal ≤ 2,5 s », poste chargé ; vert rejoué ensuite.
- Contre-épreuve : 6 contrastes abîmés, 8 tests sur 8 échouent ; annulée.
- `pnpm check` et suite e2e complète : **non lancés en entier en local**, à lire en CI (CA5 ouvert).

### Temps de la CI
77 s de test en tout à deux navigateurs en parallèle, soit environ 3 s par partie (estimation, à mesurer sur la PR). `split-tests.mjs --check 12` : 5 603 tests, 0 perdu, 0 en double.

### Points d'attention pour la revue
- `judgeAllContrasts` remplace une fonction du navigateur (`getImageData`) pendant l'analyse et retire la bande décorative de C1. Il ajoute des textes à l'examen, il n'en retire pas.
- La page d'erreur est provoquée par un fuseau horaire inconnu en base : le journal du serveur montre donc deux `RangeError` attendues.
- Textes en partie sous une barre fixe et miniatures de P10 : axe ne conclut pas, et l'aide ne le signale pas.
- Vu en passant : en arabe, l'onglet de P1 à P5 finit par « Rendo » en lettres latines, celui des autres écrans par « روندو ». Hors périmètre, à trancher par le PO.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
