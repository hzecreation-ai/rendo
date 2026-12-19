# Ticket 040-b — Le professionnel entre par un code WhatsApp (P1) ; adresse e-mail prouvée sur P2

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #104)
- **Taille** : M
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 040-a ; 008 (P1, outil de limitation de débit), 013 (bouton Google sur P1) ; 027-a (connexion par code WhatsApp, `signUpOnVerification`, adresse provisoire), 027-e (`attachProvenEmail`) ; maquettes P1 complétée (choix « e-mail » / « WhatsApp ») et P2 « adresse e-mail » (compte entré par WhatsApp) validées par le porteur ; textes fixés par le PO
- **Besoins** : décisions 33, 34 et 35 ; avis du PO, règles R0, R1, R6 (symétrie), R13, R15 ; architecture parties 7.2 (P1, P2), 9.3 ; ADR 005 (compléments 1 et 2), 007
- **Recette PO** : requise (textes visibles, règle de rattachement)
- **Branche** : `feature/040-b-connexion-whatsapp-p1`

## Besoin (porteur)
« une fois ces 2 info renseignées dans le compte pro/client, le user peut se connecter à ce moment-là via son mail ou tel, aucune différence » (décision 34).

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : sur P1, le professionnel peut recevoir son code sur WhatsApp au lieu de l'e-mail. Un numéro prouvé ouvre son compte ; un numéro inconnu crée un compte neuf, et P2 demande alors l'adresse e-mail, prouvée par un code e-mail.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → P1 comme aux tickets 008 et 013 (test) ; vrai → CA2 à CA7.
- [ ] CA2 — **P1, une action principale** : « Continuer avec Google » reste l'action principale ; en dessous, **un seul** formulaire de code à la fois : e-mail par défaut (comme 008), avec un lien « Recevoir plutôt un code sur WhatsApp » qui le remplace par le champ du numéro et le bouton « Recevoir un code sur WhatsApp » (et un lien de retour vers l'e-mail). Jamais deux boutons de code côte à côte. Sans Google, le bouton du formulaire affiché devient le bouton principal plein (comme la planche 2d). Bascule sans recharger ni perdre la saisie ; au clavier, focus dans le nouveau champ, annoncée au lecteur d'écran.
- [ ] CA3 — **Numéro** : normalisé par `parseProMobile` (ticket 009) avant tout envoi ; mobile marocain seulement ; champ `type="tel"`, `inputmode="tel"`, `autocomplete="tel-national"` (corrigé par la recette PO du 19/12/2026 : `tel` à l'origine), `dir="ltr"`, préfixe `+212` affiché. Code : mêmes règles et même code que 027-a ; `UsageEvent` `WA_AUTH` (`professionalId` si le compte a un espace professionnel, vide sinon) ; compteurs communs (040-a, CA7).
- [ ] CA4 — **Rattachement** (Better Auth cherche par `User.phoneNumber`, donc par numéro **prouvé** seulement) : numéro prouvé d'un compte avec espace professionnel → agenda (ou P2 s'il manque l'adresse) ; numéro prouvé d'un compte sans espace professionnel (compte client) → P2 ; numéro inconnu → compte neuf (adresse provisoire `u-<uuid>@rendo.invalid`, nom vide, numéro prouvé) → P2. Un numéro seulement **déclaré** par un professionnel n'ouvre jamais son compte : il est traité comme inconnu, et la déclaration est effacée (« la preuve l'emporte », 040-a CA4). Tests des quatre cas.
- [ ] CA5 — **Adresse sur P2** (compte sans adresse prouvée) : champ « Votre adresse e-mail » sur P2, prouvé par un code e-mail au second temps de l'écran, par `attachProvenEmail` (027-e) : adresse déjà prise → `…emailTaken`, **aucun code envoyé** (Better Auth répondrait « succès » sans rien envoyer) ; à la réussite, `User.email` = adresse, `emailVerified` = vrai, et l'adresse provisoire disparaît. Ensuite, le code par e-mail et Google ouvrent ce même compte (test). L'adresse provisoire n'est **jamais** affichée, et `EmailSender` refuse d'écrire à une adresse en `.invalid` (test).
- [ ] CA6 — **Pas de SMS** : si le numéro n'a pas WhatsApp ou si le code n'arrive pas, l'écran du code propose « Recevoir plutôt un code par e-mail ».
- [ ] CA7 — **Identité et session** : P1 garde l'identité du produit (`data-theme="brand"`), aucune mention des thèmes (décision 21) ; même session que 008 (60 jours glissants) ; un professionnel déjà connecté qui ouvre P1 va dans son espace, quel que soit le chemin.
- [ ] CA8 — **Erreurs** claires au vouvoiement, `fr` et `ar` : numéro vide, invalide, non marocain, code faux, expiré, trop d'essais, trop de demandes, envoi impossible, adresse prise.
- [ ] CA9 — Tests automatiques : intégration (rattachement, compte neuf, adresse prouvée puis connexion par e-mail et par Google dans le même compte, adresse prise sans code envoyé, adresse provisoire jamais écrite), Playwright Chromium et WebKit en `fr` et `ar`, téléphone et ordinateur (P1 e-mail ↔ WhatsApp ; P2 avec adresse), axe ; faux `WhatsAppClient` et faux `EmailSender` ; suite complète verte ; captures validées par le porteur (P1 en `fr` et `ar`, téléphone et ordinateur ; P2 « adresse » en matrice réduite).

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit pour P1 ; trois thèmes pour P2
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande de code envoyée deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : numéro avec espaces et tirets, numéro étranger, adresse avec majuscules
- [x] Conditions d'usage réelles du `CLAUDE.md` : ordinateur + code sur le téléphone ; appli Android qui passe à WhatsApp et revient
- [x] Français et arabe (droite à gauche ; numéro, adresse et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; arabe relu par un locuteur natif.

Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle**, en une seule fois avec tous les textes de l'étape 9, avant le 027-z et le 040-z (décision 55 du 2026-12-19) ; cette relecture ne bloque pas la fusion de ce ticket, l'écran restant caché (`PRO_WHATSAPP_LOGIN_VISIBLE` éteint).

**P1.** Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `useWhatsApp`, `useEmail`, `switchedToWhatsApp`, `switchedToEmail`, `phoneLabel`, `sendWhatsApp`, `sendEmail`, `title`, `sentToPhone`, `sentToEmail`, `hintWhatsApp`, `hintEmail`, `label`, `submit`, `signingIn`, `resend`, `resent`, `changePhone`, `changeEmail`, `notReceivedUseEmail`, et les erreurs `emptyPhone`, `emptyEmail`, `invalidEmail`, `emptyCode`, `wrongCode`, `expiredCode`, `tooManyAttempts`, `tooManyRequests`, `sendFailed`, `noWhatsApp`, `codesPausedUseEmail`. Erreurs de forme du numéro : `proProfile.error.invalidPhone` et `.notMoroccanMobile` (existants). P1 passe ainsi à `authCode.*` pour l'e-mail aussi ; les anciennes clés `proLogin.sendCode`, `.sending`, `.code.*`, `.codeLabel`, `.validate`, `.signingIn`, `.resend`, `.resent`, `.changeEmail`, `.emailLabel`, `.error.*` sont alors retirées (textes identiques, sauf `tooManyRequests` et `emptyCode`, voir 027-a).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proLogin.phoneHint` *(sous le champ, préfixe « +212 » fixe)* | Un mobile marocain, qui commence par 06 ou 07. | رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. | ☑ |

**P2, adresse e-mail (professionnel entré par WhatsApp).** Repris de `authCode.*` : `emailLabel`, `confirmEmailTitle`, `sentToEmail`, `hintEmail`, `checking`, `resend`, `resent`, `changeEmail`, et les erreurs `emptyEmail`, `invalidEmail`, `emailTaken` et celles du code. Le numéro prouvé s'affiche en lecture seule avec `proProfile.phoneVerified` (« Vérifié », fiche 040-a).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proProfile.emailHint` | Elle sert à vous connecter. Vos clients ne la voient pas. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. | ☑ |

Les clés `proLogin.useWhatsApp`, `.useEmail`, `.phoneLabel`, `.sendWhatsAppCode`, `.code.sentToPhone`, `.code.hintWhatsApp`, `.changePhone`, `.notReceived`, `.error.emptyPhone`, `.error.noWhatsApp`, `proProfile.emailLabel`, `.code.sentToEmail`, `.emailCode.title`, `.changeEmail` et `.error.emailTaken` des maquettes sont remplacées par leurs équivalents `authCode.*`.

## Hors périmètre
- SMS (décision 17.7) ; fusion de deux comptes.
- Changer d'adresse e-mail une fois prouvée (hors V1, ticket 034).
- Changer de numéro : 040-c.
- L'aide `proLogin.existingEmailHint` (inutile depuis la décision 34).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040. Reprend les anciens CA1, CA2, CA4, CA7, CA9 et CA11 du ticket 040, mis à jour par les décisions 34 et 35 (compte neuf → adresse obligatoire et prouvée sur P2).
- 2026-12-19, PO (maquettes P1 et P2 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, avec le jeu commun `authCode.*` de la fiche 027-a ; P1 y passe entièrement (e-mail compris). Quand le plafond global est atteint, P1 propose l'e-mail (`codesPausedUseEmail`, S-072).

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) : confirmé, un numéro seulement **déclaré** tapé sur P1 crée un compte neuf et la preuve tranche (CA4). Écran du code et textes communs `authCode.*` de 027-a ; numéro sans WhatsApp : refus immédiat par 027-a, signalement après coup par 027-f (le lien e-mail du CA6 reste la sortie). Limites : celles de 027-a.

- 2026-12-19, architecte (trois points remontés par le développeur à la fin de la réalisation) :
  1. **Garde « compte seulement client » : acceptée, sans distinguer un compte né sur P1 d'un compte né sur C6.** Raison : un compte client par numéro et un compte né sur P1 sont le même objet (un `User` dont le numéro est prouvé, ADR 005, complément 1 : « un numéro vérifié = un seul `User` » ; décision 33). La même personne qui tape ce numéro sur P1 reçoit un code et ouvre **ce même compte**, qui va sur P2 (CA4, cas 2 ; ADR 005, conséquence « elle peut entrer par WhatsApp sur P1 (même compte) »). Passer par l'URL `/pro/…` avec la session C6 ne donne donc rien de plus que P1 : même identité, même preuve. C'est aussi déjà la règle du compte client ouvert par e-mail depuis 027-d (`isClientOnlyAccount`, `auth/paths.ts`). La règle du 027-a (CA4) n'était qu'une protection tant que l'entrée du professionnel par WhatsApp restait cachée ; elle reste entière interrupteur éteint. Ce qui ne doit **jamais** changer, interrupteur allumé : un compte qui n'est pas prêt n'atteint **que P2** (pages : renvoi sur P2 ; routes `/api/pro/…` : 403) ; prêt = profil + adresse prouvée + numéro prouvé (ADR 005, complément 2, point 7) ; aucune donnée client du compte n'est montrée sur P2. Conditions, à faire dans ce ticket :
     - (a) **Rien n'est créé côté professionnel avant la preuve de l'adresse** pour un compte sans adresse prouvée : dans `saveProfileAction` (branche `runEmailProofStep`), le nom et le métier sont validés au premier temps mais **enregistrés seulement quand le code e-mail est bon** (`attachProvenEmail` réussi), puis P3. Entre les deux temps, ils restent dans l'état du formulaire, comme `savedValues`. Raison : un client qui ouvre `/pro/profil` par erreur, tape « Continuer », puis abandonne ne doit pas garder un `Professional` (ni son adresse de page réservée). Sinon, « Supprimer mon compte » sur C7 (027-c) ne supprimerait plus son `User` (fiche 027-c, décision du 2026-12-15) et P11 (036) lui resterait fermé. Adresse prise (`emailTaken`) → toujours rien d'enregistré.
     - (b) **Tests** : le test e2e 027-a CA4 reste vert avec l'interrupteur éteint (renvoi sur P1, `/api/pro/agenda` → 401). Ajouter avec l'interrupteur allumé : un compte seulement client (session C6) qui ouvre `/pro/agenda` arrive sur P2 ; `/api/pro/agenda` → 403 ; il abandonne après « Continuer » sans code e-mail → aucun `Professional` en base (intégration), et C7 supprime bien son `User`.
     - (c) Mettre à jour le commentaire de `isClientOnlyAccount` (`auth/paths.ts`, « n'entre dans aucune page `/pro/…` »), en renvoyant à `isBlockedClientOnlyAccount`. Note ajoutée à l'ADR 005 le même jour.
  2. **Fichiers hors du périmètre strict : acceptés.** `MethodSwitch` sorti de C6 vers `auth-code/method-switch.tsx` : c'est le bon endroit (module commun des codes, ADR 005, complément 2, point 5 : « écrit une fois, repris par 040 ») ; aucune copie. Condition : comportement de C6 inchangé, prouvé par les e2e existants de C6 (`compte-client-connexion`, `compte-client-email`) en Chromium et WebKit, déjà dans le lot relancé. Le `case` de `phone-proof-flow.ts` (040-a) : accepté s'il ne fait qu'achever un `switch` exhaustif sur le type commun élargi (`notMoroccanMobile`), sans changer le rendu de P2 au numéro ; les tests 040-a restent verts. À signaler en une ligne dans la description de la PR.
  3. **Textes de P1 interrupteur éteint : accepter le changement, ne pas garder les anciennes clés.** Le PO l'a déjà fixé dans « Textes exacts » (P1 passe entièrement à `authCode.*`, anciennes clés retirées, écarts `tooManyRequests` et `emptyCode` prévus par 027-a). Avis technique : deux jeux de clés pour le même écran selon l'interrupteur = deux sources de vérité, des tests en double, et un ménage à faire au retrait de l'interrupteur (040-z) ; les nouveaux textes sont déjà en ligne sur C6, donc P1 et C6 disent enfin la même chose. Conditions : `pro-connexion.spec.ts` vérifie les nouveaux textes en `fr` et `ar` ; aucune clé `proLogin.*` retirée ne reste lue (le contrôle des clés de `packages/i18n` doit être vert) ; les deux écarts sont cités dans la PR, et la capture « avant » de P1 le montre au porteur. Recette PO : confirmer ces deux textes.

## Réalisation (développeur, 19/12/2026)

Branche partie du 040-a (PR #102), avec le 027-e (PR #99, `attachProvenEmail`) et le 027-d déjà fusionnés dedans. Réutilisés tels quels : `runWhatsAppCodeStep`, `createWhatsAppCodeServices`, `WhatsAppCodeForm`, `CodeField`, compteurs communs, `attachProvenEmail` et `runAddEmailStep` (027-e).

**P1** (interrupteur allumé) : `ProLoginMethods` montre un seul formulaire à la fois, l'e-mail par défaut (le formulaire du ticket 008, inchangé), et le lien « Recevoir plutôt un code sur WhatsApp ». La bascule se fait sans recharger, avec le focus dans le champ et une annonce `aria-live`. L'adresse suit (`?moyen=whatsapp`), et sans JavaScript la bascule est un lien. Côté WhatsApp : « +212 » fixe devant le champ, `parseProMobile` (erreurs `proProfile.error.invalidPhone` et `.notMoroccanMobile`), « Recevoir plutôt un code par e-mail » au premier temps et « Le code n'arrive pas ? Recevez-le par e-mail » au second (CA6). Plafond atteint : `codesPausedUseEmail`. L'action `proWhatsAppLoginAction` relit l'interrupteur (éteint → introuvable) et calcule l'arrivée comme le code e-mail (`professionalHomePath`, preuve comprise, `?retour=`). Avec l'interrupteur éteint, P1 ne change pas (seuls les textes passent à `authCode.*`, voir ci-dessous).

**Rattachement** (CA4) : rien de nouveau dans Better Auth ; il cherche par `User.phoneNumber` prouvé. Le compte neuf est créé par `signUpOnVerification` (027-a), et la déclaration d'un autre professionnel est effacée par le crochet `syncClientAccountLinks` (040-a). `UsageEvent` `WA_AUTH` : `professionalId` du compte qui a prouvé le numéro, déjà fait par `recordWhatsAppAuthCodeSent`.

**P2** : un compte qui a un numéro prouvé mais pas d'adresse prouvée voit, sous le trait, « Votre adresse e-mail » (`proProfile.emailHint`) et, dessous, le numéro en lecture seule avec « Vérifié » (planche 4a). « Continuer » vérifie le nom, le métier et l'adresse **sans rien enregistrer**, puis appelle `attachProvenEmail` : si l'adresse est prise, `authCode.error.emailTaken` s'affiche sous le champ et aucun code ne part. Au second temps (`EmailCodeStep`, planche 4b), le nom et le métier restent dans le formulaire (champs cachés, avec ou sans JavaScript). Au bon code, ils sont vérifiés de nouveau puis enregistrés (création du `Professional` et de son lien), et P3 s'ouvre. Un abandon avant le bon code ne laisse donc aucun `Professional` (décision de l'architecte du 2026-12-19, point 1 a). « Changer d'adresse e-mail » revient au premier temps, adresse sélectionnée. L'adresse provisoire n'est jamais lue pour l'affichage.

**Garde** : avec l'interrupteur allumé, un compte « seulement client » (numéro prouvé, ni adresse ni profil) n'est plus renvoyé sur P1. Il va sur P2, comme un compte ouvert par son adresse (décision 34, symétrie R6). P1 envoie aussi dans l'espace un tel compte déjà connecté (CA7). Interrupteur éteint : règle du 027-a inchangée. Le commentaire de `isClientOnlyAccount` (`auth/paths.ts`) le dit et renvoie à `isBlockedClientOnlyAccount` (point 1 c).

**Textes** : `proLogin.phoneHint` et `proProfile.emailHint` ajoutés (fr, ar). P1 lit maintenant `authCode.*`. Les anciennes clés `proLogin.emailLabel`, `.sendCode`, `.sending`, `.code.*`, `.codeLabel`, `.validate`, `.signingIn`, `.resend`, `.resent`, `.changeEmail` et `.error.*` sont retirées. Deux textes visibles changent donc aussi avec l'interrupteur éteint : `tooManyRequests` (« Réessayez un peu plus tard. ») et `emptyCode` (« Saisissez les 6 chiffres reçus. »), comme le prévoit la fiche 027-a.

### Fichiers modifiés
- P1 : `apps/web/src/app/(app)/(produit)/pro/connexion/` (`page.tsx`, `actions.ts`, `login-form.tsx`, nouveau `pro-login-methods.tsx`) ; `apps/web/src/auth/pro-whatsapp-login.ts` (nouveau) ; `apps/web/src/auth/pro-return-path.ts` (`?moyen=`).
- Commun : `apps/web/src/auth-code/method-switch.tsx` (nouveau, sorti de C6), `whatsapp-code-form.tsx` (après la fusion du 040-c : P1 utilise l'option `phonePrefix` et les erreurs facultatives `WhatsAppCodeScreenError` de `develop`, sans option propre au 040-b), `whatsapp-code-flow.ts` et `whatsapp-code-state.ts` (erreur `notMoroccanMobile` rendue par `parsePhone`) ; `app/(app)/(produit)/connexion/client-login-methods.tsx` (import de `MethodSwitch`, sans changement de comportement).
- P2 : `apps/web/src/app/(app)/pro/(espace)/profil/` (`page.tsx`, `actions.ts`, `profile-form.tsx`, nouveau `email-code-step.tsx`) ; `apps/web/src/pro-profile/email-proof-flow.ts` et `email-proof-services.ts` (nouveaux), `profile-flow.ts` (adresse et second temps dans l'état), `phone-proof-flow.ts` (un `case` pour le nouveau type commun).
- Garde : `apps/web/src/server/pro-guard.ts`.
- Textes : `packages/i18n/src/messages/{fr,ar}/proLogin.json`, `proProfile.json`.
- Tests : `auth/pro-whatsapp-login.test.ts`, `auth/pro-whatsapp-login.int.test.ts`, `pro-profile/email-proof-flow.test.ts`, `auth/pro-return-path.test.ts` ; `e2e/tests/connexion-whatsapp-pro.spec.ts` (nouveau), `captures-040b.spec.ts` (nouveau), `pro-connexion.spec.ts` (`tooManyRequests` et `emptyCode` en fr et en ar) ; `e2e/playwright.config.ts` : compte client visible aussi sur le serveur `@pro-whatsapp-on` (session C6 dans le test de la garde).

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/web test pro-whatsapp-login email-proof-flow` ; `E2E_PORT=3901 pnpm test:e2e connexion-whatsapp-pro pro-connexion preuve-du-numero votre-profil compte-client-connexion compte-client-email`.
3. Résultats du 19/12/2026 :
   - `pnpm check` vert : 2 535 tests (web 1 135, db 312, domain 565, integrations 166, i18n 215, jobs 48, racine 94), build compris.
   - e2e liés (`E2E_PORT=3901`, Chromium et WebKit, téléphone et ordinateur, quatre serveurs) : 424 tests, 405 réussis et 15 sautés (sauts déjà présents). Les 4 échecs venaient du test lui-même : en arabe, le nom du bouton « تلقي رمز على واتساب » est le début du texte du lien de bascule. Corrigé (`exact: true`).
   - Second passage de `connexion-whatsapp-pro` et `pro-connexion` : 163 réussis et 1 échec isolé (WebKit ordinateur, « adresse déjà prise », code vide), pendant que la base partagée coupait des connexions. Rejoué seul 4 fois sur les 4 projets : 16/16.
   - Après les décisions de l'architecte (19/12/2026, soir) :
     - `pnpm check` vert : 2 539 tests (web 1 139, db 312, domain 565, integrations 166, i18n 215, jobs 48, racine 94), build compris ;
     - e2e liés : 436 tests, 417 réussis et 15 sautés. Les 4 échecs restants venaient du nouveau test, qui visait `/pro/agenda` (introuvable) au lieu de `/pro`. Corrigé, puis rejoué : 4/4.
   - Contre-épreuves :
     - flux réintroduisant l'enregistrement avant le code : 3 tests en échec (1 unitaire, 2 d'intégration) ;
     - garde inversée, après reconstruction : 8 échecs, « session C6 » (interrupteur allumé) et « CA4 » de `compte-client-connexion` (interrupteur éteint), sur les 4 projets de chacun ;
     - code remis : 8/8 verts.
   - Après la fusion de `develop` (027-c, 027-d, 027-e, 040-a) :
     - P1 branché sur le suivi de remise du 027-f (`proLoginDeliveryAction`, encadré « numéro sans WhatsApp » après coup, test e2e ajouté) ;
     - `pnpm check` vert : 2 611 tests (web 1 173, db 335, domain 580, integrations 166, i18n 215, jobs 48, racine 94) ;
     - e2e `connexion-whatsapp-pro pro-connexion preuve-du-numero votre-profil compte-client supprimer-compte-client ajouter-adresse` : 509 réussis, 15 sautés, 0 échec ;
     - captures refaites.
   - Après la fusion du 040-c (`develop` 456c946) :
     - P1 passe sur le formulaire commun du 040-c : `phonePrefix`, erreurs facultatives, `autocomplete="tel-national"` ;
     - `pnpm check` vert : 2 631 tests (web 1 193, db 335, domain 580, integrations 166, i18n 215, jobs 48, racine 94) ;
     - e2e liés : 662 réussis et 29 sautés. Les 9 échecs venaient du test lui-même : 8 attendaient encore `autocomplete="tel"`, et 1 cas WebKit saisissait le code avant l'arrivée du second temps (déjà vu une fois). Test corrigé, puis `connexion-whatsapp-pro` rejoué deux fois : 96/96 ;
     - captures non refaites : le balisage de P1 et de P2 est le même.
4. Sur l'appareil de test, avec `PRO_WHATSAPP_LOGIN_VISIBLE=true` : sur P1, appuyer sur « Recevoir plutôt un code sur WhatsApp », taper un numéro inconnu, puis le code. P2 demande l'adresse : la saisir, puis taper le code e-mail ; on arrive sur P3. Ensuite, se déconnecter et se reconnecter par l'adresse : c'est le même compte.

### Points d'attention pour la revue
- **Garde « seulement client »** : acceptée par l'architecte le 2026-12-19, à trois conditions, toutes faites :
  - (a) aucun `Professional` avant le bon code e-mail ;
  - (b) tests, chacun vérifié par une contre-épreuve :
    - interrupteur éteint, `compte-client-connexion` « CA4 » (P1, 401) ;
    - interrupteur allumé, `connexion-whatsapp-pro` « session C6 » (`/pro/agenda` → P2, `/api/pro/agenda` → 403, abandon → aucun `Professional`) ;
    - intégration `pro-whatsapp-login.int.test.ts` (abandon et code faux → aucun `Professional`, bon code → profil créé ; adresse prise → rien) ;
  - (c) commentaire de `isClientOnlyAccount`.
- **C7 « Supprimer mon compte »** : `develop` (027-c, 027-d, 027-e, 040-a) a été fusionné dans la branche le 19/12/2026. Il y avait 3 conflits, résolus en gardant les deux apports : `whatsapp-code-form.tsx` (préfixe et longueur du 040-b, suivi de la remise du 027-f) et les deux `clientAccount.json`. Un test d'intégration vérifie qu'après un abandon de P2, `deleteClientAccount` supprime réellement le compte. Contre-épreuve : avec l'enregistrement remis avant le code, la suppression est refusée (`PROFESSIONAL_ACCOUNT`) et le test échoue. Cas de test : `docs/tests.md`, 7.55.
- **Google** (CA2, CA5) : le ticket 013 n'est pas fait, donc il n'y a pas de bouton Google sur P1. Le bouton du formulaire affiché est le bouton plein (cas de la planche 2d). Le « Google ouvre le même compte » du CA5 n'est **pas testé** ; seul le code e-mail l'est (intégration et Playwright).
- « +212 » est `aria-hidden`, comme sur P2 (040-a) : il n'est pas lu avec le libellé, contrairement à ce que suggère la maquette (partie 6). Champ du numéro : `autocomplete="tel-national"`, celui du formulaire commun du 040-c, comme la maquette. La fiche demandait `tel` : à confirmer par le PO.
- L'aide de l'adresse sur P2 n'a pas l'icône « œil barré » de la planche 4a : `TextField` commun.
- `EmailCodeStep` reprend la forme du second temps de C7 (027-e) au lieu de réutiliser `AddEmailForm` : celui-ci a sa propre action et un titre `h2`, alors que P2 a besoin d'un `h1` et de l'action de tout l'écran.
- Arabe des deux nouvelles clés : à faire relire par une personne de langue maternelle (fiche).
- **Non vérifié sur l'appareil de test** (téléphone Android, vrai WhatsApp).
- **Captures** (`docs/captures/040-b/`, non versionné, spec `captures-040b.spec.ts`) : 48 images, en fr et en ar, sur téléphone, sur ordinateur et à 320 px à 200 %. P1 « avant » (serveur dont l'interrupteur est éteint : même écran qu'avant le ticket, sauf les textes `tooManyRequests` et `emptyCode`). P1 « après » : e-mail par défaut, formulaire WhatsApp, numéro vide, second temps du code. P2 « adresse » : premier temps, adresse prise, code e-mail. P2 « adresse » n'a pas d'« avant » : un compte entré par WhatsApp n'arrivait pas sur P2.

## Revue + QA (19/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important. Les trois conditions de l'architecte sont tenues et prouvées par des contre-épreuves. Interrupteur allumé, un compte seulement client n'atteint que P2 et ne voit aucune donnée pro. Restent quatre points mineurs, dont deux à trancher par le PO.

Passe faite dans un worktree séparé, branche `revue/040-b` = `c9bcecb` (develop 456c946 compris : 040-a, 040-c, 027-c/d/e/f).

### Suite complète
- `pnpm install --frozen-lockfile`, `pnpm db:generate`, puis `pnpm check` : **vert**, 2 631 tests (web 1 193, db 335, domain 580, integrations 166, i18n 215, jobs 48, racine 94), format, lint, types et build compris.
- E2E ciblés (`E2E_PORT=3941`, quatre serveurs, Chromium et WebKit, téléphone et ordinateur), en trois lots :
  - `connexion-whatsapp-pro pro-connexion` : 180 réussis ;
  - `preuve-du-numero votre-profil reglages-whatsapp votre-compte` : 298 réussis, 26 sautés (sauts déjà présents) ;
  - `compte-client` (`-connexion`, `-email`, `supprimer-compte-client`) et `ajouter-adresse` : 193 réussis, 3 sautés.
  - Total : **671 réussis, 29 sautés, 0 échec**, aucun test instable.
- Suite e2e complète **non lancée** : consigne, pour ne pas saturer la base partagée.

### Critères d'acceptation
- CA1 : ✅
  - interrupteur éteint : `connexion-whatsapp-pro` « interrupteur éteint » (aucune mention de WhatsApp, `?moyen=whatsapp` ignoré) et `pro-connexion` complet ;
  - `proWhatsAppLoginAction` et `proLoginDeliveryAction` relisent l'interrupteur (`notFound()`), vérifié à la lecture : aucun test ne vise l'action seule (voir les points mineurs).
- CA2 : ✅ e2e fr/ar :
  - un seul formulaire ;
  - bascule sans rechargement, saisie gardée, focus et annonce `aria-live` ;
  - lien sans JavaScript ;
  - bouton plein sans Google.
- CA3 : ✅
  - `parseProMobile`, avec `notMoroccanMobile` à part (unitaire et e2e) ;
  - `type="tel"`, `inputmode="tel"`, `dir="ltr"`, « +212 » fixe (formulaire commun du 040-c, `phonePrefix`, un seul préfixe) ;
  - `UsageEvent` : `professionalId` du propriétaire du numéro prouvé, sinon vide (`recordWhatsAppAuthCodeSent`, test d'intégration « le code est compté avec son professionnel ») ;
  - ordre des contrôles, commun avec C6 (`signInDriver.send`) : limites par IP et par numéro, puis 131026 (au renvoi seulement), puis plafonds et `CAP_REACHED`, puis l'envoi ;
  - écart : `autocomplete="tel-national"` au lieu de `tel` (voir les points mineurs).
- CA4 : ✅ intégration, les quatre cas plus le compte sans adresse :
  - numéro déclaré par un autre : compte neuf, déclaration effacée, compte de l'autre intact.
- CA5 : ✅ intégration et e2e fr/ar :
  - adresse prise : `emailTaken`, aucun code envoyé, rien d'enregistré ;
  - bon code : adresse prouvée, adresse provisoire disparue, puis P3 ;
  - le code e-mail rouvre ensuite le même compte ;
  - `rendo.invalid` n'est jamais affiché, et `EmailSender` refuse une adresse `.invalid`.
  - ⚠️ « Google ouvre le même compte » **non testé** : le ticket 013 n'est pas fait.
- CA6 : ✅ e2e :
  - « Recevoir plutôt un code par e-mail » au premier temps, « Le code n'arrive pas ? » au second ;
  - numéro sans WhatsApp signalé après coup (027-f).
- CA7 : ✅ `data-theme="brand"` (`pro-connexion`, « identité du produit ») ; déjà connecté → espace (e2e, contre-épreuve ci-dessous).
- CA8 : ✅ textes fr et ar de toutes les erreurs listées, vérifiés à la lecture et en partie par l'e2e. `emptyCode` et `tooManyRequests` passent au jeu commun, comme accepté par l'architecte (point 3).
- CA9 : ✅ tests présents et verts.
  - Captures **refaites** dans ce worktree (48, `docs/captures/040-b/`, non versionné) : identiques à celles du développeur au pixel près, sauf les numéros et adresses tirés au hasard (comparaison octet par octet, puis à l'œil). La mise en page de P1 et de P2 n'a pas changé avec le raccord du 040-c.
  - Validation par le porteur : à faire.

### Sécurité (priorité de la passe)
- **Garde** : toutes les pages `/pro/(espace)/…` et leurs actions passent par `requireReadyPro` ou `requireProfileStep`. Les routes à données passent par `readReadyProForApi` : `/api/pro/agenda`, `/api/visio/entree` côté pro, actions des notifications.
  - Les trois routes sans garde ne lisent rien : `agenda/affichage`, `rememberAgendaView` (un cookie d'affichage) et `clients/message-supprime` (efface un témoin).
  - Un compte sans `Professional` ne peut pas passer `requireReadyPro` : le type l'interdit (la contre-épreuve « fuite » ne compile pas).
- **(a)** Le `Professional` n'est créé qu'après `added` ou `already-proven` de `attachProvenEmail` (`saveAfterProof`). Nom et métier, gardés en champs cachés, sont **revérifiés côté serveur** par `checkIdentity`, avec les règles mêmes du premier temps. Rien ne peut être enregistré qu'on ne pourrait pas saisir. Le numéro n'est jamais repris du formulaire (`phone: ""`).
- **(b)** Tests présents : CA4 du 027-a (`compte-client-connexion`, interrupteur éteint : P1 et 401) ; session C6 interrupteur allumé (`/pro` et `/pro/reglages` → P2, `/api/pro/agenda` → 403, abandon → aucun `Professional`) ; intégration « abandon de P2 : C7 supprime réellement le compte ».
- **(c)** Commentaire de `isClientOnlyAccount` à jour ; il renvoie à `isBlockedClientOnlyAccount`.
- **Redirection** : `retour` passe par `safeProReturnPath` (`/pro/…` seulement, ni `\`, ni `/..`, ni P1) et ne sert qu'à un compte prêt. `moyen` n'accepte que `whatsapp`. Aucune redirection ouverte.
- **Journaux** : un seul ajout (`saveAfterProof`), qui n'écrit que le nom de l'erreur. Pas de numéro ni d'adresse (test « rien d'écrit au journal sur l'adresse »).
- **`proLoginDeliveryAction`** : même code que `clientLoginDeliveryAction` (C6). L'identifiant est un UUID opaque, vérifié par `isAuthCodeDeliveryId`, et la réponse n'est qu'un état (`AuthCodeDelivery`). Elle n'expose rien de plus que C6 et ne dit rien d'un autre envoi.
- **`MethodSwitch`** : déplacement à l'identique (même balisage, mêmes classes). Les e2e `compte-client-connexion` et `compte-client-email` sont verts sur les 4 projets.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- **À trancher par le PO**, `autocomplete="tel-national"` au lieu du `tel` de la fiche. Il vient du formulaire commun du 040-c et colle au « +212 » fixe (le navigateur propose le numéro sans indicatif). Recommandation : garder `tel-national` et corriger la fiche.
- **À trancher par le PO**, « +212 » est `aria-hidden` (comme sur P2 et P9), alors que la maquette le fait lire avec le libellé. À confirmer avec le designer ; l'aide « Un mobile marocain… » compense.
- L'interrupteur relu par `proWhatsAppLoginAction` et `proLoginDeliveryAction` n'a aucun test propre : la ligne est lue, simple et juste. Même limite que pour P9 (7.54).
- L'aide de l'adresse sur P2 n'a pas l'icône « œil barré » de la planche 4a (`TextField` commun), déjà signalé par le développeur.

### Petites corrections faites par la QA
- (aucune dans le code) ; `docs/tests.md` 7.55 : cas T040b-08 et T040b-09 ajoutés.

### Contre-épreuves (chacune annulée, `git status` vide ensuite)
1. `email-proof-flow.ts`, `saveAfterProof` : revérification du nom et du métier retirée → « bon code mais nom trafiqué » échoue (unitaire).
2. P1 `page.tsx` : `|| isWhatsAppVisible` retiré (un compte ouvert par son numéro et déjà connecté revoit P1) → « numéro inconnu → compte neuf → P2 » échoue, `toHaveURL(/\/pro\/profil$/)` (ligne 279), en Chromium ordinateur et WebKit téléphone.
3. `pro-guard.ts`, `requireReadyPro` : fuite pour un compte seulement client → **le build refuse** (`professional` non nul exigé). Le typage tient lieu de garde.
4. `pro-guard.ts`, `isBlockedClientOnlyAccount` toujours faux (règle du 027-a ignorée interrupteur éteint) → `compte-client-connexion` « CA4 » échoue sur les 4 projets (`/pro/connexion` attendu).
- Celles du développeur (enregistrement avant le code, garde inversée) n'ont pas été refaites.

### Non vérifié
- **Non vérifié sur l'appareil de test** (téléphone Android, vrai WhatsApp, appli qui passe à WhatsApp et revient).
- Google (CA2, CA5) : ticket 013 non fait.
- Lecteur d'écran réel (TalkBack, VoiceOver) : seuls axe, le focus et `aria-live` sont vérifiés par l'e2e.
- Relecture native de l'arabe de `proLogin.phoneHint` et `proProfile.emailHint` : à faire avant la fusion (fiche).
- Suite e2e complète : non lancée (consigne).

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette faite **sur dossier** : lecture de la fiche, des fichiers de textes `packages/i18n/src/messages/{fr,ar}/`, des maquettes `p1-connexion-whatsapp.md`, `p2-preuve-du-numero.md` et `p2-votre-profil.md`, et des captures `docs/captures/040-b/` (validées par le porteur le 19/12/2026). **Non vérifié sur l'appareil de test** (téléphone Android, vrai WhatsApp) : l'essai réel est prévu au 040-z (CA2). Les réserves ne bloquent pas la fusion ; elles sont reportées au 040-z et au 013.

### 1. Textes fr et ar
- `proLogin.phoneHint` : fr « Un mobile marocain, qui commence par 06 ou 07. », ar « رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. » : **conformes** à la fiche, mot pour mot.
- `proProfile.emailHint` : fr « Elle sert à vous connecter. Vos clients ne la voient pas. », ar « يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. » : **conformes**. L'accord au masculin en arabe est juste (البريد الإلكتروني est masculin), comme pour l'aide du numéro.
- Jeu commun `authCode.*` : textes conformes à la fiche 027-a (contrôle par sondage des clés lues par P1 et P2, et contrôle des clés de `packages/i18n` vert d'après la QA). Aucune ancienne clé `proLogin.*` retirée n'est encore lue.
- Vouvoiement partout, en fr comme en ar (formes en ـوا / ـكم) : conforme à `CLAUDE.md`, partie « Ton ».

### 2. P1 interrupteur éteint : deux textes qui changent (question de l'architecte, point 3)
**Confirmés tous les deux.**
- `authCode.error.tooManyRequests` : « Trop de codes demandés. Réessayez un peu plus tard. » (ar « طلبتم رموزًا كثيرة. أعيدوا المحاولة لاحقًا. »). Le retrait de « dans un quart d'heure » est voulu (S-072) : la durée réelle dépend de la limite atteinte (par numéro, par adresse IP), on ne promet pas un délai qui peut être faux.
- `authCode.error.emptyCode` : « Saisissez les 6 chiffres reçus. » (ar « أدخلوا الأرقام الستة التي وصلتكم. »). Le retrait de « par e-mail » est sans perte : le titre et la phrase `sentToEmail` disent déjà où le code est parti, et le même texte sert au code WhatsApp.
- P1 et C6 disent enfin la même chose ; un seul jeu de clés, pas de ménage à faire au 040-z.

### 3. Règles métier
- **Numéro prouvé → son compte** : conforme (CA4, test d'intégration des quatre cas). Un compte avec espace pro va à l'agenda (ou P2 s'il manque l'adresse) ; un compte seulement client va sur P2, et n'atteint que P2 tant qu'il n'est pas prêt (garde, routes `/api/pro/…` en 403). C'est la symétrie voulue par la décision 34 : « via son mail ou tel, aucune différence ».
- **Numéro inconnu → compte neuf → P2, déclaration d'un autre pro effacée** (« la preuve l'emporte », 040-a CA4, R14) : conforme, testé (compte de l'autre pro intact, seule sa déclaration non prouvée disparaît). Un numéro seulement déclaré n'ouvre jamais un compte : c'est la bonne protection contre la prise de compte par un numéro tapé par erreur ou par un tiers.
- **`Professional` créé seulement au bon code e-mail** : conforme (condition 1 a de l'architecte, contre-épreuves du développeur et de la QA). Écart assumé avec la maquette P2 (partie 2.1 : « nom et métier enregistrés au premier Continuer ») : cette phrase vaut pour la preuve du **numéro** (040-a) ; pour l'**adresse** d'un compte entré par WhatsApp, la décision de l'architecte du 19/12/2026 l'emporte. Côté utilisateur, rien n'est à retaper : le nom et le métier restent dans le formulaire entre les deux temps.
- **Adresse provisoire** jamais affichée ni écrite : conforme (CA5).
- **Pas de SMS** ; sortie par e-mail au premier et au second temps : conforme (CA6).

### 4. Points mineurs de la QA
- **(a) `autocomplete="tel-national"`** : **on garde**, et la fiche est corrigée (CA3). Avec un « +212 » fixe devant le champ, le navigateur doit proposer le numéro sans indicatif (« 06… »), ce que `parseProMobile` accepte ; `tel` proposerait « +212 6… » et doublerait l'indicatif à l'écran. C'est aussi ce que dit la maquette P1 (partie 6) et le formulaire commun du 040-c.
- **(b) « +212 » caché au lecteur d'écran (`aria-hidden`)** : **on garde, à ne pas corriger** (ni maintenant ni au 040-z), pour P1, P2 et P9. Raisons : la maquette P2 validée (`p2-votre-profil.md`, partie 6 : « l'étiquette et le message `notMoroccanMobile` suffisent ») et le 040-c ont déjà fait ce choix, et le formulaire est commun ; sur P1, l'aide `phoneHint` (« … qui commence par 06 ou 07 ») guide la saisie, et taper « 06… » est accepté. Faire lire « indicatif plus 212 » pousserait plutôt à retaper « 212 ». Seule la phrase de la maquette P1 (partie 6) est à aligner : reporté au 040-z (CA8, documentation seulement).
- **(c) Icône « œil barré » sous l'adresse sur P2** : **au 040-z** (CA7), non bloquant. L'information est déjà dans le texte (« Vos clients ne la voient pas ») ; l'icône est décorative. Mais la maquette P2 s'en sert pour distinguer d'un coup d'œil ce qui est privé de ce qui est montré aux clients : à aligner sur l'aide du numéro, pour que les deux champs privés se ressemblent.

### 5. Relecture de l'arabe
Alignée sur la décision 55 : relecture par une personne de langue maternelle en une seule fois, avant le 027-z et le 040-z ; **ne bloque pas la fusion** (la phrase « avant la fusion » de « Textes exacts » est corrigée). Elle porte ici sur `proLogin.phoneHint` et `proProfile.emailHint`.

### Réserves (non bloquantes)
1. 040-z, CA7 : icône « œil barré » devant l'aide de l'adresse sur P2 (compte entré par WhatsApp), comme pour le numéro.
2. 040-z, CA8 : aligner la maquette `p1-connexion-whatsapp.md` (partie 6) sur le choix « +212 » `aria-hidden`.
3. 013 : tester que Google ouvre le compte né sur P1 par WhatsApp une fois son adresse prouvée sur P2 (CA5 de ce ticket, non testé faute de 013). Ligne ajoutée à la fiche 013.

## PR
