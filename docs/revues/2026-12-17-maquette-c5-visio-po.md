# Avis du product-owner — maquette C5 (visio) et boutons « Rejoindre la visio » (étape 6)

*Date : 2026-12-17. Auteur : product-owner. Avis fait **sur dossier** (lecture de la fiche `docs/design/maquettes/c5-visio.md`, des tickets 022, 022-b, 022-c, 022-d, 022-e, des textes déjà fixés de C1, C3, P3, C4, P6, des messages WhatsApp et de la page de présentation). Planche HTML non ouverte. Arabe : avis de sens et de forme seulement ; **la relecture par un locuteur natif reste à faire avant le code**.*

## Résumé

- **Textes fixés** (partie 3), avec une règle pour l'arabe : « فيديو » dans les boutons et les mots courts (comme le bouton du rappel, C1 et P3), « مكالمة الفيديو » dans les phrases (comme la page de présentation). « Raccrocher » = « مغادرة ».
- **Sept changements** par rapport aux propositions du designer (partie 2) ; le plus important : « Rien n'est enregistré. » devient « La visio n'est jamais enregistrée. » (la première phrase est fausse : le rendez-vous et les minutes de visio sont enregistrés).
- **« Je confirme » qui disparaît pendant la fenêtre** : sans effet sur le statut. Rejoindre la visio ne vaut pas confirmation (partie 1).
- **Les cinq questions au porteur** : oui aux cinq, avec une précision sur la 1 et la 4 (partie 4).
- **Périmètre** : rien ne sort de la première version ni ne contredit « ce que le produit ne fait pas » (partie 5). Une petite incohérence à corriger sur la page de présentation déjà livrée (bouton arabe de l'exemple), rattachée au 022-d.
- Textes reportés dans 022-c, 022-d, 022-e ; une ligne ajoutée au 037 (confidentialité) ; registre : S-047 à S-052, référence R15.

## 1. Réponses aux questions du designer

### Q1. Mot arabe de la visio — **deux formes, une règle** [P]
- **Boutons, étiquettes, titres courts (trois mots au plus)** : « فيديو » / « الفيديو ». Raisons : c'est déjà le mot du bouton du rappel (« الانضمام إلى الفيديو », fixé le 2026-12-16, ticket 021-c), du mode sous chaque heure de C1 (« فيديو ») et de P3. Le client appuie sur ce mot dans WhatsApp : il doit le retrouver tel quel sur la page.
- **Phrases** (la visio est le sujet ou l'objet : elle s'ouvre, elle n'est pas enregistrée, elle n'aura pas lieu) : « مكالمة الفيديو » (féminin). Raisons : seul, « الفيديو » se lit d'abord comme « une vidéo » (un clip) ; « الفيديو مفتوح » ou « انتهى الفيديو » font penser à une vidéo qu'on regarde. « مكالمة الفيديو » est déjà la forme de la page de présentation livrée (ticket 033 : « تُفتح مكالمة الفيديو… »).
- Conséquence sur l'accord : avec « مكالمة », verbes et adjectifs au féminin (« تُفتح », « مفتوحة »).

### Q2. « Raccrocher » = « مغادرة » — **accepté** [P]
Dans une salle à deux, le bouton fait sortir **soi seul** ; l'autre reste et peut attendre (`video.room.otherLeft`). « إنهاء المكالمة » (« terminer l'appel ») laisserait croire qu'on coupe la visio pour les deux. « مغادرة » est un nom d'action (sans genre), court, et c'est le verbe de la page qui suit (« غادرتم »). En français, « Raccrocher » reste : c'est le mot du téléphone, compris de tous.

### Q3. Formes neutres en genre — **acceptées, avec deux retouches**
Les noms du professionnel et du client sont des variables : en arabe, aucun verbe ni pronom ne doit s'accorder avec eux.
- `otherJoined` : « {nom} في الفيديو الآن » devient « {nom} معكم الآن في مكالمة الفيديو. » (« {nom} est avec vous… », sans verbe).
- `otherLeft` : forme proposée gardée (« في انتظار عودة {nom}… », nom d'action). En français, « a quitté » devient « n'est plus dans la visio » : la personne a pu perdre le réseau sans raccrocher ; on ne lui prête pas un geste qu'elle n'a peut-être pas fait.
- `waitingForOther` : « تلقائيًا » gardé (« عند وصوله » marquerait le masculin).
- `permissionHint` (ar) : « حتى تظهروا ويُسمع صوتكم » devient « حتى تظهر صورتكم ويُسمع صوتكم » (« pour que votre image apparaisse et que votre voix soit entendue ») : même sens que le français, sans nommer la personne.
- `cameraDenied` (ar) : sans le nom, comme proposé (« سيسمعكم {nom} » marquerait le masculin).

### Q4. Titre client « Votre visio » — **accepté** ; arabe « موعدكم عبر الفيديو » [P]
« عبر الفيديو » est déjà la forme de « En visio » (identité visuelle, page de présentation) ; « بالفيديو » est compris mais ne se trouve nulle part ailleurs.

### Q5. « Rien n'est enregistré. » — **changé en « La visio n'est jamais enregistrée. »** [P]
- Telle quelle, la phrase est **fausse** : le rendez-vous est enregistré, l'historique aussi, et les minutes de visio sont comptées par professionnel (`UsageEvent`, ticket 022-b). Un client attentif (ou un concurrent) pourrait le relever.
- La nouvelle phrase est vraie (ADR 003 : aucun enregistrement, garde-fou testé, critère 9 de la fiche) et c'est **mot pour mot** la promesse de la page de présentation livrée (« Elle n'est jamais enregistrée. »).
- Limite à dire sur la page « confidentialité » (ajoutée au ticket 037) : le service n'enregistre ni l'image ni le son ; il ne peut pas empêcher l'autre personne de filmer son propre écran. On ne l'écrit pas sur l'écran d'entrée : ce serait inquiéter pour un cas rare.

### Q6. « Je confirme » qui disparaît pendant la fenêtre — **sans effet sur le statut** [P]
- Le rendez-vous garde son statut : « Réservé » reste « Réservé », « Confirmé » reste « Confirmé ». Seul le bouton n'est plus montré sur C4.
- **Rejoindre la visio ne vaut pas confirmation** (pas de confirmation implicite). Raisons : la confirmation sert à rassurer le professionnel **avant** le rendez-vous ; à 15 minutes du début, il voit de toute façon le client arriver dans la salle. Et un statut qui change sans geste exprès du client brouille l'historique (S-024).
- Le bouton « Je confirme » **du rappel WhatsApp** reste valable jusqu'à l'heure de début (S-021, inchangé) : un client peut encore confirmer par là pendant la fenêtre. Pas de contradiction : la page C4 choisit une seule action principale, le serveur accepte toujours la réponse.
- « Annuler le rendez-vous » reste sur C4 (à contour) jusqu'à l'heure de début, comme S-023 côté professionnel.

## 2. Changements par rapport aux textes proposés

| Clé | Proposé | Fixé | Raison |
|---|---|---|---|
| `video.prejoin.notRecorded` | Rien n'est enregistré. / لا يُسجَّل أي شيء. | La visio n'est jamais enregistrée. / لا تُسجَّل مكالمة الفيديو أبدًا. | Q5 |
| `video.permissions.howTo` | …(souvent le cadenas à côté de l'adresse)… | …(souvent l'icône juste à côté de l'adresse)… ; « Pour les autoriser » devient « Pour changer cela » | Chrome n'affiche plus de cadenas depuis la version 117 (2023) : une icône de réglages le remplace [F] [R15]. Et la même phrase sert quand seule la caméra est refusée : « les » ne convenait pas. |
| `video.network.weak` | Coupez votre caméra pour mieux entendre. | Couper votre caméra peut améliorer le son. | Couper sa caméra allège surtout ce qu'on **envoie** ; cela aide l'autre à vous entendre plus que vous à l'entendre. Au conditionnel : pas de promesse. |
| `video.room.otherLeft` | {nom} a quitté la visio. | {nom} n'est plus dans la visio. | Q3 |
| `video.error.tooEarly.hint` | Revenez à ce moment-là avec le bouton… | Ajout de la phrase « page gardée ouverte » (si la question 4 est acceptée) | Sinon la phrase contredit l'écran, qui s'ouvre tout seul. |
| `video.error.serverUnavailable` | La visio ne répond pas… | Le service de visio ne répond pas… | C'est le service, pas la séance (qui n'a pas commencé). |
| `clientAppointment.videoNoInstall` (ar) | دون تثبيت أي شيء. | لا حاجة لتثبيت أي شيء. | La forme proposée est un bout de phrase sans verbe ni sujet. |

Clés supprimées : `video.retry` (on prend `common.retry`, existante) ; `video.opened` (même texte que `appointment.videoOpenNow` : une seule clé).

## 3. Textes fixés (2026-12-17, PO)

Écrits ici avec des espaces ordinaires ; dans les fichiers JSON, espaces insécables du français selon S-038. `{nom}` = nom de l'autre personne (nom de la réservation pour le client, nom affiché pour le professionnel, 022-b CA3). `{heure}` : avec `time.oneZone` côté client, sans mention côté professionnel (S-026).

### 3.1 Ticket 022-c — entrée et salle

| Clé | Français | Arabe |
|---|---|---|
| `video.pageTitle` *(onglet)* | Visio · {nom} | فيديو · {nom} |
| `video.prejoin.title` *(client)* | Votre visio | موعدكم عبر الفيديو |
| `video.prejoin.titlePro` | Visio avec {client} | فيديو مع {client} |
| `video.prejoin.back` *(pro)* | Retour au rendez-vous | العودة إلى الموعد |
| `video.prejoin.permissionHint` | Votre navigateur va demander l'accès à la caméra et au micro. Acceptez pour que {nom} vous voie et vous entende. | سيطلب منكم المتصفح الإذن باستعمال الكاميرا والميكروفون. اقبلوا حتى تظهر صورتكم ويُسمع صوتكم. |
| `video.prejoin.waitingPermission` | En attente de votre réponse… | في انتظار ردّكم… |
| `video.prejoin.preview` *(nom de l'aperçu)* | Votre image | صورتكم |
| `video.you` | Vous | أنتم |
| `video.prejoin.enter` | Entrer dans la visio | الدخول إلى الفيديو |
| `video.prejoin.entering` | Connexion… | جارٍ الاتصال… |
| `video.prejoin.notRecorded` | La visio n'est jamais enregistrée. | لا تُسجَّل مكالمة الفيديو أبدًا. |
| `video.room.title` *(titre caché)* | Visio avec {nom} | فيديو مع {nom} |
| `video.room.controls` *(nom du groupe)* | Commandes de la visio | أزرار مكالمة الفيديو |
| `video.room.mic.on` | Micro | الميكروفون |
| `video.room.mic.off` | Micro coupé | الميكروفون مغلق |
| `video.room.camera.on` | Caméra | الكاميرا |
| `video.room.camera.off` | Caméra coupée | الكاميرا مغلقة |
| `video.room.hangUp` | Raccrocher | مغادرة |
| `video.room.otherImage` *(nom de l'image)* | Image de {nom} | صورة {nom} |
| `video.room.waitingForOther` | En attente de {nom}. Restez sur cette page : la visio commence dès son arrivée. | في انتظار {nom}. ابقوا في هذه الصفحة: تبدأ مكالمة الفيديو تلقائيًا. |
| `video.room.otherJoined` *(annonce)* | {nom} a rejoint la visio. | {nom} معكم الآن في مكالمة الفيديو. |
| `video.room.otherLeft` | {nom} n'est plus dans la visio. Vous pouvez attendre son retour ici. | في انتظار عودة {nom} إلى مكالمة الفيديو. يمكنكم البقاء في هذه الصفحة. |
| `video.error.cameraDenied` | La caméra n'est pas autorisée. Vous pouvez entrer sans caméra : {nom} vous entendra. | الكاميرا غير مسموح بها. يمكنكم الدخول بالصوت فقط. |
| `video.audioOnly` | Entrer sans caméra | الدخول بالصوت فقط |
| `video.error.permissionsDenied` | Le micro et la caméra ne sont pas autorisés. Sans micro, {nom} ne pourra pas vous entendre. | الميكروفون والكاميرا غير مسموح بهما. بدون ميكروفون، لن يُسمع صوتكم. |
| `video.permissions.howTo` | Pour changer cela, ouvrez les réglages du site dans votre navigateur (souvent l'icône juste à côté de l'adresse), puis réessayez. | لتغيير ذلك، افتحوا إعدادات الموقع في المتصفح (غالبًا الرمز بجانب العنوان)، ثم أعيدوا المحاولة. |
| `video.enterAnyway` | Entrer quand même | الدخول رغم ذلك |
| `video.error.deviceUnavailable` | Votre caméra ou votre micro ne répond pas. Une autre appli l'utilise peut-être : fermez-la, puis réessayez. | الكاميرا أو الميكروفون لا يستجيب. ربما يستعمله تطبيق آخر: أغلقوه ثم أعيدوا المحاولة. |
| `video.left.title` | Vous avez quitté la visio | غادرتم مكالمة الفيديو |
| `video.left.text` *(client)* | Vous pouvez fermer cette page. | يمكنكم إغلاق هذه الصفحة. |
| `video.left.rejoin` | Revenir dans la visio | العودة إلى الفيديو |
| `common.retry` | *(existante)* Réessayer | *(existante)* إعادة المحاولة |

### 3.2 Ticket 022-e — réseau, navigateur, refus

| Clé | Français | Arabe |
|---|---|---|
| `video.network.weak` | Votre connexion est faible. Couper votre caméra peut améliorer le son. | اتصالكم ضعيف. إغلاق الكاميرا قد يحسّن الصوت. |
| `video.network.weakOther` | La connexion de {nom} est faible. Son image peut se figer. | اتصال {nom} ضعيف. قد تتوقف الصورة للحظات. |
| `video.network.reconnecting` | Connexion perdue. Reconnexion… | انقطع الاتصال. جارٍ إعادة الاتصال… |
| `video.error.connectionLost.title` | La connexion a été coupée | انقطع الاتصال |
| `video.error.connectionLost.text` | Vérifiez votre réseau, puis réessayez. | تحقّقوا من الشبكة ثم أعيدوا المحاولة. |
| bouton « Réessayer » | `common.retry` *(existante ; pas de clé `video.retry`)* | |
| `video.error.unsupportedBrowser.title` | Ouvrez ce lien dans Chrome ou Safari | افتحوا هذا الرابط في Chrome أو Safari |
| `video.error.unsupportedBrowser.text` | Ce navigateur ne permet pas la visio. Copiez le lien, puis collez-le dans Chrome ou Safari. | هذا المتصفح لا يدعم مكالمات الفيديو. انسخوا الرابط ثم ألصقوه في Chrome أو Safari. |
| `video.error.unsupportedBrowser.menuHint` | Ou cherchez « Ouvrir dans le navigateur » dans le menu de cette appli. | أو ابحثوا عن «فتح في المتصفح» في قائمة هذا التطبيق. |
| `video.copyLink` | Copier le lien | نسخ الرابط |
| `video.linkCopied` | Lien copié. Collez-le dans Chrome ou Safari. | تم نسخ الرابط. ألصقوه في Chrome أو Safari. |
| `video.error.tooEarly.title` | La visio n'est pas encore ouverte | لم تُفتح مكالمة الفيديو بعد |
| `video.error.tooEarly.text` | Elle ouvrira le {jour} à {heure}. | ستُفتح يوم {jour} على الساعة {heure}. |
| `video.error.tooEarly.hint` *(client, si la question 4 est acceptée)* | Si vous gardez cette page ouverte, la visio s'affichera ici à cette heure-là. Sinon, revenez avec le bouton « Rejoindre la visio » de votre rappel. | إذا أبقيتم هذه الصفحة مفتوحة، ستظهر مكالمة الفيديو هنا في ذلك الوقت. وإلا، عودوا عبر زر «الانضمام إلى الفيديو» في التذكير. |
| `video.error.tooEarly.hint` *(client, si la question 4 est refusée)* | Revenez à ce moment-là avec le bouton « Rejoindre la visio » de votre rappel. | عودوا في ذلك الوقت عبر زر «الانضمام إلى الفيديو» في التذكير. |
| annonce à l'ouverture | `appointment.videoOpenNow` *(pas de clé `video.opened`)* | |
| `video.error.ended.title` | Ce rendez-vous est terminé | انتهى هذا الموعد |
| `video.error.ended.text` | La visio n'est plus ouverte. | لم تعد مكالمة الفيديو مفتوحة. |
| `video.error.cancelled.title` | Ce rendez-vous a été annulé | تم إلغاء هذا الموعد |
| `video.error.cancelled.text` | La visio n'aura pas lieu. | لن تتم مكالمة الفيديو. |
| `video.error.roomFull.title` | Il y a déjà deux personnes dans cette visio | يوجد شخصان بالفعل في مكالمة الفيديو هذه |
| `video.error.roomFull.text` | Si vous l'avez ouverte sur un autre appareil, quittez-la d'abord, puis réessayez. | إن فتحتموها على جهاز آخر، غادروها أولًا ثم أعيدوا المحاولة. |
| `video.error.serverUnavailable` | Le service de visio ne répond pas pour le moment. Réessayez dans un instant. | خدمة الفيديو لا تستجيب حاليًا. أعيدوا المحاولة بعد قليل. |
| lien invalide, expiré, inconnu | page « lien plus valable » de C4 : clés `clientAppointment.linkExpired.*` (fixées le 2026-12-16), aucune nouvelle clé | |
| `clientAppointment.rebook` | *(existante)* Choisir un autre créneau | *(existante)* |

### 3.3 Ticket 022-d — boutons

| Clé | Français | Arabe |
|---|---|---|
| `clientAppointment.joinVideo` / `proAppointment.joinVideo` | Rejoindre la visio | الانضمام إلى الفيديو |
| `appointment.videoOpensAt` | La visio ouvrira à {heure}, sur cette page. | ستُفتح مكالمة الفيديو على الساعة {heure}، في هذه الصفحة. |
| `clientAppointment.videoNoInstall` | Rien à installer. | لا حاجة لتثبيت أي شيء. |
| `appointment.videoOpenNow` *(phrase et annonce)* | La visio est ouverte. | مكالمة الفيديو مفتوحة الآن. |
| `proAgenda.videoOpenNow` | Visio ouverte | الفيديو مفتوح |
| page de présentation, `section.clients.exampleJoin` (ar, **corrigé**) | *(inchangé)* Rejoindre la visio | الانضمام إلى الفيديو *(au lieu de « الانضمام إلى مكالمة الفيديو »)* |

Le dernier point : l'image d'exemple de la page de présentation (ticket 033, livré) montre le bouton du rappel ; son texte arabe doit être celui du vrai bouton (S-047). Correction d'une ligne, faite avec le 022-d.

## 4. Les cinq questions au porteur — recommandations

| Question | Recommandation | Précision |
|---|---|---|
| 1. Demande d'accès à la caméra et au micro dès l'arrivée, sans bouton en plus | **Oui** | Si l'architecte trouve un navigateur visé qui exige un appui (navigateur ouvert par WhatsApp, iPhone), le repli prévu par le designer (« Activer la caméra et le micro » à la place d'« Entrer ») s'applique **à ce navigateur seulement**, sans repasser par le porteur. |
| 2. Garder « Entrer dans la visio » | **Oui** | On ne montre pas l'image de quelqu'un sans qu'il l'ait vue d'abord : c'est aussi une question de respect (client chez lui, en tenue d'intérieur). |
| 3. « Je confirme » disparaît pendant la fenêtre | **Oui** | Sans effet sur le statut ; rejoindre ne vaut pas confirmation ; le bouton du rappel reste accepté jusqu'au début (partie 1, Q6). |
| 4. Page « trop tôt » qui s'ouvre seule à l'heure | **Oui** | Cas le plus courant : le rappel d'une heure avant arrive 45 minutes **avant** l'ouverture (S-005, S-006) ; beaucoup de clients appuieront tout de suite. Texte d'aide adapté (partie 3.2). |
| 5. « Raccrocher » sans confirmation | **Oui** | Raccrocher ne détruit rien ; « Revenir dans la visio » rattrape l'erreur tant que la visio est ouverte. Une confirmation gênerait dans l'autre cas fréquent : couper vite quand la séance est finie. |

Proposition par défaut pour le porteur : **oui aux cinq**.

## 5. Périmètre et « ce que le produit ne fait pas »

| Élément de la maquette | Périmètre de la V1 | Remarque |
|---|---|---|
| Entrée, salle à deux, trois commandes | Point 5 (« la visio s'ouvre en un geste depuis le rappel, sans rien installer ») | Ni discussion écrite, ni partage d'écran, ni enregistrement, ni groupe : conforme à la partie 13.4 de l'architecture. |
| Boutons « Rejoindre la visio » sur C4, P6 ; étiquette sur P5 | Point 5 ; ticket 022-d (CA1, CA3) | — |
| Pages d'erreur, « Copier le lien » | Point 5 et contexte d'usage (réseau instable, navigateur d'Instagram) | — |
| Page « trop tôt » qui s'ouvre seule | Point 5 | Petit confort, pas une fonction nouvelle. |
| Comptage des minutes | Décision 13.4 (plafond à fixer après le pilote) | Rien n'est montré ni facturé au client : conforme au point 4 de « ce que le produit ne fait pas ». |

- **Rien ne contredit** les quatre points de « ce que le produit ne fait pas » : pas de paiement, aucun texte propre à un métier (« visio », jamais « consultation » ni « séance »), pas d'annuaire, rien de facturé au client.
- **Télémédecine** : les textes restent neutres ; aucun ne présente la visio comme une consultation médicale. À garder ainsi dans les tickets suivants.
- **Ne pas ajouter** (pour mémoire, rien de tel n'est proposé) : minuteur de séance, avertissement « la séance va se terminer », coupure à la fin de la fenêtre (décision du PO au 022-b : une séance en cours n'est jamais coupée).

## 6. Ce qui reste à faire
- Designer : reporter les changements de la partie 2 dans la planche `c5-visio.html` (textes affichés) au moment de la validation.
- Architecte : faisabilité des questions 1 et 4 (déjà dans sa liste, partie 10 de la fiche).
- Relecture native de l'arabe : en particulier « مغادرة », « معكم الآن في مكالمة الفيديو », la règle « فيديو » / « مكالمة الفيديو ».
- Ticket 037 : phrase sur l'enregistrement (ajoutée à la fiche).
- Ticket 022-z : vérifier sur un vrai Chrome Android et Safari iPhone que « l'icône juste à côté de l'adresse » mène bien aux réglages du site.

## Sources
- [R15] 9to5Google, « Google is replacing Chrome's HTTPS lock icon », 2023-05-02 — https://9to5google.com/2023/05/02/chrome-https-lock-icon/ ; même information chez The Register, 2023-05-03 — https://www.theregister.com/2023/05/03/google_chrome_padlock/ — consultés par recherche le 2026-12-17 : à partir de Chrome 117 (septembre 2023), l'icône de cadenas de la barre d'adresse est remplacée par une icône de réglages (« tune ») ; sur iPhone, l'icône est retirée. Pages non relues en entier.
- S-005, S-006, S-021, S-023, S-024, S-026, S-038 du registre `docs/sources.md` ; ADR 003 ; tickets 021-c, 033.
