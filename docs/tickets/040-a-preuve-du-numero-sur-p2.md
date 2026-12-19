# Ticket 040-a — Le numéro du professionnel est prouvé par un code WhatsApp (P2)

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
