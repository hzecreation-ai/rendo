# Ticket 008 — Connexion et inscription du professionnel par code e-mail (écran P1)

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #17)
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 002, 007, 039 (pages dans le groupe `(app)`, clés de traduction vérifiées par TypeScript) ; identité visuelle validée ; maquette de l'écran P1 validée
- **Besoins** : périmètre point 1 ; règle de conception 1 ; décision 19.2 (P1 porte l'identité du produit) ; architecture parties 7.0, 7.2 (P1), 9.3, 10 ; ADR 005, 007
- **Recette PO** : requise (textes visibles, e-mail du code)
- **Branche** : `feature/008-connexion-pro-email`

## Besoin (porteur)
« Le professionnel crée son compte et indique ses créneaux en deux minutes » (décision 16.1) ; « Google ou code par e-mail pour le professionnel ; […] Ni mot de passe ni SMS » (décision 17.7).

## Objectif
Un professionnel saisit son adresse e-mail, reçoit un code à 6 chiffres, le saisit, et entre dans l'appli ; à la première connexion, son compte est créé et il arrive sur « Votre profil » (P2). L'envoi de l'e-mail passe par une interface de `packages/integrations` avec un **faux** (en local et en test, le code est écrit dans le journal du serveur) ; l'envoi réel vient au ticket 012.

## Critères d'acceptation
- [x] CA0 (premier commit, à part) : retirer `use-intl` des dépendances directes de `apps/web` (`package.json` et `pnpm-lock.yaml` par `pnpm install`) ; `pnpm typecheck` reste vert et le garde-fou `apps/web/src/i18n/translation-keys.type-test.ts` reste actif (contre-épreuve : `app-config.ts` retiré → rouge) ; une seule copie de `use-intl` (décision de l'architecte du 2026-12-15, ticket 039).
- [x] CA1 : Better Auth installé dans `apps/web` (adaptateur Prisma, plugin code par e-mail) ; code à 6 chiffres valable 5 minutes, 3 essais ; session par cookie `httpOnly`, `Secure`, `SameSite=Lax`, durée 60 jours glissants.
- [x] CA2 : écran P1 conforme à la maquette : une action principale (recevoir le code), puis saisie du code (une action : valider) ; le bouton Google n'apparaît pas encore (ticket 013).
- [x] CA3 : interface `EmailSender` dans `packages/integrations` avec son faux ; aucun appel réseau en test.
- [x] CA4 : première connexion → compte créé → redirection vers P2 (écran provisoire si 009 n'est pas fusionné) ; connexion suivante → agenda (écran provisoire si 016 n'est pas fusionné) ; P1 ouvert par un professionnel **déjà connecté** → directement son espace, sans rien redemander (maquette P1 ; nécessaire à la page de présentation, identique pour tous, ticket 033).
- [x] CA5 : erreurs claires au vouvoiement : adresse invalide, code faux, code expiré, trop d'essais ; jamais de code technique affiché.
- [x] CA6 : limitation de débit sur l'envoi de codes, par adresse e-mail et par adresse IP (valeurs notées dans « Décisions ») ; outil de limitation réutilisable par les tickets suivants.
- [x] CA7 : déconnexion possible (lien provisoire, déplacé dans les Réglages au ticket 020) ; pages du professionnel inaccessibles sans session (redirection vers P1), test pour chaque page.
- [x] CA8 : P1 est à `/pro/connexion` ; les pages du professionnel sont sous `/pro/…`, dans le groupe de pages `(app)` (ticket 039) ; tant que la page de présentation (ticket 033) n'existe pas, `/` redirige vers P1 (remplace la page provisoire du ticket 001, `app/(app)/page.tsx`, que 033 supprimera).
- [x] CA8 bis : chaque appel `t("…")` / `getTranslations("…")` de ce ticket est vérifié par TypeScript (ticket 039) : `pnpm typecheck` vert, sans contournement (`as any`, clé construite par concaténation de texte libre).
- [x] CA9 : tests automatiques (unitaires, intégration, Playwright du parcours en `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur. *(Tests et suite verts le 15/12/2026 ; captures prises, en attente de validation par le porteur.)*

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée) : sans objet (pas de thème sombre en V1, `color-scheme: light`)
- [x] Identité du produit (P1 ne prend jamais un thème de professionnel) : vérifiée une fois, dès que le ticket 032-b l'applique ; avant, P1 s'affiche dans le thème A
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : adresse e-mail très longue
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : surtout sur ordinateur, aussi sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Table fixée par le PO le 15/12/2026 (recette ci-dessous). Les clés marquées « nouvelles » dans la maquette P1 y sont ajoutées. ☑ = texte validé tel quel ; ✎ = texte à corriger comme indiqué (le texte de la colonne est le texte **attendu**).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proLogin.sideTitle` | Tous vos rendez-vous clients, en un seul endroit. | جميع مواعيد زبائنكم في مكان واحد. | ☑ |
| `proLogin.sideText` | Créez votre lien, partagez-le, et vos clients réservent. | أنشئوا رابطكم وشاركوه، ويحجز زبائنكم. | ☑ |
| `proLogin.title` | Votre espace professionnel | فضاؤكم المهني | ☑ |
| `proLogin.intro` | Première visite ou retour : le chemin est le même. | زيارة أولى أو عودة: الطريق نفسه. | ☑ |
| `proLogin.emailLabel` | Votre adresse e-mail | بريدكم الإلكتروني | ☑ |
| `proLogin.sendCode` | Recevoir un code par e-mail | تلقي رمز عبر البريد الإلكتروني | ☑ |
| `proLogin.sending` | Envoi du code… | جارٍ إرسال الرمز… | ☑ |
| `proLogin.code.title` | Saisissez votre code | أدخلوا الرمز | ☑ |
| `proLogin.code.sentTo` | Nous avons envoyé un code à 6 chiffres à {email}. | أرسلنا رمزًا من 6 أرقام إلى {email}. | ☑ |
| `proLogin.code.hint` | Il est valable 5 minutes. Pensez à regarder dans vos courriers indésirables. | الرمز صالح لمدة 5 دقائق. تحققوا أيضًا من الرسائل غير المرغوب فيها. | ☑ |
| `proLogin.codeLabel` | Code à 6 chiffres | الرمز المكوّن من 6 أرقام | ☑ |
| `proLogin.validate` | Continuer | متابعة | ☑ |
| `proLogin.signingIn` | Connexion… | جارٍ تسجيل الدخول… | ☑ |
| `proLogin.resend` | Recevoir un nouveau code | تلقي رمز جديد | ☑ |
| `proLogin.resent` | Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu. | أرسلنا إليكم رمزًا جديدًا. استعملوا آخر رمز وصلكم. | ✎ (C1) |
| `proLogin.changeEmail` | Changer d'adresse e-mail | تغيير البريد الإلكتروني | ☑ |
| `proLogin.error.emptyEmail` | Saisissez votre adresse e-mail. | أدخلوا بريدكم الإلكتروني. | ☑ |
| `proLogin.error.invalidEmail` | Cette adresse e-mail semble incomplète. Vérifiez-la. | يبدو أن هذا البريد الإلكتروني غير مكتمل. تحققوا منه. | ☑ |
| `proLogin.error.emptyCode` | Saisissez les 6 chiffres reçus par e-mail. | أدخلوا الأرقام الستة التي وصلتكم عبر البريد الإلكتروني. | ☑ |
| `proLogin.error.wrongCode` | Ce code ne correspond pas. Vérifiez-le, puis réessayez. | هذا الرمز غير صحيح. تحققوا منه ثم أعيدوا المحاولة. | ☑ |
| `proLogin.error.expiredCode` | Ce code a expiré. Demandez-en un nouveau. | انتهت صلاحية هذا الرمز. اطلبوا رمزًا جديدًا. | ☑ |
| `proLogin.error.tooManyAttempts` | Trop d'essais avec ce code. Demandez-en un nouveau. | محاولات كثيرة جدًا بهذا الرمز. اطلبوا رمزًا جديدًا. | fr ☑ / ar ✎ (C3) |
| `proLogin.error.tooManyRequests` | Trop de codes demandés. Réessayez dans un quart d'heure. | طلبتم رموزًا كثيرة. أعيدوا المحاولة بعد ربع ساعة. | ✎ (C2) |
| `proLogin.error.sendFailed` | Le code n'a pas pu être envoyé. Réessayez dans un instant. | تعذّر إرسال الرمز. أعيدوا المحاولة بعد قليل. | ☑ |
| `common.offline` | Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. | يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. | ☑ |
| `email.loginCode.subject` | Votre code de connexion : {code} | رمز الدخول الخاص بكم: {code} | ☑ |
| `email.loginCode.body` | Bonjour,⏎Voici votre code pour entrer dans votre espace {product} : {code}⏎Il est valable 5 minutes.⏎Ne communiquez ce code à personne.⏎Si vous n'avez rien demandé, ignorez ce message. | مرحبًا،⏎هذا هو رمز الدخول إلى فضائكم في {product}: {code}⏎الرمز صالح لمدة 5 دقائق.⏎لا تشاركوا هذا الرمز مع أي شخص.⏎إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة. | ✎ (C4) |
| `proSpace.agenda.title` *(provisoire, jusqu'au 016)* | Votre agenda | جدول مواعيدكم | fr ☑ / ar ✎ (C5) |
| `proSpace.agenda.placeholder` *(provisoire)* | Votre agenda arrive bientôt sur cet écran. | سيظهر جدول مواعيدكم قريبًا في هذه الشاشة. | fr ☑ / ar ✎ (C5) |
| `proSpace.profile.title` *(provisoire, jusqu'au 009)* | Votre profil | ملفكم الشخصي | ☑ |
| `proSpace.profile.placeholder` *(provisoire)* | Votre compte est créé. La suite arrive bientôt sur cet écran. | تم إنشاء حسابكم. ستظهر الخطوة التالية قريبًا في هذه الشاشة. | ☑ |
| `proSpace.signOut` *(provisoire, déplacé au 020)* | Se déconnecter | تسجيل الخروج | ☑ |

⏎ = retour à la ligne (`\n`) dans le texte simple de l'e-mail. Clés de Google (`continueWithGoogle`, `orEmail`, `googleCancelled`), `proLogin.backHome` et `common.privacy` : relues avec les tickets 013, 033 et 037.

## Hors périmètre
- « Continuer avec Google » (ticket 013) ; envoi réel des e-mails (ticket 012).
- Mot de passe, SMS (décision 17.7).
- Page de présentation du produit : ticket 033 (décision 19.2).
- Lien vers la page de confidentialité : ajouté par le ticket 037.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : P1 porte l'identité du produit, comme la page de présentation dont il est la suite ; dès P2, le professionnel est dans son thème (A pour un nouveau compte). Adresse `/pro/connexion` (ADR 007, architecture partie 7.0).
- 2026-12-14, porteur (rapporté par le chef de projet) : « faut pas parler de theme sur la page ! » — P1 ne mentionne pas les thèmes ; le thème A est attribué d'office à la création du compte, sans écran ni texte qui l'annonce.
- 2026-12-14, architecte (après la revue + QA du ticket 007 ; ADR 007, « Complément du 2026-12-14 ») : ce ticket part de la base du ticket 039 (mise en page de l'application dans `app/(app)/`, clés de traduction vérifiées par TypeScript), d'où CA8 et CA8 bis. La page de présentation sera rendue à l'avance et identique pour tous : c'est P1 qui envoie un professionnel déjà connecté dans son espace (CA4). P1 garde la langue par cookie ; la page de présentation y mène par `/langue` pour que la langue suive.
- 2026-12-15, PO (décision 34 du porteur : e-mail et téléphone obligatoires pour le professionnel) : **ce ticket ne change pas**. L'e-mail reste demandé et prouvé ici (code ou Google) ; le numéro WhatsApp est demandé sur P2 (ticket 009). Un compte créé ici sans numéro est renvoyé sur P2 tant qu'il n'en a pas (009, CA6). Avis : `docs/revues/2026-12-15-decision-34-identifiants-po.md`.
- 2026-12-15, architecte : CA0 ajouté. La dépendance directe à `use-intl` posée par le ticket 039 ne sert à rien (prouvé par contre-épreuve au 039) et obligerait à suivre la version de next-intl à la main : elle est retirée ici, en une ligne, plutôt que de retoucher la PR du 039 déjà verte.
- 2026-12-15, développeur : **valeurs de la limitation de débit** (CA6), dans `PRO_LOGIN_RATE_LIMITS` de `@rdv/domain` : envoi d'un code, **3 par adresse e-mail** et **20 par adresse IP** par quart d'heure (fenêtres fixes) ; saisie d'un code, **60 essais par adresse IP** par quart d'heure (chaque code n'en permet que 3). Adresse IP large parce qu'au Maroc beaucoup de téléphones partagent l'adresse de leur opérateur. À confirmer par l'architecte et le PO (revue).
- 2026-12-15, PO (recette) puis développeur : limite d'envoi de codes **par adresse e-mail portée de 3 à 5** par quart d'heure (L1) ; les deux autres valeurs sont gardées (20 envois par adresse IP, 60 saisies par adresse IP, par quart d'heure). Valeur en vigueur dans `PRO_LOGIN_RATE_LIMITS` ; remplace la proposition ci-dessus.
- 2026-12-15, développeur : adresses provisoires de l'espace, d'après les maquettes : P2 « Votre profil » à `/pro/profil`, agenda (accueil de l'espace) à `/pro`. Sans profil de professionnel, `/pro` renvoie vers `/pro/profil`.

## Réalisation (développeur, 15/12/2026)

Ce qui est fait :
- **CA0** (commit à part `build(008)`) : `use-intl` retiré de `apps/web/package.json` et du fichier de verrouillage ; une seule copie (4.16.2, celle de next-intl). `pnpm typecheck` vert ; contre-épreuve faite : sans `app-config.ts`, les 5 `@ts-expect-error` du garde-fou deviennent « inutilisés » et `tsc` échoue. Commentaire d'`app-config.ts` mis à jour.
- **Connexion (CA1)** : Better Auth 1.7.30 (déjà dans le fichier de verrouillage), adaptateur Prisma, plugin code par e-mail : 6 chiffres, 300 s, 3 essais, **seule une empreinte du code en base** (`storeOTP: "hashed"`), identifiants UUID créés par la base (`generateId: false`). Cookie `rendo.session_token` (`__Secure-` en HTTPS), `HttpOnly`, `SameSite=Lax`, `Secure` partout sauf `http://localhost` (tests), `Max-Age` 60 jours. **Glissement** : une page ne peut pas écrire de cookie ; le relais `src/proxy.ts` (le « middleware » de Next 16) passe avant les pages `/pro…` et recopie le cookie renouvelé par Better Auth quand la session a plus d'un jour (test e2e `session-glissante.spec.ts`).
- **Aucune route `/api/auth/…` ouverte** : P1 appelle Better Auth depuis son action serveur (`auth.api.createVerificationOTP` puis envoi par notre `EmailSender`, `auth.api.signInEmailOTP`), derrière notre limitation de débit. La limitation propre à Better Auth est coupée. Le ticket 013 (Google) devra ouvrir la seule route du retour de Google.
- **Écran P1 (CA2, CA5)** : `/pro/connexion`, deux étapes sur la même adresse, une action principale par étape ; maquette 2d (sans Google) ; erreurs sous le champ (`aria-invalid`) ou en encadré (`role="alert"`) ; « nouveau code envoyé » en `role="status"` ; au 3ᵉ code faux, le champ est remplacé par « Trop d'essais… » et l'action principale devient « Recevoir un nouveau code » ; code expiré idem. Focus dans le champ du code au passage à l'étape 2 ; dans le champ de l'adresse après une erreur. Code collé « 482 915 », « 482-915 » ou en chiffres arabes orientaux → 482915. Envoi en cours : « Envoi du code… » / « Connexion… », `aria-busy`, second appui sans effet. Hors ligne : encadré gris `common.offline`, qui disparaît au retour du réseau ; rien n'est envoyé hors ligne. Le formulaire marche aussi sans JavaScript (action serveur).
- **E-mail (CA3)** : `EmailSender`, `EmailSendError` et `FakeEmailSender` dans `@rdv/integrations` ; le faux écrit « [e-mail factice] à n••••@example.com : Votre code de connexion : 482915 » dans le journal du serveur (adresse masquée) et, seulement si `FAKE_EMAIL_OUTBOX_DIR` est posée (tests e2e), dépose le dernier e-mail de chaque adresse dans ce dossier. E-mail dans la langue de l'écran, code dans l'objet (proposition de la maquette).
- **Parcours (CA4)** : première connexion → compte `User` créé (adresse vérifiée, nom vide) → `/pro/profil` (P2 provisoire) ; tant qu'aucun `Professional` n'existe, retour à P2 ; ensuite `/pro` (agenda provisoire). P1 ouvert par une personne connectée → son espace. Le `Professional` (et donc le thème `CLAY`) sera créé par P2 au ticket 009.
- **Limitation de débit (CA6)** : règles pures dans `@rdv/domain` (`rate-limit.ts`, `PRO_LOGIN_RATE_LIMITS`), compteur atomique en base (`RateLimitCounter`, migration `20261215090000_rate_limit_counter`, `incrementRateLimitCounter`), outil réutilisable `consumeRateLimit(db, hashKey, règle, sujet)` dans `apps/web/src/server/rate-limit.ts`. Le sujet n'est jamais gardé en clair (HMAC-SHA-256 avec `BETTER_AUTH_SECRET`). Adresse IP : dernière valeur de `X-Forwarded-For`. Valeurs dans « Décisions ».
- **CA7, CA8** : bouton provisoire « Se déconnecter » dans l'en-tête de l'espace (session supprimée en base, cookie effacé, retour à P1) ; `/pro` et `/pro/profil` renvoient vers P1 sans session (mise en page `(espace)` et chaque page vérifient) ; `/` redirige vers P1 (`app/(app)/page.tsx`).
- **CA8 bis** : toutes les clés passent par `getTranslations` typé ; l'e-mail par `createTranslator` typé ; aucune clé construite.

### Fichiers modifiés
- Dépendances (CA0) : `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/i18n/app-config.ts` (commentaire).
- `packages/domain/src/auth/login-code.ts` (+ test), `packages/domain/src/rate-limit/rate-limit.ts` (+ test), `packages/domain/src/index.ts`.
- `packages/db/prisma/schema.prisma`, `packages/db/prisma/migrations/20261215090000_rate_limit_counter/migration.sql`, `packages/db/src/rate-limit-counter.ts` (+ `.int.test.ts`), `packages/db/src/index.ts`, `packages/db/src/index.test.ts` (liste des exports).
- `packages/integrations/src/email/email-sender.ts`, `fake-email-sender.ts` (+ test), `packages/integrations/src/index.ts`.
- `packages/i18n/src/messages/{fr,ar}/proLogin.json`, `proSpace.json`, `email.json` (nouveaux espaces de noms), `common.json` (clé `offline`), `messages/index.ts`.
- `apps/web/src/auth/` : `auth.ts`, `server.ts`, `paths.ts`, `login-flow.ts`, `login-services.ts`, `login-code-email.ts` (+ `auth.test.ts`, `auth.int.test.ts`, `login-flow.test.ts`, `login-code-email.test.ts`).
- `apps/web/src/server/rate-limit.ts`, `client-ip.ts` (+ tests) ; `apps/web/src/proxy.ts`.
- `apps/web/src/app/(app)/page.tsx` (redirection), `app/(app)/pro/connexion/{page.tsx,login-form.tsx,actions.ts}`, `app/(app)/pro/(espace)/{layout.tsx,page.tsx,actions.ts,profil/page.tsx}`.
- Raccord 032-a : `app/(app)/pro/connexion/page.tsx` et `login-form.tsx`, `app/(app)/pro/(espace)/layout.tsx` (ThemeScope).
- Éléments de base touchés (ajouts compatibles) : `components/ui/button.tsx` et `text-field.tsx` (prop `ref`, `inputClassName`), `message.tsx` (variante `offline`), `icons.tsx` (`OfflineIcon`, `MailIcon`).
- Tests de bout en bout : `e2e/playwright.config.ts` (base `rdv_e2e_<port>` migrée au lancement, variables de test, dossier de dépôt des e-mails hors du dépôt), `e2e/tests/pro-connexion.spec.ts`, `session-glissante.spec.ts`, `captures-p1.spec.ts`, `helpers/pro-login.ts`, `helpers/database.ts`, `home.spec.ts` (`/` mène désormais à P1).
- **Hors du périmètre strict, signalé** : `.github/workflows/ci.yml` (service PostgreSQL ajouté au job `e2e`, nécessaire puisque le site a besoin de sa base ; à relire par le devops).

### Comment tester
- Suite complète (15/12/2026, worktree seul) : `pnpm check` vert (tests : racine 55, i18n 28, domain 206 (couverture lignes 100 %), integrations 8, db 92, web 87) puis `E2E_PORT=3160 pnpm test:e2e` vert : **186 réussis, 10 sautés** (8 sautés = captures, lancées seulement avec `CAPTURES_DIR` ; 2 déjà sautés avant ce ticket), 4 formats (Chromium et WebKit, téléphone et ordinateur).
- À la main : `docker compose up -d db`, `pnpm db:migrate`, `pnpm dev`, ouvrir `http://localhost:3000/` → P1 ; saisir une adresse, lire le code dans le terminal du serveur (« [e-mail factice] … »), le saisir → « Votre profil ».
- Captures : `CAPTURES_DIR=<dossier> E2E_PORT=3160 pnpm --filter @rdv/e2e exec playwright test tests/captures-p1.spec.ts` (après `pnpm build`) ; 16 captures prises dans `docs/captures/008/` du dépôt principal (fr et ar, téléphone et ordinateur : adresse, adresse vide, code, code faux).

### Points d'attention pour la revue
- **Identité du produit** : raccord fait après la fusion du 032-a (voir « Raccord avec le 032-a » ci-dessous) : P1 en `brand`, espace en Argile. Pas de symbole de logo (en attente du logo).
- **Textes** : ceux de la maquette P1, partie 11 (fr et ar), y compris les clés notées « nouvelles » (`sideTitle`, `sideText`, `intro`, `sending`, `code.*`, `signingIn`, `resend`, `resent`, `changeEmail`, `error.emptyEmail`, `error.emptyCode`, `error.tooManyRequests`, `error.sendFailed`) et `common.offline` : **à relire par le PO** (arabe : locuteur natif). Textes des écrans provisoires inventés pour ce ticket, à relire : `proSpace.agenda.*`, `proSpace.profile.*`, `proSpace.signOut` (« Se déconnecter »). Clés de Google (`continueWithGoogle`, `orEmail`, `googleCancelled`) laissées au ticket 013.
- **Écarts à la maquette** : pas de lien « Retour à l'accueil » ni de nom du produit cliquable (l'accueil `/` mène à P1 jusqu'au ticket 033 : le lien tournerait en rond) ; « Confidentialité » au ticket 037. Le champ du code n'a pas `maxlength="6"` : avec, le collage de « 482 915 » (7 caractères) serait coupé par le navigateur ; la longueur est tenue par le script et par le serveur. Le compteur « 3ᵉ échec » de l'affichage vient de l'état de l'écran ; la vraie limite (3 essais) est tenue par Better Auth (un 4ᵉ essai, même juste, est refusé).
- **Journal en recette** : tant que le ticket 012 n'est pas fait, le faux service écrit les codes dans le journal de Render (adresse masquée). Acceptable pour la recette ; à retirer avec l'envoi réel.
- **Adresse IP** : prise en dernière position de `X-Forwarded-For` (celle ajoutée par le relais de Render) [NON VÉRIFIÉ chez Render : à confirmer en recette, ticket 028]. Les tests e2e posent leur propre `X-Forwarded-For` pour ne pas partager un compteur.
- **Purge des compteurs** : `deleteExpiredRateLimitCounters` existe mais n'est appelé par rien (à brancher dans la tâche planifiée, `apps/jobs`).
- **Base des tests e2e** : `playwright.config.ts` applique les migrations à `rdv_e2e_<port>` (créée par Prisma si besoin) avant de lancer le site ; une base par port, donc pas de conflit entre worktrees. `.env.example` non relu (lecture interdite par les réglages) : aucune variable obligatoire nouvelle ; `BETTER_AUTH_URL` est facultative (sinon `RENDER_EXTERNAL_URL`, sinon `http://localhost:3000`), `BETTER_AUTH_SECRET` était déjà prévue (et tirée par Render, `render.yaml`).
- **Hors ligne** : seul l'appui hors ligne connu du navigateur est bloqué ; une coupure pendant l'envoi lui-même n'est pas rattrapée par un message dédié (page d'erreur de Next.js).
- **Non vérifié** : sur l'appareil de test du porteur (téléphone Android et ordinateur) ; lecteur d'écran réel (TalkBack, VoiceOver) ; police système au maximum sur un vrai téléphone (simulée à 200 % dans les tests) ; arrivée d'un vrai e-mail (ticket 012).

### Raccord avec le 032-a et corrections de la recette PO (15/12/2026)
- `git merge develop` (032-a, e75f73b ; recette PO, 17d4725), sans conflit.
- **Identité du produit** : P1 passe par `ThemeScope theme="brand"` (`data-theme="brand"`, barre du navigateur #f6f1e9), titres en Fraunces (fr) / Noto Naskh Arabic (ar), boutons en pilule. Les pages provisoires de l'espace (`/pro`, `/pro/profil`) passent par `ThemeScope theme={DEFAULT_THEME_SET}` (Argile) en attendant le 032-b. Test anti-couleurs en dur vert. Nouveaux tests e2e : P1 en `brand` en fr et en ar, **une seule famille de police** téléchargée (Fraunces en fr, Noto Naskh Arabic en ar), servie par notre site, sous 100 Ko ; espace en `clay`.
- Fraunces étant plus large que Cairo, le mot « professionnel » du titre débordait à 320 px avec la police à 200 % (39 px, test rouge) : les titres de P1 peuvent maintenant se couper (`hyphens-auto`, `overflow-wrap:anywhere`).
- **C1** vérifié dans le code : un nouveau code **remplace** le précédent (Better Auth supprime l'ancien code avant d'en créer un, stratégie « rotate » par défaut ; test d'intégration « un nouveau code remplace l'ancien »). Texte corrigé : « … Utilisez le dernier reçu. ».
- **C2 à C5** appliquées (fr et ar) dans `proLogin.json`, `email.json`, `proSpace.json` ; tests mis à jour (`login-code-email.test.ts`, `pro-connexion.spec.ts`).
- **L1** : 5 envois par adresse e-mail (domain, test du domaine, test d'intégration au 6ᵉ envoi, e2e : 1 envoi + 4 nouveaux codes, le 6ᵉ refusé).
- Suite complète (worktree seul) : `pnpm check` vert (racine 55, i18n 28, domain 206, integrations 8, db 92, web 106) ; `E2E_PORT=3160 pnpm test:e2e` vert : **308 réussis, 68 sautés** (captures sur demande et cas sautés du 032-a / 039).
- 16 captures refaites dans `docs/captures/008/` du dépôt principal (anciennes remplacées).
- Reste à faire relire l'arabe par un locuteur natif avant le pilote (recette PO) ; non vérifié sur appareil.

## Revue + QA (15/12/2026)

**Verdict : vert.** Parcours de connexion conforme et sûr ; aucun bloquant, aucun important à corriger avant la PR ; quelques remarques mineures et deux points à vérifier en recette (adresse IP derrière Render, adresse du site avec le nom de domaine). Passe faite dans le worktree `qa/008` (base 8ce1078, `develop` déjà fusionné).

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3190 pnpm test:e2e` (worktree seul sur ce port ; Docker et la base locale démarrés).
- Avant les ajouts de la QA : `pnpm check` vert (racine 55, i18n 28, domain 206, integrations 8, db 92, web 106 ; 0 échec) ; e2e **308 réussis, 68 sautés**, 0 échec.
- Après les ajouts de la QA (commits 1a3affc, 58e897d) : `pnpm check` vert (mêmes chiffres) ; e2e **328 réussis, 68 sautés**, 0 échec, aucun test instable.

### Critères d'acceptation
- CA0 : ✅ `use-intl` absent de `apps/web/package.json` et du fichier de verrouillage (une seule copie, celle de next-intl) ; `pnpm typecheck` vert. Contre-épreuve du garde-fou faite par le développeur, non refaite.
- CA1 : ✅ Better Auth 1.7.30, adaptateur Prisma, plugin code par e-mail : 6 chiffres, 300 s, 3 essais, `storeOTP: "hashed"` (tests d'intégration C-01, C-06, C-07) ; cookie `HttpOnly`, `Secure` (`__Secure-` en HTTPS), `SameSite=Lax`, 60 jours (intégration + e2e) ; glissement vérifié par `session-glissante.spec.ts` (C-05).
- CA2 : ✅ une action principale par étape, pas de bouton Google (e2e, captures).
- CA3 : ✅ `EmailSender` et `FakeEmailSender` dans `@rdv/integrations` ; aucun appel réseau (test unitaire avec `fetch` espionné).
- CA4 : ✅ première connexion → `/pro/profil` ; avec profil → `/pro` ; P1 ouvert connecté → l'espace (e2e fr et ar).
- CA5 : ✅ messages au vouvoiement pour chaque erreur ; erreur inattendue → `common.error.generic`, jamais de code technique (unitaire + e2e).
- CA6 : ✅ 5 envois par adresse e-mail, 20 par IP, 60 saisies par IP, par quart d'heure ; sujets hachés (HMAC-SHA-256) ; compteur atomique ; outil réutilisable `consumeRateLimit`. Valeur L1 (5) appliquée et testée (domaine, intégration au 6ᵉ envoi, e2e).
- CA7 : ✅ « Se déconnecter » supprime la session et renvoie à P1 ; `/pro` et `/pro/profil` sans session → P1 (un test par page).
- CA8 : ✅ P1 à `/pro/connexion`, espace sous `/pro/…` dans `(app)` ; `/` → P1.
- CA8 bis : ✅ `pnpm typecheck` vert ; aucune clé construite ni `as any` (relu dans le diff).
- CA9 : ✅ pour les tests (suite complète verte, fr et ar, axe, quatre projets) ; ⚠️ captures en attente de validation par le porteur.
- Recette PO : ✅ C1 à C5 faites, fr et ar (fichiers et tests) ; les 32 clés de « Textes exacts » comparées une à une aux fichiers `fr` / `ar` : 64 textes, 0 écart. C1 confirmé dans le code : un nouveau code remplace l'ancien (test d'intégration « un nouveau code remplace l'ancien »), le texte « Utilisez le dernier reçu » est donc juste.

### Conditions de vérification
- Identité du produit : ✅ P1 en `brand` (fr / ar), espace en `clay` (e2e) ; aucune mention des thèmes.
- Police agrandie : ✅ 200 % à 320 px sans débordement (e2e) ; voir mineur 2.
- Petit écran / grand écran : ✅ quatre projets, captures relues (16).
- Hors ligne / réseau lent : ✅ encadré hors ligne, rien n'est envoyé ; envoi ralenti de 1,5 s : un seul POST (e2e).
- États vide, chargement, erreur : ✅ ; valeur extrême (adresse très longue) : ✅.
- Français et arabe : ✅ ; adresse et code de gauche à droite (`bdi`, `dir="ltr"`).
- Clavier : ✅ parcours complet au clavier (e2e) ; voir mineur 1.
- Sans JavaScript : ✅ parcours complet, code faux compris (test ajouté, quatre projets).
- Titres coupables (`hyphens-auto`, `overflow-wrap:anywhere`) : ✅ à 320 px, police normale, aucun mot coupé en fr ni en ar, étapes 1 et 2 (test ajouté) ; à 200 %, l'arabe reste sans coupure, le français coupe « es-pace » et « profes-sionnel » (acceptable, c'est le but).

### Revue de code
Sécurité et vie privée, relues avec soin : code haché en base ; expiration et 3 essais tenus par Better Auth (un 4ᵉ essai, même juste, est refusé) ; nouveau code = ancien supprimé ; limitation de débit avant l'appel à Better Auth, celle de Better Auth coupée ; **aucune route `/api/auth/…`** (test ajouté) ; actions serveur protégées par la vérification d'origine de Next.js ; aucune redirection vers une adresse venue du navigateur ; état renvoyé par le navigateur assaini (`sanitizeState`), champs bornés ; pages `/pro…` protégées par la mise en page **et** par chaque page ; journaux : adresse masquée, code seulement par le faux service (accepté jusqu'au 012) ; aucun secret dans le dépôt (valeurs de test explicites, mot de passe `rdv` du conteneur jetable). Pas d'énumération des comptes (même réponse pour une adresse connue ou nouvelle).

CI (`.github/workflows/ci.yml`, revue devops) : service `postgres:18.7` identique au job `integration` et à `docker-compose.yml`, mêmes identifiants jetables, port 5433, vérification de santé ; aucun secret lu ; la base `rdv_e2e_3100` est créée et migrée par `playwright.config.ts`. Correct ; vérifiable seulement sur la PR.

Bloquant :
- (aucun)

Important :
- (aucun à corriger dans ce ticket)

Mineur :
1. `apps/web/src/app/(app)/pro/connexion/login-form.tsx` (effet du focus) : après « Changer d'adresse e-mail », le bouton disparaît et le focus retombe sur `<body>` (mesuré : `BODY` dans les quatre projets ; Tab suivant → champ de l'adresse). Au lecteur d'écran, rien n'est annoncé. Proposition : placer le focus dans le champ de l'adresse quand on revient de l'étape 2 (une condition de plus dans l'effet). La maquette ne le précise pas.
2. Titres en français à 200 % : `hyphens-auto` coupe aussi « espace » dans Chromium alors que le mot tiendrait sur la ligne suivante (coupure « pour remplir la ligne » du navigateur). Lisible ; à revoir avec le designer si le porteur le remarque (`hyphens-manual` + `overflow-wrap:anywhere` seul suffirait peut-être).
3. Liens « Recevoir un nouveau code » / « Changer d'adresse e-mail » décalés de 4 px par rapport à la colonne (`px-1`) : visible sur les captures (fr et ar). Cosmétique.
4. Message « nouveau code envoyé » (`role="status"`) inséré déjà rempli : certains lecteurs d'écran ne l'annoncent pas. Non vérifié sur un vrai lecteur.
5. Pas de limite de saisie **par adresse e-mail** : un attaquant qui vise une adresse a au plus 5 codes × 3 essais par quart d'heure, soit environ 1 440 essais par jour (≈ 0,14 % de chances par jour pour un code de 6 chiffres). Acceptable pour le pilote ; à reconsidérer si un plafond journalier par adresse devient utile. Inversement, 5 envois suffisent à bloquer la connexion d'une adresse pendant 15 min (inhérent à toute limite par adresse).
6. `deleteExpiredRateLimitCounters` n'est appelé par rien (déjà signalé) : à brancher dans `apps/jobs`.
7. Commentaires de plus de 110 colonnes dans `(espace)/layout.tsx` et `i18n/app-config.ts` (Prettier ne coupe pas les commentaires). Sans effet.

À vérifier en recette (ticket 028), pas dans ce ticket :
- `clientIpFrom` garde la **dernière** valeur de `X-Forwarded-For` : si Render ajoute plus d'un relais, tous les professionnels partageraient le même compteur « par IP » (20 envois par quart d'heure pour tout le monde). À confirmer sur Render avant le pilote.
- Avec le nom de domaine définitif, poser `BETTER_AUTH_URL` (sinon l'adresse `onrender.com` sert de base aux cookies et aux vérifications d'origine de Better Auth).

### Petites corrections faites par la QA (commit séparé)
- 58e897d : commentaire de `RateLimitCounter` dans `schema.prisma` : « empreinte SHA-256 » → « empreinte HMAC-SHA-256 » (c'est un HMAC avec la clé du serveur). Aucun effet sur la base ni sur les migrations.

### Tests ajoutés par la QA (commit 1a3affc, `e2e/tests/pro-connexion.spec.ts`)
- « P1 sans JavaScript › le parcours complet marche » : adresse, code faux, bon code, « Votre profil », JavaScript coupé.
- « code collé en chiffres arabes avec une espace » : vrai événement « coller » (« ٤٨٢ ٩١٥ » → 482915), le test existant passait par `fill`, donc par la saisie et non par le collage.
- « aucune route de Better Auth n'est ouverte » : quatre adresses `/api/auth/…` en GET et POST → 404.
- « à 320 px, police normale, en fr / ar : aucun mot des titres n'est coupé » : chaque mot du `h1` tient sur une seule ligne, étapes 1 et 2.

### Contre-épreuves
- Route `apps/web/src/app/api/auth/[...all]/route.ts` ajoutée (`toNextJsHandler`) → « aucune route… » rouge (`GET /api/auth/get-session` : 200 au lieu de 404).
- Titre de l'étape 1 limité à `max-w-[3ch]` → « aucun mot des titres n'est coupé » rouge (mots listés), fr et ar.
- `onPaste` retiré du champ du code → « code collé… » rouge (champ vide).
- Lancées sur Chromium téléphone et WebKit ordinateur (8 échecs attendus) ; tout annulé, `git diff` vide sur `apps/`, site reconstruit et suite complète relancée (verte).

### Non vérifié
- **Non vérifié sur appareil** : téléphone Android et ordinateur du porteur (pas d'accès à l'appareil).
- Lecteur d'écran réel (TalkBack, VoiceOver) ; police système au maximum sur un vrai téléphone (simulée à 200 %).
- Arrivée d'un vrai e-mail et délai réel (ticket 012).
- Job e2e de la CI avec son service PostgreSQL : visible seulement sur la PR.
- Adresse IP réelle derrière le relais de Render (ticket 028).
- Captures : relues par la QA (aucun défaut bloquant ; mineur 3), validation du porteur en attente.

## Captures validées par le porteur (15/12/2026)
Le porteur a vu les captures de P1 (`docs/captures/008/`) et donné son accord pour la fusion : « Oui, fusionne ». Le numéro de téléphone obligatoire du professionnel (décision 34 du 2026-12-15) sera ajouté dans un ticket suivant, sans reprendre celui-ci. Toujours **non vérifié sur appareil**.

## Recette PO (15/12/2026)

**Faite sur dossier** : lecture du ticket, de la maquette P1 (partie 11), de `principes.md` (3.1, 3.2), des fichiers `packages/i18n/src/messages/{fr,ar}/proLogin.json`, `proSpace.json`, `email.json`, `common.json` (clé `offline`), et des 16 captures de `docs/captures/008/`. Non vérifiée sur appareil.

**Verdict : acceptée**, à condition d'appliquer les 5 corrections de texte ci-dessous et la valeur L1 avant la PR. Ce sont des corrections de mots, sans changement d'écran : pas de nouvelle recette ; le QA vérifie qu'elles sont faites (fichiers et tests qui citent ces textes).

Ce qui est conforme :
- Tous les textes de `proLogin.*` et `common.offline` sont ceux de la maquette P1, partie 11, en fr et en ar. Les 13 clés « nouvelles » sont acceptées et fixées dans « Textes exacts ».
- Mêmes clés en fr et en ar dans les quatre fichiers.
- Vouvoiement partout ; forme plurielle polie en arabe ; pas de point d'exclamation ; aucun jargon (« code », jamais « OTP ») ; phrases de 15 mots au plus.
- « زبائن » est bien utilisé (`sideTitle`, `sideText`) ; aucune trace de « الزبناء ».
- Aucune mention des thèmes sur P1 (décision 21) ; rien hors périmètre.
- Captures : adresse et code restent de gauche à droite en arabe, une seule action pleine par étape, l'erreur dit quoi faire.

Corrections demandées (clé, langue, texte actuel → texte attendu) :

| # | Clé | Langue | Texte actuel | Texte attendu | Pourquoi |
|---|---|---|---|---|---|
| C1 | `proLogin.resent` | fr | Nous vous avons envoyé un nouveau code. | Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu. | Un nouveau code remplace le précédent. En réalité, les e-mails arrivent parfois dans le désordre ou en retard : sans cette phrase, le professionnel tape le premier code arrivé et reçoit « Ce code ne correspond pas », sans comprendre. *(Si le QA constate que l'ancien code reste valable, garder le texte actuel.)* |
| C1 | `proLogin.resent` | ar | أرسلنا إليكم رمزًا جديدًا. | أرسلنا إليكم رمزًا جديدًا. استعملوا آخر رمز وصلكم. | Idem. |
| C2 | `proLogin.error.tooManyRequests` | fr | Trop de codes demandés. Réessayez dans quelques minutes. | Trop de codes demandés. Réessayez dans un quart d'heure. | La fenêtre fait 15 minutes : « quelques minutes » pousse à réessayer trop tôt et à reprendre la même erreur. Dire la vraie attente. |
| C2 | `proLogin.error.tooManyRequests` | ar | طلبتم رموزًا كثيرة. أعيدوا المحاولة بعد بضع دقائق. | طلبتم رموزًا كثيرة. أعيدوا المحاولة بعد ربع ساعة. | Idem. |
| C3 | `proLogin.error.tooManyAttempts` | ar | محاولات كثيرة بهذا الرمز. اطلبوا رمزًا جديدًا. | محاولات كثيرة جدًا بهذا الرمز. اطلبوا رمزًا جديدًا. | « كثيرة » seul se lit comme un constat (« beaucoup d'essais »), pas comme une limite atteinte ; « جدًا » rend le « trop » du français. |
| C4 | `email.loginCode.body` | fr | (4 lignes) … Il est valable 5 minutes.⏎Si vous n'avez rien demandé, ignorez ce message. | Ajouter une ligne avant la dernière : « Ne communiquez ce code à personne. » | Usage courant des e-mails de code : protège contre l'arnaque où quelqu'un demande le code par téléphone ou WhatsApp, fréquente au Maroc. Phrase courte, au vouvoiement. |
| C4 | `email.loginCode.body` | ar | … الرمز صالح لمدة 5 دقائق.⏎إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة. | Ajouter avant la dernière ligne : « لا تشاركوا هذا الرمز مع أي شخص. » | Idem. |
| C5 | `proSpace.agenda.title` | ar | أجندتكم | جدول مواعيدكم | Même mot que la page de présentation (`landing.section.all.agenda` : « جدول مواعيدكم ») ; « أجندة » est un emprunt moins clair en arabe standard. |
| C5 | `proSpace.agenda.placeholder` | ar | ستظهر أجندتكم قريبًا في هذه الشاشة. | سيظهر جدول مواعيدكم قريبًا في هذه الشاشة. | Idem (« جدول » est masculin : « سيظهر »). |

Textes provisoires du développeur (`proSpace.*`, « Se déconnecter » / « تسجيل الخروج ») : acceptés pour la durée de vie des écrans provisoires (remplacés aux tickets 009, 016 et 020). Ils ne doivent pas atteindre le pilote.

Objet de l'e-mail avec le code (« Votre code de connexion : {code} ») : **accepté**. Le code est déjà dans le corps ; l'avoir dans la notification fait gagner l'étape la plus lente du parcours en deux minutes.

**Avis métier sur les limites** (« Décisions », 2026-12-15, développeur) — toutes [P], choix du projet ; à noter dans `docs/sources.md` :

| Valeur | Avis | Un professionnel normal est-il gêné ? |
|---|---|---|
| L1 — 3 envois de code par adresse e-mail par quart d'heure | **À porter à 5.** | Oui, parfois. Cas réel : l'e-mail tarde ou part dans les indésirables, le professionnel appuie deux ou trois fois sur « Recevoir un nouveau code » ; au 4ᵉ appui il est bloqué 15 minutes, au milieu du parcours « prêt en deux minutes ». 5 laisse cette marge et reste très bas pour qui voudrait inonder une boîte e-mail. |
| 20 envois par adresse IP par quart d'heure | Accepté. | Non pendant le pilote (quelques dizaines de professionnels). Au Maroc, beaucoup de téléphones et de box partagent une même adresse IP de l'opérateur : à revoir si le nombre de professionnels dépasse quelques centaines ou si un blocage est signalé. |
| 60 saisies de code par adresse IP par quart d'heure | Accepté. | Non : chaque code n'admet que 3 essais. |
| Code de 6 chiffres, 3 essais | Accepté. | Non : deux fautes de frappe de suite sont rares, et un nouveau code se demande en un geste. |
| Code valable 5 minutes | Accepté pour l'instant. | Rarement. Risque : un e-mail qui arrive après 3 ou 4 minutes (indésirables, passage de l'ordinateur au téléphone). À mesurer au chronométrage du ticket 011 et avec l'envoi réel du ticket 012 ; si des codes expirent souvent, passer à 10 minutes (la sécurité dépend surtout des 3 essais, pas de la durée). |
| Session de 60 jours glissants | Accepté. | Non : un professionnel qui utilise l'appli chaque semaine ne se reconnecte jamais. Sur un ordinateur partagé, « Se déconnecter » existe. |

Réserves : aucune nouvelle fiche. Point à reporter au ticket 012 (envoi réel) : garder la ligne « Ne communiquez ce code à personne » dans la version finale de l'e-mail, et vérifier le délai réel d'arrivée (valeur de 5 minutes ci-dessus).

Relecture de l'arabe par un locuteur natif (`principes.md`, 3.2) : relue par le PO, qui n'est pas un locuteur natif. **À faire relire par un locuteur natif** avant l'ouverture du pilote (ne bloque pas la PR).

## PR
