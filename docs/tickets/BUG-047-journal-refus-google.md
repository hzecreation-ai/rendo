# BUG-047 — Quand Google refuse l'échange, le journal ne dit ni le statut HTTP ni le motif

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : mineure (diagnostic)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-043
- **Tickets liés** : 027-g, BUG-043
- **Branche** : `fix/BUG-045-tests-intermittents`

## Étapes pour reproduire
Revenir de Google alors qu'il refuse d'échanger le code (mauvaise clé, code déjà utilisé), puis lire le journal du site.

## Attendu
De quoi savoir quoi corriger (clé fausse, adresse de retour, panne de Google), sans aucun texte libre.

## Obtenu
Seulement l'étape (« Failed to validate authorization code »), type « inconnue », aucun code. De plus, le filtre des codes acceptait tout mot en majuscules.

## Piste
Better Auth passe ici un simple objet, pas une erreur : son statut et son motif n'étaient pas lus (`apps/web/src/auth/auth-journal.ts`).

## Correction
- **`httpStatus`** : nombre entier de 100 à 599, sinon rien.
- **`oauthError`** : motif pris dans une liste fermée (norme OAuth, plus quelques motifs de Google) ; tout autre motif devient « non répertorié ». Le texte libre qui l'accompagne n'est jamais écrit.
- **`codes`** resserré : formes précises de PostgreSQL et de Prisma, préfixe `ERR_` des bibliothèques Node.js, et pour le reste une liste fermée (réseau, certificats, statuts, codes de Better Auth et de Rendo). Un code inconnu devient « non répertorié ».
- « Unable to get user info » ajouté aux étapes reconnues.

Ne change pas : la réponse au navigateur, le retour sur l'écran de connexion et son message.

## Tests
`docs/tests.md`, partie 7.81. Avant la correction : 13 échecs sur 87 ; après : 87 verts.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test auth-journal google.int`
- Sur l'appareil de test : sans objet (rien de visible). Le refus d'un vrai Google n'a pas été essayé.

## Points d'attention pour la revue
- Un nouveau code de Better Auth hors de sa liste de base s'écrira « non répertorié » tant qu'on ne l'ajoute pas.
- Le préfixe `ERR_` reste une forme, pas une liste : ces codes sont trop nombreux.

## Fichiers modifiés
`apps/web/src/auth/auth-journal.ts`, `apps/web/src/auth/auth-journal.test.ts`, `apps/web/src/auth/google.int.test.ts`.

## Revue + QA (24/12/2026)

**Verdict : vert.**

### Vérifié
- `pnpm --filter @rdv/web test auth-journal google.int` : 87 verts.
- **Motif de Google** : liste fermée ; un motif inconnu devient « non répertorié ». Le texte libre et le libellé du statut ne sont jamais écrits.
- **Statut** : nombre entier de 100 à 599, sinon absent.
- **Codes** : liste, ou forme de PostgreSQL, Prisma et Node.js. Seul `ERR_…` reste une forme ouverte ; ces codes viennent des bibliothèques, pas d'une saisie. Accepté.
- **Diagnostic** : étape, type, codes, statut et motif suffisent à distinguer une mauvaise clé, un code déjà utilisé et une panne.

### Contre-épreuves
- Codes écrits sans contrôle : 9 tests rouges. Annulé.
- Motif écrit sans contrôle : 1 test rouge. Annulé.

### Petite correction faite par la QA (commit séparé)
- `auth-journal.ts` : « Unable to get user info » figurait deux fois dans la liste.

### Non vérifié
- Refus d'un vrai Google.
