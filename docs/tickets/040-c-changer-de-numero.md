# Ticket 040-c — Le professionnel change de numéro WhatsApp (Réglages)

- **Statut** : en revue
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
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
