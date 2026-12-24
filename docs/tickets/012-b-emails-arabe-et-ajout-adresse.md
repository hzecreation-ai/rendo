# Ticket 012-b — E-mails lisibles en arabe et texte propre à l'ajout d'adresse

- **Statut** : terminé, PR #129
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : 012
- **Dépendances** : 012-a
- **Besoins** : périmètre points 1 et 7 ; architecture partie 8.3 ; décision 34 ; recette PO du 027-e (19/12/2026)
- **Recette PO** : requise (texte de l'e-mail d'ajout d'adresse, sur dossier)
- **Branche** : `feature/012-b-emails-arabe-et-ajout-adresse`

## Besoin (porteur)
« En français et en arabe » (périmètre, point 7). Un e-mail arabe en texte simple s'affiche de gauche à droite dans plusieurs messageries.

## Objectif
Le vrai envoi porte une version HTML minimale, de droite à gauche en arabe ; le code envoyé pour **ajouter** une adresse a son propre texte, différent de celui de la connexion.

## Périmètre
1. `EmailMessage` reçoit `locale` (`fr` ou `ar`), rempli par tous les constructeurs d'e-mails.
2. `ResendEmailSender` envoie `text` (inchangé) et `html` : le texte échappé dans `<div dir="rtl" lang="ar">` ou `<div dir="ltr" lang="fr">`, retours à la ligne en `<br>`. Ni image, ni style distant, ni lien ajouté.
3. L'ajout d'une adresse à un compte existant prend `email.addEmailCode.*` au lieu de `email.loginCode.*`.

## Fichiers concernés
- `packages/integrations/src/email/email-sender.ts`, `resend-email-sender.ts` (créé par 012-a), leurs tests ; nouveau `email-html.ts` et son test
- `apps/web/src/auth/login-code-email.ts` et son test (`buildLoginCodeEmail(locale, to, code)`) ; constructeur voisin pour l'ajout d'adresse
- `apps/web/src/auth/attach-proven-email-services.ts` (seul endroit qui construit l'e-mail d'ajout) ; autres appelants à vérifier : `apps/web/src/auth/login-services.ts`, `apps/web/src/auth/server.ts`
- `packages/i18n/src/messages/fr/email.json` et `ar/email.json`

## Critères d'acceptation
- [x] CA1 : tout e-mail envoyé porte sa langue ; HTML avec le bon `dir` et le bon `lang` ; texte simple toujours présent.
- [x] CA2 : le texte est échappé (`<`, `>`, `&`, guillemets) avant d'entrer dans le HTML.
- [x] CA3 : ajout d'adresse → sujet et corps `email.addEmailCode.*` ; connexion → `email.loginCode.*`, inchangé. Vérifié par le faux `EmailSender`, en `fr` et `ar`.
- [x] CA4 : le service d'ajout sert à la fois « Mes rendez-vous » du client (027-e) et « Votre profil » du professionnel entré par WhatsApp (040-b) : le nouveau texte vaut pour les deux, un test par appelant.
- [x] CA5 : les tests de bout en bout qui lisent le code dans le dossier du faux continuent de le trouver.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
Unitaires (HTML : échappement, langue, sens, retours à la ligne ; constructeurs d'e-mails) ; intégration de l'ajout d'adresse avec le faux ; contrôle existant des clés présentes en `fr` et `ar`.

## Sécurité
Échappement obligatoire. Rien de plus que le texte dans le HTML (ni image de suivi, ni adresse distante). Mêmes règles de journal que 012-a.

## Changement visible
Pas à l'écran. L'e-mail réel se verra au ticket 012, après l'ouverture du compte. Aucune capture du porteur ici ; joindre au ticket le rendu HTML fr et ar pour la recette PO sur dossier.

## Travail en parallèle
- Après 012-a (mêmes fichiers). `apps/web/src/auth/server.ts` aussi touché par 027-x : si 027-x est ouvert, le second fusionné reprend `develop`.
- `email.json` n'est touché par aucun autre ticket du lot.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : caractères spéciaux
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)

## Textes exacts
Fixés par le PO le 19/12/2026 dans la fiche 027-e, « Recette PO », partie 2, **qui fait foi** (espaces insécables du français comprises) :

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `email.addEmailCode.subject` | Votre code pour ajouter cette adresse : {code} | رمز إضافة هذا البريد الإلكتروني: {code} | ☑ |
| `email.addEmailCode.body` | Bonjour,⏎Voici votre code pour ajouter cette adresse e-mail à votre compte {product} : {code}⏎Il est valable 5 minutes.⏎Ne communiquez ce code à personne.⏎Si vous n'avez rien demandé, ignorez ce message : cette adresse ne sera pas ajoutée. | مرحبًا،⏎هذا هو رمز إضافة هذا البريد الإلكتروني إلى حسابكم في {product}: {code}⏎الرمز صالح لمدة 5 دقائق.⏎لا تشاركوا هذا الرمز مع أي شخص.⏎إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة: لن يُضاف هذا البريد الإلكتروني. | ☑ |

`⏎` = retour à la ligne ; `{product}` rempli comme pour `email.loginCode.body`. Aucun autre texte à écrire : le HTML porte seulement ce texte.

**Nom d'expéditeur** (fixé par le PO le 2026-12-24) : **`Rendo`**, le même en `fr` et en `ar`. Il se saisit dans le réglage `EMAIL_FROM` (`Rendo <adresse>`), jamais dans les fichiers de traduction.

## Hors périmètre
- Compte, clé et essai réel (012). Mise en forme graphique de l'e-mail. Tout autre e-mail.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : ce ticket reprend la réserve de la recette PO du 027-e, jusque-là reportée au 027-z. L'arabe reste dans la relecture par une personne de langue maternelle (décision 55, faite au 027-z) ; elle ne bloque pas cette fusion.
- 2026-12-24, PO : nom d'expéditeur « Rendo », sans ajout (« équipe », « ne pas répondre »), dans les deux langues : un seul réglage, et le nom reste en lettres latines hors des pages arabes (décision 29). Les textes `email.addEmailCode.*` du 19/12/2026 sont complets et conviennent aux deux usages du CA4 : « votre compte » vaut pour le client comme pour le professionnel. Rien à ajouter.

## Réalisation (développeur, 24/12/2026)
Le vrai envoi porte `text` et `html` dans le sens de la langue ; l'ajout d'une adresse a son propre e-mail. Aucun envoi réel fait.

### Fichiers modifiés
- `packages/integrations/src/email/email-html.ts` et `.test.ts` (nouveaux) : `buildEmailHtml`, échappement, `dir`, `lang`, `<br>`.
- `packages/integrations/src/email/email-sender.ts` : `EmailMessage.locale`, obligatoire (type `Locale` de `@rdv/domain`).
- `packages/integrations/src/email/resend-email-sender.ts` : champ `html` ajouté à la demande.
- `apps/web/src/auth/login-code-email.ts` : `buildAddEmailCodeEmail`, à côté de `buildLoginCodeEmail` (signature inchangée).
- `apps/web/src/auth/attach-proven-email-services.ts` : prend `buildAddEmailCodeEmail`.
- `packages/i18n/src/messages/{fr,ar}/email.json` : `addEmailCode.subject` et `.body`.
- Tests de ces modules, `server.test.ts`, trois fichiers `*.int.test.ts` de `apps/web/src/auth/` ; `docs/tests.md`, partie 7.69.

`apps/web/src/auth/server.ts` et `login-services.ts` : vérifiés, aucun changement nécessaire.

### Comment tester
- `pnpm --filter @rdv/integrations test src/email/` ; `pnpm --filter @rdv/web test src/auth/`

Résultats du 24/12/2026 :
- format, lint, types et build verts ;
- `pnpm test` vert (unitaires et intégration) : racine 98, `domain` 580, `i18n` 219, `integrations` 223, `db` 335, `web` 1356, `jobs` 56. Deux tests d'intégration ajoutés ensuite (connexion, fr et ar) : `apps/web/src/auth/` relancé seul, 248 verts ;
- e2e liés, 392 verts : `ajouter-adresse`, `compte-client-email`, `pro-connexion`, `connexion-whatsapp-pro`, `suivi-envoi-et-code-email`. **Suite e2e complète non lancée** : par la CI (CA6).

Contre-épreuves (chacune fait échouer au moins un test, puis annulée) : arabe en `ltr` ; `<` non échappé ; champ `html` retiré ; texte de connexion remis à l'ajout d'adresse.

### Rendu HTML pour la recette PO
Code fictif 482915. Contenu réellement remis à `fetch` par `ResendEmailSender`.

Ajout d'adresse, français, objet « Votre code pour ajouter cette adresse : 482915 » :
```html
<div dir="ltr" lang="fr">Bonjour,<br>Voici votre code pour ajouter cette adresse e-mail à votre compte Rendo : 482915<br>Il est valable 5 minutes.<br>Ne communiquez ce code à personne.<br>Si vous n&#39;avez rien demandé, ignorez ce message : cette adresse ne sera pas ajoutée.</div>
```
Ajout d'adresse, arabe, objet « رمز إضافة هذا البريد الإلكتروني: 482915 » :
```html
<div dir="rtl" lang="ar">مرحبًا،<br>هذا هو رمز إضافة هذا البريد الإلكتروني إلى حسابكم في Rendo: 482915<br>الرمز صالح لمدة 5 دقائق.<br>لا تشاركوا هذا الرمز مع أي شخص.<br>إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة: لن يُضاف هذا البريد الإلكتروني.</div>
```
Captures faites dans Chromium à 360 px et 1280 px (connexion et ajout, fr et ar) et relues : rien ne déborde, arabe aligné à droite.

### Points d'attention pour la revue
- **Espaces insécables** : le tableau de la fiche (comme celui du 027-e) porte des espaces ordinaires avant « : ». Suivi de la règle écrite du PO : `\u00A0` avant les trois « : » du français.
- **Arabe à 360 px, ajout d'adresse** : la ligne se coupe entre « Rendo: » et le code, qui passe seul à la ligne suivante. Code entier et lisible ; texte non modifié.
- **Apostrophe** échappée en `&#39;`, en plus des caractères du CA2.
- **Fiche 027-z** : sa décision du 19/12 demande encore ce changement ; à mettre à jour par le PO.
- **Non vérifié** : affichage dans de vraies messageries (ticket 012).

## Revue + QA (24/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important. Le CA6 se coche après la CI.

### Tests lancés
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : verts. `tests/module-boundaries.test.ts` : 30 verts.
- `@rdv/integrations` 223 et `@rdv/i18n` 219 verts.
- `@rdv/web` complet, lancé en même temps que lint et types : 1358 tests verts, mais 9 fichiers `*.int.test.ts` signalés en échec, car leur `afterAll` (suppression de la base jetable) a dépassé 10 s. Même échec (10 fichiers) au passage suivant. Puis 18 fichiers sur 18 et 194 tests verts, une fois avec `--maxWorkers=2` et une fois sans ce réglage. Aucune assertion en échec ; 8 des 9 fichiers ne sont pas touchés par ce ticket. Cause probable : la charge du poste (non mesurée).
- E2e `ajouter-adresse` et `compte-client-email`, site reconstruit, port 3113 : 124 verts.
- Non lancés ici : `pnpm check` d'un seul tenant, `domain`, `db`, `jobs`, reste des e2e (CI).

### Critères d'acceptation
- CA1 : ✅ `locale` obligatoire dans `EmailMessage` (contrôlé par les types) ; `dir`, `lang`, `text` et `html` vérifiés dans le corps remis à `fetch`.
- CA2 : ✅ tout le texte est échappé, une seule fois, avant l'ajout des `<br>`. Le code et le nom du produit passent par ce texte ; aucun nom de personne n'entre dans ces e-mails. L'objet n'est pas mis dans le HTML.
- CA3 : ✅ textes exacts et insécables comparés ; `loginCode` absent du diff des traductions ; connexion et ajout testés en fr et ar avec le faux.
- CA4 : ✅ un test par appelant, en fr et ar.
- CA5 : ✅ sur les deux specs relancées ; les trois autres vertes chez le développeur.
- CA6 : ⚠️ à confirmer par la CI.
- **Aucun e-mail réel en test** : ✅ faux par défaut, `EMAIL_MODE: "fake"` imposé dans `playwright.config.ts`, `fetch` simulé pour `ResendEmailSender` ; le mode `real` exige une clé et un expéditeur.

### Conditions de vérification
- Petit et grand écran, fr et ar : ✅ sur les 8 captures (rien ne déborde, arabe à droite). Valeurs extrêmes : ✅ caractères spéciaux, retours Windows, lignes vides.
- Thème, police agrandie, hors ligne, états : sans objet (e-mail sans style, aucun écran modifié).

### Revue de code
Bloquant : aucun. Important : aucun. Mineur : commentaire trop long, corrigé ci-dessous.

### Petite correction faite par la QA (commit séparé)
- `resend-email-sender.ts` : ligne de commentaire de plus de 110 colonnes recoupée. Aucun test nécessaire.

### Contre-épreuves
Chacune annulée ensuite (`git diff` du code vide) :
- guillemets et apostrophe non échappés → 1 échec (`email-html.test.ts`) ;
- arabe en `ltr` → 2 échecs ; champ `html` retiré → 2 échecs ;
- ajout d'adresse avec le texte de connexion → 4 échecs (deux appelants, fr et ar) ;
- connexion avec le texte d'ajout → 2 échecs (`auth.int.test.ts`).

### Non vérifié
- Affichage dans de vraies messageries, envoi réel (ticket 012).

## Recette PO (24/12/2026)
**Verdict : accepté.** Recette **sur dossier** : fiche, fichiers `email.json`, rendu HTML et captures Chromium (ajout d'adresse fr et ar à 360 et 1280 px, connexion fr et ar à 360 px). Aucun test relancé par le PO. **Non vérifié dans une vraie messagerie** (ticket 012).

- **Textes de l'ajout d'adresse** : sujet et corps identiques aux textes fixés, en fr et en ar. L'e-mail dit bien ce que fait le code (ajouter une adresse) et ce qui se passe si on l'ignore. `email.loginCode.*` garde ses textes.
- **Espaces insécables** : confirmées. `\u00A0` avant les trois « : » du français suit la règle de `docs/design/principes.md`, partie 3.5 ; l'arabe n'en prend pas. Les tableaux des fiches restent en espaces ordinaires, le fichier JSON fait foi.
- **Arabe à 360 px, code seul à la ligne** : accepté, texte inchangé. Le code reste entier et se repère facilement ; la coupure dépend de la largeur et de la police de la messagerie.
- **Sens de lecture** : arabe aligné à droite. Quand la ligne ne se coupe pas, « Rendo: 482915 » se lit de gauche à droite, comme dans l'e-mail de connexion : accepté, le code reste exact.

Suites, sans nouveau ticket : affichage dans de vraies messageries, fr et ar, au ticket 012 ; arabe compris dans la relecture par une personne de langue maternelle (décision 55, suivie au 027-z). Le CA6 reste à cocher après la CI.

## PR

PR #129. Captures validées par le porteur le 2026-12-24.
