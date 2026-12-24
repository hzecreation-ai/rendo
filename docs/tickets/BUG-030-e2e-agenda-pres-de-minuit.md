# BUG-030 — Test e2e « P5 → P6 par une ligne de l'agenda » rouge près de minuit (heure du Maroc = GMT)

- **Statut** : corrigé, PR #119
- **Gravité** : mineure (test seulement : l'appli se comporte comme voulu ; la CI échoue selon l'heure de lancement)
- **Trouvé le** : 23/12/2026, par la CI (runs GitHub 51466748274 et 51466755689, lancés vers 23 h 47 GMT)
- **Tickets liés** : 046 (indicateur de chargement) ; BUG-023 (même famille : tests e2e selon l'heure)
- **Branche** : `fix/BUG-030-e2e-agenda-pres-de-minuit`

## Étapes pour reproduire
1. Lancer `e2e/tests/indicateur-de-chargement.spec.ts` (test « P5 → P6 par une ligne de l'agenda… », ligne 358) entre 23 h 50 et minuit GMT.
2. Projets `chromium-phone` et `webkit-phone` (affichage Jour par défaut sur téléphone).

## Attendu
Test vert quelle que soit l'heure de lancement.

## Obtenu
Échec sur `chromium-phone` et `webkit-phone` : la ligne du rendez-vous n'est pas trouvée dans l'agenda de `/pro` (`expect(row).toBeVisible()`).

## Piste
Le test crée un rendez-vous à `Date.now() + 10 min` puis ouvre `/pro`, qui montre aujourd'hui. Après 23 h 50 GMT, le rendez-vous tombe le lendemain : il n'est pas dans l'affichage du jour (téléphone). Sur ordinateur (affichage Semaine), il ne manque que le dimanche soir. Le code de l'appli n'est pas en cause. Correction : ouvrir l'agenda sur le jour du rendez-vous (`/pro?date=…`), comme `agendaPathOf` de BUG-023 (`docs/tests.md`, 1.2).

## Correction
Test seulement ; **aucun changement du code de l'appli**. Même méthode que BUG-023 (`agendaPathOf` de `rejoindre-la-visio.spec.ts`, règle de `docs/tests.md`, 1.2) :

- `e2e/tests/indicateur-de-chargement.spec.ts`, test « P5 → P6 par une ligne de l'agenda » : le début du rendez-vous (`Date.now() + 10 min`) est gardé dans `startsAt` et l'agenda est ouvert sur son jour, `/pro?date=AAAA-MM-JJ` (heure du Maroc = GMT), au lieu de `/pro` (aujourd'hui). Même affichage par défaut (Jour sur téléphone, Semaine sur ordinateur), seul le jour change ; aucune assertion retirée ni relâchée.

### Autres specs examinées (non modifiées)
Recherche de `Date.now() ±` dans `e2e/tests/*.spec.ts` (hors `captures-*`), croisée avec les specs qui ouvrent l'agenda (`/pro`) :
- `rejoindre-la-visio.spec.ts` : déjà corrigée par BUG-023 (`agendaPathOf`).
- `supprimer-son-compte.spec.ts` (`inMinutes(30)`…) : les rendez-vous servent au compte et à l'effacement ; `/pro` n'y est ouvert qu'après la suppression (renvoi vers la connexion). Sans risque.
- `vos-clients.spec.ts:103` (+ 30 min, annulé) : nombres attendus recalculés à partir des mêmes dates (déjà vu par BUG-023). Sans risque.
- `rendez-vous-pro.spec.ts:381`, `etat-des-rappels.spec.ts:275`, `visio-erreurs.spec.ts` : fiche P6 ou visio ouverte directement par son adresse, pas par l'agenda. Sans risque.
- Les autres (`+ 3 jours`, `+ 10 jours`, `choisir-un-creneau`, `reserver-sans-compte`) : jours entiers ou déjà traités par BUG-023.

## Tests
Pas de test unitaire (le défaut est dans un test e2e). Preuve par **horloge simulée**, comme BUG-023 : un module hors dépôt, préchargé par `NODE_OPTIONS=--require …`, décale `Date` (`Date.now`, `new Date()` sans argument) du lanceur et des serveurs Next ; la version d'origine de la spec (`develop`), copiée à côté, sert de témoin. Rien de temporaire n'est committé.

| Heure GMT simulée | Projets | Origine (témoin) | Corrigé |
|---|---|---|---|
| 23 h 55 (24/12) | chromium-phone, webkit-phone, chromium-desktop | **2 rouges** (les deux téléphones : `expect(row).toBeVisible()`, « element(s) not found », l'échec de la CI) ; desktop vert (Semaine, pas un dimanche) | **3 verts** |

À l'heure réelle (24/12, après-midi), `indicateur-de-chargement.spec.ts` entière, tous les projets, 3 workers, port 3420 : **60 verts**, 0 rouge.

`pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts. Suite complète (`pnpm check` + `pnpm test:e2e`) non lancée (base partagée 5433, autres agents en parallèle) : la CI de la PR la jouera.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web build:e2e`, puis depuis `e2e/` : `E2E_SKIP_BUILD=1 E2E_PORT=3420 pnpm exec playwright test indicateur-de-chargement.spec.ts -g "P5 → P6"`.
- Simulation de minuit (facultatif) : voir `docs/tests.md`, 1.2 (module préchargé qui décale `Date`, écart = 23 h 55 GMT − maintenant). Ici `page.clock` n'est pas nécessaire : le jour affiché est choisi par le serveur.
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés
- `e2e/tests/indicateur-de-chargement.spec.ts`
- `docs/tickets/BUG-030-e2e-agenda-pres-de-minuit.md`

### Points d'attention pour la revue
- Le module de décalage doit remplacer `Date` par une fonction qui recopie `UTC`, `parse` et le prototype : une sous-classe (`class extends Date`) fait échouer le chargement de `next.config.ts` (« Date.UTC is not a function »). Utile à qui rejouera la simulation.
- Risque résiduel inchangé (déjà accepté par BUG-023) : minuit qui passe entre la création du rendez-vous et l'affichage, quelques secondes.

## Revue + QA (24/12/2026)

**Verdict : vert**. L'agenda s'ouvre sur le jour du rendez-vous ; le test prouve toujours la barre sur l'agenda (P5 → P6) et ne dépend plus de l'heure de lancement.

### Suite complète
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts (worktree QA séparé, tête détachée sur 1a2ed3e).
- `pnpm --filter @rdv/web build:e2e` puis `E2E_SKIP_BUILD=1 E2E_PORT=3430 pnpm exec playwright test indicateur-de-chargement.spec.ts --workers=3` : **60 verts**, 0 rouge (tous les projets, heure réelle).
- `pnpm check` et `pnpm test:e2e` complets : non lancés (base partagée 5433, autres agents ; consigne du lancement) ; la CI de la PR les jouera.

### Critères d'acceptation
- Test vert quelle que soit l'heure de lancement : ✅ par horloge simulée à 23 h 55 GMT (voir contre-épreuve) et à l'heure réelle.
- Aucun changement du code de l'appli : ✅ (`git diff develop...` : la spec et la fiche seulement).

### Conditions de vérification
- Téléphone (affichage Jour) et ordinateur (Semaine) : ✅ (chromium-phone, webkit-phone, chromium-desktop à 23 h 55 ; tous les projets à l'heure réelle). Thème, police agrandie, hors ligne : sans objet (test seulement).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `e2e/tests/indicateur-de-chargement.spec.ts:366` : l'adresse est écrite en ligne et non par `agendaPathOf`, qui n'est pas une aide partagée mais une constante locale de `rejoindre-la-visio.spec.ts` (rien dans `e2e/tests/helpers/`). L'expression est identique et le motif `?date=${….toISOString().slice(0, 10)}` est déjà répandu dans les specs : acceptable. À mettre en commun dans `helpers/` si un troisième cas apparaît.
- Le test n'est pas affaibli : même rendez-vous (`Date.now() + 10 min`), même ligne cherchée, mêmes assertions (barre, annonce, arrivée sur P6, barre partie) ; seul le jour affiché change (`/pro?date=` du jour courant équivaut à `/pro` hors de la fenêtre de minuit).

Recherche refaite par la QA (specs hors `captures-*`, croisant `Date.now()`, `new Date()` ou `inMinutes` avec une ouverture de `/pro` ou `/pro?view=` sans `date=`) : mêmes conclusions que la fiche. Les autres `goto("/pro")` de `indicateur-de-chargement.spec.ts` (l. 176, 323, 402, 428, 451) ne cherchent aucun rendez-vous du jour. `vos-clients.spec.ts:176`, `site-installable.spec.ts:251` et `supprimer-son-compte.spec.ts:248` : `/pro` sert de point d'entrée, d'écran hors ligne ou de renvoi, sans ligne d'agenda attendue. `mes-rendez-vous.spec.ts:254` (`Date.now() − 10 min`) : fenêtre de visio du client, pas d'affichage par jour. Aucun autre cas.

### Petites corrections faites par la QA (commit séparé)
- `docs/tests.md`, 1.2 : règle citée avec BUG-030, et piège du module de décalage (une fonction, pas une sous-classe de `Date`) noté pour qui rejouera la simulation.

### Tests ajoutés par la QA
- Aucun (la spec corrigée est le test).

### Contre-épreuves
- Horloge simulée à 23 h 55 GMT (module hors dépôt préchargé par `NODE_OPTIONS=--require`, `Date` remplacée par une fonction ; lanceur et serveurs Next décalés), avec la version `develop` de la spec copiée à côté comme témoin : témoin **rouge** sur chromium-phone et webkit-phone (`expect(row).toBeVisible()`, « element(s) not found », l'échec de la CI), vert sur chromium-desktop ; version corrigée **verte** sur les trois. Joué deux fois, même résultat. Témoin supprimé, `git status` vide ensuite.

### Non vérifié
- Suite complète `pnpm check` + `pnpm test:e2e` (laissée à la CI).
- Minuit qui passe entre la création du rendez-vous et l'affichage (quelques secondes) : risque résiduel déjà accepté par BUG-023.
- Appareil de test : sans objet (test seulement).
