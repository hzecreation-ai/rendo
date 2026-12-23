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
Précisé par le PO le 2026-12-23 (recette du 027-g) :
- Départ depuis C6 → retour sur **C6** (formulaire WhatsApp, `retour` gardé si possible) avec l'encadré `clientLogin.error.googleCancelled` (« La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code sur WhatsApp. »). Aucun texte nouveau.
- Départ depuis P1 → retour sur **P1** avec `proLogin.error.googleCancelled`, comme aujourd'hui.
- Origine inconnue (aucune trace du départ) → P1 comme aujourd'hui, ou la page neutre si l'architecte la retient ; une page neutre demanderait une maquette et des textes (PO), ce qui plaide pour la première piste.
Raison : un client n'a rien à faire sur l'écran de connexion du professionnel ; le message de P1 lui propose un code par e-mail qui le mène hors de son parcours, alors que C6 lui propose WhatsApp (action principale du client).

## Avis PO (23/12/2026)
Gravité **mineure** confirmée : cas rare (cookie d'état perdu ou expiré, autre navigateur au retour), rien n'est créé ni exposé, le client voit un message d'échec et peut revenir sur C6 par le lien de réservation ou « Mes rendez-vous ». Ne bloque ni le 027-g ni le 027-z ; à corriger avant l'ouverture du compte client au pilote si le coût est faible (piste du petit cookie d'origine, sans donnée personnelle). Textes de la fiche : corrects, aucun texte visible nouveau.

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
