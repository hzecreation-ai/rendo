# Ticket 027-g — Le client peut aussi « Continuer avec Google » (C6)

- **Statut** : terminé, PR #114 (essai réel CA12 en attente des clés Google du porteur)
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : **013** (fournisseur Google de Better Auth configuré, bouton Google, pas-à-pas du projet Google, clés saisies par le porteur) ; 027-d (C6 par e-mail, C7 « compte sans numéro », `attachProvenPhone`) ; **maquette C6 complétée par le designer (bloc Google) et validée par le porteur** ; textes fixés par le PO (ci-dessous). Ne dépend **pas** de 027-z et ne le bloque pas (voir « Décisions »).
- **Besoins** : décision 56 du porteur (2026-12-23) ; décisions 33 à 35, 54 (point 3) ; ADR 005 (complément 2, point 1 : « adresse prouvée = code e-mail ou Google ») ; architecture 7.1 (C6, C7)
- **Recette PO** : requise (textes visibles, règle « rendez-vous visibles seulement après le numéro prouvé », adresse non confirmée par Google refusée)
- **Branche** : `feature/027-g-client-google` (nom réellement créé ; `feature/027-g-client-continuer-avec-google` était prévu)

## Besoin (porteur)
« la cnx google est que pour les pro ? » puis « oui on garde ce qui existe pour le client actuellement et on rajoute google aussi » (décision 56, 2026-12-23).

## Objectif
Sur C6, le client garde le code WhatsApp (action principale) et le code par e-mail, et peut aussi « Continuer avec Google ». Le compte est le même que celui de la même adresse prouvée par code. Comme pour l'e-mail, ses rendez-vous n'apparaissent qu'une fois son numéro WhatsApp prouvé : C6 le dit avant, C7 le redit après (état « compte sans numéro » du 027-d, inchangé).

## Critères d'acceptation
- [ ] CA1 — **Place sur C6** (conforme à la maquette C6 complétée) : le formulaire WhatsApp reste l'**action principale** (bouton plein) ; le bloc Google vient **après** le formulaire de code et son lien de bascule, séparé par `clientLogin.or`, avec le bouton `authGoogle.continue` à l'allure imposée par Google (fond blanc, bord gris, logo officiel décoratif `aria-hidden`) et, dessous, l'aide `clientLogin.googleHint`. Le bloc reste affiché que le formulaire visible soit WhatsApp ou e-mail (ce n'est pas un formulaire de code : la règle « un seul formulaire de code visible » du 027-d tient).
  - *Validé par le porteur le 2026-12-23 (maquette C6 v3, « oui à tous »)* : l'aide `clientLogin.googleHint` est **masquée quand le formulaire e-mail est affiché** (la même idée y est déjà dite par `clientLogin.emailHint` ; une seule des deux à l'écran) ; elle reste sous le bouton quand le formulaire WhatsApp est affiché.
  - *Validé par le porteur le 2026-12-23 (maquette C6 v3, « oui à tous »)* : **pas de bloc Google sur l'écran de saisie du code** (code WhatsApp ou code e-mail déjà envoyé) : une seule action à cet instant, entrer le code (règle de conception 3). Le bloc revient si le client revient à la saisie (`authCode.changePhone` « Changer de numéro » ou `authCode.changeEmail` « Changer d'adresse e-mail »).
  - Le bouton WhatsApp reste le seul bouton plein ; le bloc Google vient sous le formulaire WhatsApp et son lien e-mail (maquette C6 v3, validée le 2026-12-23).
- [ ] CA2 — **Sans clés Google** (ou interrupteur `CLIENT_ACCOUNT_VISIBLE` éteint) : aucun bloc Google, C6 reste exactement comme au 027-d (test des deux cas, comme le CA4 du 013).
- [ ] CA3 — **Même fournisseur que le 013** : même client Google, même portée (nom et adresse e-mail seulement ; jamais le numéro). Rien de propre au client dans la configuration, seule l'adresse d'arrivée change.
- [ ] CA4 — **Arrivée** : après Google, le client arrive sur C7 (ou sur la page `?retour=` si c'est une page du client, règle du 027-d : `/pro/…` ou un autre site → C7). Jamais dans l'espace professionnel. Un client déjà connecté qui ouvre `/connexion` va sur C7 (inchangé).
- [ ] CA5 — **Une adresse = un compte** : une adresse Google déjà prouvée dans un `User` (par code e-mail, par l'ajout de 027-e, ou par Google sur P1) ouvre **ce** `User`, sans second compte ; adresse renvoyée par Google avec des majuscules → même compte (crochet de minuscules du 009). Tests d'intégration : compte client créé par code e-mail ; compte client créé par WhatsApp puis adresse ajoutée (027-e) ; compte professionnel ouvert par Google sur P1.
- [ ] CA6 — **Adresse non confirmée par Google** (`email_verified` faux) : **refusée**, aucun `User` créé ni relié, retour sur C6 avec un encadré d'erreur. Raison : une adresse non prouvée ne doit jamais ouvrir ni créer un compte (ADR 005, complément 2, point 1). Test d'intégration. Même règle pour P1 (reportée dans la fiche 013).
  - *Précisé par le PO à la recette du 2026-12-23* : le texte dépend de **qui refuse**. Aucun compte de cette adresse, ou compte Google déjà relié : Rendo refuse (`google_email_unverified`) → `clientLogin.error.googleUnverified`. Un compte de cette adresse existe déjà sans Google relié : Better Auth refuse la liaison avant Rendo (`account_not_linked`, même code que pour une adresse locale non prouvée) → `clientLogin.error.googleCancelled`. Dans les deux cas, rien n'est créé, relié ni ouvert ; c'est la règle de sécurité qui compte, pas le texte.
- [ ] CA7 — **Aucun rattachement par l'adresse** : une connexion Google ne relie aucune fiche `Client` (test d'intégration, comme le CA3 du 027-d). Un compte sans numéro prouvé voit C7 dans l'état « compte sans numéro » du 027-d (carte `clientAppointments.noPhone.*`, seul bouton plein « Ajouter mon numéro WhatsApp ») ; après le code WhatsApp, ses rendez-vous apparaissent.
- [ ] CA8 — **Refus ou annulation chez Google** (le client refuse ou ferme l'écran de Google : retour `?error=access_denied`), ou erreur au retour : retour sur C6, encadré `role="alert"` `clientLogin.error.googleCancelled`, le formulaire WhatsApp prêt à servir ; rien n'est créé. **Cas à part, navigateur intégré refusé par Google** (`disallowed_useragent`, réponse de l'architecte du 2026-12-23 à la question 4) : Google affiche **sa propre page d'erreur** et ne revient **pas** sur C6 ; `googleCancelled` n'apparaît donc pas, et ce n'est pas un défaut du ticket. Le client revient en arrière sur C6, inchangé (formulaire WhatsApp en action principale). Rien à coder pour ce cas (ni détection du navigateur ni bloc masqué) ; il est seulement **constaté à l'essai réel (CA12)**.
- [ ] CA9 — **Numéro déjà à un autre compte, sur le sous-écran « Ajouter votre numéro »** (cas rendu plus probable par Google : un client qui avait un compte par WhatsApp et entre par Google avec une adresse nouvelle se retrouve dans un second compte, vide) : le message `clientAccount.error.phoneHasAccount` remplace `authCode.error.phoneTaken` **sur ce sous-écran seulement** (C7 → `/mes-rendez-vous/ajouter-numero`) ; aucun code envoyé (inchangé). P2 et P9 gardent `phoneTaken`. Voir la question 3.
- [ ] CA10 — **Page « Confidentialité »** : `privacy.section.recipients.google.data` et `privacy.section.data.client.account` remplacés par les textes ci-dessous **quand `CLIENT_ACCOUNT_VISIBLE` est allumé** (sinon les textes actuels, comme S-076) ; `privacy.updatedOn` changé.
- [ ] CA11 — Tests : unitaires et d'intégration (sans appel réel à Google, réponse de Google simulée : adresse confirmée, non confirmée, refus), Playwright Chromium et WebKit `fr` et `ar` (bloc présent ou absent, arrivée sur C7 vide, encadré d'erreur), axe ; suite complète verte ; captures validées par le porteur.
- [ ] CA12 — **Essai réel** en recette par le porteur, avec son compte Google, sur téléphone (y compris depuis le navigateur intégré de WhatsApp : Google peut y refuser la connexion, voir la question 4) et sur ordinateur. Si 027-z est déjà fusionné, cet essai tient lieu de son passage Google ; sinon, l'essai réel du 027-z ajoute un passage par Google.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C6 et C7 communs à plusieurs professionnels, ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : bouton Google appuyé hors ligne → encadré « hors ligne » de C6, rien ne part
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : adresse Google très longue, avec majuscules ; nom Google vide ou très long
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, souvent dans le navigateur ouvert depuis WhatsApp
- [x] Français et arabe (droite à gauche ; « Google » et l'adresse isolés de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO le 2026-12-23. Vouvoiement, pas de point d'exclamation, espaces insécables selon `principes.md` 3.5. **Arabe compris dans la relecture unique de la décision 55** (avant d'allumer `CLIENT_ACCOUNT_VISIBLE`) ; le libellé arabe du bouton Google est celui qu'impose Google (à relever dans ses règles de marque le jour du 013, et à recopier ici s'il diffère).

Repris sans copie : `clientAppointments.noPhone.title`, `.noPhone.text`, `clientAppointments.addPhone` (027-d) ; `common.offline`.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `authGoogle.continue` *(bouton, commun à P1 et C6 ; remplace `proLogin.continueWithGoogle`, voir la fiche 013)* | Continuer avec Google | المتابعة باستخدام Google *(libellé imposé par Google, à vérifier)* | ☑ |
| `clientLogin.or` *(séparateur avant le bloc Google)* | ou | أو | ☑ |
| `clientLogin.googleHint` *(sous le bouton Google)* | Avec Google aussi, vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. | مع Google أيضًا، ستظهر مواعيدكم بعد أن تضيفوا رقمكم على واتساب. | ☑ |
| `clientLogin.error.googleCancelled` | La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code sur WhatsApp. | لم يكتمل تسجيل الدخول عبر Google. أعيدوا المحاولة، أو تلقوا رمزًا على واتساب. | ☑ |
| `clientLogin.error.googleUnverified` | Cette adresse Google n'est pas confirmée. Recevez plutôt un code sur WhatsApp ou par e-mail. | عنوان Google هذا غير مؤكَّد. تلقوا بدلًا من ذلك رمزًا على واتساب أو عبر البريد الإلكتروني. | ☑ |
| `clientAccount.error.phoneHasAccount` *(sous-écran « Ajouter votre numéro » seulement, CA9)* | Ce numéro a déjà son compte. Déconnectez-vous, puis entrez avec un code sur WhatsApp : vos rendez-vous y sont. | لهذا الرقم حساب بالفعل. سجّلوا الخروج، ثم ادخلوا برمز على واتساب: مواعيدكم هناك. | ☑ |
| `privacy.section.recipients.google.data` *(remplace le texte actuel, CA10)* | Seulement pour qui choisit « Continuer avec Google », professionnel ou client : son nom et son adresse e-mail. | فقط لمن يختار «المتابعة باستخدام Google»، مهنيًا كان أو زبونًا: اسمه وبريده الإلكتروني. | ☑ |
| `privacy.section.data.client.account` *(remplace le texte fixé au 027-c, CA10)* | Si vous créez un compte : votre numéro WhatsApp ou votre adresse e-mail, ou les deux, pour vous connecter. Avec Google, nous ne gardons pas le nom de votre compte Google. | إذا أنشأتم حسابًا: رقم واتساب الخاص بكم أو بريدكم الإلكتروني، أو كلاهما، لتسجيل دخولكم. ومع Google، لا نحتفظ باسم حسابكم على Google. | ☑ 2026-12-23 (réponse de l'architecte à la question 5 : nom vidé à la création depuis C6, photo et jetons Google non gardés ; la phrase dit ce qui est vrai et répond à la ligne `recipients.google.data`, qui annonce que Google transmet le nom) |

Règles d'écriture : « Google » n'est jamais traduit ni translittéré (marque) ; en arabe, isolé dans `<bdi>` si nécessaire. Si le libellé imposé par Google en arabe diffère, il remplace celui de `authGoogle.continue` **et** de la page « Confidentialité ».

## Hors périmètre
- Ajouter Google à un compte déjà ouvert depuis C7 (« relier mon compte Google ») : non prévu. Le chemin existe déjà : le client ajoute son adresse (027-e), puis Google avec cette même adresse ouvre le même compte.
- Demander le numéro à Google, ou relier des rendez-vous par l'adresse Google : jamais.
- Fusion de deux comptes (un compte WhatsApp et un compte Google d'adresses différentes) : jamais (ADR 005).
- Proposer Google sur C3 (« Créer mon compte ») : non ; C3 garde son texte (code WhatsApp), le bouton mène à C6 où Google est proposé.
- Autres fournisseurs (Apple, Facebook) : non prévus (fiche 013).

## Questions au porteur
Aucune bloquante pour écrire le code ; les points à trancher sont dans « Questions ouvertes ».

## Décisions
- 2026-12-23, PO (décision 56) : travail placé dans un **sous-ticket du 027** plutôt qu'en élargissant le 013. Raison : le 013 reste un petit ticket sur P1 (étape 3, sans interrupteur), alors que le bouton du client vit sur C6, derrière `CLIENT_ACCOUNT_VISIBLE`, avec les règles du compte client (C7 sans numéro, rattachement par le numéro seul) ; il reprend la configuration du 013 sans la toucher.
- 2026-12-23, PO : **WhatsApp reste l'action principale de C6**, Google vient en secondaire (après le formulaire de code). Raison : seul le numéro WhatsApp prouvé montre les rendez-vous tout de suite (décision 35.3) ; mettre Google en premier, comme sur P1, mènerait la plupart des clients vers une page vide.
- 2026-12-23, PO : **ne dépend pas du 027-z et ne le bloque pas**. Le 013 attend le projet Google du porteur ; lier les deux retarderait tout le compte client. Le bloc Google n'apparaît qu'avec les clés Google **et** `CLIENT_ACCOUNT_VISIBLE` (CA2) : s'il est fusionné après le 027-z, il devient visible à sa fusion, après sa propre recette.
- 2026-12-23, PO, après les réponses de l'architecte (questions 1, 4, 5) : CA8 précisé (le refus `disallowed_useragent` d'un navigateur intégré s'affiche chez Google et ne revient pas sur C6 : constaté à l'essai, rien à coder) ; dernière phrase de `privacy.section.data.client.account` remplacée par « Avec Google, nous ne gardons pas le nom de votre compte Google. » (fr et ar), le nom d'un compte seulement client n'étant pas gardé ; CA1 complété de deux points proposés (aide Google masquée avec le formulaire e-mail, pas de bloc Google sur l'écran du code), en attente de la maquette C6 v3 validée par le porteur.

## Questions ouvertes
1. **Adresse Google déjà celle d'un compte professionnel** (architecte, pour confirmation ; pas de choix du porteur attendu). Recommandation PO : **même `User`, écrans séparés**, exactement comme le code par e-mail sur C6 (027-d, CA2, testé) : le professionnel qui passe par C6 avec Google arrive sur C7, qui montre ses propres rendez-vous de client (ceux pris avec son numéro prouvé), jamais ceux de ses clients ; dans l'autre sens, un client entré par Google sur C6 qui ouvre P1 arrive sur P2 (recette PO du 027-d, point 4 : pas d'écran intermédiaire). Raisons : une adresse = un compte (décision 34) ; Better Auth relie déjà une connexion Google à l'utilisateur de même adresse confirmée (ADR 005, complément 2) ; une règle différente pour Google que pour le code e-mail serait incompréhensible. À vérifier par l'architecte : que l'adresse d'arrivée (`callbackURL`) choisie sur C6 l'emporte bien sur celle de P1 pour un `User` qui a un `Professional`.

   **Réponse de l'architecte (2026-12-23) : confirmé, recommandation du PO retenue.** Vérifié dans le code du projet et dans le code de Better Auth **1.7.30** (version figée ; `dist/api/routes/callback.mjs`, `dist/oauth2/link-account.mjs`, `dist/oauth2/state.mjs`).
   - **L'adresse d'arrivée est celle de l'écran qui a lancé Google, jamais celle du compte.** `callbackURL`, `errorCallbackURL` (et `newUserCallbackURL`, qu'on ne pose pas) sont rangés dans l'état OAuth au moment du clic (`generateState`), puis relus au retour (`parseState`) ; le retour de Google redirige vers ce `callbackURL`, sans regarder si le `User` a un `Professional`. C6 passe `clientArrivalPath(retour)` (C7 ou une page du client, calculée **côté serveur** comme pour le code e-mail) ; P1 passe `/pro` ou `safeProReturnPath(retour)`. Ensuite, chaque écran applique sa propre garde, déjà en place : C7 (`requireClientAccountUser`) n'exige qu'une session, il montre donc au professionnel ses rendez-vous de client ; `/pro` mène un compte sans profil à P2 (`homePathOf`) ; P1 ouvert déjà connecté avec une adresse prouvée → P2 (`isClientOnlyAccount` faux). Exactement le comportement du code e-mail du 027-d. Ne **pas** poser `newUserCallbackURL` sur C6 (sinon un nouveau compte partirait ailleurs).
   - **Un seul `User`, sans second compte.** Au retour de Google, Better Auth cherche d'abord un compte Google déjà relié (`Account` `providerId = "google"`, `accountId = sub`), sinon le `User` de **la même adresse en minuscules** (`findUserByEmail(email.toLowerCase())`). Il relie alors Google à ce `User` (nouvelle ligne `Account`, aucun `User` créé) seulement si les trois conditions tiennent : Google dit l'adresse confirmée (`email_verified`, Google n'étant **pas** dans `trustedProviders`) ; l'adresse locale est prouvée (`requireLocalEmailVerified`, vrai par défaut) ; la liaison est permise (`accountLinking.enabled`, vrai par défaut ; `disableImplicitLinking`, faux par défaut). Sinon : refus `account_not_linked` → retour sur l'écran avec erreur, rien de créé. Les trois cas du CA5 remplissent ces conditions : compte client par code e-mail (`emailVerified` vrai), adresse ajoutée par 027-e (`changeEmail` la met à vrai), compte pro par Google ou par code (vrai). Un compte créé par WhatsApp garde son adresse provisoire `.invalid`, que Google ne renvoie jamais : pas de collision.
   - **Réglages à garder tels quels (fiche 013)** : ne pas mettre `google` dans `trustedProviders` ; ne pas toucher `accountLinking` ; garder `overrideUserInfoOnSignIn` et `accountLinking.updateUserInfoOnLink` à faux (défaut) : une connexion Google ne remplace jamais le nom déjà saisi sur P2 ni celui, vide, d'un compte client.
   - **Tests d'intégration** demandés au CA5 : vérifier le nombre de `User` (1) et la ligne `Account` créée, et que l'adresse d'arrivée suit l'écran (même `User` professionnel : C6 → `/mes-rendez-vous`, P1 → `/pro`). Aucun ADR : rien ne change dans l'ADR 005.
2. **Maquette C6 : ajout du bloc Google** (porteur, via le designer). Oui, la maquette a besoin d'un ajout, à faire valider par le porteur **avant** ce ticket : séparateur « ou », bouton Google à l'allure de Google, aide dessous, état d'erreur (refus chez Google, adresse non confirmée), en fr et ar, téléphone et ordinateur, 320 px à 200 %. Proposition par défaut à soumettre au porteur : **le bloc Google sous le formulaire WhatsApp et son lien « Recevoir plutôt un code par e-mail », WhatsApp gardant le seul bouton plein**. Le designer dit aussi s'il garde l'aide `googleHint` quand le formulaire e-mail est affiché (la même idée y est déjà dite par `clientLogin.emailHint`) ; le PO accepte qu'il n'en garde qu'une.
3. **Message « ce numéro a déjà son compte »** (PO ; **confirmé par le porteur le 2026-12-23 : oui**). Avec Google, un client qui avait déjà un compte par WhatsApp peut, d'un geste, ouvrir un second compte vide (adresse Google jamais ajoutée au premier) ; il bute ensuite sur « Ajouter mon numéro » (numéro pris). Le message neutre actuel (« Vérifiez-le, ou indiquez-en un autre ») l'enferme. Le texte du CA9 lui dit de se déconnecter et d'entrer par WhatsApp. Il ne dit rien de plus que le message actuel sur l'existence d'un compte pour ce numéro (le refus a déjà lieu avant tout code, ADR 005, point 4), et seulement à une personne connectée, dans la limite de débit. Le second compte vide reste, inoffensif ; le client peut le supprimer (027-c). Même piège déjà possible par le code e-mail (027-d) : le texte le règle aussi.
4. **Navigateur intégré de WhatsApp** (architecte). Google refuse la connexion dans certains navigateurs intégrés (« disallowed_useragent ») ; or le client arrive souvent sur C6 depuis un lien WhatsApp. À vérifier dans la documentation de Google le jour du ticket, avec la date. Recommandation PO : si c'est le cas, **ne rien cacher** ; le refus mène à `clientLogin.error.googleCancelled`, qui propose WhatsApp, et l'essai réel (CA12) le constate. Un texte dédié (« ouvrez dans votre navigateur ») seulement si l'essai montre que c'est fréquent : nouveau ticket alors.

   **Réponse de l'architecte (2026-12-23) : le refus existe ; recommandation du PO retenue (ne rien cacher, constater à l'essai), avec une correction : ce refus ne revient pas sur C6.** Sources consultées le 2026-12-23 : règles OAuth 2.0 de Google (https://developers.google.com/identity/protocols/oauth2/policies, partie « Use secure browsers » : une demande d'autorisation ne doit pas passer par un navigateur intégré contrôlé par une appli) ; annonce Google du 2021-06 (https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/ : les vues web Android `WebView` et iOS `WKWebView` reçoivent l'erreur `disallowed_useragent` ; les Custom Tabs d'Android et `SFSafariViewController` d'iOS sont acceptés) ; note d'un prestataire WhatsApp sur le navigateur intégré de Meta, mise à jour le 2025-11-18 (https://support.wati.io/en/articles/12867737-meta-introduces-in-app-browser-iab-experience-for-whatsapp).
   - **Quand le client y tombe.** Un lien écrit dans une conversation (le lien de réservation que le professionnel partage) s'ouvre dans le navigateur par défaut du téléphone : Google y marche. Le navigateur intégré de WhatsApp ne sert, d'après cette note, qu'aux **boutons de lien des modèles** (nos rappels et confirmations) et seulement pour un numéro à au moins 1 000 conversations par jour (notre numéro démarre plus bas) ; WhatsApp teste aussi l'ouverture de tous les liens dans l'appli (iPhone, octobre 2026, réglage facultatif). Rien ne dit si ce navigateur est une vue web (refusée) ou un onglet du navigateur (accepté) : **seul l'essai réel le dira** (CA12). L'appli Android du professionnel (Trusted Web Activity) tourne dans Chrome : Google y marche.
   - **Correction.** Avec `disallowed_useragent`, Google affiche **sa propre page d'erreur** (« Erreur 403 ») et ne renvoie **pas** vers notre `errorCallbackURL` : `clientLogin.error.googleCancelled` n'apparaît donc pas dans ce cas ; le client revient en arrière sur C6, où le formulaire WhatsApp reste l'action principale. Le CA8 reste juste pour un refus ou une annulation **chez Google** (retour `?error=access_denied`), pas pour ce cas-là (à préciser dans la recette par le PO).
   - **Recommandation** : ne rien cacher ni détecter dans la première version (repérer un navigateur intégré par son `User-Agent` n'est pas fiable). À l'essai CA12, ouvrir C6 depuis un bouton de rappel **et** depuis un lien de conversation, sur Android et sur iPhone, et noter le résultat dans cette fiche. Si le refus est fréquent : nouveau ticket (texte « ouvrez dans votre navigateur » ou bloc Google masqué quand C6 est ouvert depuis un rappel, par un paramètre de l'adresse du bouton, ce qui est fiable).
5. **Garder le nom donné par Google pour un compte seulement client** (architecte). Le nom ne sert à rien côté client (C7 ne l'affiche pas). Recommandation PO : **même portée que le 013 (nom et adresse), pour ne pas avoir deux configurations**, et le dire sur la page « Confidentialité » (CA10). Si l'architecte peut, sans seconde configuration, ne pas enregistrer le nom à la création d'un compte depuis C6, c'est mieux (on ne garde que ce qu'il faut, loi 09-08) ; le texte de `privacy.section.data.client.account` perd alors sa dernière phrase.

   **Réponse de l'architecte (2026-12-23) : oui, sans seconde configuration ; à faire.** On ne peut pas éviter que Google **envoie** le nom : la portée se règle une fois par fournisseur (`email profile openid` par défaut dans Better Auth 1.7.30 ; `scopes` passé au clic ne peut qu'**ajouter**), et P2 a besoin du nom. Mais on peut ne pas le **garder** :
   - **Nom** : crochet `databaseHooks.user.create.before` (celui qui met déjà l'adresse en minuscules) : pendant un retour de Google, `getOAuthState()` (exporté par `better-auth/api`) rend l'état signé du clic, dont `callbackURL` ; si ce chemin n'est pas dans `/pro` (donc C7 ou une page du client), le compte est créé avec `name: ""`, comme un compte créé par WhatsApp. Hors d'un retour Google (`getOAuthState()` nul), rien ne change. Fiabilité suffisante : l'état est signé, et le pire cas d'un état trafiqué est de garder ou non **son propre** nom.
   - **Photo** : Google envoie aussi l'adresse de la photo du profil (`picture` → `User.image`). Le produit ne l'affiche nulle part : `image: null` à chaque création, P1 comme C6 (à faire au 013).
   - **Jetons Google** : Better Auth range dans `Account` `accessToken`, `refreshToken` et `idToken` **en clair** ; l'`idToken` contient le nom, l'adresse et la photo. Rendo n'appelle jamais d'API Google après la connexion : crochets `databaseHooks.account.create.before` et `update.before` qui les mettent à `null` (P1 comme C6, à faire au 013). Sans cela, le nom resterait en base même pour un client.
   - **Conséquences** : la dernière phrase de `privacy.section.data.client.account` (« Avec Google, aussi le nom de votre compte Google. ») tombe (le PO ajuste le texte) ; `privacy.section.recipients.google.data` reste juste, puisqu'il dit ce que Google transmet. Un client entré par Google sur C6 qui devient professionnel plus tard trouve P2 sans nom prérempli : il le tape (accepté, cas rare). Tests d'intégration : compte créé depuis C6 → `name` vide, `image` nulle, jetons nuls ; depuis P1 → nom gardé, `image` et jetons nuls.

### Coder et tester sans les clés Google (architecte, 2026-12-23)
Oui : le 013 et le 027-g se codent, se testent et se fusionnent **avant** que le porteur crée le projet Google ; seul l'essai réel (013 CA7, 027-g CA12) attend ses clés. Rien de nouveau dans `.env.example` hors deux noms vides (`GOOGLE_CLIENT_ID=`, `GOOGLE_CLIENT_SECRET=`).
1. **Bouton caché sans clés** : une fonction `isGoogleLoginAvailable(env)` (vraie seulement si les deux variables sont non vides) décide à la fois du fournisseur dans `createAuth` (`socialProviders.google` absent sans clés), du bouton sur P1 et sur C6 (C6 : en plus `CLIENT_ACCOUNT_VISIBLE`), et de la route de retour (404 sans clés). Tests unitaires des deux cas.
2. **Une seule route ouverte** : `app/api/auth/[...all]/route.ts` ne sert que `GET /api/auth/callback/google` (404 pour le reste, règle de `auth.ts`). Le clic passe par une **action serveur** (`auth.api.signInSocial({ body: { provider: "google", callbackURL, errorCallbackURL } })`, puis `redirect(url)`) : marche sans JavaScript, `nextCookies()` pose le cookie d'état. Adresse de retour à déclarer chez Google : `<site>/api/auth/callback/google`, **la même pour P1 et C6**.
3. **Adresse non confirmée (CA6)** : `user.validateUserInfo` (présent dans 1.7.30) : si `source.method === "oauth"` et `user.emailVerified !== true` → `{ error: "google_email_unverified" }` ; Better Auth redirige alors vers `errorCallbackURL?error=google_email_unverified`, rien n'est créé (la création est dans une transaction). **Rendre `undefined` pour tout autre `source.method`** : le crochet est aussi appelé pour les comptes créés par code e-mail et par WhatsApp (adresse `.invalid` non confirmée), qu'il ne doit pas bloquer. L'écran traduit le paramètre `error` : `google_email_unverified` → `…googleUnverified` ; `ACCOUNT_DELETION_IN_PROGRESS` (crochet de session du 036) → `proAccount.deletionInProgress` ; toute autre valeur → `…googleCancelled` (jamais le code brut à l'écran).
4. **Tests d'intégration (`*.int.test.ts`, base réelle, aucun appel à Google)** : `createAuth` avec des clés factices (`test-client-id`). Dans le parcours par redirection, Better Auth 1.7.30 **décode** l'`id_token` reçu de `https://oauth2.googleapis.com/token` sans vérifier sa signature (`getUserInfo` → `decodeJwt`) : il suffit de remplacer `fetch` pour cette seule adresse (les autres passent) et d'y rendre `{ access_token, id_token, expires_in, token_type }`, l'`id_token` étant un JWT fabriqué par le test (`sub`, `email`, `email_verified`, `name`, `picture`). Parcours : `auth.api.signInSocial({ body, asResponse: true })` → lire `state` dans l'URL rendue et le cookie d'état ; puis `auth.handler(new Request(".../api/auth/callback/google?code=x&state=…", { headers: { cookie } }))` → vérifier l'adresse `Location` (C7, C6 avec `error=…`, `/pro`) et la base (`User`, `Account`, nom, jetons). Couvre : adresse confirmée, non confirmée, majuscules, les trois comptes existants du CA5, aucune fiche `Client` reliée (CA7), compte en cours de suppression. Si un jour Better Auth vérifie la signature dans ce parcours, ce test échouera franchement : on passera alors par l'option `getUserInfo` du fournisseur.
5. **Playwright** : la suite e2e tourne avec des clés factices (`GOOGLE_CLIENT_ID=e2e-not-a-real-client`, `GOOGLE_CLIENT_SECRET=e2e-not-a-real-secret`) : bouton présent ; au clic, `page.route("https://accounts.google.com/**")` intercepte la navigation vers Google (rien ne part), le test vérifie `client_id`, `redirect_uri` et la présence de `state`, puis ouvre `/api/auth/callback/google?error=access_denied&state=<state intercepté>` : Better Auth renvoie sur C6 (ou P1) avec l'erreur, l'encadré `role="alert"` s'affiche (CA8). Le cas « sans clés » est couvert par les tests unitaires du point 1 (pas de second serveur e2e). L'arrivée réussie sur C7 est couverte par le point 4 et par l'essai réel.

## Réalisation (développeur, 23/12/2026)

Ce qui a été fait, en reprenant le 013 sans toucher sa configuration (`trustedProviders`, `accountLinking`, `overrideUserInfoOnSignIn` inchangés ; refus de `email_verified=false`, `User.image` et jetons Google à null déjà en place) :
- **C6 (CA1, CA2, CA4)** : `isClientGoogleLoginVisible(env)` = clés Google **et** `CLIENT_ACCOUNT_VISIBLE`. Sous le formulaire visible et son lien de bascule : « ou », `GoogleContinueForm` (`authGoogle.continue`), puis l'aide `clientLogin.googleHint` reliée par `aria-describedby`, **seulement sous le formulaire WhatsApp** (absente sous le formulaire e-mail). Rien au second temps (code) ; « Changer de numéro » le ramène. WhatsApp reste le seul bouton plein. Le bloc est passé aux formulaires par deux nouvelles props, `phoneStepTrail` (`WhatsAppCodeFormView`) et `emailStepTrail` (`EmailCodeFormView`), rendues **hors** du formulaire du code, au premier temps seulement (enveloppe stable aux deux temps : le formulaire n'est pas recréé au passage au code).
- **Action `clientGoogleSignInAction`** : 404 sans clés ou interrupteur éteint ; adresses calculées côté serveur par `clientGoogleSignInTarget(retour)` : arrivée `clientArrivalPath(retour)` (C7 ou une page du client ; `/pro/…` ou un autre site → C7), échec sur C6 (formulaire WhatsApp, `retour` gardé). Départ commun avec P1 : `googleSignInDestination` (ex-code de l'action de P1, déplacé dans `google-sign-in.ts`), qui renvoie sur l'écran avec `?error=start_failed` si le départ ne peut pas être préparé. Pas de `newUserCallbackURL`.
- **Retour en erreur (CA6, CA8)** : `googleLoginErrorOf` (013) traduit `?error=` : `google_email_unverified` → `clientLogin.error.googleUnverified` ; `ACCOUNT_DELETION_IN_PROGRESS` → `proAccount.deletionInProgress` ; tout le reste → `clientLogin.error.googleCancelled`. Encadré `role="alert"` sous la phrase d'intro, au-dessus du formulaire WhatsApp ; jamais le code brut.
- **Nom non gardé (question 5)** : déjà fait au 013 (`keepsProviderName` : `callbackURL` hors `/pro` → `name: ""`) ; vérifié par les tests d'intégration du C6.
- **CA9** : sous-écran « Ajouter votre numéro » (`/mes-rendez-vous/ajouter-numero`) : `clientAccount.error.phoneHasAccount` à la place de `authCode.error.phoneTaken` ; P2 et P9 inchangés.
- **CA10** : page « Confidentialité » : avec `CLIENT_ACCOUNT_VISIBLE` allumé, `recipients.google.dataWithClientAccount` remplace `recipients.google.data`, la ligne `data.client.account` (texte du 027-g) s'ajoute après `data.client.5`, et la date devient `updatedOnWithClientAccount` (23 décembre 2026) ; interrupteur éteint : page du ticket 037 inchangée.
- **Textes** : `clientLogin.or`, `.googleHint`, `.error.googleCancelled`, `.error.googleUnverified`, `clientAccount.error.phoneHasAccount`, `privacy.updatedOnWithClientAccount`, `privacy.section.data.client.account`, `privacy.section.recipients.google.dataWithClientAccount` (fr et ar, textes exacts de la fiche).

### Fichiers modifiés
- `apps/web/src/auth/google.ts` (`isClientGoogleLoginVisible`), `google-sign-in.ts` (`googleSignInDestination`, `GOOGLE_START_FAILED`), `client-return-path.ts` (`clientGoogleSignInTarget`).
- `apps/web/src/app/(app)/(produit)/connexion/page.tsx`, `actions.ts` (`clientGoogleSignInAction`), `client-login-methods.tsx` (`googleTrail`).
- `apps/web/src/app/(app)/(produit)/pro/connexion/actions.ts` (P1 passe par `googleSignInDestination`, même comportement).
- `apps/web/src/auth-code/whatsapp-code-form.tsx` (`phoneStepTrail`), `email-code-form.tsx` (`emailStepTrail`).
- `apps/web/src/components/google-continue-form.tsx` (prop `describedBy`).
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/ajouter-numero/page.tsx` (CA9).
- `apps/web/src/privacy/privacy-page.tsx` (CA10).
- `packages/i18n/src/messages/{fr,ar}/clientLogin.json`, `clientAccount.json`, `privacy.json`.
- Tests : `auth/google.test.ts`, `auth/client-return-path.test.ts`, `app/(app)/(produit)/connexion/actions.test.ts`, `auth-code/step-trail.test.tsx` (nouveau), `privacy/privacy-texts.test.ts`, `auth/google.int.test.ts` (bloc C6 ; aide `accountWithPhoneThenEmail` extraite du test du 040-b) ; e2e `compte-client-google.spec.ts` et `captures-027g.spec.ts` (nouveaux), `helpers/google.ts` (nouveau : `interceptGoogle`, `interceptGoogleCounting`, `landOnGoogle`, sortis de `connexion-google.spec.ts`), `compte-client-email.spec.ts` (CA9 ; `emailHint` cherché en `exact`, l'aide Google le contient).

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/web test google.int.test.ts google.test.ts client-return-path.test.ts actions.test.ts step-trail.test.tsx privacy-texts.test.ts` ; e2e (après `pnpm --filter @rdv/web build:e2e`, depuis `e2e/`) : `E2E_PORT=3172 pnpm exec playwright test compte-client-google connexion-google compte-client-connexion compte-client-email confidentialite`.
3. Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-027g --project=chromium-phone-views-off --project=chromium-desktop-views-off` (« avant » = C6 du 027-d, `captures-027d`, inchangé sans les clés).
4. Sur l'appareil de test : **non vérifié sur appareil** ; l'essai réel avec un vrai compte Google (CA12, y compris depuis le navigateur intégré de WhatsApp) attend les clés Google du porteur.

### Points d'attention pour la revue
- **CA6, compte existant de la même adresse** : quand Google dit l'adresse non confirmée et qu'un `User` de cette adresse existe déjà (sans compte Google relié), Better Auth refuse la liaison **avant** notre crochet `validateUserInfo` (qui ne sert qu'à la création) : retour `?error=account_not_linked`, donc message `googleCancelled` (« n'a pas abouti… ») et non `googleUnverified`. Rien n'est relié ni ouvert (test d'intégration). Les autres cas (aucun compte, compte Google déjà relié) donnent bien `googleUnverified`. À confirmer par le PO à la recette.
- **État OAuth perdu** (retour de Google sans le cookie d'état) depuis C6 : `onAPIError.errorURL` du 013 renvoie sur **P1** avec le message d'échec, pas sur C6 (Better Auth ne peut plus savoir quel écran a lancé Google). Cas rare (autre navigateur, cookie effacé) ; inchangé ici.
- **Libellé pendant l'appui** : le bouton garde « Continuer avec Google » avec le rond qui tourne (composant commun du 013, comme P1) ; la planche 7a de la maquette montre « Connexion… ». Choix laissé à l'identique de P1.
- **027-z** : les clés `privacy.section.data.client.account` (avec le texte du 027-g) et `privacy.updatedOnWithClientAccount` existent désormais et ne s'affichent qu'avec `CLIENT_ACCOUNT_VISIBLE` ; le 027-z ajoute ses autres lignes à côté et peut reprendre la même condition (`isClientAccountVisible()` dans `privacy-page.tsx`) et changer cette date.
- Le séparateur « ou » et le bouton existent dans les deux formulaires (l'un caché par `hidden`) : les tests e2e filtrent sur le visible.
- `docs/tests.md`, partie 1.2 : boutons visés en `exact: true`, focus du titre du second temps attendu avant la saisie du code (`toBeFocused`, l'aide `waitForCodeStep` n'existe pas sur develop), `landOnGoogle` avant tout `goto`, aucun `waitForTimeout` (le test « hors ligne » vérifie qu'aucune action serveur n'est partie, puis qu'un appui en ligne part une seule fois).

### Corrections après la revue + QA (2026-12-23)
Les trois remarques mineures de la revue + QA sont corrigées ; le libellé pendant l'appui n'est pas touché (le PO le tranche).
1. **Encadré d'erreur Google rendu une seule fois.** Il n'est plus dans le titre commun : `ClientLoginMethods` reçoit `headingNotice` et ne le place que sous la phrase d'intro du formulaire affiché à l'arrivée (WhatsApp, ou e-mail avec `?moyen=email`). Le formulaire caché n'en a pas de copie : rien n'est annoncé une seconde fois à la bascule. Tests : `client-login-methods.test.tsx` (nouveau, un seul `role="alert"` dans les deux cas d'arrivée, aucun sans erreur) ; e2e CA8 de `compte-client-google` : un seul encadré dans `main`, aucun visible après la bascule vers l'e-mail.
2. **« Google » isolé en arabe** (maquette C6, 12.3). Nouvel utilitaire `isolateName` (`components/ui/isolated-name.tsx`) qui entoure chaque « Google » d'un `<bdi dir="ltr">` sans changer le texte. Appliqué au libellé du bouton commun (`GoogleContinueForm`, donc P1 et C6), à `clientLogin.googleHint` et aux encadrés `googleCancelled` / `googleUnverified` de C6, et à l'encadré `proLogin.error.googleCancelled` de P1 (même cas, hors C6 : signalé ici). En français, l'isolement est sans effet visible. Tests : `isolated-name.test.tsx` (nouveau) ; e2e CA8 fr/ar : `bdi[dir="ltr"]` « Google » dans le bouton, l'encadré et l'aide.
3. **Ligne Google de la page Confidentialité.** « professionnel ou client » seulement si `isClientGoogleLoginVisible` (clés Google **et** compte client ouvert), par `googleRecipientDataKey` (`privacy/privacy-recipients.ts`, nouveau) ; la date et la ligne du compte client restent sur `CLIENT_ACCOUNT_VISIBLE` seul. Tests : `privacy-recipients.test.ts` (nouveau : avec et sans clés, interrupteur allumé ou éteint) ; l'e2e CA10 reste valable (serveur avec clés factices).

Fichiers : `apps/web/src/components/ui/isolated-name.tsx` (+ test), `apps/web/src/components/google-continue-form.tsx`, `apps/web/src/app/(app)/(produit)/connexion/client-login-methods.tsx` (+ test), `apps/web/src/app/(app)/(produit)/connexion/page.tsx`, `apps/web/src/app/(app)/(produit)/pro/connexion/page.tsx`, `apps/web/src/privacy/privacy-recipients.ts` (+ test), `apps/web/src/privacy/privacy-page.tsx`, `e2e/tests/compte-client-google.spec.ts`.

Vérifications : `pnpm check` vert (domain 580, db 335, integrations 166, i18n 219, web 1 291, jobs 56, configuration 94 : 2 741 tests, 0 échec) ; `build:e2e` puis `compte-client-google`, `connexion-google` et `confidentialite` sur Chromium et WebKit, téléphone et ordinateur (avec leurs projets `views-off` pour `@client-account-on`) : 156 réussis, 0 échec. Captures de la partie 027-g refaites (36, rendu arabe inchangé à l'œil, « Google » bien placé).

Points d'attention :
- P1 a le même doublon d'encadré que C6 avait (`googleLead` passé aux deux formulaires de P1) : non corrigé ici, hors périmètre ; à reprendre dans un petit ticket si on le veut.
- `privacy.section.data.client.account` (« Avec Google, nous ne gardons pas… ») reste affichée avec `CLIENT_ACCOUNT_VISIBLE` seul, même sans les clés : même remarque que la ligne Google, à trancher avec le 027-z (il reprend ce texte).

## Revue + QA (23/12/2026)

**Verdict : vert.** Tous les CA vérifiables sans les clés du porteur sont tenus ; aucune remarque bloquante ; règles de sécurité du 013 intactes. Restent l'essai réel (CA12) et la recette PO.

Passe faite dans le worktree `rdv-pro-027g-qa`, branche `qa/027-g`, sur la tête `28ec224`.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types, build). Tests : domain 580, db 335, integrations 166, i18n 219, web 1271, jobs 56, plus 94 tests de configuration, soit 2 721. 0 échec.
- `pnpm --filter @rdv/web build:e2e` puis, avec `E2E_PORT=3173`, les specs `compte-client-google connexion-google compte-client-connexion compte-client-email confidentialite` sur tous les projets concernés (Chromium et WebKit, téléphone et ordinateur, et les serveurs `views-off` et `pro-whatsapp`) : **297 réussis, 3 sautés** (`test.skip` déjà présent dans `compte-client-connexion`, hors ticket), 0 échec.
- `compte-client-google --repeat-each=3` : **228/228 réussis**, aucun test instable.
- La suite e2e complète n'a pas été lancée (consigne) : c'est la CI qui la passera.
- Après les tests ajoutés par la QA : `client-return-path.test.ts` et `pro/connexion/actions.test.ts` passent (40/40) ; Prettier, ESLint et `tsc` sont propres.

### Critères d'acceptation
- **CA1** ✅. Ordre DOM et visuel : bouton WhatsApp, lien e-mail, « ou », Google, aide. Un seul bouton plein. Allure de Google : `#FFFFFF`, `#747775`, `#1F1F1F`, ≥ 48 px, même largeur que le bouton plein. Logo en `aria-hidden`. Aide reliée par `aria-describedby` et masquée avec le formulaire e-mail. Pas de bloc au second temps ; « Changer de numéro » le ramène. Vérifié par l'e2e fr/ar sur 4 projets, `step-trail.test.tsx` et les captures.
- **CA2** ✅. `isClientGoogleLoginVisible` (unitaire) commande à la fois la page et l'action (404 testé). C6 est en 404 sur le premier serveur, interrupteur éteint. Contre-épreuve faite.
- **CA3** ✅. Même `client_id`, même `redirect_uri` et même portée `openid email profile` que P1 (e2e). `auth.ts` n'est pas touché par le diff.
- **CA4** ✅. L'arrivée est C7, ou la page du client demandée par `?retour=`. Les adresses `/pro…`, d'un autre site ou malformées mènent à C7 (unitaire, cas ajoutés par la QA). Un client déjà connecté va sur C7 (e2e). Pas de `newUserCallbackURL`.
- **CA5** ✅. Intégration : compte par code e-mail (adresse en majuscules), compte WhatsApp puis adresse ajoutée (027-e), pro par Google sur P1, pro par code. À chaque fois : 1 `User`, 1 ligne `Account` Google, nom inchangé, arrivée selon l'écran.
- **CA6** ✅, avec la réserve du point ouvert 1 ci-dessous. Intégration : refus, aucun `User`, aucune session. E2E : encadré `googleUnverified`, jamais le code brut.
- **CA7** ✅. Intégration : aucune fiche `Client` reliée, `phoneNumber` nul. L'état « compte sans numéro » de C7 vient du 027-d, inchangé.
- **CA8** ✅. Intégration et e2e fr/ar : retour sur C6 avec `retour` gardé, encadré `role="alert"` sous l'intro, formulaire WhatsApp prêt à servir. Le cas `disallowed_useragent` relève du CA12.
- **CA9** ✅. E2E `compte-client-email` : `phoneHasAccount` sur « Ajouter votre numéro », aucun code envoyé. P2 et P9 gardent `phoneTaken` (lecture du code : la clé n'est changée que dans `ajouter-numero/page.tsx`).
- **CA10** ✅. Unitaire et e2e fr/ar, interrupteur allumé. Interrupteur éteint, la date du 19 décembre reste (`confidentialite.spec`). Les textes sont ceux de la fiche.
- **CA11** ✅, sauf la validation des captures par le porteur (36 captures comparées par la QA aux parties 6 et 7 de la planche : conformes, à l'écart près du point ouvert 3).
- **CA12** ⚠️ non vérifié : il attend les clés Google du porteur.

### Conditions de vérification
- Identité du produit : ✅.
- Police à 200 % et 320 px, fr et ar : ✅ (e2e et captures ; libellé sur deux ou trois lignes, logo carré).
- Hors ligne : ✅ (rien ne part, puis un seul départ une fois en ligne).
- États erreur et chargement : ✅ (double appui = un seul départ ; voir le point ouvert 3 pour le libellé).
- Valeurs extrêmes : adresse en majuscules ✅. Adresse très longue et nom Google vide ou très long : rien de tout cela ne s'affiche sur C6 et le nom n'est pas gardé, donc sans objet à l'écran ; pas de test dédié.
- Arabe en RTL : ✅ (ordre et axe en e2e, captures).
- Thème sombre : sans objet (C6 en `color-scheme: light`).
- Clavier : ordre du DOM vérifié ; lecteur d'écran réel non essayé.

### Sécurité
- **Redirection ouverte** : aucune. `clientGoogleSignInTarget` passe par `safeClientReturnPath` (027-a) : préfixe `/mes-rendez-vous`, ni `\`, ni `/..`, ni `%2e`, rien d'un autre site, ni contrôle ni non-ASCII, 300 caractères au plus. La QA a ajouté les cas `/\exemple.com`, `javascript:`, `/mes-rendez-vous/../pro`, `%2e%2e`, `/mes-rendez-vousX`, retour à la ligne et chaîne vide.
- **Adresses** : `callbackURL` et `errorCallbackURL` sont calculées côté serveur. Le formulaire n'envoie que `retour`, filtré.
- **404** : sans clés ou interrupteur éteint, l'action répond 404 avant tout appel à Better Auth (unitaire).
- **Réglages du 013** : `trustedProviders`, `accountLinking` et `overrideUserInfoOnSignIn` ne sont pas touchés ; `email_verified=false` est refusé ; l'image et les jetons sont nuls (intégration C6) ; CSP `form-action` et route unique inchangées.
- **P1** : comportement inchangé après la mise en commun de `googleSignInDestination`. Le code est déplacé tel quel ; P1 n'avait aucun test unitaire de son action, la QA l'a ajouté.
- **Journal** : rien de personnel (nom de l'erreur seulement, testé pour C6 et P1).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `connexion/page.tsx` : l'encadré d'erreur Google est rendu dans le titre commun, donc deux fois (formulaire WhatsApp montré, formulaire e-mail caché par `hidden`). Un seul est exposé à la fois. Un lecteur d'écran peut annoncer une seconde fois l'encadré quand le client passe à l'e-mail. Acceptable ; à revoir si l'essai au lecteur d'écran le montre.
- `privacy-page.tsx` : la ligne Google « professionnel ou client » dépend de `CLIENT_ACCOUNT_VISIBLE` seul, pas des clés Google. Elle annonce Google sans les clés, comme le faisait déjà la ligne du 013 pour le pro. C'est sans effet tant que les clés sont posées avant l'ouverture du compte client.
- Arabe : « Google » n'est pas isolé par `<bdi>` dans `googleHint`, les encadrés et le bouton (maquette 12.3). Le rendu des captures est correct (un seul mot latin, bien placé). À reprendre seulement si la relecture native (décision 55) le demande.
- Coordination 027-z : `privacy.section.data.client.account` porte désormais le texte du 027-g, qui remplace celui du 027-c. La fiche 027-z (point 4 des décisions) renvoie encore au tableau du 027-c : elle doit reprendre le texte du 027-g et la condition `isClientAccountVisible()`, et décider de la date (`updatedOnWithClientAccount`).

### Avis sur les points ouverts du développeur
1. **CA6 avec `account_not_linked` affiché `googleCancelled`** : **non bloquant**, et je recommande de garder ce choix. Better Auth rend aussi `account_not_linked` quand c'est l'adresse **locale** qui n'est pas prouvée (T013-07). Afficher alors « cette adresse Google n'est pas confirmée » serait faux. Le cas réel est très rare : un compte Gmail a toujours `email_verified` vrai. Rien n'est relié ni ouvert (intégration). Le PO tranche à la recette.
2. **État OAuth perdu ramène sur P1** : **non bloquant** (cas rare, réglage du 013), mais inexact depuis que C6 lance aussi Google. Ouvert en **BUG-026** (gravité mineure, piste : petit cookie d'origine ou page neutre, à faire trancher par l'architecte).
3. **Libellé pendant l'appui** : écart avec la maquette validée (12.4 et 12.6, point 5 : « Connexion… » `authCode.signingIn`). Le composant commun du 013 garde « Continuer avec Google » avec le rond, et P1 fait pareil. **Non bloquant** : le départ vers Google est quasi immédiat, `aria-busy` est posé et un second appui ne fait rien (testé). À faire acter par le designer et le PO à la recette : soit on garde le comportement commun et on corrige la maquette, soit on fait un petit ticket commun à P1 et C6.
4. **Recoupement Confidentialité avec 027-z** : **non bloquant**. Les clés sont conditionnelles et propres ; voir la remarque mineure « Coordination 027-z » (la fiche 027-z est à mettre à jour, conflit probable dans `privacy.json` et `privacy-page.tsx` à la fusion).

### Petites corrections faites par la QA
- (aucune dans le code du ticket)

### Tests ajoutés par la QA
- `apps/web/src/app/(app)/(produit)/pro/connexion/actions.test.ts` (nouveau). Il fixe le comportement de P1 après la mise en commun : 404 sans clés, `/pro` et P1 quel que soit l'interrupteur client, `retour` hors `/pro` ignoré, `start_failed` sur P1 sans rien de personnel au journal.
- `apps/web/src/auth/client-return-path.test.ts` : sept cas de redirection ouverte de plus pour `clientGoogleSignInTarget`.

### Contre-épreuves
Toutes annulées ensuite (`git diff` vide après chacune).
- `clientGoogleSignInTarget` qui prend `retour` brut → 5 échecs (`client-return-path.test.ts`, `actions.test.ts`).
- Condition « premier temps » retirée de `whatsapp-code-form.tsx` → échec de `step-trail.test.tsx` (« WhatsApp, second temps : aucun bloc »).
- `isClientGoogleLoginVisible` sans l'interrupteur → 2 échecs (`google.test.ts`, `actions.test.ts`).
- P1 : garde des clés retirée et `retour` brut → 2 échecs dans le nouveau `pro/connexion/actions.test.ts`.

### Non vérifié
- Essai réel avec un vrai compte Google (CA12), y compris depuis le navigateur intégré de WhatsApp : **non vérifié sur appareil**, il attend les clés du porteur.
- Arrivée réussie de bout en bout dans un navigateur (couverte en intégration seulement).
- Lecteur d'écran réel ; relecture native de l'arabe (décision 55).
- Suite e2e complète (la CI la passera).
- Validation des captures par le porteur.

## Recette PO (23/12/2026)

**Verdict : acceptée avec réserves.** Recette faite **sur dossier** : lecture de la fiche, des fichiers de textes `packages/i18n/src/messages/{fr,ar}/` (`authGoogle`, `clientLogin`, `clientAccount`, `privacy`) et d'un échantillon des 36 captures (téléphone, ordinateur et 320 px à 200 %, fr et ar ; états 1 à 7) comparé à la maquette C6, partie 12. **Non vérifié sur appareil.** **Essai réel CA12 en attente des clés Google du porteur.** La validation des captures par le porteur reste à obtenir (condition 3 de fusion).

### 1. Règles métier
- **WhatsApp action principale** (décision 35.3) : tenu. Seul bouton plein ; Google en secondaire sous le lien e-mail ; l'aide `googleHint` prévient avant le départ que les rendez-vous n'apparaissent qu'avec le numéro WhatsApp. Pas de bloc Google au second temps (capture 3).
- **Une adresse = un compte, aucun rattachement par l'adresse** (décision 34, CA5, CA7) : tenu (intégration, d'après la QA).
- **Adresse non confirmée refusée** (CA6) : tenu ; voir la décision 1 ci-dessous pour le texte.
- **Nom Google non gardé pour un compte client** : tenu (013, vérifié par les tests du C6) ; la page Confidentialité dit vrai.
- **CA9** `phoneHasAccount` sur « Ajouter votre numéro » seulement : conforme (capture 6).
- **CA10** : la page Confidentialité, interrupteur allumé, porte les textes de la fiche et la date du 23 décembre 2026 (capture 7). Écart de nommage accepté : au lieu de remplacer `privacy.section.recipients.google.data` et `privacy.updatedOn`, le développeur a ajouté `…google.dataWithClientAccount` et `privacy.updatedOnWithClientAccount`, choisis selon `CLIENT_ACCOUNT_VISIBLE` ; même effet visible, et la page reste celle du 037 interrupteur éteint (S-076).

### 2. Textes exacts
Comparés mot pour mot aux fichiers de traduction : `authGoogle.continue`, `clientLogin.or`, `.googleHint`, `.error.googleCancelled`, `.error.googleUnverified`, `clientAccount.error.phoneHasAccount`, `privacy.section.data.client.account`, `…recipients.google.dataWithClientAccount`, `privacy.updatedOnWithClientAccount` : **conformes en fr et en ar**, espaces insécables en place avant « : » et dans les guillemets. Vouvoiement, pas de point d'exclamation, pas de promesse. L'arabe reste compris dans la relecture native de la décision 55 (avant d'allumer `CLIENT_ACCOUNT_VISIBLE`).

### 3. Captures et maquette
Conformes aux planches 6 et 7 (parties 12.2 à 12.4) : ordre, allure Google (fond blanc, bord gris, « G » officiel), aide masquée avec le formulaire e-mail, encadré sous la phrase d'intro, formulaire WhatsApp prêt, 320 px à 200 % sans coupure ni défilement horizontal, ordinateur avec la carte centrée. Seul écart : le libellé pendant l'appui (décision 2 ci-dessous).

### 4. Décisions du PO
1. **CA6 : `account_not_linked` affiché `googleCancelled`, gardé.** Raisons : (a) Better Auth rend le même code quand c'est l'adresse **locale** qui n'est pas prouvée ; afficher « Cette adresse Google n'est pas confirmée » serait alors faux, alors que « n'a pas abouti » reste vrai dans les deux cas ; (b) le texte propose la sortie utile (code WhatsApp) ; (c) la règle de sécurité tient : rien de créé, relié ni ouvert ; (d) cas quasi impossible en usage réel (une adresse Gmail est toujours confirmée par Google). CA6 précisé ci-dessus ; S-077 complété dans `docs/sources.md`. Pas de ticket.
2. **Libellé pendant l'appui : option (a), la maquette suit P1.** Le bouton garde « Continuer avec Google » avec le rond qui tourne à la place du « G », `aria-busy="true"` et un seul départ sur double appui, comme P1 (013). Raisons : un même bouton doit se comporter pareil sur P1 et C6 ; le départ vers Google est quasi immédiat, le rond suffit à dire que l'appui est pris ; aucun effet sur l'usage ni sur la règle « un écran, une action ». Maquette `c6-compte-client.md` corrigée (12.4, 12.6 point 5, 12.7, historique). Ce n'est pas un changement à revalider par le porteur : l'écran affiché est celui de P1, déjà validé ; il est seulement signalé dans le rapport.

### 5. Réserves (déjà en cours, ne bloquent pas l'acceptation)
Corrigées par le développeur dans un autre worktree, à vérifier sur les captures refaites :
- encadré d'erreur Google rendu deux fois (formulaire e-mail caché) ;
- « Google » isolé par `<bdi>` en arabe (bouton, aide, encadrés) : vérifier sur la capture `ar-320px-200pc-4` la place du point final après « Google » dans `googleCancelled` ;
- ligne Google de la page Confidentialité conditionnée aussi aux clés Google.

### 6. Autres suites
- **027-z** : fiche mise à jour (texte du 027-g pour `privacy.section.data.client.account`, `privacy.updatedOnWithClientAccount`, ligne Google).
- **BUG-026** : relu ; gravité **mineure** confirmée (cas rare, rien de créé ni d'exposé, le client a un message et un chemin pour revenir) ; texte « Attendu » précisé (voir la fiche).
- **CA12** à noter dans cette fiche le jour de l'essai : C6 ouvert depuis un bouton de rappel et depuis un lien de conversation, Android et iPhone ; arrivée sur C7 « compte sans numéro » ; ajout du numéro puis rendez-vous visibles.

## PR

**Captures validées par le porteur le 2026-12-23** (« Oui, je valide ») : C6 avec Google, fr et ar, téléphone et ordinateur, cas d’erreur, Confidentialité.
