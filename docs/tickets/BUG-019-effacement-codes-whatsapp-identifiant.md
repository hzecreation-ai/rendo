# BUG-019 — L'effacement d'un compte ne retrouve pas les codes WhatsApp en cours (identifiant mal formé)

- **Statut** : en revue (corrigé dans la branche `feature/027-c-supprimer-compte-client`)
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

## Revue + QA (JJ/MM/AAAA)
