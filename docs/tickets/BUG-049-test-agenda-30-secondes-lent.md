# BUG-049 — Le test « mise à jour toutes les 30 s » de l'agenda échoue quand la page est lente

- **Statut** : à corriger
- **Gravité** : cosmétique (test seulement, l'appli n'est pas en cause)
- **Trouvé le** : 24/12/2026, par la QA du ticket 058 (PR 2)
- **Tickets liés** : aucun
- **Branche** : `fix/BUG-049-test-agenda-30-secondes`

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
