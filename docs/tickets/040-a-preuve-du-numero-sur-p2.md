# Ticket 040-a — Le numéro du professionnel est prouvé par un code WhatsApp (P2)

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #102)
- **Taille** : M
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 009 (numéro déclaré, `parseProMobile`, `getProOnboardingStep`), 027-a (envoi et vérification du code WhatsApp, compteurs par numéro), 027-d (`attachProvenPhone`) ; maquette du **second temps de P2** (code WhatsApp) validée par le porteur ; textes fixés par le PO
- **Besoins** : décisions 34 et 35.1 ; avis du PO, règles R0, R6, R14, R15 ; architecture parties 5.2, 7.2 (P2), 9.3 ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles, règle « la preuve l'emporte »)
- **Branche** : `feature/040-a-preuve-numero-p2`

## Besoin (porteur)
« Le numéro du professionnel est demandé dès maintenant sur l'écran « Votre profil » (P2), sans code ; il est vérifié par un code WhatsApp à l'étape 9, avant l'ouverture au public. Tant qu'il n'est pas vérifié, il ne sert pas à se connecter. » (décision 35.1)

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : sur P2, après « Continuer », le professionnel reçoit un code sur WhatsApp au numéro saisi et le tape sur le même écran ; son numéro devient prouvé et sert dès lors à se connecter. Un compte qui n'a qu'un numéro déclaré est renvoyé une fois sur P2 pour le prouver.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → P2 exactement comme au ticket 009 (test) ; vrai → CA2 à CA7. `getProOnboardingStep` reçoit `isPhoneProofRequired` = valeur de l'interrupteur ; prêt = profil + adresse prouvée + numéro prouvé.
- [ ] CA2 — **Second temps de P2** (maquette) : « Continuer » valide le nom, le métier et le numéro (`parseProMobile`), puis appelle `attachProvenPhone` : si le numéro est **prouvé** par un autre `User` → `proProfile.error.phoneTaken`, **aucun code envoyé** (test) ; sinon, un code part sur WhatsApp et l'écran passe à l'étape du code (un seul champ, 6 chiffres, 5 minutes, 3 essais, collage accepté, « Recevoir un nouveau code », « Modifier le numéro »). Le nom et le métier sont enregistrés dès le premier « Continuer » (le `slug` aussi), pour ne rien perdre si le professionnel quitte l'écran.
- [ ] CA3 — **Preuve** : à la réussite, `User.phoneNumber` = numéro, `phoneNumberVerified` = vrai, `Professional.declaredPhoneE164` effacé, dans la même action ; puis suite du parcours (P3 pour une inscription, sinon l'écran demandé au départ). Refus de Better Auth après le code (`PHONE_NUMBER_EXIST`, course entre deux personnes) → `proProfile.error.phoneTaken`, rien n'est modifié (test).
- [ ] CA4 — **La preuve l'emporte** (R14) : un numéro seulement **déclaré** par un autre professionnel ne bloque pas ; après la preuve, la déclaration de l'autre est effacée (crochet de 027-a), et cet autre professionnel est renvoyé sur P2 à sa prochaine page (test d'intégration avec deux professionnels).
- [ ] CA5 — **Comptes qui n'ont qu'un numéro déclaré** (créés avant l'interrupteur, en local ou en recette) : toute page `/pro/…` mène à P2, numéro prérempli depuis `declaredPhoneE164`, modifiable avant l'envoi ; une seule preuve, puis retour à la page demandée (test).
- [ ] CA6 — **Numéro déjà prouvé** : P2 l'affiche en lecture seule, de gauche à droite (présentation selon la maquette) ; pas de nouveau code ; le changement passe par les Réglages (040-c).
- [ ] CA7 — **Limitation de débit** (outil du ticket 008, compteurs de 027-a **communs** à C6, P1, P2 et Réglages pour un même numéro) : 3 codes par numéro par 15 minutes et 10 par 24 h ; 10 codes par adresse IP par heure ; **plafond global** de 300 codes `WA_AUTH` par 24 h, ajouté ici (au-delà : refus avec « réessayez plus tard » et ligne d'alerte dans les journaux). Valeurs confirmées ou corrigées dans « Décisions ». Le contrôle « déjà pris » passe aussi par la limitation (pour ne pas servir à deviner les numéros des autres).
- [ ] CA8 — **Comptage** : chaque envoi compte un `UsageEvent` `WA_AUTH` avec `professionalId` (test).
- [ ] CA9 — **Pas de SMS** : aucun envoi ni repli par SMS ; un envoi refusé par Meta donne le message d'erreur d'envoi, jamais un code technique.
- [ ] CA10 — **Erreurs** claires au vouvoiement, `fr` et `ar` : code faux, expiré, trop d'essais, trop de demandes, envoi impossible, numéro pris (avant et après le code).
- [ ] CA11 — **Journaux** : numéro toujours masqué (`+2126••••12`).
- [ ] CA7 bis — **Plafond général atteint** (décision de l'architecte du 2026-12-19, point 1) : le professionnel continue avec son numéro déclaré (règles du ticket 009, aucun code) et voit `proProfile.codesPausedContinue` ; il le prouve par le CA5 dès que le plafond se libère. Les limites par numéro et par adresse IP restent bloquantes.
- [ ] CA12 — Tests automatiques : unitaires (`getProOnboardingStep` avec `isPhoneProofRequired` vrai), intégration (preuve, refus sans code, course, « la preuve l'emporte », compte à numéro déclaré, compteurs, plafond global, **un code reçu sur un numéro déclaré par un autre ne donne aucun accès à son compte**), Playwright Chromium et WebKit en `fr` et `ar`, téléphone et ordinateur, axe ; faux `WhatsAppClient`, aucun appel réseau ; suite complète verte ; captures (6, trois thèmes) validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : « Continuer » appuyé deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : numéro avec espaces et tirets, numéro collé avec `+212` et `0`
- [x] Conditions d'usage réelles du `CLAUDE.md` : professionnel sur ordinateur, code reçu sur son téléphone ; professionnel dans l'appli Android, qui passe à WhatsApp et revient
- [x] Français et arabe (droite à gauche ; numéro et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; arabe relu par un locuteur natif.

Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `confirmPhoneTitle` (« Confirmez votre numéro »), `sentToPhone`, `hintWhatsApp`, `label`, `submit`, `checking`, `resend`, `resent`, `changePhone`, `notReceivedCheckPhone` (après un premier nouveau code ; **pas** de repli par e-mail ici), et les erreurs `wrongCode`, `expiredCode`, `tooManyAttempts`, `tooManyRequests`, `sendFailed`, `noWhatsAppNoAlt`, `codesPaused`. Numéro pris, **avant comme après le code** : `proProfile.error.phoneTaken` (existant, même texte que `authCode.error.phoneTaken`) ; pas de message à part pour la course après le code (`phoneTakenMeanwhile` abandonné). Champ du numéro et ses erreurs de forme : `proProfile.phoneLabel`, `.error.phoneRequired`, `.error.invalidPhone`, `.error.notMoroccanMobile` (existants, ticket 009).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proProfile.phoneHintCode` *(remplace `phoneHint` quand l'interrupteur est vrai)* | Il sert à vous connecter. Vos clients ne le voient pas. Nous y enverrons un code sur WhatsApp. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. سنرسل إليه رمزًا على واتساب. | ☑ |
| `proProfile.phoneVerified` *(étiquette à côté du numéro prouvé)* | Vérifié | تم التحقق منه | ☑ |
| `proProfile.phoneProven` *(numéro prouvé, lecture seule)* | Pour en changer : Réglages, puis « Connexion par WhatsApp ». | لتغييره: الإعدادات، ثم «الدخول عبر واتساب». | ☑ |
| `proProfile.proveOnce` *(compte à numéro seulement déclaré, renvoyé une fois sur P2)* | Confirmez votre numéro WhatsApp avec un code. Cela ne se fait qu'une fois. | أكّدوا رقمكم على واتساب برمز. يتم ذلك مرة واحدة فقط. | ☑ |

Les clés `proProfile.code.sentToPhone`, `.code.hint`, `.code.changePhone` prévues au découpage sont remplacées par `authCode.sentToPhone`, `.hintWhatsApp`, `.changePhone`. Le message WhatsApp est le modèle `code_connexion` (S-067, fiches 027-a et 027-z).

Si l'architecte retient l'idée du point 3.3 de l'avis (laisser continuer un professionnel neuf quand le plafond global est atteint), texte à utiliser à la place de `codesPaused` sur P2 : `proProfile.codesPausedContinue` — « L'envoi des codes WhatsApp est suspendu pour le moment. Continuez : nous vous demanderons ce code plus tard. » / « إرسال رموز واتساب متوقف حاليًا. تابعوا، وسنطلب منكم هذا الرمز لاحقًا. »

## Hors périmètre
- Entrer par WhatsApp sur P1, prouver l'adresse sur P2 : 040-b.
- Changer de numéro : 040-c.
- Fusion de deux comptes.
- Numéros étrangers pour le professionnel (décision 35.2).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040 (ADR 005, complément 2). Reprend les anciens CA3, CA6 et une partie du CA8 du ticket 040.

- 2026-12-19, PO (maquette P2 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus. `phoneTakenMeanwhile` abandonné (course presque impossible ; le texte proposé révélait l'action d'une autre personne) : même message que le refus avant le code. `codesPaused` sans délai promis (S-072). Question à l'architecte : sur P2, un professionnel neuf bloqué par le plafond global peut-il continuer avec un numéro déclaré, prouvé plus tard par le mécanisme du CA5 ? Point signalé : un client qui devient professionnel avec une autre adresse (ADR 005, complément 2, point 4) n'a pas de chemin simple (avis, partie 3.6).

- 2026-12-15, architecte (ticket 010) : sur P2 rouvert par `?depuis=creneaux`, un numéro déjà prouvé (`hasProvenPhone`) ne peut pas être remplacé sans nouvelle preuve : le champ s'affiche en lecture seule, ou le changement passe par `attachProvenPhone`. Test.

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`, parties 5 et 7) :
  1. **Nom et métier enregistrés avant le code (CA2) : validé.** Le premier « Continuer » enregistre nom, métier et `slug` par `saveProfessionalProfile` (`apps/web/src/pro-profile/profile-services.ts`), puis appelle `attachProvenPhone`. **Interrupteur allumé, il n'écrit pas `declaredPhoneE164`** (son unicité ferait refuser un numéro seulement déclaré par un autre, contraire au CA4) : le numéro n'est écrit qu'à la preuve, dans `User.phoneNumber`. `getProOnboardingStep` garde l'espace fermé tant que le numéro n'est pas prouvé.
  2. **CA7 corrigé** : les limites et le plafond général sont écrits au **027-a** et repris ici sans changement : par numéro 3 / 15 min et 10 / 24 h ; par adresse IP **10 / 15 min et 50 / 24 h** (au lieu de 10 par heure) ; **plafond général 50 codes / 24 h** (réglage `WA_AUTH_DAILY_CAP`, au lieu de 300 : la limite de Meta est de 250 destinataires par 24 h, partagée avec les rappels).
  3. « 3 essais » remis à zéro au nouveau code : oui, comme P1 (test au 027-a).
  4. Écran du code : composant et textes communs `authCode.*` de 027-a.

- 2026-12-19, architecte (questions du PO, avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`, points 3.3 et 3.6) :
  1. **Plafond général atteint sur P2 : le professionnel continue, il prouvera son numéro plus tard** (idée du PO retenue). Seul le **plafond général** (`WA_AUTH_DAILY_CAP`, 50 codes / 24 h) ouvre ce chemin : c'est une protection du service, pas une faute du professionnel. Les limites **par numéro et par adresse IP** gardent le refus `tooManyRequests`, sans suite possible (sinon elles ne protègent plus rien).
     - **Comportement** : au premier « Continuer », après le format, les limites par adresse IP et par numéro, si le plafond général est atteint, P2 fait **exactement ce que faisait le ticket 009** : contrôle « déjà pris » de 009 (numéro prouvé par un autre `User` **ou** déclaré par un autre professionnel → `proProfile.error.phoneTaken`), puis écriture dans `Professional.declaredPhoneE164`. **Aucun code envoyé, aucun `UsageEvent`.** L'écran affiche `proProfile.codesPausedContinue` à la place du second temps, avec un seul bouton qui mène à la suite du parcours (P3 pour une inscription, sinon la page demandée). Ce cas est la **seule** exception à la décision 1 ci-dessus (« interrupteur allumé, P2 n'écrit pas `declaredPhoneE164` »).
     - **Plus tard** : `getProOnboardingStep` reçoit une entrée de plus, `isPhoneProofPaused` (= plafond général atteint au moment de la requête, lu sans rien consommer). Interrupteur allumé : prêt = profil + adresse prouvée + (numéro prouvé **ou** numéro déclaré pendant que `isPhoneProofPaused` est vrai). L'adresse reste toujours exigée. Dès que le plafond se libère, la règle du CA5 s'applique d'elle-même : la page `/pro/…` suivante mène à P2, numéro prérempli, texte `proProfile.proveOnce`. Rien d'autre à construire : c'est le mécanisme du CA5.
     - **Sécurité inchangée** : un numéro déclaré n'ouvre aucun compte (décision 35) ; la preuve d'un autre l'efface (CA4). La connexion par WhatsApp ne marche pour ce professionnel qu'après la preuve ; Google et l'e-mail marchent dès le début.
     - **Conséquence** : des numéros seulement déclarés peuvent exister en production, rarement et pour peu de temps. La colonne `declaredPhoneE164` reste donc après le pilote (ADR 005, complément 2, note du 2026-12-19).
     - **Tests à ajouter** (dans le CA12) : unitaires de `getProOnboardingStep` avec `isPhoneProofPaused` (vrai et faux, avec et sans adresse prouvée) ; intégration : plafond atteint → numéro déclaré, aucun code, aucun `UsageEvent`, espace ouvert ; plafond libéré → renvoi sur P2 prérempli, puis preuve ; limite par numéro atteinte → `tooManyRequests`, rien d'écrit ; refus de 009 (numéro déclaré par un autre) pendant le plafond. Playwright : l'état « codes suspendus » de P2 en `fr` et `ar`. Taille inchangée (M).
     - **Au PO** : le texte `proProfile.codesPausedContinue` de la partie « Textes exacts » est **retenu** ; merci de fixer le libellé du bouton (proposition : reprendre le « Continuer » existant de P2). **Au designer** (par le chef de projet) : l'état 2c de la maquette P2 devient « codes suspendus, vous pouvez continuer » avec ce bouton.
  2. **Client devenu professionnel avec une autre adresse : cas accepté, rien de nouveau à coder.** Pas de fusion de comptes (décisions 33 à 35, ADR 005, complément 2, point 5).
     - **Correction** : la sortie « entrer par WhatsApp sur P1 » écrite dans l'ADR 005 ne marche pas, comme le dit le PO (l'adresse est déjà prise par le compte professionnel commencé). Elle est retirée.
     - **Le chemin qui marche** : se connecter au compte client (C6, code WhatsApp), le supprimer (C7, ticket 027-c), puis revenir dans le compte professionnel par e-mail ou Google et reprendre P2 une fois l'effacement fait. **Rien n'est perdu** : les rendez-vous restent chez chaque professionnel, et dès que le numéro est prouvé sur P2, le crochet de rattachement (ADR 005, point 6) relie les fiches de ce numéro au compte professionnel, qui retrouve « Mes rendez-vous ». Autre sortie, que le message laisse déjà ouverte : indiquer un autre numéro (deuxième carte SIM).
     - **Pourquoi ne pas faire plus** : le cas est rare (le compte client est facultatif et récent ; le premier public, ce sont les profs et les coachs, pas leurs clients) ; le traiter dans l'appli voudrait dire, soit dire sur P2 que ce numéro a un compte client (on ne révèle jamais à qui est un identifiant), soit déplacer un numéro d'un compte à l'autre (une fusion déguisée). À rouvrir si le pilote montre ce cas plus d'une fois ; la piste serait alors « la preuve l'emporte » étendue à un compte **seulement client** (le code sur P2 prouve qu'on tient le numéro), à décider avec le porteur.
     - **Message** : `proProfile.error.phoneTaken` reste neutre, **aucun texte nouveau**. Le chemin ci-dessus est la réponse que le porteur donne si un professionnel le contacte ; 040-z l'essaie une fois à la main.

- 2026-12-19, PO (report de la décision de l'architecte du 2026-12-19, fiche 027-a, partie « Décisions », point 2 « sur la revue + QA ») : **la limite par adresse IP sur 24 h vaut 15, et non 50**. Elle remplace le « 50 / 24 h » du point 2 ci-dessus (CA7 corrigé). Valeurs en vigueur, communes à C6, C7, P1, P2 et P9, reprises sans changement : par adresse IP 10 / 15 min et **15 / 24 h** ; par numéro 3 / 15 min et 10 / 24 h ; plafond général 50 / 24 h (`WA_AUTH_DAILY_CAP`), dont 10 au plus vers l'étranger. Ordre des contrôles fixé par l'architecte : IP 15 min → IP 24 h → numéro 15 min → numéro 24 h → part « étranger » → plafond général ; le premier refus arrête la suite et ne consomme aucun compteur placé après lui. Règle durable citée par l'architecte : « limite IP sur 24 h ≤ 30 % du plafond général par défaut ». Pour P2, l'ordre complet devient : format → ces limites → contrôle « déjà pris » → envoi ; le plafond général atteint ouvre le chemin du CA7 bis, les limites par adresse IP et par numéro gardent `tooManyRequests`. Registre : S-068 mis à jour.

## Réalisation (développeur, 19/12/2026)

Branche partie de `feature/027-d-compte-client-email` (`attachProvenPhone` et son moteur réutilisés, non réécrits).

**Interrupteur** `PRO_WHATSAPP_LOGIN_VISIBLE` (`server/feature-flags.ts`, éteint par défaut, `true` exact pour l'allumer), relu par la garde des pages `/pro/…`, par P2 et par son action. Éteint : P2 et la mise en route exactement comme au 009 (même code, `runProfileStep`).

**Allumé** :
- Premier « Continuer » (`pro-profile/phone-proof-flow.ts`, `runPhoneProofStep`) : format (`validateProfile`, donc `parseProMobile`) → nom, métier et lien enregistrés **sans numéro** (`saveProfessionalProfile` accepte maintenant un numéro absent : ni contrôle « déjà pris » ni écriture) → `attachProvenPhone` (limites, « déjà pris », envoi) → second temps sur le même écran (écran du code commun, `WhatsAppCodeFormView`, titre focalisé, « Étape 1 sur 2 » gardé, aperçu gardé sur ordinateur).
- Second temps : `runCodeStep` avec `attachProvenPhoneDriver` ; bon code → `User.phoneNumber` vérifié puis `declaredPhoneE164` effacé (`clearDeclaredPhone`, enveloppe de `verifyAndAttach` dans `phone-proof-services.ts`) → P3, ou la page demandée (CA5). « Changer de numéro » et « pris entre-temps » ramènent au premier temps (numéro gardé et sélectionné ; `proProfile.error.phoneTaken`).
- CA7 bis : plafond général atteint → règle du 009 (contrôle « déjà pris » + `declaredPhoneE164`), aucun code ni `UsageEvent`, état « codes suspendus » (`proProfile.codesPausedContinue`, `role="status"`, focalisé, lien plein « Continuer »). `getProOnboardingStep` reçoit `isPhoneProofPaused` (plafond lu **sans consommer**, `readRateLimitCounter`, seulement pour un compte à numéro déclaré).
- CA5 : la garde renvoie un compte à numéro seulement déclaré sur `/pro/profil?retour=<page>` (adresse demandée passée par le relais `proxy.ts` dans un en-tête interne, toujours écrasé, filtré par `safeProReturnPath`) ; encadré `proveOnce`, pas d'« Étape 1 sur 2 », numéro prérempli.
- CA6 : numéro prouvé en lecture seule (texte, « Vérifié », `phoneProven`), aucune demande de code possible depuis P2.
- CA8 : `UsageEvent` `WA_AUTH` avec le professionnel de la session (`requesterUserId`).

**Ajustement de `attachProvenPhone` (petit)** : nouveau code de refus `CAP_REACHED` pour le plafond général (et sa part « étranger »), distinct de `CODES_PAUSED` (limite de Meta) ; seul `CAP_REACHED` ouvre le chemin du CA7 bis. C7 affiche toujours le même encadré `codesPaused` (test ajouté). L'ordre des contrôles n'est pas touché (correction en cours sur 027-d, à fusionner ensuite).

### Fichiers modifiés
- Domaine : `packages/domain/src/professional/onboarding.ts` (+ test).
- Base : `packages/db/src/pro-account.ts` (`provenPhoneE164`, numéro facultatif, `clearDeclaredPhone`), `rate-limit-counter.ts` (`readRateLimitCounter`), `client-account.ts` (`requesterUserId`), `index.ts` (+ test des exports).
- Web : `auth-code/attach-proven-phone.ts` (+ test), `auth-code/whatsapp-code-services.ts`, `auth-code/whatsapp-code-form.tsx` (affichage séparé de son action, `WhatsAppCodeFormView`), `auth/paths.ts` (+ test), `auth/login-services.ts`, P1 `pro/connexion/page.tsx`, `proxy.ts` (+ test), `server/feature-flags.ts` (+ test), `server/rate-limit.ts`, `server/pro-guard.ts`, nouveaux `server/pro-phone-proof.ts`, `server/pro-request-path.ts`, `pro-profile/phone-proof-flow.ts` (+ test), `phone-proof-services.ts`, `profile-next-path.ts` (+ test), `phone-proof.int.test.ts`, `profile-flow.ts`, P2 `profil/page.tsx`, `actions.ts`, `profile-form.tsx`, `setup-header.tsx` (étape facultative).
- Textes : `proProfile.phoneHintCode`, `.phoneVerified`, `.phoneProven`, `.proveOnce`, `.codesPausedContinue` (fr, ar ; textes exacts de la fiche).
- Tests de bout en bout : `e2e/playwright.config.ts` (3ᵉ serveur `@pro-whatsapp-on`, 4ᵉ serveur `@pro-codes-paused` avec sa propre clé d'empreinte et un plafond de 1), `e2e/tests/preuve-du-numero.spec.ts`, `helpers/codes-cap.ts`, `captures-040a.spec.ts`.
- `docs/deploiement.md` : ligne de l'interrupteur.

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/web test phone-proof` ; `E2E_PORT=3861 pnpm --filter @rdv/e2e test:e2e preuve-du-numero votre-profil pro-connexion`.
3. Sur l'appareil de test : `PRO_WHATSAPP_LOGIN_VISIBLE=true` en local, créer un compte par P1, P2 → code lu dans le dossier du faux WhatsApp. **Non vérifié sur appareil.**

### Résultats (19/12/2026)
- `pnpm check` vert : web 1036, db 311, domain 565, integrations 166, i18n 215, jobs 48 tests.
- E2E liés (`E2E_PORT=3861`, Chromium et WebKit, téléphone et ordinateur) : `votre-profil`, `pro-connexion` et `preuve-du-numero` verts (236 puis 32 après correction d'un sélecteur du test). Suite e2e complète non relancée.
- Captures avant/après (fr, ar, téléphone, ordinateur, 320 px à 200 %) dans `docs/captures/040-a/` (non versionné), à valider par le porteur ; matrice réduite des thèmes : Argile (code, codes suspendus) et Encre (compte à numéro déclaré) ; Nuit et safran non capturé.

### Points d'attention pour la revue
- Lecture seule du numéro prouvé à 320 px et 200 % en arabe : le numéro se coupe sur deux lignes, aligné à gauche (bloc de gauche à droite).
- 2 serveurs de plus pour les e2e (ports +2 et +3) : le 4ᵉ a sa propre clé d'empreinte des compteurs pour remplir le plafond sans gêner les autres tests.
- Second temps sans JavaScript : une seule action pour tout P2, donc il marche aussi sans JavaScript (non essayé à la main).
- P2 rouvert pour un compte entré par WhatsApp sans adresse prouvée (040-b) : non traité ici (pas encore de chemin pour y arriver).
- Après P1, un compte à numéro déclaré va sur P2 sans `?retour=` (l'arrivée de P1 n'est pas une « page demandée ») : retour à l'agenda après la preuve.
- Arabe des nouvelles clés à relire par une personne de langue maternelle (décision 55).

## Revue + QA (19/12/2026)

**Verdict : vert**. Aucun bloquant : les garde-fous de sécurité tiennent (interrupteur, preuve, « la preuve l'emporte », ordre des contrôles, plafond lu sans être consommé, adresse de retour), C6 et C7 ne régressent pas ; trois remarques mineures, sans correction exigée avant la PR.

Passe faite dans le worktree `qa/040-a` (040-a avec le 027-d corrigé fusionné, commit `fca8b0d`). La PR #101 (027-d) doit être fusionnée avant celle-ci.

### Suite complète
- `pnpm check` : vert. Racine 94, i18n 215, domain 565, integrations 166, db 312, web 1047 (+3 de la QA = 1050), jobs 48 ; 0 échec.
- e2e ciblés (`E2E_PORT=3891`, `preuve-du-numero votre-profil pro-connexion compte-client`, 4 serveurs) : 369 réussis, 15 sautés (sauts existants : clavier et aperçu sur téléphone, 320 px sur ordinateur, BUG-003 sous WebKit, C6 arabe étranger), 0 échec. Tests QA ajoutés : 16 réussis (4 tests × 4 projets `-pro-whatsapp`).
- e2e complets (`E2E_PORT=3891 pnpm test:e2e`) : 2747 réussis, 1557 sautés, **156 échecs** (25,4 min), tous hors du périmètre : 155 sur le deuxième serveur (`-views-off` : agenda Jour, visio, « Rejoindre la visio », essai de la visio, état des rappels, C6 et C7) et 1 axe de l'agenda Mois sous WebKit (délai de 5 min dépassé), avec des centaines de « Connection terminated due to connection timeout » de la base partagée (plusieurs agents en parallèle). Rejoués seuls (4 workers) : 69 passent, 87 échouent encore (agenda Jour, visio, agenda Mois). Les **mêmes specs rejouées sur `develop`** (`fe78c8f`, worktree jetable, port 3895, mêmes projets) : 71 échecs, mêmes erreurs de connexion. Instabilité de l'environnement local, pas du ticket ; **la CI doit le confirmer** (aucune des specs en échec n'est touchée par le 040-a ; le deuxième serveur n'a pas changé).

### Critères d'acceptation
- CA1 (interrupteur) : ✅ éteint, même code qu'au 009 (`runProfileStep`, `NO_PHONE_PROOF`, plafond jamais lu) ; `votre-profil` vert sur le premier serveur ; test unitaire ajouté par la QA (`pro-phone-proof.test.ts`). Allumé : `getProOnboardingStep` reçoit `isPhoneProofRequired` et `isPhoneProofPaused` (unitaires du domaine).
- CA2 : ✅ nom, métier et lien enregistrés avant le code, aucun numéro écrit ; numéro prouvé par un autre → `phoneTaken`, aucun code (unitaire, intégration, e2e) ; second temps : un champ, collage accepté, « Recevoir un nouveau code », « Changer de numéro » (numéro gardé et sélectionné).
- CA3 : ✅ `User.phoneNumber` vérifié puis `declaredPhoneE164` effacé dans la même action serveur (intégration ; contre-épreuve ci-dessous) ; `PHONE_NUMBER_EXIST` → `phoneTaken`, rien modifié ; P3 ensuite.
- CA4 : ✅ intégration avec deux professionnels : le numéro seulement déclaré par l'autre ne bloque pas, sa déclaration est effacée par le crochet de 027-a, il revient sur P2 ; un code reçu sur ce numéro n'ouvre pas son compte.
- CA5 : ✅ `/pro/clients` → `/pro/profil?retour=%2Fpro%2Fclients`, encadré `proveOnce`, pas d'« Étape 1 sur 2 », numéro prérempli, puis retour sur `/pro/clients` (e2e, thème Encre). Relais : voir « Revue de code ».
- CA6 : ✅ lecture seule (texte, « Vérifié », `phoneProven`), `<bdi dir="ltr">` ; aucun code depuis P2, même avec `intent=verify` ou `resend` forgé (unitaire).
- CA7 : ✅ ordre dans `attachProvenPhone` : IP et numéro (`checkRequestLimits`), puis « déjà pris », puis `consumeDailyCaps`, puis envoi ; un numéro pris ne consomme pas le plafond (unitaire ; contre-épreuve).
- CA7 bis : ✅ `consumeDailyCaps` refusé → `CAP_REACHED` (et lui seul ; `CODES_PAUSED` de Meta garde l'encadré) → règle du 009 (prouvé **ou** déclaré par un autre → `phoneTaken`), numéro déclaré, aucun code ni `UsageEvent`, encadré `role="status"` focalisé, lien « Continuer » ; la garde lit le plafond par `readRateLimitCount` (lecture seule, et seulement pour un compte à numéro déclaré) ; limites par IP et par numéro → `tooManyRequests` (intégration, e2e fr/ar sur le 4ᵉ serveur).
- CA8 : ✅ `WA_AUTH` avec le `professionalId` du demandeur (`requesterUserId`, identifiant vérifié par `UUID_PATTERN`) (intégration).
- CA9 : ✅ aucun SMS ; refus de Meta → encadré `noWhatsAppNoAlt` / `sendFailed` (e2e « numéro sans WhatsApp »).
- CA10 : ✅ textes fr et ar identiques à la fiche (relus dans `proProfile.json`) ; erreurs du jeu commun `authCode.*`.
- CA11 : ✅ les deux nouvelles lignes de journal passent par `maskPhoneNumber` ; l'alerte du plafond est celle de 027-a.
- CA12 : ✅ unitaires, intégration, Playwright Chromium et WebKit, fr et ar, téléphone et ordinateur, axe. Captures : 36 fichiers dans le worktree du développeur, **à valider par le porteur** ; Nuit et safran non capturé (matrice réduite).

### Conditions de vérification
- Trois thèmes : Argile et Encre en e2e et en captures ; Nuit et safran non vu (même composant, mêmes jetons).
- Police agrandie et petit écran : captures 320 px à 200 % relues (fr, ar, 5 états) ; aucun débordement (`horizontalOverflow` = 0 au second temps). Voir la remarque mineure sur le numéro en arabe.
- Réseau lent : « Continuer » appuyé deux fois → un seul code (e2e QA, envoi retardé de 1,5 s).
- Sans JavaScript : premier temps, code, puis P3 (e2e QA, 4 projets) : l'état du second temps passe bien par le formulaire.
- États : erreur (pris, sans WhatsApp, trop de demandes), chargement, codes suspendus : ✅.
- Valeurs extrêmes : numéro collé avec `+212 0`, espaces et tirets (e2e).
- Clavier et lecteur d'écran : focus du titre au second temps, du numéro après « Changer de numéro », de l'encadré « codes suspendus » (e2e) ; lecteur d'écran réel non essayé.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `apps/web/src/proxy.ts` (fonction `next`) : l'en-tête interne `x-rdv-pro-request-path` n'est écrasé que sur `/pro…`. Une action serveur de l'espace peut être appelée en POST sur une autre adresse du relais (`/connexion`), avec un en-tête forgé : `requireReadyPro` le lirait. Sans effet réel (filtré par `safeProReturnPath` : seulement une page `/pro/…` du même site, dans la requête de la personne elle-même), mais pour la défense en profondeur, le relais pourrait **supprimer** cet en-tête sur toutes ses autres adresses. À faire au passage, pas avant la PR.
- `apps/web/src/pro-profile/phone-proof-services.ts` : la pose du numéro (Better Auth) et l'effacement du numéro déclaré sont deux écritures, sans transaction commune. Si la seconde échoue, le compte garde un numéro prouvé et un numéro déclaré : sans conséquence (le prouvé l'emporte partout ; la mise en route est « prête »), l'écran montre « erreur générale » alors que la preuve est faite. Acceptable.
- Lecture seule du numéro à 320 px et 200 %, en arabe (point signalé par le développeur) : le numéro passe à la ligne entre deux groupes de chiffres (« +212 6 16 13 42 / 98 »), aligné à gauche, dans le bon ordre. Ce n'est pas le défaut de BUG-021 (mots coupés au milieu dans un encadré trop étroit) mais le cas que BUG-021 décrit déjà comme **acceptable** : le numéro entier est plus large que la colonne, `whitespace-nowrap` ferait déborder. Pas de bug ouvert. En revanche, l'encadré « codes suspendus » à 320 px et 200 % (capture `apres-ar-320px-200pc-05`) a la colonne étroite de BUG-021 (un ou deux mots par ligne, sans coupure de mot) : il sera corrigé avec BUG-021, qui vise le composant commun `Message`.
- Interrupteur éteint, `/pro/profil?retour=/pro/…` ajoute un champ caché `retour` que l'action ignore : HTML légèrement différent du 009, comportement identique.

e2e et CI : `playwright.config.ts` lance 4 serveurs (ports `E2E_PORT` à `E2E_PORT+3`) ; le 4ᵉ a sa propre clé d'empreinte, donc le plafond rempli par `fillCodesCap` ne touche aucun autre serveur (vérifié : les 369 tests ciblés passent ensemble, et dans la suite complète aucun échec ne touche les 3ᵉ et 4ᵉ serveurs). Deux `next start` de plus par partie de la CI : coût de démarrage en parallèle, quelques secondes ; plus de mémoire, sans risque sur un exécuteur de 16 Go. Un worktree qui lance ses e2e doit laisser libres 4 ports consécutifs.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `apps/web/src/server/pro-phone-proof.test.ts` (3 tests) : interrupteur éteint, absent ou illisible → règles du 009 sans lecture du plafond ; allumé → plafond lu seulement pour un numéro seulement déclaré, « atteint » dès que le total égale le plafond.
- `e2e/tests/preuve-du-numero.spec.ts`, « garde-fous (revue + QA) » : en-tête interne forgé (y compris `x-middleware-request-…` et `x-middleware-override-headers`) remplacé par le relais ; `retour` hors de `/pro/` ignoré dans la requête et dans le champ caché modifié avant le bon code (arrivée sur `/pro`) ; second temps sans JavaScript ; double appui sur réseau lent → un seul code.
- `docs/tests.md` : section « P2 : preuve du numéro par un code WhatsApp (ticket 040-a) », T040a-01 à 12.

### Contre-épreuves
Chaque mutation annulée ensuite, `git diff` vide sur le code.
- `server/pro-request-path.ts` : en-tête écrit seulement s'il est absent → `proxy.test.ts` « une valeur forgée par le navigateur est remplacée » échoue (1).
- `pro-profile/profile-next-path.ts` : filtre `safeProReturnPath` retiré → 1 échec.
- `auth-code/attach-proven-phone.ts` : `consumeDailyCaps` placé avant « déjà pris » → 2 échecs (ordre ; numéro pris sans consommer le plafond).
- `auth-code/attach-proven-phone.ts` : `CAP_REACHED` remplacé par `CODES_PAUSED` → 4 échecs (`phone-proof`).
- `server/pro-phone-proof.ts` : interrupteur ignoré → 1 échec du nouveau test (aucun avant lui : le cas n'était couvert qu'en e2e).
- `pro-profile/phone-proof-services.ts` : effacement du numéro déclaré retiré → 1 échec (`phone-proof.int.test.ts`).
- Non contre-éprouvé : le double appui (il faudrait reconstruire le site sans la garde).

### Non vérifié
- **Non vérifié sur appareil** (ordinateur + téléphone du porteur, appli Android qui passe à WhatsApp et revient) ; TalkBack et VoiceOver.
- Thème Nuit et safran (ni capture ni e2e propre à 040-a).
- Arabe des nouvelles clés : relecture par une personne de langue maternelle (décision 55).
- Captures à valider par le porteur.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette faite **sur dossier** (fiche, parties Réalisation et Revue + QA ; fichiers `proProfile.json` et `authCode.json` fr et ar ; captures de `docs/captures/040-a/`, validées par le porteur le 19/12). **Non vérifié sur l'appareil de test.**

1. **Textes** : conformes.
   - Les 5 clés `proProfile.*` (`phoneHintCode`, `phoneVerified`, `phoneProven`, `proveOnce`, `codesPausedContinue`) sont identiques en fr et en ar au tableau « Textes exacts » (espaces insécables du français en plus, attendus). À l'écran : `phoneHintCode` (fr et ar, premier temps), `phoneVerified` et `phoneProven` (numéro vérifié), `proveOnce` (ar, compte à numéro déclaré), `codesPausedContinue` (fr et ar) correspondent.
   - Jeu commun `authCode.*` à l'écran du code : `confirmPhoneTitle`, `sentToPhone`, `label`, `hintWhatsApp`, `submit` (« Continuer »), `resend`, `changePhone` : textes de la fiche 027-a, sans copie. Le CA2 dit « Modifier le numéro », mais la partie « Textes exacts » renvoie à `authCode.changePhone` (« Changer de numéro ») : c'est ce texte commun qui fait foi, le libellé du CA2 n'était qu'indicatif.
   - Bouton de l'état « codes suspendus » : **« Continuer »** (même libellé que le bouton de P2), comme proposé par l'architecte. Libellé fixé par le PO.
   - Numéro toujours de gauche à droite en arabe, `+212` à gauche : correct.
2. **« La preuve l'emporte » (R14)** : conforme. Le CA4 est couvert par un test d'intégration à deux professionnels (le numéro seulement déclaré par l'autre ne bloque pas ; sa déclaration est effacée ; il revient sur P2 ; un code reçu sur ce numéro n'ouvre pas son compte), avec contre-épreuve (effacement retiré → échec). Un numéro **prouvé** par un autre bloque toujours, avant et après le code, avec le message neutre `phoneTaken` qui ne dit pas à qui est le numéro : c'est la règle voulue.
3. **CA7 bis, texte `codesPausedContinue`** : juste. Il dit ce qui se passe (envoi suspendu), ce que fait le professionnel (continuer) et ce qui l'attend (le code demandé plus tard, par `proveOnce`), sans délai promis ni cause technique, au vouvoiement. Il ne laisse pas croire que la connexion par WhatsApp marche déjà ; c'est exact puisque le professionnel s'est inscrit par e-mail ou Google. « ce code » se comprend (le code WhatsApp de la phrase d'avant). Aucune modification.
4. **Encadré « codes suspendus » à 320 px et 200 % en arabe** (colonne étroite, un ou deux mots par ligne, aucun mot coupé) : **acceptable** pour cette PR. Le texte reste lisible et complet, le bouton « متابعة » est visible ; c'est un état rare (plafond général atteint) ; la correction vient du composant commun `Message` dans BUG-021. Réserve : ne pas fermer BUG-021 sans vérifier aussi cet encadré (capture `apres-ar-320px-200pc-05`).

**Réserves** (aucune ne bloque la PR) :
- BUG-021 : ajouter l'encadré « codes suspendus » de P2 à ses cas à vérifier (point 4).
- Arabe des 5 nouvelles clés : relecture par une personne de langue maternelle (décision 55), déjà suivie.
- Thème « Nuit et safran » non vu, et essai sur l'appareil (ordinateur + téléphone, appli Android qui passe à WhatsApp et revient) : à faire au 040-z.

## PR
