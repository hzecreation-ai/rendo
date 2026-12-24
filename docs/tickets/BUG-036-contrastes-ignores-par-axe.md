# BUG-036 — Le contrôle axe ne lit pas certains contrastes, sans le dire (arabe en « Encre » et identité du produit, C1 sur ordinateur)

- **Statut** : corrigé, PR #145
- **Gravité** : mineure (tests seulement : aucun contraste insuffisant trouvé sur le site)
- **Trouvé le** : 24/12/2026, par la contre-épreuve du ticket 029-b
- **Tickets liés** : 029-b, BUG-028
- **Branche** : `fix/BUG-036-contrastes-et-titres-arabes` (avec le BUG-037, un commit par sujet)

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
La décision est appliquée telle quelle, dans `e2e/tests/support/page-checks.ts` :
- `judgeAllContrasts` est appelée par `blockingAxeViolations` seule ; `restoreContrastSetup` défait tout dans un `finally`.
- Ligne « color-contrast : aucun contraste lu (N à vérifier à la main) » si la page montre du texte et qu'aucun contraste n'a été mesuré.
- Exception : option `noReadableContrastReason`, avec sa raison. **Aucun écran n'en a besoin.**

**Bande du haut de C1** (remarque de la revue du 029-b) : la retirer faisait comparer le lien de langue au fond de la page. Un vrai élément, de même place et de mêmes couleurs, la remplace pendant l'analyse : le lien est comparé à sa bande.

Aucun changement dans le site : aucune violation trouvée.

## Tests
Plan : `docs/tests.md`, partie 7.83. Vus échouer avant la correction : les trois tests réactivés, et les deux tests de l'aide qui le peuvent, sur 4 projets. La bande de C1 : 5 tests rouges sans l'élément de remplacement.

- Mise en forme, lint, types : verts.
- e2e, toutes les specs qui appellent l'aide, hors visio, Chromium et WebKit : 3 341 réussis, aucun échec restant. Rejoués : 84 tests (connexion à la base expirée) et 1 test Google sans JavaScript sous WebKit (instabilité du BUG-045), tous réussis ensuite.
- Après le changement de la bande, seules les specs qui passent par C1 ont été relancées : il ne touche que cet écran.
- **Visio : 120 tests réussis sur 150 ; 30 jamais réussis sur ce poste**, surtout ceux de la salle. Micro et caméra n'atteignent pas LiveKit et PostgreSQL cesse de répondre par moments. Quatre d'entre eux, rejoués avec l'ancienne aide, échouent aussi. **À lire dans la CI avant la fusion** : c'est la seule vérification du contrôle axe dans la salle.

## Comment tester
Depuis `e2e/`, après `pnpm --filter @rdv/web build:e2e` : `pnpm exec playwright test controle-axe`, puis `pnpm exec playwright test axe-tous-les-ecrans -g "BUG-036"`.

## Fichiers modifiés
- `e2e/tests/support/page-checks.ts`, `e2e/tests/axe-tous-les-ecrans.spec.ts`
- `e2e/tests/controle-axe.spec.ts` (nouveau)
- `docs/tests.md`

## Revue + QA (24/12/2026)

**Verdict : vert.** La décision de l'architecte est appliquée à la lettre. Aucun bloquant, aucun important.

### Suite complète
- CI de la PR #145, commit `5a3c385` : toutes les vérifications vertes ; e2e : 3 777 réussis, 1 929 sautés, 0 échec.
- **Salle de visio, non confirmée en local par l'auteur : verte en CI.** Les 115 tests des trois specs de la visio et du parcours visio sous Chromium sont réussis, contrôles axe de la salle compris.
- En local : mise en forme, lint, types verts ; `controle-axe` vert sur les 4 projets ; échantillon axe sous WebKit, 148 sur 148.
- Specs modifiées et `axe-tous-les-ecrans` : 858 réussis, 3 délais de 30 s dépassés (`votre-lien`, WebKit ordinateur, poste chargé à 8 tests de front). Rejoués à 2 de front : 18 sur 18, 4 à 8 s chacun.
- **La CI doit repasser sur mes commits avant la fusion.**

### Vérifié
- **Remise en place** : dans un `finally`, y compris quand axe lève une erreur. Sur C1, trois thèmes, deux langues, deux moteurs : HTML et capture d'écran identiques avant et après.
- **Bande de C1** : couleurs, bordure, place et taille calculées identiques à l'original dans les trois thèmes ; aucun pixel de différence pendant l'analyse.
- **« Aucun contraste lu »** : relevé sur plus de 900 analyses en local (hors visio) : au moins un contraste lu sur chaque vrai écran. Seules les pages d'essai de `controle-axe` n'en ont aucun. Une raison vide ne désactive pas le contrôle, et aucun appel n'utilise l'exception.
- Plus aucun ancien contournement ; l'aide est la seule à lancer axe.

### Revue de code
Mineur, laissé : si la page se ferme pendant l'analyse, l'erreur de la remise en place cache celle d'axe.

### Correction faite par la QA (commit séparé)
- Les trois reproducteurs cherchaient « color-contrast », texte que contient aussi la nouvelle ligne « aucun contraste lu ». L'un d'eux (arabe, identité du produit) passait donc même sans le contournement. Ils exigent maintenant une vraie violation.

### Contre-épreuves (annulées, `git diff` vide)
| Défaut posé dans l'aide | Résultat |
|---|---|
| dessin de comparaison non neutralisé | les écrans arabes de l'identité du produit échouent avec « aucun contraste lu (0 à vérifier à la main) » ; reproducteurs arabes : 1 sur 2 échoue avant ma correction, 2 sur 2 après |
| remise en place hors du `finally` | « même si l'analyse échoue » échoue, Chromium et WebKit |
| bande de remplacement sans couleur de fond | les 3 tests de la bande échouent |

### Non vérifié
- La visio en local (LiveKit non lancé, sur consigne).
