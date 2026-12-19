# ADR 005 — Comptes et connexion

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : principe « deux types de comptes » (décision 8) ; périmètre points 1 (prêt en deux minutes) et 3 (réserver sans compte la première fois). ADR liées : 002, 004.
- **Ticket** : 008 et 013 (connexion du professionnel), fiche parent 027 (compte client, dont 027-d et 027-e), 009 (numéro déclaré), fiche parent 040 (code WhatsApp du professionnel ; compléments 1 et 2 du 2026-12-15).

## Contexte
Le professionnel doit être prêt en deux minutes, surtout sur ordinateur. Le client réserve d'abord sans compte, puis peut avoir un compte qui regroupe ses rendez-vous chez plusieurs professionnels. Le client donne déjà son numéro WhatsApp pour les rappels. Le SMS coûte cher au Maroc (0,16 à 0,25 USD par message via les plateformes internationales, notes de recherche du 2026-12-13). Le moins de données possible ; pas de mot de passe à oublier.

Documentation vérifiée le 2026-12-14 :
- Better Auth 1.7.30 (bibliothèque de connexion en TypeScript, hébergée chez nous, tables dans notre base) — https://registry.npmjs.org/better-auth/latest
- Plugin « numéro de téléphone » : l'envoi du code est une fonction à nous (donc par WhatsApp possible) ; code à 6 chiffres valable 300 s, 3 essais ; création du compte à la vérification (`signUpOnVerification`) — https://www.better-auth.com/docs/plugins/phone-number
- Plugin « code par e-mail » : inscription automatique à la première connexion, code valable 300 s, 3 essais — https://www.better-auth.com/docs/plugins/email-otp
- Resend : 3 000 e-mails gratuits par mois (100 par jour) — https://resend.com/pricing
- WhatsApp, modèle « authentification » au Maroc : 0,023 USD (voir ADR 004).

## Options
**Professionnel**
1. E-mail + mot de passe : classique, mais mot de passe oublié = parcours en plus. Rejetée.
2. **« Continuer avec Google »** : un clic, gratuit ; beaucoup ont un compte Google (tous les Android). **Retenue.**
3. **Code à 6 chiffres reçu par e-mail** : pour ceux qui n'utilisent pas Google ; gratuit à cette échelle. **Retenue** en complément.
4. Code par WhatsApp : possible, mais demande le téléphone à côté de l'ordinateur et coûte ≈ 0,23 DH. Gardée en réserve.
5. Code par SMS : ≈ 2 DH par code. Rejetée.

**Client**
6. **Réservation sans compte** : nom + numéro WhatsApp. **Retenue** (décision du porteur).
7. **Compte client = numéro WhatsApp vérifié par un code reçu sur WhatsApp** : pas de mot de passe ni d'e-mail ; le compte relie toutes les fiches `Client` portant ce numéro, chez tous les professionnels. **Retenue** (≈ 0,23 DH par connexion, rare : session longue).
8. Compte client par e-mail : oblige à donner une donnée de plus. Rejetée.

**Bibliothèque**
9. Écrire notre propre connexion : risqué. Rejetée.
10. Auth.js : moins adapté aux codes par téléphone. Rejetée.
11. Service hébergé (Clerk, Auth0, Supabase Auth) : coût par utilisateur, données chez un tiers de plus. Rejetée.
12. **Better Auth** : plugins Google, code e-mail, numéro de téléphone, adaptateur Prisma, tables dans notre base. **Retenue.**

## Décision
- **Better Auth 1.7.x** avec adaptateur Prisma ; sessions par cookie `httpOnly`, `Secure`, `SameSite=Lax`, durée longue (valeur par défaut proposée : 60 jours glissants, à confirmer au ticket).
- **Professionnel** : Google (portée nom + e-mail seulement) ou code par e-mail (Resend). La création du compte mène directement à l'écran « Votre profil ».
- **Client** : réservation sans compte ; compte optionnel par code WhatsApp (modèle `code_connexion`) ; à la vérification, toutes les fiches `Client` portant ce numéro sont reliées au compte.
- Le lien personnel du rappel (`/rdv/{jeton}`, `/visio/{jeton}`) donne accès à **ce seul rendez-vous** sans se connecter (règle « un geste »).
- Limitation de débit : envoi de codes limité par numéro, par adresse e-mail et par adresse IP (valeurs fixées au ticket).

## Choix du porteur
Question 7 de `docs/architecture.md`, partie 13.

**Réponse du porteur (2026-12-14)** : « Je valide tout ». Question 7 : Google ou code par e-mail pour le professionnel, code WhatsApp pour le client ; ni mot de passe ni SMS.

## Conséquences
- \+ Aucun mot de passe ; inscription du professionnel en un clic.
- \+ Le client n'a qu'une donnée à donner : son numéro, déjà nécessaire aux rappels.
- − Deux prestataires de plus (Google, Resend) qui voient l'e-mail du professionnel.
- − Un client qui change de numéro perd l'accès à son compte (acceptable en V1).
- − Réservation sans compte = numéro non vérifié à la réservation ; un faux numéro reçoit le rappel (le bouton « J'annule » limite la gêne ; limitation de débit contre les abus).
- Garde-fou : tests « un client connecté ne voit que les rendez-vous de son numéro » ; test d'expiration et de nombre d'essais des codes.

## Complément du 2026-12-15 — le professionnel peut aussi entrer par un code WhatsApp (décision 33)

**Contexte.** Pendant la revue du ticket 008, le porteur a demandé : « faut aussi penser au numéro de téléphone aussi, pas que le mail non ? », puis accepté « à l'étape 9 » la proposition de réutiliser la connexion par code WhatsApp du client (décision 33). L'option 4 ci-dessus, « gardée en réserve », est donc **retenue en complément** de Google et du code par e-mail, qui restent. Le ticket 008 ne change pas. Ticket : 040.

Documentation relue le 2026-12-15 :
- Better Auth, plugin « numéro de téléphone » : création du compte à la vérification avec une adresse provisoire obligatoire (`getTempEmail`) et un nom provisoire facultatif (`getTempName`, par défaut le numéro) ; ajout ou changement du numéro d'un utilisateur connecté par `sendOtp` puis `verify` avec `updatePhoneNumber: true` (session exigée) ; 300 s et 3 essais par défaut. La documentation **ne dit pas** que le numéro est unique dans la table des utilisateurs [NON VÉRIFIÉ : à garantir par une contrainte de la base au ticket 040] — https://www.better-auth.com/docs/plugins/phone-number
- Better Auth, liaison des comptes : activée par défaut ; une connexion Google dont l'adresse est confirmée par Google se relie à l'utilisateur qui a la même adresse ; **aucune** liaison automatique par numéro de téléphone — https://www.better-auth.com/docs/concepts/users-accounts

**Décision.**
- Même mécanisme que pour le client (ticket 027-a) : plugin « numéro de téléphone », code envoyé par `WhatsAppClient` avec le modèle d'authentification `code_connexion` (aucun nouveau modèle), compté en `UsageEvent` `WA_AUTH`. Jamais de SMS.
- **Un numéro vérifié = un seul `User`.** Il ouvre le compte qui porte ce numéro ; numéro inconnu → compte neuf (adresse provisoire en `.invalid`, jamais affichée ni écrite, nom vide) → P2.
- **Pas de fusion automatique.** Un professionnel qui a déjà un compte Google ou e-mail relie lui-même son numéro depuis les Réglages (code WhatsApp, session exigée). Un numéro déjà porté par un autre compte est refusé. Raison : seule une action faite en étant connecté prouve que l'adresse et le numéro sont à la même personne ; c'est aussi la règle la plus simple à coder et à tester.
- Professionnel : **mobiles marocains seulement** (`+2126…`, `+2127…`), en lien avec la décision 25 et le coût (le code d'authentification international coûte 0,0811 USD contre 0,023 USD, ADR 004).
- Limitation de débit commune au client et au professionnel pour un même numéro, plus un plafond global quotidien de codes (valeurs au ticket 040).
- P1 garde **une action principale** (« Continuer avec Google ») ; un seul formulaire de code visible à la fois (e-mail par défaut, WhatsApp sur demande).

**Choix du porteur.** Décision 33 (2026-12-15) pour le principe. Reste à confirmer : « un seul compte, relié depuis les Réglages » (question du ticket 040, proposition par défaut).

**Conséquences.**
- \+ Le professionnel qui vit sur WhatsApp n'a besoin ni d'e-mail ni de Google.
- \+ Aucun code nouveau pour l'envoi : réutilisation de 027-a.
- − ≈ 0,23 DH par code (≈ 7 DH par mois pour 30 professionnels pendant le pilote, avec des sessions de 60 jours).
- − Un professionnel qui choisit WhatsApp sans avoir relié son numéro crée un second compte vide (averti sur P1 ; il peut le supprimer, ticket 036).
- − Un compte créé par WhatsApp ne peut pas ajouter d'adresse e-mail en V1 ; perdre son numéro = perdre l'accès (même limite que pour le client).
- − Un même `User` peut porter un espace professionnel et un compte client : la suppression du compte client (027-c) ne supprime pas un `User` qui a un espace professionnel ; la suppression du compte professionnel (036) efface aussi ce compte client.
- Les codes comptent dans la limite Meta de destinataires par 24 h, partagée avec les rappels (ADR 004).

## Complément 2 du 2026-12-15 — deux identifiants prouvés, uniques et équivalents (décisions 34 et 35)

**Statut** : accepté pour le principe (décisions 34 et 35 du porteur, 2026-12-15) ; détail technique par l'architecte le 2026-12-15. **Remplace** dans ce qui précède : l'option 8 (« compte client par e-mail : rejetée ») ; dans le complément 1, « relier son numéro depuis les Réglages », « compte neuf sans adresse e-mail », « un compte créé par WhatsApp ne peut pas ajouter d'adresse e-mail » et « second compte vide ». Le reste du complément 1 tient (même mécanisme que le client, modèle `code_connexion`, mobiles marocains, limitation de débit commune).

**Contexte.** Décision 34 : e-mail **et** numéro obligatoires pour le professionnel ; le client choisit l'un ou l'autre et peut ajouter l'autre ; une fois les deux dans le compte, on entre par l'un ou l'autre ; une adresse et un numéro n'appartiennent qu'à un seul compte. Décision 35 : le numéro du professionnel est **saisi sans code** sur P2 dès le ticket 009, puis **prouvé par un code WhatsApp** à l'étape 9 ; tant qu'il n'est pas prouvé, il n'ouvre rien ; mobiles marocains (06, 07) seulement pour le professionnel ; aucun rendez-vous n'est rattaché par un numéro non prouvé. Avis du PO : `docs/revues/2026-12-15-decision-34-identifiants-po.md` (règles R0 à R17).

Documentation et code relus le 2026-12-15 (Better Auth : code source de la branche principale ; la version figée au projet est la **1.7.30** : chaque comportement ci-dessous est repris par un test d'intégration au ticket qui s'en sert) :
- Plugin « numéro de téléphone », schéma : `phoneNumber` `unique: true` ; `phoneNumberVerified` `input: false`. À la création d'un utilisateur, un numéro est retiré s'il n'est pas vérifié ; à la mise à jour, il est effacé sauf vérification ; `/update-user` refuse le champ `phoneNumber` — https://github.com/better-auth/better-auth (`packages/better-auth/src/plugins/phone-number/index.ts`, `schema.ts`)
- Plugin « numéro de téléphone », vérification du code (`routes.ts`) : l'utilisateur est cherché **par `phoneNumber`** ; s'il existe, `phoneNumberVerified` est mis à vrai et une session est ouverte, **sans regarder si le numéro était déjà vérifié**. Avec `updatePhoneNumber: true` (session exigée), le numéro est refusé s'il appartient déjà à un autre utilisateur (`PHONE_NUMBER_EXIST`), mais **après** l'envoi du code. Sans `signUpOnVerification`, un numéro inconnu est refusé (`PHONE_NUMBER_NOT_EXIST`).
- Plugin « code par e-mail » : changement d'adresse par code, **désactivé par défaut** (`changeEmail.enabled`) : `requestEmailChange({ newEmail })` puis `changeEmail({ newEmail, otp })`, session exigée ; si la nouvelle adresse appartient déjà à quelqu'un, `requestEmailChange` **répond « succès » sans envoyer de code** ; `changeEmail` refuse (« Email already in use ») puis met `emailVerified` à vrai. Adresses mises en minuscules à la connexion et au changement — https://www.better-auth.com/docs/plugins/email-otp et `plugins/email-otp/routes.ts`
- `libphonenumber-js` 1.13.18 (déjà figé dans `packages/domain`) : `getType()` ne fonctionne qu'avec les métadonnées complètes `libphonenumber-js/max` (≈ 145 Ko ; avec les métadonnées par défaut, il renvoie le plus souvent `undefined`) — https://github.com/catamphetamine/libphonenumber-js (README)

**Décision.**
1. **Identifiant prouvé = colonnes de Better Auth.** Adresse prouvée : `User.email` avec `emailVerified = true` (code e-mail ou Google). Numéro prouvé : `User.phoneNumber`, **toujours** vérifié. Contrainte de la base (`CHECK`) : `"phoneNumber" IS NULL OR "phoneNumberVerified" IS TRUE`. Seuls ces deux champs ouvrent un compte.
2. **Numéro déclaré = colonne à part, jamais lue par la connexion** : `Professional.declaredPhoneE164` (facultatif, **unique**, `CHECK` mobile marocain `^\+212[67][0-9]{8}$`). Raison : si un numéro tapé sans code allait dans `User.phoneNumber`, la vérification de Better Auth ouvrirait ce compte à quiconque reçoit un code sur ce numéro (point 2 de la documentation ci-dessus) ; c'est exactement le danger de la règle R0 du PO. Le numéro déclaré est écrit par P2 (ticket 009) et effacé : quand le professionnel le prouve (040-a) ; quand **un autre compte prouve ce même numéro** (« la preuve l'emporte », R14) ; avec le `Professional` (suppression, 036).
3. **Unicité, garantie par la base quand c'est possible.**
   - Adresse : `User.email` unique (déjà en place) ; toujours en minuscules sans espaces autour : crochet Better Auth `databaseHooks.user.create.before` / `update.before` qui la normalise, plus `CHECK ("email" = lower(btrim("email")))`. Comparaison insensible aux majuscules sans index sur expression (que Prisma ne sait pas décrire).
   - Numéro prouvé : `User.phoneNumber` unique (déjà en place), `CHECK` au format E.164 `^\+[1-9][0-9]{7,14}$` (le client peut avoir un numéro étranger).
   - Numéro déclaré : `Professional.declaredPhoneE164` unique.
   - **Entre prouvé et déclaré** (deux colonnes, qu'aucune contrainte simple ne relie) : vérifié par l'application. P2 sans code (009) refuse un numéro prouvé par un autre `User` ou déclaré par un autre professionnel. Une preuve (n'importe quel chemin : C6, P1, P2, Réglages) n'est refusée que si le numéro est **prouvé** par un autre `User` ; elle efface ensuite les déclarations identiques des autres professionnels (crochet `databaseHooks.user.create.after` / `update.after` quand `phoneNumber` change, test d'intégration).
   - Le numéro donné à la réservation (`Client.phoneE164`) n'est **pas** un identifiant : aucune unicité entre professionnels (inchangé, R8).
   - Contraintes `CHECK` écrites à la main dans la migration Prisma (comme la contrainte d'exclusion des rendez-vous du ticket 002) ; un test d'intégration vérifie qu'elles existent.
4. **Contrôle avant l'envoi d'un code** : avant `sendOtp` pour ajouter ou changer un numéro et avant `requestEmailChange`, une action serveur vérifie que l'identifiant n'est pas déjà pris, pour ne pas payer un code inutile ni laisser l'utilisateur attendre un e-mail qui ne partira pas. Le refus du plugin après le code reste le garde-fou final (course entre deux personnes). Erreurs traduites en `…phoneTaken` / `…emailTaken`, sans dire à qui appartient l'identifiant. Ces vérifications passent par la limitation de débit (pour ne pas servir à deviner les adresses des autres).
5. **Second identifiant, par Better Auth, pour un utilisateur connecté** :
   - ajouter ou changer un numéro : `sendOtp` puis `verify({ updatePhoneNumber: true })` ;
   - ajouter une adresse (compte créé par WhatsApp) : plugin « code par e-mail » avec `changeEmail.enabled: true` et `verifyCurrentEmail: false` (l'adresse actuelle est provisoire) ;
   - adresse provisoire exigée par Better Auth pour un compte créé par WhatsApp : `getTempEmail` renvoie `u-<uuid>@rendo.invalid` (**aucun numéro dedans**), jamais affichée, refusée par `EmailSender` ; `getTempName` renvoie une chaîne vide ;
   - **deux fonctions serveur partagées** dans `apps/web` (module de connexion) : `attachProvenPhone` (ticket 027-d) et `attachProvenEmail` (ticket 027-e), reprises telles quelles par 040-a, 040-b et 040-c ;
   - toujours **pas de fusion** de deux `User` : un identifiant prouvé par un autre compte est refusé.
6. **Rattachement des fiches `Client`** (inchangé sur le fond, précisé) : quand `User.phoneNumber` est posé ou change, les fiches `Client` de ce numéro sans compte reçoivent `userId` ; à un changement de numéro, les fiches reliées par l'ancien numéro sont détachées. Jamais par une adresse e-mail, jamais par un numéro déclaré.
7. **Où en est un professionnel** : fonction pure de `packages/domain` (`getProOnboardingStep`), qui reçoit `hasProfessional`, `hasProvenEmail`, `hasProvenPhone`, `hasDeclaredPhone`, `isPhoneProofRequired` et répond `PROFILE` (P2, avec ce qui manque) ou `READY`. Avant 040 : prêt = profil + numéro prouvé **ou** déclaré. Avec l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` (fiche 040) : prêt = profil + adresse prouvée + numéro prouvé ; un compte qui n'a qu'un numéro déclaré est renvoyé une fois sur P2 pour le prouver.
8. **Format** : fonction pure `parseProMobile` dans `packages/domain` (`libphonenumber-js/max`, pays par défaut `MA`) : accepte un numéro du Maroc de type `MOBILE` seulement, renvoie l'E.164 ou une erreur `EMPTY` / `INVALID` / `NOT_MOROCCAN_MOBILE`. La liste des préfixes n'est pas écrite à la main (plan de numérotation de l'ANRT, S-028) ; les montées de version de `libphonenumber-js` passent par un ticket. Les numéros du client gardent leur propre règle (ticket 015).
   *Mise à jour du 2026-12-15 :* le numéro du professionnel est accepté sur sa forme (+212 puis 6 ou 7, puis 8 chiffres), sans consulter le type "mobile" des métadonnées de libphonenumber-js, qui refusent les blocs pas encore attribués et sont en retard sur l'ANRT. Le code WhatsApp (étape 9) reste la seule preuve. Conséquence acceptée : un 06/07 non attribué peut être enregistré, mais ne sera jamais prouvé.
9. **Jeu de démonstration** (`pnpm db:seed`, jamais en production) : les trois professionnels gardent leurs adresses `demo-a|b|c@example.com` (vérifiées) et reçoivent un numéro **déclaré, jamais prouvé** : `+212600000001`, `+212600000002`, `+212600000003`. Déclaré seulement, il n'ouvre aucun compte et ne bloque jamais une vraie personne qui prouverait ce numéro. Les tests reprennent la même série (`+2126000000NN` pour les professionnels, `+2126000001NN` et suivantes pour les clients, déjà utilisées). Aucun message n'est jamais envoyé à ces numéros : le jeu n'existe pas en production, et en recette Meta n'écrit qu'aux numéros déclarés par le porteur.

**Choix du porteur.** Décisions 34 et 35 (2026-12-15), avec les trois propositions par défaut du PO. Aucune question technique en suspens.

**Conséquences.**
- \+ Un chiffre de travers ne donne jamais accès à un compte : un numéro n'ouvre un compte qu'après un code.
- \+ Perdre son numéro ou son adresse n'est plus bloquant : on entre par l'autre.
- \+ Tout le travail du code (envoi, vérification, refus d'un identifiant pris) est écrit une fois (027-a, 027-d, 027-e) et repris par le professionnel (040).
- − Chaque professionnel coûte **un code WhatsApp de plus à l'inscription** (≈ 0,23 DH), en plus des connexions par WhatsApp : ≈ 7 DH une fois pour 30 professionnels. Les e-mails restent dans l'offre gratuite de Resend.
- − L'unicité entre numéro prouvé et numéro déclaré est tenue par le code, pas par la base. Acceptable : les numéros déclarés n'existent qu'en local et en recette (la production ouvre au ticket 028, après 040-z, quand tout numéro est prouvé à l'inscription). La colonne `declaredPhoneE164` pourra être retirée après le pilote si elle reste vide.
- − Une personne qui a déjà un compte client par son numéro et s'inscrit comme professionnel avec une **autre** adresse se voit refuser ce numéro sur P2 (pas de fusion). Elle peut entrer par WhatsApp sur P1 (même compte), ou supprimer son compte client (027-c). Le texte du refus, après un code réussi, peut l'y inviter (à fixer par le PO, ticket 040-a).
- *Note du 2026-12-19 (architecte, fiche 040-a)* : (a) quand le plafond général de codes WhatsApp est atteint, P2 enregistre le numéro comme **déclaré** et le professionnel le prouve dès que le plafond se libère : des numéros déclarés peuvent donc exister en production, rarement ; la colonne `declaredPhoneE164` reste. (b) Pour le client devenu professionnel avec une autre adresse, la sortie « entrer par WhatsApp sur P1 » ne marche pas (l'adresse est prise par le compte professionnel commencé) : seule la suppression du compte client, puis P2, est retenue ; le texte du refus reste neutre.
- *Note du 2026-12-19 (architecte, fiche 040-b)* : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, un compte seulement client (numéro prouvé, ni adresse ni `Professional`) qui ouvre `/pro/…` va sur P2, comme s'il était entré par ce numéro sur P1 (même `User`). La règle du 027-a (CA4, renvoi sur P1) ne vaut plus qu'interrupteur éteint. Garde-fous : un compte pas prêt n'atteint que P2 (routes de l'espace : 403) ; pour un compte sans adresse prouvée, le `Professional` n'est créé qu'une fois l'adresse prouvée par code, pour qu'un client qui abandonne P2 puisse encore supprimer son compte sur C7 (027-c).
- Garde-fous testés : un numéro déclaré n'ouvre aucun compte ; un code reçu sur un numéro déclaré par un autre ne donne aucun accès à ce compte ; unicité des adresses (majuscules comprises) et des numéros ; « la preuve l'emporte » ; aucune fiche reliée par une adresse.

## Complément 3 du 2026-12-19 — ce que la table `Verification` garde d'un code WhatsApp (ticket 027-a)

**Statut** : accepté (architecte, 2026-12-19, sur la revue + QA du ticket 027-a). Aucun choix du porteur engagé : rien ne change pour lui ni pour les utilisateurs, et la page « confidentialité » (037) reste vraie.

**Contexte.** Le plugin « numéro de téléphone » de Better Auth 1.7.30 écrit chaque code dans `Verification` : `identifier = "phone-number-otp-<numéro E.164>"`, `value = "<code>:<essais>"`, 5 minutes. Le code par e-mail, lui, est haché (`storeOTP: "hashed"` du plugin « code par e-mail »). Les compteurs de débit ne gardent du numéro qu'une empreinte HMAC.

Documentation et code relus le 2026-12-19 :
- Plugin « numéro de téléphone » : options `sendOTP`, `verifyOTP`, `expiresIn`, `allowedAttempts`, `otpLength` ; **aucune option de hachage du code** — https://www.better-auth.com/docs/plugins/phone-number
- `verifyOTP` remplace seulement la **vérification** : l'envoi (`issuePhoneNumberOTP`, `dist/plugins/phone-number/routes.mjs` de la 1.7.30) écrit toujours le code en clair, que `verifyOTP` soit fourni ou non. L'utiliser n'enlève donc pas le code en clair, sauf à réécrire nous-mêmes l'émission, le compte des essais et la consommation atomique du code (ce que le plugin fait déjà bien, vérifié par la QA).
- Option générale `verification.storeIdentifier` : `"plain"`, `"hashed"` ou un hacheur à nous, et `{ default, overrides }` par préfixe d'identifiant ; « les hacheurs à nous doivent hacher l'identifiant complet, préfixe compris » — https://better-auth.com/docs/reference/options. Forme lue dans le code 1.7.30 (`dist/db/verification-token-storage.mjs`) : `{ hash: (identifier) => string | Promise<string> }`. Le mode `"hashed"` est un SHA-256 **sans clé** : insuffisant pour un numéro (on retrouve un numéro marocain en essayant les quelques centaines de millions possibles).

**Décision.**
1. **Le numéro ne reste jamais en clair dans `Verification`** : `verification.storeIdentifier = { default: "plain", overrides: { "phone-number-otp-": hmac, "phone-number-reset-": hmac } }`, où `hmac` est un HMAC-SHA-256 de l'identifiant complet (préfixe compris), avec une clé tirée de `BETTER_AUTH_SECRET` et un préfixe de clé propre (`verification-id:`), même principe que les compteurs de débit et le témoin de C3. Les autres identifiants (code par e-mail, Google) restent en clair : les toucher changerait l'effacement des comptes (036) sans gain pour le pilote ; à rouvrir avec un ticket si on le souhaite.
2. **Le code WhatsApp reste en clair, cinq minutes au plus**, accepté : sans le numéro à côté (point 1), un code lu dans une copie de la base ou un journal de requêtes ne permet plus d'ouvrir un compte ; il est retiré au bon code ou au troisième essai faux, et la purge (037) efface les lignes expirées. Pas de `verifyOTP` à nous.
3. Toute recherche d'une ligne de code WhatsApp par notre code (effacement d'un compte, BUG-019 ; tests) passe par la même fonction d'empreinte, jamais par le numéro en clair.

**Conséquences.**
- \+ Le numéro n'est en clair que là où il sert (`User.phoneNumber`, `Client.phoneE164`) ; la table des codes ne révèle plus qui a demandé un code.
- \+ Aucune réécriture de la logique du code : le plugin reste seul juge des essais et de l'expiration.
- − Les codes en cours au moment du déploiement deviennent introuvables (5 minutes au plus ; sans objet tant que l'interrupteur est éteint).
- − Changer `BETTER_AUTH_SECRET` invalide les codes en cours (déjà vrai des sessions).
- − Écart assumé avec le code e-mail, haché : le plugin téléphone n'offre pas ce réglage. À rouvrir si une version de Better Auth l'ajoute (montée de version par ticket).
