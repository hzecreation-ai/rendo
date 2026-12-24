# BUG-048 — Dans l'e-mail du code en arabe, les deux-points passent du mauvais côté de « Rendo »

- **Statut** : corrigé, PR #141
- **Gravité** : cosmétique (le code reste entier et lisible)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-034
- **Tickets liés** : BUG-034 (même famille, autre cause), 012-b (version HTML des e-mails), 027-e (second e-mail), 027-z (relecture de l'arabe)
- **Branche** : `fix/BUG-048-deux-points-email-arabe`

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
Première piste retenue : en arabe, « Rendo » est isolé par U+2068 et U+2069 dans le corps des deux e-mails, donc dans les versions texte et HTML. Texte visible inchangé, français inchangé au caractère près.

- L'isolement n'existait que dans `push-messages.ts`. Il en est sorti pour devenir `isolateNameInText` (`@rdv/i18n`), employé par les notifications et les e-mails ; le texte des notifications ne change pas.
- Objet : aucun caractère invisible, il ne contient pas « Rendo ». Code : entre une espace ordinaire et la fin de la ligne ; sélectionné dans Chromium comme un mot, il est copié seul.

**Autres messages envoyés, en arabe** (rendus dans Chromium, nom en lettres latines suivi d'un chiffre) : rappel et annulation WhatsApp, notification de rendez-vous, notification d'essai : pas le défaut. Le nom y est suivi d'un mot arabe ou du point final, jamais d'un nombre. Le texte du code WhatsApp est écrit par Meta : non vérifié.

## Tests
Plan : `docs/tests.md`, partie 7.82. Vus échouer avant la correction : 4 tests unitaires, et le test e2e sur les 4 projets (Chromium et WebKit).

- Mise en forme, lint, types : verts. `@rdv/i18n` 239, `@rdv/integrations` 244, `@rdv/web` 1541 : tous réussis.
- e2e `pro-connexion`, `ajouter-adresse`, `compte-client-email`, `connexion-whatsapp-pro`, `suivi-envoi-et-code-email`, `notifications` : 501 réussis, 15 sautés, 4 échecs, tous le nouveau test. L'aide de mesure ne reconnaissait pas un signe placé après un caractère invisible ; aide corrigée (`support/text-direction.ts`), puis ce test et ceux du BUG-034 : 32 sur 32.

Suite complète en CI ; capture validée par le porteur le 2026-12-24. **Non vérifié dans une vraie messagerie.**

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test login-code-email` ; `pnpm --filter @rdv/web build:e2e`, puis, depuis `e2e/`, `pnpm exec playwright test pro-connexion -g "BUG-048"`.
- Sur l'appareil de test : quand les vrais e-mails partiront (ticket 012), demander un code en arabe ; lire la deuxième ligne, puis copier le code et le coller dans le champ.

## Fichiers modifiés
- `packages/i18n/src/text-isolation.ts` et son test (nouveaux), `push-messages.ts`, `index.ts`
- `apps/web/src/auth/login-code-email.ts` et son test
- `e2e/tests/pro-connexion.spec.ts`, `e2e/tests/helpers/pro-login.ts`, `e2e/tests/support/text-direction.ts`
- `docs/tests.md`

## Revue + QA (24/12/2026)

**Verdict : vert.** Dans les deux e-mails en arabe, les deux-points suivent « Rendo » et le code finit la ligne. Reste la suite complète en CI.

**Planche validée par le porteur le 2026-12-24** (« Oui, je valide tout »). La revue n'a rien corrigé dans le code : les e-mails sont ceux qu'il a vus.

### Tests
- Mise en forme, lint, types : verts. `@rdv/i18n` 239, `@rdv/integrations` 244, `@rdv/web` 1541 : tous réussis.
- e2e, toute la série liée après la dernière correction (`pro-connexion`, `ponctuation-arabe`, `ajouter-adresse`, `compte-client-email`, `connexion-whatsapp-pro`, `suivi-envoi-et-code-email`, `notifications`, `reserver-sans-compte`) : 654 réussis, 54 sautés, aucun échec. Un premier passage, coupé par une limite de temps de la revue, ne compte pas.

### Vérifications
- **Les deux e-mails, texte et HTML** : U+2068 et U+2069 présents une fois chacun, autour de « Rendo ». Affichés en arabe dans Chromium et WebKit, à 16 et 32 px : deux-points à gauche du nom, code à leur gauche. Isolants retirés : le défaut revient partout.
- **Objet et code** : aucun caractère invisible dans l'objet ; code entre une espace ordinaire et la fin de la ligne.
- **Français** : corps des deux e-mails identique au caractère près au fichier de traduction, noms remplacés. En arabe, identique une fois les deux isolants retirés.
- **Notifications** : `isolateNameInText` rend la même chose que le code retiré ; leurs tests passent sans avoir été modifiés.

### Revue de code
Bloquant, important, mineur : aucun.

### Contre-épreuve
Isolation retirée des e-mails et ancienne règle du BUG-034 remise : 4 tests unitaires échouent, et 16 tests e2e sur 16 (BUG-048 et BUG-034 en arabe, Chromium et WebKit). L'aide `text-direction.ts` modifiée détecte donc toujours les deux défauts. Annulée, site reconstruit.

### Non vérifié
- Vraie messagerie : certaines peuvent ignorer ces caractères ou les afficher autrement ; à regarder au ticket 012.
- Appareil réel, lecteur d'écran.
