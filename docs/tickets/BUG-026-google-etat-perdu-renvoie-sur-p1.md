# BUG-026 — Retour de Google sans état lancé depuis C6 : le client arrive sur P1 (connexion du professionnel)

- **Statut** : à corriger
- **Gravité** : mineure (cas rare : cookie d'état perdu ou expiré, autre navigateur au retour)
- **Trouvé le** : 23/12/2026, par QA du ticket 027-g (point signalé par le développeur)
- **Tickets liés** : 013 (réglage `onAPIError.errorURL`), 027-g
- **Branche** : `fix/BUG-026-google-etat-perdu`

## Étapes pour reproduire
1. Avec les clés Google et `CLIENT_ACCOUNT_VISIBLE` allumé, ouvrir C6 (`/connexion`) et appuyer sur « Continuer avec Google ».
2. Perdre le cookie d'état de Better Auth avant le retour (cookies effacés, retour ouvert dans un autre navigateur, ou état expiré après une longue attente chez Google).
3. Revenir sur `/api/auth/callback/google?code=…&state=…`.

## Attendu
Un écran neutre ou C6 : un client n'a rien à faire sur l'écran de connexion du professionnel.

## Obtenu
Lecture de code, non reproduit dans un navigateur : `apps/web/src/auth/auth.ts`, `onAPIError: { errorURL: \`${baseURL}${PRO_LOGIN_PATH}\` }`. Sans état, Better Auth ne sait plus quel écran a lancé Google et renvoie sur P1 avec le message « la connexion n'a pas abouti ». Comportement voulu au 013 (seul écran Google à l'époque), devenu inexact depuis que C6 lance aussi Google.

## Piste
Choix à faire par l'architecte, par exemple :
- un petit cookie `rdv_google_from` (`pro` ou `client`, sans donnée personnelle, même durée que l'état) posé par l'action de départ et relu par la route de retour pour choisir P1 ou C6 quand Better Auth renvoie vers `errorURL` ;
- ou `errorURL` vers une page neutre qui propose les deux connexions.
Test qui doit échouer avant la correction : intégration, départ depuis C6 puis retour sans le cookie d'état → l'adresse `Location` doit être C6 (aujourd'hui `/pro/connexion?error=…`).

## Correction

## Tests

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test google.int.test.ts`
- Sur l'appareil de test : non reproductible simplement (il faut perdre le cookie d'état pendant le passage chez Google).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
