# BUG-019 — L'effacement d'un compte ne retrouve pas les codes WhatsApp en cours (identifiant mal formé)

- **Statut** : revue + QA verte (19/12/2026) (corrigé dans la branche `feature/027-c-supprimer-compte-client`)
- **Gravité** : mineure (un code dure 5 minutes et la purge quotidienne l'efface ; rien d'exploitable)
- **Trouvé le** : 19/12/2026, par la QA du ticket 027-a (lecture de code, non reproduit)
- **Tickets liés** : 036 (effacement du compte du professionnel), 027-a (plugin « numéro de téléphone »), 027-c (suppression du compte client), 040
- **Branche** : `fix/BUG-019-effacement-codes-whatsapp`

## Étapes pour reproduire
1. Un professionnel dont le compte porte un numéro (`User.phoneNumber`, à partir de 040) ou un numéro déclaré demande un code WhatsApp.
2. Dans les 5 minutes, son effacement planifié passe (`eraseAccountForJob`, `packages/db/src/account-erasure.ts`).
3. Regarder la table `Verification`.

## Attendu
Les lignes de code liées au compte sont effacées avec lui, y compris celles du numéro.

## Obtenu
`verificationIdentifiersOf` cherche l'identifiant **égal au numéro** (`+2126…`), alors que le plugin de Better Auth 1.7.30 écrit `phone-number-otp-<numéro>` (et `phone-number-reset-<numéro>`) : la ligne du code reste jusqu'à son expiration, puis jusqu'à la purge quotidienne (ticket 037).

## Piste
Dans `verificationIdentifiersOf`, remplacer `...phoneNumbers` par `phone-number-otp-${numéro}` et `phone-number-reset-${numéro}` (préfixes lus dans `better-auth/dist/plugins/phone-number/routes.mjs`, fonctions `phoneNumberOTPIdentifier` et `phoneNumberResetIdentifier`). Test d'intégration : un code émis par `issuePhoneLoginCode` est effacé avec le compte. À reprendre aussi par 027-c (suppression du compte client).

Complément du 19/12/2026 (QA) : depuis l'ADR 005, complément 3, l'identifiant est rangé sous une **empreinte HMAC** (`apps/web/src/auth/verification-identifier.ts`). La correction devra donc chercher l'empreinte de `phone-number-otp-<numéro>` et de `phone-number-reset-<numéro>`. Elle devra aussi passer par une fonction fournie par `apps/web`, puisque `packages/db` ne connaît pas la clé.

## Correction
19/12/2026, développeur, dans la branche du ticket 027-c (même fonction d'effacement des codes) :
- `verificationIdentifierHasher` passe de `apps/web/src/auth/` à `@rdv/db` (`verification-identifier.ts`) : le site
  (connexion, suppression du compte client) **et** la tâche planifiée (effacement du compte pro) calculent la même
  empreinte ; `apps/jobs` ne peut pas importer `apps/web`. La clé reste donnée par l'appelant (aucune lecture de
  variable dans `@rdv/db`).
- Nouvelle fonction `loginCodeIdentifiersOf(adresse, numéros, empreinte)` : identifiants e-mail en clair, et
  empreintes de `phone-number-otp-<numéro>` et `phone-number-reset-<numéro>` (préfixes vérifiés dans
  `better-auth/dist/plugins/phone-number/routes.mjs`, 1.7.30). Utilisée par `eraseDueAccountsForJob` (nouveau
  paramètre `hashIdentifier`) et par `deleteClientAccount` (027-c).
- `apps/jobs` : `eraseDeletedAccounts` prend par défaut l'empreinte de `BETTER_AUTH_SECRET` ; la variable est ajoutée
  au bloc en attente de la tâche planifiée dans `render.yaml` (`fromService`, même valeur que le site).

## Tests
- `account-deletion.int.test.ts` : « BUG-019 : les codes WhatsApp en attente du numéro prouvé et du numéro déclaré
  sont effacés, par leur empreinte » (le code d'un autre numéro reste). Avec l'ancien code, les lignes rangées sous
  empreinte restaient (recherche par le numéro en clair).
- `client-account-deletion.int.test.ts` : même vérification pour la suppression du compte client.
- `verification-identifier.test.ts` déplacé avec la fonction, inchangé.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/db test account-deletion.int.test.ts client-account-deletion.int.test.ts`
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
- `packages/db/src/verification-identifier.ts` (+ test, déplacés), `account-erasure.ts`, `account-deletion.int.test.ts`,
  `index.ts`, `index.test.ts`
- `apps/web/src/auth/auth.ts`, `apps/web/src/auth-code/whatsapp-code.int.test.ts` (import)
- `apps/jobs/src/erase-deleted-accounts.ts`, `render.yaml`

Point d'attention : sans `BETTER_AUTH_SECRET` en production, l'effacement planifié échoue (refus voulu) ; à poser
quand la tâche planifiée sera activée (ticket « Passer la recette en payant »).

## Revue + QA (19/12/2026)

**Verdict : vert**. Les deux effacements (compte pro planifié, compte client) retrouvent `phone-number-otp-` et `phone-number-reset-` par l'empreinte, avec la même clé que la connexion. Reste un manque de robustesse si la clé manque à la tâche planifiée (BUG-022).

### Suite complète
- `pnpm check` vert (voir la fiche 027-c) ; `account-deletion.int.test.ts`, `client-account-deletion.int.test.ts`, `verification-identifier.test.ts` : 30/30.

### Vérifications
- Déplacement de `verificationIdentifierHasher` vers `@rdv/db` : code identique à celui de `apps/web` sur `develop` (seuls les commentaires changent) ; **valeur figée** ajoutée par la QA : même empreinte qu'au 027-a. `@rdv/db` ne lit aucune variable : la clé vient de l'appelant (site : `process.env.BETTER_AUTH_SECRET`, même source que `auth/server.ts` ; tâche : `process.env`).
- Effacement pro (`eraseAccountForJob`) : numéro prouvé et numéro déclaré, `otp` et `reset`, par empreinte ; un autre numéro gardé ✅. Effacement client (`deleteClientAccount`) : idem ✅. Test QA de bout en bout : un code réellement émis par Better Auth est effacé avec le compte client ✅.
- `render.yaml` : `BETTER_AUTH_SECRET` ajouté par `fromService` au bloc commenté de `rendo-recette-jobs` ✅.

### Revue de code
Bloquant :
- (aucun)

Important :
- **Clé absente dans la tâche planifiée : échec silencieux ou illisible** → BUG-022. Le bloc de `render.yaml` ne pose pas `NODE_ENV`, et `run-job.mjs` passe par Vite, qui met `NODE_ENV=development` quand il est vide : sans la clé, la clé locale est prise **sans erreur** et les codes restent (retour de ce bug, en silence). Avec `NODE_ENV=production`, l'erreur est levée mais journalisée « Error » seulement (`describeError` ne garde que le nom), et plus aucun compte n'est effacé tant que la variable manque. Sans effet aujourd'hui (tâche planifiée non activée) ; à corriger avant de l'activer.

Mineur :
- (aucun)

### Contre-épreuves
- Numéro cherché en clair → 3 tests échouent ; clé de l'empreinte changée → « valeur figée » échoue. Annulées, `git diff` vide.

### Non vérifié
- Comportement réel chez Render (tâche planifiée non activée).
