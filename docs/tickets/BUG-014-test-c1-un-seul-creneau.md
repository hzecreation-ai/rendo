# BUG-014 — Test de C1 « cases d'au moins 48 × 48 px, 8 px d'écart » en échec entre 14 h et 15 h GMT : le premier jour n'a plus qu'une heure

- **Statut** : en revue
- **Gravité** : haute (bloque toutes les PR une partie de la journée ; pas de défaut vu par l'utilisateur)
- **Trouvé le** : 17/12/2026, par la CI (`develop`, run 50070397610, commit 9299637 ; aussi sur la PR #57)
- **Tickets liés** : 014 (écran C1)
- **Branche** : `fix/BUG-014-test-c1-un-seul-creneau`

## Étapes pour reproduire
1. Lancer `e2e/tests/choisir-un-creneau.spec.ts`, test « fr/ar : cases d'au moins 48 × 48 px, 8 px d'écart » (ligne 584), entre 14 h et 15 h GMT.
2. Le test crée un professionnel avec des plages tous les jours (9 h-12 h, 14 h-17 h, 18 h-20 h, rendez-vous d'une heure) et ouvre `/{slug}` sans jour choisi.
3. Il mesure l'écart entre les deux premières heures affichées.

## Attendu
Le test mesure l'écart entre deux heures voisines, quelle que soit l'heure du passage.

## Obtenu
`TypeError: Cannot read properties of undefined (reading 'left')` (ligne ~601, `evaluateAll` sur les heures : `b` est indéfini), sur tous les navigateurs. Run 50070397610 lancé à 14 h 01 GMT.

## Piste
Cause confirmée par lecture de code et par le calcul :
- la page choisit par défaut le **premier jour qui a une heure libre** (`packages/domain/src/booking/slot-picker.ts`, l. 141) ;
- une heure n'est libre que si elle commence au moins **4 h** plus tard (`MIN_BOOKING_NOTICE_MIN`, `packages/domain/src/slots/slot-settings.ts`).

Entre 14 h et 15 h GMT, aujourd'hui n'a donc plus que l'heure de 19 h : une seule case, pas de deuxième pour l'écart. Après 15 h, la page passe au lendemain et le test redevient vert, ce qui explique l'échec « une partie de la journée ». Autre faiblesse du même test : entre 6 h et 8 h, les deux premières heures sont 11 h (matin) et 14 h (après-midi), sur deux lignes ; l'« écart » mesuré était alors la largeur d'une case, et le test passait sans rien vérifier.

Le produit se comporte comme prévu : c'est le **test** qui dépend de l'heure.

## Correction
Test seulement (`e2e/tests/choisir-un-creneau.spec.ts`) :
- plages sur un seul jour de la semaine, celui d'après-demain (même façon de faire que les autres tests du fichier) : le jour affiché par défaut a toujours ses 8 heures, loin du délai de 4 h ;
- le test vérifie d'abord que ce jour est choisi et qu'il a 8 heures ;
- l'écart est mesuré entre 9 h et 10 h, et le test exige qu'elles soient sur la même ligne (sinon la mesure ne veut rien dire). Le contrôle n'est pas affaibli : même seuil (7,5 px), mêmes cases mesurées à 48 × 48 px.

Rien ne change dans le code du produit.

### Autres tests qui supposent plusieurs heures le jour même
Revue de `e2e/tests/` (plages tous les jours et page sans `?jour=`) :
- `choisir-un-creneau.spec.ts`, « ordinateur : deux colonnes… » : ne lit que la première heure et le nombre de colonnes de sa grille ; il lui faut **une** heure, toujours présente (la page passe au lendemain). Pas touché.
- `choisir-un-creneau.spec.ts`, tests « 8 créneaux libres », « 7 », « 50 heures » : jours fixés (J+2, J+4) ou plages d'un seul jour : sûrs.
- `choisir-un-creneau.spec.ts`, « hors ligne », « valeur inconnue », « Paris 23 h 30 » : une seule heure suffit. Pas touchés.
- `reserver-sans-compte.spec.ts` : ouvre toujours un jour fixé (`?jour=`). Sûr.
- `captures-014.spec.ts` (captures, sans assertion) : les captures de C1 par défaut montrent un nombre d'heures qui dépend de l'heure du passage. Pas un échec ; signalé seulement.

## Tests
- Reproducteur (fichier temporaire, non versionné) : l'ancien corps du test sur un professionnel dont le premier jour libre n'a qu'une heure (19 h), comme aujourd'hui entre 14 h et 15 h : voir « Réalisation ».
- Le test corrigé ne dépend plus de l'heure du passage (jour choisi à J+2, toujours à plus de 4 h).

## Comment tester
- Test ciblé : `cd e2e && E2E_PORT=3201 pnpm test:e2e tests/choisir-un-creneau.spec.ts`
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés
- `e2e/tests/choisir-un-creneau.spec.ts`
- `docs/tickets/BUG-014-test-c1-un-seul-creneau.md`

## Réalisation

Fait le 17/12/2026 (test seulement, aucun changement du produit).

- **Reproduction** : l'heure du serveur ne se simule pas (l'horloge de Playwright ne règle que le navigateur ; le serveur calcule les heures libres avec sa propre heure). Le cas a donc été recréé par les données : un fichier temporaire (supprimé, non versionné) reprenait l'ancien corps du test sur un professionnel dont le premier jour libre n'a qu'une heure (19 h). Résultat : **4 échecs sur 4 navigateurs**, avec la même erreur que la CI (`TypeError … 'left'` ; sur WebKit : `undefined is not an object (evaluating 'b.left')`). L'heure du run en échec (14 h 01 GMT) confirme la fenêtre 14 h-15 h.
- **Après correction** : le test choisit son jour (J+2, toujours hors du délai de 4 h) et exige 8 heures, puis deux heures sur la même ligne, avant de mesurer ; il ne dépend plus de l'heure du passage.
- **Suite** : `pnpm check` vert (code de sortie 0 ; domain 465, web 457, db 210, i18n 137, integrations 125, jobs 33, autres 71 tests). `e2e/tests/choisir-un-creneau.spec.ts` seul (`E2E_PORT=3201`) : **162 réussis, 50 sautés, 0 échec**.
- **Points d'attention pour la revue** : la mesure se fait entre 9 h et 10 h, sur la même ligne (écart de `top` < 1 px), seuil inchangé (7,5 px) ; `captures-014.spec.ts` reste dépendant de l'heure pour le nombre d'heures montrées (captures seulement, signalé plus haut).
- **Non vérifié** : un passage réel entre 14 h et 15 h GMT (remplacé par la reproduction ci-dessus) ; CI non lancée (pas d'envoi).
