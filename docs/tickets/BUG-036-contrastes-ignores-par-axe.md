# BUG-036 — Le contrôle axe ne lit pas certains contrastes, sans le dire (arabe en « Encre » et identité du produit, C1 sur ordinateur)

- **Statut** : à corriger
- **Gravité** : mineure (tests seulement : aucun contraste insuffisant trouvé sur le site)
- **Trouvé le** : 24/12/2026, par la contre-épreuve du ticket 029-b
- **Tickets liés** : 029-b, BUG-028
- **Branche** : `fix/BUG-036-contrastes-ignores-par-axe`

## Étapes pour reproduire
Retirer `.fixme` des trois tests « BUG-036 » de `e2e/tests/axe-tous-les-ecrans.spec.ts`, puis `pnpm test:e2e axe-tous-les-ecrans -g BUG-036`. Chacun met un texte en gris clair sur fond clair, puis appelle `blockingAxeViolations`.

## Attendu
Une violation `color-contrast`.

## Obtenu
Aucune violation : 3 tests sur 3 échouent.

## Piste
Deux causes dans axe-core 4.14.1, vues dans son code et vérifiées :
1. **Texte arabe, « Encre » et identité du produit.** `color-contrast` saute les polices d'icônes (`isIconLigature`). Il les reconnaît en comparant le dessin d'une lettre seule et celui du mot. Les lettres arabes liées donnent le même signe : le texte est écarté, sans être compté nulle part. « Argile » et « Nuit et safran » ne sont pas touchés. Le résultat dépend de la police, donc peut-être du poste.
2. **C1 sur ordinateur, trois thèmes.** La bande du haut est un `::before` du conteneur de la page : axe classe tous les textes « à vérifier à la main » (`pseudoContent`), et l'aide ne regarde que les violations.

Correction proposée : déplacer `judgeAllContrasts` (`axe-tous-les-ecrans.spec.ts`) dans `blockingAxeViolations`. Aucune règle coupée, aucune durée ajoutée. Avec ce contournement, les trois tests passent. Tranché par l'architecte : voir « Décision ».

Vérifié le 24/12/2026 : cause 1 contournée le temps d'un lancement dans l'aide commune, toutes les specs qui l'appellent, Chromium, téléphone et ordinateur : 1 096 analyses, aucune violation critique ou sérieuse. Cause 2 : C1 sur ordinateur, trois thèmes, `fr` et `ar`, aucune violation non plus.

## Décision (2026-12-24, architecte)
1. **Correction dans l'aide commune : oui, pour toutes les specs.** `judgeAllContrasts` passe dans `page-checks.ts`, appelée par `blockingAxeViolations` seule, et disparaît de `axe-tous-les-ecrans.spec.ts`. Elle doit **tout remettre en place après l'analyse**, même si celle-ci échoue (`finally`) : `getImageData` d'origine et bande de C1. Des specs prennent des captures ou continuent leur parcours après axe.
2. **Aucun contraste lu : échec, seulement si la page contient du texte à examiner.**
   - *Lu* : au moins un élément de `color-contrast` dans `violations`, ou dans `passes` **avec un contraste mesuré** (`contrastRatio` dans les données du contrôle) : axe range aussi dans `passes` des éléments cachés, sans rien mesurer. `incomplete` ne compte pas.
   - *Texte à examiner* : au moins un texte visible, hors contrôles désactivés et leurs libellés, qu'axe ignore à bon droit.
   - *Forme* : une ligne de plus dans la liste rendue, par exemple « color-contrast : aucun contraste lu (N à vérifier à la main) ». Les `toEqual([])` existants échouent alors sans être modifiés.
   - *Exception* : si un écran est légitimement dans ce cas (texte posé sur une vidéo, par exemple), une option de l'appel, avec sa raison écrite. Jamais de liste d'écrans dans l'aide.
   - *Limite connue* : ce contrôle ne voit pas une lecture **partielle** (un nom en lettres latines lu, tout l'arabe sauté). Les trois tests désactivés gardent ce cas : ils sont réactivés dans la même PR et restent en place. Pas d'échec sur les lectures partielles : les textes sous une barre fixe le déclencheraient partout.

**À vérifier dans la PR** : toutes les specs qui appellent l'aide, sous Chromium **et WebKit** (la mesure du 24/12/2026 n'a porté que sur Chromium, sans l'échec du point 2) ; un test de l'aide sur une page dont aucun contraste n'est lisible (échec attendu) et sur une page sans texte (pas d'échec) ; `getImageData` rétablie après l'analyse. À chaque montée d'axe-core, les trois tests disent si le contournement tient encore.

## Correction

## Tests
Trois tests désactivés, `BUG-036` dans l'intitulé : à réactiver avec la correction.

## Comment tester

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
