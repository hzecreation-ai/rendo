# Ticket 040-c — Le professionnel change de numéro WhatsApp (Réglages)

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #103)
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 040-a ; 020 (écran Réglages P9) ; 027-d (`attachProvenPhone`) ; maquette du sous-écran « Connexion par WhatsApp » validée par le porteur ; textes fixés par le PO
- **Besoins** : décision 34 ; avis du PO, règle R17 ; architecture parties 5.2, 7.2 (P9) ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles)
- **Branche** : `feature/040-c-changer-de-numero`

## Besoin (porteur)
« email et tel uniques » (décision 34). Le PO : « le professionnel change son numéro depuis les Réglages, avec un code sur le nouveau numéro » (R17).

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : une entrée « Connexion par WhatsApp » des Réglages montre le numéro prouvé et permet d'en changer, avec un code reçu sur le nouveau numéro.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → l'entrée est absente de P9 et la route refuse (test) ; vrai → CA2 à CA4.
- [ ] CA2 — **Sous-écran** (thème du professionnel) : numéro actuel masqué au milieu (`+212 6•• •• •• 12`), une action « Changer de numéro » ; saisie (`parseProMobile`), puis code sur le **nouveau** numéro, puis « Continuer », par `attachProvenPhone` (session exigée).
- [ ] CA3 — **Effets** : `User.phoneNumber` remplacé ; l'ancien numéro n'ouvre plus le compte, le nouveau l'ouvre (test) ; si ce `User` a aussi des fiches client, celles de l'ancien numéro sont détachées et celles du nouveau reliées (crochet de 027-a, test) ; une déclaration identique d'un autre professionnel est effacée (« la preuve l'emporte »).
- [ ] CA4 — **Refus** : nouveau numéro prouvé par un autre compte → `…phoneTaken`, aucun code envoyé, rien n'est modifié ; même numéro que l'actuel → message clair, aucun code. Erreurs du code, limitation de débit et comptage `WA_AUTH` : comme 040-a.
- [ ] CA4 bis — **Carte « Pour vous connecter » de P11** (recette PO du 034, 18/12/2026) : si le numéro n'est pas encore prouvé, la carte le montre avec la mention « pas encore vérifié » et l’action pour le vérifier ; une fois prouvé, la mention disparaît (textes à fixer par le PO avec ce ticket).
- [ ] CA5 — Tests automatiques : intégration (changement, ancien numéro refusé à la connexion, fiches client détachées et reliées, refus), Playwright Chromium et WebKit en `fr` et `ar`, axe ; suite complète verte ; captures (6, trois thèmes) validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : nouveau téléphone, ancien numéro perdu (il entre par e-mail, puis change de numéro)
- [x] Français et arabe (droite à gauche ; numéro de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle en une seule fois avant le 040-z et le 027-z (décision 55 du 2026-12-19, qui remplace la condition « avant la fusion »).**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `sendWhatsApp`, `sentToPhone`, `hintWhatsApp`, `label`, `submit`, `checking`, `resend`, `resent`, `changePhone`, `notReceivedCheckPhone`, et les erreurs `wrongCode`, `expiredCode`, `tooManyAttempts`, `tooManyRequests`, `sendFailed`, `noWhatsAppNoAlt`, `codesPaused`, `phoneTaken`. Erreurs de forme : `proProfile.error.phoneRequired`, `.invalidPhone`, `.notMoroccanMobile` (existants). Flèche de retour : `proSettings.backLabel` (existant, « Retour aux réglages »).

**Numéro en entier** sur la ligne de P9, dans le sous-écran et sur P11 (S-071 ; remplace « masqué » du CA2) : c'est la donnée du professionnel, sur son propre écran, et beaucoup ont deux cartes SIM. Le masquage reste pour les journaux.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proSettings.whatsAppLogin.title` *(ligne de P9 et titre du sous-écran)* | Connexion par WhatsApp | الدخول عبر واتساب | ☑ |
| `proSettings.whatsAppLogin.pageTitle` *(onglet)* | Connexion par WhatsApp · Rendo | الدخول عبر واتساب · روندو | ☑ |
| `proSettings.whatsAppLogin.intro` | Vous pouvez vous connecter avec un code reçu sur ce numéro. Vos clients ne le voient pas. | يمكنكم الدخول برمز يصلكم على هذا الرقم. لا يراه زبائنكم. | ☑ |
| `proSettings.whatsAppLogin.current` | Numéro actuel | الرقم الحالي | ☑ |
| `proSettings.whatsAppLogin.change` *(bouton à contour)* | Changer de numéro | تغيير الرقم | ☑ |
| `proSettings.whatsAppLogin.newLabel` | Votre nouveau numéro WhatsApp | رقمكم الجديد على واتساب | ☑ |
| `proSettings.whatsAppLogin.newHint` | Un mobile marocain, qui commence par 06 ou 07. Nous y enverrons un code. | رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. سنرسل إليه رمزًا. | ☑ |
| `proSettings.whatsAppLogin.keep` | Garder mon numéro | الإبقاء على رقمي | ☑ |
| `proSettings.whatsAppLogin.codeTitle` *(troisième temps)* | Confirmez votre nouveau numéro | أكّدوا رقمكم الجديد | ☑ |
| `proSettings.whatsAppLogin.changed` *(retour à P9, `role="status"`)* | Votre numéro est changé. Utilisez désormais le nouveau pour vous connecter. | تم تغيير رقمكم. استعملوا الرقم الجديد للدخول من الآن. | ☑ |
| `proSettings.whatsAppLogin.error.samePhone` | C'est déjà votre numéro actuel. Indiquez le nouveau. | هذا هو رقمكم الحالي. أدخلوا الرقم الجديد. | ☑ |
| `proAccount.login.change` *(lien sur la carte « Pour vous connecter » de P11)* | Changer | تغيير | ☑ |
| `proAccount.login.changeLabel` *(lu)* | Changer de numéro WhatsApp | تغيير رقم واتساب | ☑ |
| `proAccount.login.unverified` *(CA4 bis, sans bouton)* | Pas encore vérifié | لم يتم التحقق منه بعد | ☑ |

La clé `proSettings.whatsAppLogin.entry` prévue au découpage est inutile (`title` sert à la ligne et au titre) ; `valueLabel` (« numéro finissant par… ») aussi, puisque le numéro est affiché en entier. `proSettings.whatsAppLogin.error.phoneTaken` devient `authCode.error.phoneTaken`.

## Hors périmètre
- Retirer son numéro sans en mettre un autre (le numéro est obligatoire).
- Changer d'adresse e-mail (hors V1, ticket 034).
- Changement de numéro du client (limite acceptée en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040. Reprend l'ancien CA5 du ticket 040, sans « relier » (décision 34 : le numéro est donné et prouvé à la création du compte).
- 2026-12-19, PO (maquette P9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`, partie 3.4) : le numéro du professionnel est affiché **en entier** sur P9, dans le sous-écran et sur P11 (S-071) ; cela remplace « masqué au milieu » du CA2 et la proposition de la maquette (planches 1a, 2a, 5a à retoucher par le designer après la validation du porteur). CA4 bis : « Pas encore vérifié » sans bouton, comme la maquette (en production, un numéro non vérifié est renvoyé sur P2 avant d'arriver ici). Textes exacts fixés ci-dessus.

- 2026-12-19, architecte (maquettes de l'étape 9) : adresse **`/pro/reglages/whatsapp`** confirmée (`pro/(espace)/reglages/whatsapp/`, constante `PRO_WHATSAPP_LOGIN_PATH` dans `apps/web/src/auth/paths.ts`) ; ligne de P9 et lien « Changer » de P11 par `ProgressLink` ; l'ancien numéro reste valable jusqu'au bon code sur le nouveau (`verify` avec `updatePhoneNumber`) ; les sessions ouvertes ne sont pas fermées. Écran du code commun de 027-a.

- 2026-12-19, chef de projet : la mention « Pas encore vérifié » de P11 (CA4 bis) ne s'affiche **que** si `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé (éteint, aucun professionnel ne peut encore prouver son numéro).

## Réalisation (développeur, 19/12/2026)

Branche partie de `feature/027-d-compte-client-email` (PR #101), pas de `develop`.

- **CA1** : `isProWhatsAppLoginVisible()` (copie **à l'identique** du bloc de 040-a dans `feature-flags.ts` et son test, pour une fusion sans conflit). Éteint : pas de ligne dans P9, pas de « Changer » dans P11, page et action → `notFound()`.
- **CA2** : sous-écran `/pro/reglages/whatsapp` (`PRO_WHATSAPP_LOGIN_PATH`), trois temps sur la même adresse : numéro actuel en entier (`<bdi dir="ltr">`) + « Changer de numéro » à contour ; nouveau numéro (écran du code commun `WhatsAppCodeForm`) + « Garder mon numéro » (rend le focus au bouton) ; code reçu sur le nouveau numéro. Sans JavaScript : `?changer` ouvre le deuxième temps. Ligne de P9 dans « Préférences » (entre Notifications et Confidentialité), par `ProgressLink`.
- **CA3** : moteur `attachProvenPhoneDriver` (027-d), réutilisé tel quel ; au bon code, Better Auth remplace `User.phoneNumber` (`updatePhoneNumber`) et le crochet existant `user.update.after` → `syncClientAccountLinks` détache les fiches de l'ancien numéro, relie celles du nouveau et efface la déclaration identique d'un autre pro (« la preuve l'emporte », déjà dans 027-a : rien à écrire de plus). L'ancien numéro reste valable jusqu'au bon code ; les sessions ne sont pas fermées. Retour à P9 `?enregistre=whatsapp`, message `…changed` en `role="status"` avec le focus.
- **CA4** : `runWhatsAppLoginStep` (`pro-settings/whatsapp-login-flow.ts`) contrôle le numéro **avant** tout envoi (vide, forme, `notMoroccanMobile`, `samePhone`), y compris sur « Recevoir un nouveau code » (numéro venu du navigateur). Numéro prouvé par un autre compte : refus de `attachProvenPhone`, aucun code, aucun plafond consommé. Limites, plafonds, `WA_AUTH` : ceux de 027-a/027-d. Aucun numéro écrit dans les journaux par ce ticket.
- **CA4 bis** : carte « Pour vous connecter » de P11 : numéro prouvé, sinon numéro déclaré ; avec l'interrupteur seulement, « Pas encore vérifié » (sans bouton) pour un numéro déclaré et lien « Changer » (lu « Changer de numéro WhatsApp ») pour un numéro prouvé.

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(app)/pro/(espace)/reglages/whatsapp/{page.tsx,actions.ts,whatsapp-login-panel.tsx}`, `apps/web/src/pro-settings/whatsapp-login-flow.ts` (+ `.test.ts`, `whatsapp-login.int.test.ts`), `apps/web/src/server/pro-login-phone.ts`, `e2e/tests/reglages-whatsapp.spec.ts`, `e2e/tests/captures-040c.spec.ts`.
- Modifiés : `reglages/page.tsx` (ligne + message), `reglages/compte/{page.tsx,account-form.tsx}` (CA4 bis), `auth/paths.ts`, `pro-settings/settings-flow.ts` (+ test), `auth-code/whatsapp-code-state.ts` et `whatsapp-code-form.tsx` (deux erreurs propres à un écran, facultatives pour les autres), `server/feature-flags.ts` (+ test), `e2e/playwright.config.ts` (serveurs de 040-a, à l'identique), `e2e/tests/votre-compte.spec.ts` (mention « Pas encore vérifié »), textes `proSettings.whatsAppLogin.*` et `proAccount.login.{change,changeLabel,unverified}` en fr et ar.

### Comment tester
1. `pnpm check` : vert (2 422 tests unitaires et d'intégration, build). e2e liés : `E2E_PORT=3881 pnpm --filter @rdv/e2e test:e2e reglages-whatsapp reglages.spec votre-compte pro-connexion` → 369 réussis, 23 sautés (sautés d'autres fichiers), dont `reglages-whatsapp` sur les 4 projets `-pro-whatsapp` et le test « interrupteur éteint » sur les 4 projets du premier serveur.
2. Test ciblé : `pnpm --filter @rdv/web test whatsapp-login` (unitaire + intégration : changement, ancien numéro qui n'ouvre plus le compte, nouveau qui l'ouvre, fiches détachées et reliées, déclaration effacée, `phoneTaken` sans code, `samePhone`, fixe, code faux).
3. Captures : `CAPTURES_DIR=… E2E_PORT=3881 pnpm --filter @rdv/e2e exec playwright test captures-040c --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp` → `docs/captures/040-c/` (non versionné) : 42 images, fr et ar, téléphone, ordinateur, 320 px à 200 %, trois thèmes répartis.
4. Sur l'appareil de test : **non vérifié sur appareil**.

### Points d'attention pour la revue
- **Raccords avec 040-a (merge de develop du 19/12/2026, après la PR #102)** : conflit dans `whatsapp-code-form.tsx` résolu en gardant les deux apports (`WhatsAppCodeFormView`/`checkDelivery` de develop, erreurs facultatives `samePhone`/`notMoroccanMobile` de ce ticket ; `phone-proof-flow.ts` de 040-a complété pour ces deux erreurs). `server/pro-login-phone.ts` devient `proLoginPhoneOf(account)` et lit `ProAccount.provenPhoneE164` (plus de requête). L'action appelle `clearDeclaredPhone` au bon code et compte le code avec le pro (`requesterUserId`, comme P2). `feature-flags.ts` (+ test) et `playwright.config.ts` : une seule copie, pas de doublon. Le sous-écran n'utilise pas encore `checkDelivery` (027-f : « pas de WhatsApp » après coup), comme C7.
- **Champ du nouveau numéro** : écran commun `WhatsAppCodeForm`, donc « +212 » pré-rempli et modifiable (comme C7), et non un préfixe fixe comme sur la maquette. Un préfixe fixe demanderait de modifier le formulaire commun, que 040-a refond (`WhatsAppCodeFormView`) : à reprendre après fusion si le designer y tient.
- **CA4 bis (décision du chef de projet du 2026-12-19)** : « Pas encore vérifié » ne s'affiche **que** si `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé (sinon tous les pros actuels la verraient sans pouvoir prouver leur numéro). Allumé, un pro à numéro seulement déclaré n'arrive sur P11 que si les codes sont suspendus (040-a, CA7 bis) : testé sur le quatrième serveur (`@pro-codes-paused`, `votre-compte.spec.ts`).
- `docs/tests.md` : section 7.53.
- Arabe à faire relire avant la fusion.

## Revue + QA (19/12/2026)

**Verdict : vert.** Les gardes de sécurité sont en place et prouvées par des contre-épreuves. Le préfixe « +212 » est maintenant fixe, comme sur la maquette (correction faite par la QA). Deux tests ont été ajoutés : comptage du code au nom du pro, déclaration effacée.

### Suite complète
- `pnpm check` (branche `qa/040-c` = `ba0c151`) : vert. 2 536 tests unitaires et d'intégration : domain 580, db 335, web 1 098, integrations 166, i18n 215, jobs 48, racine 94. Build réussi.
- e2e ciblés, `E2E_PORT=3921` : `reglages-whatsapp` et `preuve-du-numero` → 72 réussis ; `reglages.spec`, `votre-compte` et `pro-connexion` → 353 réussis et 23 sautés (sautés d'autres fichiers). Pas de suite e2e complète (consigne : base partagée).
- Après les commits de la QA : `reglages-whatsapp`, `preuve-du-numero`, `compte-client-connexion`, `compte-client-email` et `numero-sans-whatsapp` (tous les écrans du formulaire commun) → 224 réussis, 3 sautés, 1 échec. L'échec vient de `compte-client-email.spec.ts:363` sur `webkit-desktop-views-off` (délai de 5 s pendant la charge) ; rejoué seul 5 fois : 5 réussis. C'est un test instable du 027-d, sur un écran qui n'utilise pas le nouveau préfixe. Typecheck, format et unitaires `whatsapp` (113) : verts.

### Critères d'acceptation
- CA1 : ✅ Interrupteur éteint : ni ligne dans P9, ni « Changer » dans P11, page en 404 (e2e). L'action relit l'interrupteur (`notFound()`, vu à la lecture ; pas de test direct).
- CA2 : ✅ Numéro en entier (S-071) dans `<bdi dir="ltr">`. Saisie avec `parseProMobile` ; code envoyé sur le **nouveau** numéro ; session exigée (`requireReadyPro` et Better Auth `updatePhoneNumber`). Vérifié par e2e en fr et ar, axe à chaque temps.
- CA3 : ✅ `User.phoneNumber` est remplacé seulement au bon code. L'ancien numéro ouvre le compte jusque-là, puis plus du tout. Les fiches client sont détachées puis reliées, et une déclaration identique d'un autre pro est effacée (intégration). La déclaration du pro lui-même est effacée par `clearDeclaredPhone` (e2e ajouté par la QA).
- CA4 : ✅ Ordre des contrôles dans `attachProvenPhone` : IP puis numéro (`checkRequestLimits`), « déjà pris », 131026 sur un renvoi, puis `consumeDailyCaps` → `CAP_REACHED`, puis l'envoi. Le contrôle `samePhone` et la forme du numéro passent avant tout (aucun compteur pris). Un numéro prouvé par un autre compte reçoit `phoneTaken` et aucun code (unitaire, intégration, e2e). Un code faux laisse l'ancien numéro (intégration) ; un abandon ne modifie rien. Le code est compté `WA_AUTH` **au nom du pro** (`requesterUserId`, e2e ajouté par la QA).
- CA4 bis : ✅ La mention « Pas encore vérifié » n'apparaît qu'avec l'interrupteur allumé (décision du chef de projet, notée ci-dessus). Interrupteur éteint : le numéro seul (e2e `votre-compte`, premier serveur, et `@pro-codes-paused`).
- CA5 : ✅ pour les tests automatiques (intégration, Chromium et WebKit, fr et ar, axe). ⚠️ Captures à valider par le porteur.

### Conditions de vérification
- Trois thèmes : 42 captures refaites par la QA après la correction du préfixe. Dossier local non versionné : `docs/captures/040-c/` du worktree `rdv-pro-040c-qa` ; elles remplacent celles du worktree du développeur.
- 320 px avec la police à 200 % en arabe, à chaque temps : rien ne déborde (e2e). Arabe de droite à gauche, numéro de gauche à droite : ✅.
- Clavier et focus : ✅ (« Changer » → champ ; « Garder » → « Changer » ; titre du code ; message de P9).
- Hors ligne et chargement : formulaire commun, couvert par les tests du 027-a.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `reglages/page.tsx` : `?enregistre=whatsapp` affiche « Votre numéro est changé » même interrupteur éteint, ou sans changement. Pas de risque : c'est le même comportement que les autres messages de retour. À garder ou à conditionner à l'interrupteur.
- `changeProPhoneAction` : `clearDeclaredPhone` passe après la vérification Better Auth, hors transaction. Si cette écriture échoue, le numéro est changé mais l'écran affiche une erreur. Cas très improbable, et la déclaration ne sert alors plus à rien.
- `captures-040c` : sur téléphone (« 7-p11-carte »), la barre fixe « Enregistrer » cache la ligne du numéro dans la capture pleine page. Sur ordinateur, la carte est bien visible. Il faudrait faire défiler jusqu'à la carte avant la capture.
- Le champ du nouveau numéro ne remet pas les chiffres en groupes à la sortie du champ, contrairement à P2 (`groupMoroccanMobileInput`). Pur confort.
- `docs/tests.md` disait « action → introuvable » vérifié en e2e : corrigé (seule la page est testée).
- Sécurité, vérifiée sans remarque : aucun numéro dans les journaux (l'action n'écrit rien ; les services de 027-a ne journalisent que des noms d'erreur) ; redirection vers une constante, `?changer` lu comme un simple booléen : pas de redirection ouverte. `proLoginPhoneOf` lit `ProAccount.provenPhoneE164`. Au `verify`, le numéro repasse par `parseProMobile` : impossible d'y poser un numéro étranger avec un code reçu ailleurs.

### Petites corrections faites par la QA (commit séparé)
- `ff7e205` : « +212 » fixe devant le champ, comme la maquette (`p9-connexion-whatsapp.md` : « +212 » fixe) et P2. Ajout d'une prop facultative `phonePrefix` à `WhatsAppCodeFormView` ; C6, C7 et P2 restent inchangés. Le champ démarre vide ; un « +212 » retapé reste accepté. Commentaire de `newPhoneError` mis à jour.

### Tests ajoutés par la QA
- `39366b6` (`reglages-whatsapp.spec.ts`) : code `WA_AUTH` compté au nom du pro ; `declaredPhoneE164` effacé au bon code.
- `ff7e205` : champ vide au départ et « +212 » `aria-hidden` visible.

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- Gardes de l'interrupteur retirées (page, P9, P11) → 3 échecs e2e (`interrupteur éteint`, `votre-compte` fr et ar).
- Contrôle `samePhone` retiré → 5 échecs (unitaire et intégration) ; renvoi qui ne relit plus le numéro gardé → 1 échec.
- « Déjà pris » déplacé après les plafonds → 3 échecs (`attach-proven-phone.test.ts`, ordre et plafonds non consommés) ; limites IP et numéro retirées → 4 échecs.
- `requesterUserId` retiré → échec du nouveau test (0 au lieu de 1) ; `clearDeclaredPhone` retiré → échec du nouveau test (déclaration restée).
- Préfixe : pas de contre-épreuve exécutée. Avant la correction, le champ valait « +212 » : la valeur vide attendue échouait forcément.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android, iPhone), ni avec TalkBack ou VoiceOver.
- Relecture de l'arabe par une personne de langue maternelle, à faire avant la fusion.
- Captures à valider par le porteur.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : lecture de la fiche, des fichiers de textes `fr` et `ar` (`proSettings.json`, `proAccount.json`) et des captures de `docs/captures/040-c/` (téléphone, ordinateur, 320 px à 200 %, fr et ar). **Non vérifié sur l'appareil de test.**

### Textes
- Les 14 clés du tableau « Textes exacts » sont identiques, en français et en arabe, à celles de la fiche (comparées caractère par caractère dans les fichiers de textes). Les captures montrent les bons textes au bon endroit : ligne de P9, titre et introduction du sous-écran, « Numéro actuel », « Changer de numéro » à contour, « Votre nouveau numéro WhatsApp » et son aide, « Garder mon numéro », « Confirmez votre nouveau numéro », message de retour sur P9, erreur `samePhone`, lien « Changer » de P11.
- Numéro en entier (S-071) et écrit de gauche à droite dans l'écran arabe : conforme.
- Vouvoiement respecté partout, y compris en arabe (formes au pluriel de politesse).
- Rappel : l'arabe doit encore être relu par une personne de langue maternelle **avant la fusion** (condition déjà écrite dans la fiche).
- Chef de projet (19/12/2026) : la relecture de l'arabe suit la décision 55 (une seule fois avant le 027-z et le 040-z) ; elle ne bloque pas la fusion.

### Règles métier
- **L'ancien numéro reste valable jusqu'au bon code** : conforme. C'est la bonne règle pour l'usage réel (changement de téléphone, double carte SIM) : un professionnel qui se trompe de chiffre ou abandonne ne perd pas l'accès à son compte. Les sessions ouvertes restent ouvertes : accepté (il a prouvé le nouveau numéro et il est déjà connecté).
- **Numéro déjà prouvé par un autre compte : refusé, sans code envoyé** : conforme à la décision 34 (« email et tel uniques »). Le refus passe avant tout envoi, donc aucun message n'arrive chez le titulaire de ce numéro.
- **« Pas encore vérifié » sur P11 seulement si l'interrupteur est allumé** (décision du chef de projet du 19/12/2026) : **confirmé**. Interrupteur éteint, aucun professionnel ne peut encore prouver son numéro : la mention inquiéterait sans offrir d'issue, ce qui va contre le principe de simplicité. Allumé, elle n'apparaît que dans le cas rare des codes suspendus, et c'est alors une information juste.

### Défauts mineurs relevés par la QA
- (a) `?enregistre=whatsapp` affiche « Votre numéro est changé » même interrupteur éteint ou sans changement : **jamais**. Interrupteur éteint, on n'y arrive qu'en tapant l'adresse à la main ; allumé (vrai en production dès le 028), le message ne suit qu'un vrai changement, ou un rechargement de la page juste après, comme les autres messages de retour des Réglages.
- (b) Barre « Enregistrer » qui cache le numéro sur la capture P11 téléphone : **jamais** comme défaut du produit. C'est un effet de la capture pleine page avec une barre fixe (la même chose arrive à la ligne de P9 sous la barre de navigation, capture « 6-p9-numero-change ») ; l'espace prévu sous la carte montre qu'elle défile bien au-dessus de la barre. À contrôler sur le téléphone au 040-z (contrôle sur l'appareil déjà prévu). Corriger le script de capture seulement s'il resservait.
- (c) Numéro tapé non regroupé par paires, contrairement à P2 : **plus tard, au 040-z** (CA6 ajouté à cette fiche). Le regroupement aide le professionnel à relire son numéro avant l'envoi du code ; ce n'est pas bloquant puisque le code prouve de toute façon le bon numéro.

### Remarque sans suite
Avec le « +212 » fixe, le professionnel tape « 06… » comme le lui dit l'aide ; le numéro est accepté. Même comportement que P2 : rien à changer.

## PR
