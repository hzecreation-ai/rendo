# BUG-046 — Dans l'e-mail du code en arabe, les deux-points passent du mauvais côté de « Rendo »

- **Statut** : à corriger
- **Gravité** : cosmétique (le code reste entier et lisible)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-034
- **Tickets liés** : BUG-034 (même famille, autre cause), 012-b (version HTML des e-mails), 027-e (second e-mail), 027-z (relecture de l'arabe)
- **Branche** : `fix/BUG-046-deux-points-email-arabe`

## Étapes pour reproduire
1. Construire l'e-mail du code en arabe (`buildLoginCodeEmail` ou `buildAddEmailCodeEmail`), puis son HTML (`buildEmailHtml`).
2. L'ouvrir dans un navigateur et lire la deuxième ligne.

## Attendu
De droite à gauche : « Rendo », les deux-points, puis le code.

## Obtenu
« Rendo: 482915 » forme un seul bloc lu de gauche à droite : les deux-points sont à droite de « Rendo » et le code n'est pas en fin de ligne. Reproduit dans Chromium et WebKit avec le texte des deux e-mails, police normale et à 200 % ; non vérifié dans une vraie messagerie.

## Piste
Dans `apps/web/src/auth/login-code-email.ts`, `PRODUCT_NAME` (« Rendo ») est inséré sans isolation : le nombre qui suit un mot latin prend le sens de ce mot. Isoler le nom en arabe par les caractères invisibles U+2068 et U+2069, comme dans `packages/i18n/src/push-messages.ts` : ils valent pour la version texte et la version HTML. Autre possibilité : écrire « روندو », le nom employé dans d'autres textes arabes ; c'est un choix de texte, au PO.

Test à voir échouer : en arabe, le nom est isolé dans le corps des deux e-mails ; en français, texte inchangé ; le code seul reste sans caractère invisible autour.

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test :

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
