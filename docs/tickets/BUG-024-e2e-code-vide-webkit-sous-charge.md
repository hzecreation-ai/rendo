# BUG-024 — Tests e2e WebKit : le code saisi juste après l'arrivée du second temps part vide (C6, C7), sous charge

- **Statut** : à corriger
- **Gravité** : mineure (tests instables ; aucun effet constaté pour un utilisateur)
- **Trouvé le** : 23/12/2026, par la QA du ticket 056
- **Tickets liés** : 027-a (aide `signInAsClient`), 027-d (`compte-client-email.spec.ts`, C7 « Ajouter votre numéro »), 055, 056
- **Branche** : `fix/BUG-024-e2e-code-vide-webkit`

## Étapes pour reproduire
1. `pnpm --filter @rdv/web build:e2e`
2. `E2E_PORT=3290 pnpm --filter @rdv/e2e exec playwright test compte-client-connexion compte-client-email --project=webkit-phone-views-off --project=webkit-desktop-views-off --repeat-each=4 --workers=6`
3. Recommencer deux ou trois fois, de préférence quand d'autres builds tournent sur le poste.

## Attendu
Tous les tests verts.

## Obtenu
De temps en temps (0 à 4 échecs sur environ 250, **sur `develop` comme sur la branche du 056**), en WebKit seulement : `expect(page).toHaveURL(/\/mes-rendez-vous…/)` échoue après « Continuer ». L'écran reste au second temps, champ du code **vide et en erreur** (`aria-invalid`) : le serveur a reçu un code vide (`emptyCode`).

Observé :
- C7 « Ajouter votre numéro » (`compte-client-email.spec.ts`, tests de la ligne ~343 et ~406 : `fill` du code ~150 ms après le clic d'envoi, sans attendre le second temps) ;
- C6 par WhatsApp, aide `signInAsClient` (`helpers/client-login.ts:58`) : `fill` 2 ms après l'apparition du titre « Saisissez votre code », clic 8 ms après ;
- C6 par e-mail, `signInByEmail` (`compte-client-email.spec.ts:100`).

Trace (QA 056) : envoi du code, puis la vérification part ~160 ms après, et revient en 5 à 11 ms sans redirection. La première demande d'état de l'envoi (`checkDelivery`) ne part que 3 s plus tard : **elle n'y est pour rien** (l'hypothèse « actions serveur sérialisées » de la fiche 056 ne correspond pas à la trace). Rejoués seuls (`--workers=1`), les mêmes tests sont verts (30/30).

Lecture de code, non reproduit à la main : un humain ne peut pas saisir 6 chiffres dans les ~150 ms qui suivent l'affichage du second temps.

## Piste
Probable : la valeur tapée par le test tombe pendant la fin de la transition de l'action d'envoi (remise à zéro automatique du formulaire par React 19 après une action de formulaire, ou champ remonté par sa `key` `code-${responseCount}`), avant que l'écran soit stable. Correction proposée côté tests : avant `fill`, attendre que le second temps soit stable, par exemple que le titre du second temps ait le focus (`toBeFocused()`, posé par un effet, donc après la fin du rendu), dans `signInAsClient`, `signInByEmail` et les tests de C7 « Ajouter votre numéro ». Si la cause s'avère côté composant (valeur perdue après l'affichage), la corriger dans `WhatsAppCodeFormView` / `EmailCodeFormView`.

## Correction

## Tests

## Comment tester
- Test ciblé : la commande des étapes, trois fois de suite, sans échec.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
