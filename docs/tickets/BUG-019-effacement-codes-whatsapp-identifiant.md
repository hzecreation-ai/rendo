# BUG-019 — L'effacement d'un compte ne retrouve pas les codes WhatsApp en cours (identifiant mal formé)

- **Statut** : en cours (corrigé avec 027-c)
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

## Tests

## Comment tester
- Test ciblé : `pnpm --filter @rdv/db test account-erasure.int.test.ts`
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
