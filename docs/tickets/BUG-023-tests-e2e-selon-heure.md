# BUG-023 — Tests e2e rouges selon l'heure de la CI, autour de minuit (heure du Maroc = GMT)

- **Statut** : corrigé — PR #108
- **Gravité** : mineure (tests seulement : l'appli se comporte comme voulu ; la CI échoue au hasard de l'heure de lancement)
- **Trouvé le** : 22/12/2026, par la CI des PR #99 et #107 (run GitHub 50555730874)
- **Tickets liés** : étape 6 (visio), 022-d (boutons « Rejoindre la visio », texte « la veille ») ; 016-b (agenda, affichage Semaine)
- **Branche** : `fix/BUG-023-tests-visio-heure`

## Étapes pour reproduire
1. Lancer `e2e/tests/rejoindre-la-visio.spec.ts` entre 00 h 00 et 00 h 15 GMT (ou entre 21 h 00 et 21 h 15 pour le test P6, entre 23 h 45 et minuit pour les tests « page restée ouverte » et « hors ligne »).
2. Lancer `e2e/tests/agenda-semaine.spec.ts` (projets téléphone) de sorte que le fichier soit chargé avant minuit et un test joué après.

## Attendu
Tests verts quelle que soit l'heure de lancement.

## Obtenu
- `rejoindre-la-visio.spec.ts:113` « avant l'ouverture : heure d'ouverture du Maroc, barre inchangée » (chromium-desktop-views-off, chromium-phone-views-off) : « La visio ouvrira la veille à 23 h 5x… » au lieu de « La visio ouvrira à … ». Le rendez-vous est créé à `Date.now() + 24 h` : juste après minuit, il commence avant 00 h 15 et la visio ouvre donc la veille. C'est le comportement voulu de l'appli (texte `videoOpensAtDayBefore`, ticket 022-d) ; le test ne le prévoyait pas.
- `agenda-semaine.spec.ts:464` « les sept jours l'un sous l'autre… nombre à partir de 10 » (chromium-phone, webkit-phone), même run, vers minuit.

## Piste
Les tests construisent leurs heures à partir de `Date.now()` sans tenir compte du passage de minuit. Le code de l'appli n'est pas en cause.

## Correction
Tests seulement ; **aucun changement du code de l'appli** (le texte « la veille » et l'agenda sont justes).

`e2e/tests/rejoindre-la-visio.spec.ts` (cinq tests touchés, tous du même défaut) :
- « avant l'ouverture » de C4 (ligne 113, l'échec de la CI) et de P6 (rendez-vous à + 3 h, rouge entre 21 h 00 et 21 h 15) : rendez-vous **après-demain à midi**, loin de minuit (`dayAfterTomorrowAt(12)`).
- « page restée ouverte » et « hors ligne à l'heure d'ouverture » (début à + 15 min 15 s, rouges entre 23 h 45 et minuit) : le début reste relatif à l'heure (le test attend l'ouverture en vrai), la phrase attendue est calculée selon le début (`opensAtClient(startsAt)` : « la veille » si le début tombe avant 00 h 15, comme `isVideoOpeningDayBefore` du domaine).
- « P6 et agenda dans la fenêtre » (premier serveur) et « agenda (P5) : Visio ouverte » (début à + 5 min, rouges entre 23 h 55 et minuit : le rendez-vous est demain, l'agenda montre aujourd'hui) : l'agenda est ouvert sur le jour du rendez-vous (`/pro?date=…`, `agendaPathOf`).

`e2e/tests/agenda-semaine.spec.ts` (ligne 464, l'autre échec de la CI : **même défaut**) : `NEXT_MONDAY`, décalage en jours figé au chargement du fichier, était ajouté à un « aujourd'hui » recalculé à chaque appel. Fichier chargé avant minuit, test joué après : `wk(0, …)` tombait un mardi, les titres attendus glissaient d'un jour (reproduit : « Mardi 29 décembre » attendu, « Lundi 28 décembre » affiché). Remplacé par `FIRST_MONDAY_MS`, instant absolu figé au chargement, au moins deux jours plus tard (sinon le lundi d'après) : un dimanche soir, le lundi suivant ne devient plus la semaine en cours.

`e2e/tests/agenda-mois.spec.ts` (même défaut, plus rare) : `NEXT_MONTH_DATA`, figé au chargement, devient `nextMonthData()`, calculé à chaque test comme les adresses du mois (sinon faux si minuit du dernier jour du mois passe entre le chargement et le test).

### Autres specs examinées (non modifiées)
- `agenda-jour.spec.ts`, `agenda-mois.spec.ts` (cases « aujourd'hui »), `choisir-un-creneau.spec.ts:210` : « aujourd'hui » recalculé à chaque appel, comme le serveur ; ne casse que si minuit passe dans les quelques secondes entre la création des données et l'affichage. Risque résiduel faible, laissé tel quel.
- `vos-clients.spec.ts` : jeu `CLIENTS` figé au chargement, mais les nombres attendus sont recalculés à partir des mêmes dates : cohérent.
- `visio-erreurs.spec.ts` : la phrase « Elle ouvrira le {jour} » donne toujours le jour, pas de « veille » : sans risque. `reserver-sans-compte.spec.ts:330` se saute déjà avant 10 h.
- `captures-016b.spec.ts` (semaine figée au chargement) et les autres `captures-*` : captures lancées à la main, hors CI (sauf `captures-022c/e`, non concernés) ; non modifiés.

## Tests
Pas de test unitaire (le défaut est dans les tests e2e). Preuve par **horloge simulée** : un script local (hors dépôt) décale `Date` de Node pour le lanceur Playwright et les serveurs Next (`NODE_OPTIONS=--require …`), et la page installe la même heure (`page.clock.install`, ajout temporaire retiré). Les versions d'origine des specs, copiées à côté, servent de témoin rouge.

| Heure GMT simulée | Specs | Origine | Corrigé |
|---|---|---|---|
| 00 h 02 | visio « avant l'ouverture » C4 (desktop et phone views-off) | 2 rouges : « La visio ouvrira la veille à 23 h 47… », l'échec exact de la CI | verts |
| 21 h 05 | visio « avant l'ouverture » P6 | 2 rouges (« la veille à 23 h 50 ») | verts |
| 23 h 55 → minuit passé | `rejoindre-la-visio.spec.ts` entière, 6 projets (chromium et webkit-phone, avec et sans views-off) | 14 rouges (« la veille », agenda vide, « Visio ouverte » absent) | **54 verts** |
| 00 h 04 | `rejoindre-la-visio.spec.ts` entière, 6 projets | — | **54 verts** |
| 23 h 59 → minuit passé dans le test (attente temporaire de 30 s) | agenda-semaine:464, chromium-phone et webkit-phone | 2 rouges (« Mardi 29 décembre » attendu, « Lundi 28 décembre » reçu) : l'échec de la CI | verts |
| dimanche 27/12 23 h 58 → lundi | `agenda-semaine.spec.ts` entière, 4 projets | — | 46 verts, 4 rouges dus à la simulation (voir plus bas) |
| 31/12 23 h 58 → 1er janvier | `agenda-mois.spec.ts` entière, 4 projets | — | 51 verts, 2 rouges dus à la simulation |

Rouges dus à la simulation, pas au bug : les tests « Nouveau » (agenda-semaine:378 et :758, agenda-mois:396). `createdAt` est posé par `now()` de PostgreSQL, que la simulation ne décale pas : les rendez-vous créés paraissent avoir des jours (ou être dans le futur) pour le serveur décalé. Verts à l'heure réelle.

À l'heure réelle (23/12, après-midi) : `rejoindre-la-visio`, `agenda-semaine`, `agenda-mois`, tous les projets : **175 verts, 69 sautés** (sautés = tests réservés à un autre format ou à un autre serveur), 0 rouge.

`pnpm lint`, `pnpm typecheck`, `pnpm format:check` : verts.

## Comment tester
- Test ciblé : `cd e2e && pnpm exec playwright test rejoindre-la-visio.spec.ts agenda-semaine.spec.ts agenda-mois.spec.ts` (après `pnpm --filter @rdv/web build:e2e`).
- Simulation de minuit (facultatif) : précharger dans `NODE_OPTIONS` un module qui décale `Date` (`Date.now` et `new Date()` sans argument) d'un écart fixe passé par variable d'environnement, et installer la même heure dans la page (`page.clock.install({ time: Date.now() })` en `beforeEach`). Les tests « Nouveau » ne valent rien dans ce mode (horloge de PostgreSQL non décalée).
- Sur l'appareil de test : sans objet (tests seulement).

## Fichiers modifiés
- `e2e/tests/rejoindre-la-visio.spec.ts`
- `e2e/tests/agenda-semaine.spec.ts`
- `e2e/tests/agenda-mois.spec.ts`
- `docs/tickets/BUG-023-tests-e2e-selon-heure.md`

### Points d'attention pour la revue
- `wk(…, 0)` d'agenda-semaine peut maintenant être la semaine d'après la prochaine (si le lundi suivant est demain) : vérifié vert un mercredi (heure réelle) et un dimanche soir (simulé), mais c'est un changement de sens du jeu de données.
- Le passage de minuit pendant les quelques secondes d'un test reste possible pour les specs « aujourd'hui » (voir la liste) : non traité, faible.

## Revue + QA (23/12/2026)

**Verdict : vert.** Chaque correction supprime la dépendance à l'heure sans retirer ni relâcher d'assertion ; le témoin d'origine rougit à l'heure simulée, la version corrigée reste verte.

### Ce qui a été lancé
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : verts.
- `pnpm --filter @rdv/web build:e2e` puis, depuis `e2e/`, `E2E_PORT=3260 pnpm exec playwright test rejoindre-la-visio.spec.ts agenda-semaine.spec.ts agenda-mois.spec.ts` à l'heure réelle (23/12, 14 h 10 GMT, un mercredi), tous les projets : **175 verts, 69 sautés, 0 rouge** (3,8 min). Suite complète non lancée (elle sature la base partagée 5433 quand plusieurs agents tournent) : les specs touchées seules suffisent pour un changement limité à ces trois fichiers.
- **Horloge simulée** (module préchargé par `NODE_OPTIONS` qui décale `Date` du lanceur et des serveurs, `page.clock.install` ajouté temporairement dans la page ; port 3390), projets `chromium-desktop` et `chromium-desktop-views-off`, avec un **témoin** = la spec d'origine (`origin/develop`) copiée à côté :
  - 23 h 50 GMT, tests « avant l'ouverture » (C4 et P6), « page restée ouverte », « hors ligne à l'heure d'ouverture », « agenda (P5) », « P6 et agenda dans la fenêtre » : témoin **2 rouges** (« La visio ouvrira la veille à 23 h 50… », l'échec décrit) ; corrigé **6 verts**, dont la branche « la veille » de `opensAtClient`, qui n'est jamais jouée à l'heure réelle de l'après-midi.
  - 23 h 57 GMT, « agenda (P5) » et « P6 et agenda dans la fenêtre » : témoin **1 rouge** (agenda P5, « element(s) not found ») ; corrigé verts.
  - Fichiers temporaires retirés ensuite (`git status` propre), serveurs du port 3390 arrêtés par Playwright.

### Point ouvert : `wk(…, 0)` d'agenda-semaine, pour chaque jour de la semaine
Calcul rejoué à part (script hors dépôt) pour un chargement du fichier à 00 h 01, 12 h et 23 h 59 de chaque jour du 21 au 27/12/2026, test joué deux minutes plus tard :
- `FIRST_MONDAY_MS` est **toujours un lundi** et **toujours au moins un jour après** le jour du test, y compris si minuit passe entre-temps.
- Du lundi au samedi : c'est le lundi de la semaine prochaine (décalage 7 à 2 jours), comme avant.
- Le dimanche seulement : décalage 1 → 8, donc la semaine d'après la prochaine. Aucun test d'agenda-semaine ne suppose « semaine prochaine » au sens strict : toutes les pages sont ouvertes par `weekPath()` / `?date=` calculés avec `wk`, les textes attendus (`dayLabel`, « Prochain rendez-vous ») sont tirés des mêmes dates, et les semaines passées sont calculées à part depuis `dayStart(0)`. Les rendez-vous sont posés en base, sans horizon de réservation. **Correct pour les sept jours.**
- Contre-épreuve logique : chargement le 23/12 à 23 h 59 min 30 s, test une minute plus tard : l'ancienne formule donne `wk(0)` = mardi 29/12 (le décalage d'un jour de la CI), la nouvelle lundi 28/12.
- `opensDayBefore` comparé à `isVideoOpeningDayBefore` du domaine (jours civils de l'ouverture et du début) : mêmes résultats aux bornes 00 h 00, 00 h 14 (veille), 00 h 15, 00 h 16, 12 h, 23 h 59 (pas veille). Valable parce que l'heure du Maroc = GMT (décision 25).

### Revue de code
Bloquant : aucun.
Important : aucun.
Mineur :
- `e2e/tests/agenda-semaine.spec.ts` : le commentaire de `weekPath` disait encore « 0 = semaine prochaine » ; faux le dimanche depuis la correction. Corrigé par la QA (voir plus bas).
- C4 et P6 « avant l'ouverture » : rendez-vous passé de « + 24 h » / « + 3 h » à « après-demain midi ». Ce que ces tests vérifiaient (phrase sans « la veille », fuseau dit côté client et pas côté professionnel, barre inchangée, axe) est intact ; la phrase « la veille » reste couverte par le test dédié « rendez-vous à 00 h 05 ». Pas d'assertion retirée : l'ancienne constante `opensAtClient` est remplacée par une fonction qui donne la même expression hors de la fenêtre 00 h 00 – 00 h 15.
- `agendaPathOf` (`/pro?date=…`) : même affichage par défaut que `/pro` (Semaine sur ordinateur, Jour sur téléphone), seul le jour change ; le test reste aussi exigeant.
- Risque résiduel accepté par le développeur (specs « aujourd'hui » si minuit passe pendant les quelques secondes d'un test) : d'accord, faible et documenté.

### Petites corrections faites par la QA (commit séparé)
- `test(BUG-023) : commentaire de weekPath conforme au lundi de départ (dimanche : semaine d'après)`.

### Tests ajoutés par la QA
- Aucun (le défaut est dans les tests ; la preuve est la simulation ci-dessus). Règle ajoutée à `docs/tests.md` (1.2) : tests e2e indépendants de l'heure de lancement, et méthode de vérification.

### Non vérifié
- Suite complète `pnpm check` + `pnpm test:e2e` (base partagée saturée par les agents en parallèle) : la CI de la PR la jouera.
- Projets WebKit sous horloge simulée (vérifiés par le développeur ; à l'heure réelle, verts ici).
- agenda-semaine et agenda-mois sous horloge simulée : non rejoués par la QA (rejoués par le développeur, voir le tableau) ; vérifiés ici par le calcul ci-dessus et à l'heure réelle.
- Appareil de test : sans objet (tests seulement).
