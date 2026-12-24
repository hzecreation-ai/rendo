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

Correction proposée : déplacer `judgeAllContrasts` (`axe-tous-les-ecrans.spec.ts`) dans `blockingAxeViolations`. Aucune règle coupée, aucune durée ajoutée. Avec ce contournement, les trois tests passent. À décider par l'architecte : faire aussi échouer l'aide quand aucun contraste d'une page n'a pu être lu.

Vérifié le 24/12/2026 : cause 1 contournée le temps d'un lancement dans l'aide commune, toutes les specs qui l'appellent, Chromium, téléphone et ordinateur : 1 096 analyses, aucune violation critique ou sérieuse. Cause 2 : C1 sur ordinateur, trois thèmes, `fr` et `ar`, aucune violation non plus.

## Correction

## Tests
Trois tests désactivés, `BUG-036` dans l'intitulé : à réactiver avec la correction.

## Comment tester

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
