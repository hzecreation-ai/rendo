# BUG-043 — Le journal de la connexion peut écrire une erreur de la base en entier

- **Statut** : en revue
- **Gravité** : majeure (données personnelles dans un journal ; seulement si la base refuse une écriture)
- **Trouvé le** : 24/12/2026, par la relecture de sécurité (ticket 029-d, CA4)
- **Tickets liés** : 029-d, 013
- **Branche** : `fix/BUG-043-journal-connexion-et-fuseau-base`

## Étapes pour reproduire
Tests d'intégration B043-01 à 03 (`docs/tests.md`, partie 7.79). Dépôt public : le détail n'est pas décrit ici.

## Attendu
Comme les autres journaux du projet : un message fixe, le type de l'erreur et son code, jamais son contenu. Une vraie panne reste diagnosticable.

## Obtenu
La bibliothèque de connexion écrivait elle-même ses erreurs, sans filtre. Reproduit par les tests, sur une base jetable.

## Piste
Better Auth n'avait pas de `logger` réglé (`apps/web/src/auth/auth.ts`).

## Correction
- `apps/web/src/auth/auth-journal.ts` (nouveau). `writeAuthJournal`, option `logger.log` de Better Auth, n'écrit que des valeurs reconnues : message fixe, étape (liste fermée des messages constants de la bibliothèque), type de l'erreur, codes. Les codes sont cherchés aussi dans les erreurs imbriquées, pour garder celui de PostgreSQL.
- **Le `logger` seul ne suffisait pas** : le routeur de Better Auth écrit directement dans la console une erreur que rien n'a rattrapée. Avec `onAPIError.throw`, elle ressort dans `safeAuthHandler`, qui répond le même 500 vide qu'avant et écrit une ligne sûre.
- Un message de la bibliothèque absent de la liste donne « message non répertorié », avec le type et les codes. À compléter dans `KNOWN_EVENTS` si un cas utile se présente ; seulement des messages constants.

Ne change pas : réponses et redirections du retour de Google, niveau du journal (avertissements et erreurs).

Vérifié (B043-06) : `onAPIError.throw` ne change aucune réponse. Un refus normal est une `APIError`, que le routeur transforme en réponse de la même façon dans les deux cas ; une redirection sort avant cette option. L'objet rendu par `createAuth` garde les mêmes clés (`api`, `options`, `$context`, `$ERROR_CODES`) et les mêmes types ; seuls `handler` et `fetch` sont remplacés.

Exemple de ligne : `Connexion : erreur signalée par Better Auth { event: 'Unable to create OAuth user', name: 'PrismaClientKnownRequestError', codes: [ 'P2039', '23514' ] }`

## Tests
`docs/tests.md`, partie 7.79. B043-01 à 03 rouges avant la correction, verts après ; T029d-07 reste vert.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test auth-journal google.int`
- Sur l'appareil de test : sans objet (rien de visible).

## Fichiers modifiés
- `apps/web/src/auth/auth-journal.ts`, `auth-journal.test.ts` (nouveaux), `auth.ts`, `google.int.test.ts`
- `docs/tests.md` : partie 7.79

## Points d'attention pour la revue
- Formes d'arguments relevées dans la version installée (1.7.30) : à relire lors d'une montée de version de Better Auth.
- Les avertissements de configuration de la bibliothèque au démarrage sont aussi réduits à « message non répertorié ».
- Hors périmètre : erreurs de page ou d'action non rattrapées, écrites par Next.js (déjà « non couvert » en 7.74) ; journaux de PostgreSQL chez l'hébergeur.

## Résultats sur le poste (24/12/2026, `develop` fusionné)
- Format, lint, types : verts. Tests : web 1480, db 357, jobs 102, tous verts.
- Bout en bout liés à Google (`connexion-google`, `connexion-google-origine`, `compte-client-google`) : 136 sur 136.
- **À surveiller** : « C6 avec Google, sans JavaScript » a échoué sous WebKit lors des passages précédents (poste chargé, avant la fusion de `develop`), sans cause établie. Rejoué ensuite, 10 fois sur chacun des quatre projets, en parallèle puis un par un : 80 sur 80.
- Suite complète : laissée à la CI.

## Revue + QA (JJ/MM/AAAA)
