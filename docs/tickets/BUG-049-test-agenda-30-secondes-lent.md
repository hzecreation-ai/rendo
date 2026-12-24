# BUG-049 — Le test « mise à jour toutes les 30 s » de l'agenda échoue quand la page est lente

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : cosmétique (test seulement, l'appli n'est pas en cause)
- **Trouvé le** : 24/12/2026, par la QA du ticket 058 (PR 2)
- **Tickets liés** : aucun
- **Branche** : `fix/BUG-051-tests-selon-l-heure` (avec BUG-051)

## Étapes pour reproduire
1. Poste chargé : `pnpm test:e2e agenda-jour --project=webkit-desktop-views-off`.
2. Test « mise à jour toutes les 30 s, en pause quand la page est cachée, tout de suite au retour ».

## Attendu
Aucune requête `/api/pro/agenda` avant 30 s d'horloge de la page.

## Obtenu
Vu une fois, pendant un passage du fichier entier : une requête déjà partie (`expect(calls).toHaveLength(0)`, reçu 1). Rejoué seul : 10/10 verts.

## Piste
Lecture du test, cause non prouvée : `page.clock.install()` laisse l'horloge avancer avec le temps réel. Le test ajoute 29 s, puis attend 0,5 s : si la prise en main de la page a déjà pris plus d'une demi-seconde, les 30 s sont dépassées. Figer l'horloge après le chargement (`page.clock.pauseAt`) avant d'avancer de 29 s.

## Tests
Pas de test reproducteur séparé : c'est le test lui-même. Après correction, le rejouer 10 fois avec un délai réel ajouté avant les 29 s.

## À voir en même temps : test axe de `agenda-mois`, lent
Ajouté le 24/12/2026 (revue du lot BUG-045). « axe sans violation critique ou sérieuse : trois thèmes… » enchaîne 60 pages dans un seul test. Durées en CI (PR #144) : 53 à 56 s sous WebKit, 38 s sous Chromium ordinateur, pour un délai de 300 s. En local, 48 s sous Chromium ; WebKit non mesuré (essai coupé avant la fin). Piste : un test par thème, pour répartir la durée.

## Correction
- **Mise à jour toutes les 30 s** (`agenda-jour.spec.ts`) : l'horloge de la page est arrêtée **avant** le chargement, et non après comme proposé dans la piste. Elle n'avance donc que par le test, même si la page est lente à démarrer.
- **Contrôle axe** (`agenda-mois.spec.ts`) : un test par thème. Mêmes écrans : 60 comptés avant, 3 × 20 après ; chaque test vérifie qu'il en a contrôlé 20.

L'appli n'est pas modifiée.

## Résultats
| Essai | Avant | Après |
|---|---|---|
| 3 secondes réelles ajoutées avant les 29 s, quatre projets | **40 échecs** sur 40 | **40 verts** sur 40 |
| Contrôle axe, Chromium ordinateur (4 tests en parallèle) | 52 s en un test | 22 à 23 s par thème |
| Contrôle axe, WebKit ordinateur | non mesuré (essai coupé avant la fin) | 1,7 min par thème en local, pour 5 min permises |

La cause est donc confirmée : une page lente suffit à faire échouer l'ancienne version. Détail : `docs/tests.md`, partie 7.84.

## Comment tester
- `pnpm test:e2e agenda-jour -g "mise à jour toutes les 30 s"` ; `pnpm test:e2e agenda-mois -g "axe sans violation critique"`.
- Sur l'appareil de test : sans objet.

## Points d'attention pour la revue
- Neuf professionnels sont créés au lieu de trois (trois par thème) : la durée totale augmente un peu, la durée de chaque test baisse.

## Fichiers modifiés
`e2e/tests/agenda-jour.spec.ts`, `e2e/tests/agenda-mois.spec.ts`.

## Revue + QA (24/12/2026)

**Verdict : vert.** L'horloge arrêtée ne vide pas le test de son sens, et les 60 écrans restent contrôlés.

### Vérifié
- Format, lint et types : verts. CI de la PR #146 sur `8ce4f1e` : verte, 12 parties sur 12.
- `agenda-jour`, `agenda-mois` et `reserver-sans-compte`, tous projets : 303 verts, 73 sautés, 0 échec.
- **Contrôle axe** : 2 langues × 10 écrans par thème, soit 20, comptés par le test lui-même ; 3 thèmes, soit 60. Mêmes écrans et mêmes attentes qu'avant. Durée par thème en CI : 13 à 17 s sous Chromium, 22 à 31 s sous WebKit.

### Contre-épreuves (mise à jour de l'agenda, 4 projets, toutes annulées)
| Changement dans l'appli | Résultat |
|---|---|
| Mise à jour périodique retirée | 4 échecs : aucune requête à 30 s |
| Toutes les 10 s | 4 échecs : une requête avant 30 s |
| Toutes les 35 s | 4 échecs : aucune requête à 30 s |
| Aucun (témoin, 5 répétitions) | 20 verts |

### Revue de code
Rien à signaler.

### Non vérifié
- L'épreuve des 3 secondes ajoutées n'a pas été refaite (mesures de l'auteur plus haut).
