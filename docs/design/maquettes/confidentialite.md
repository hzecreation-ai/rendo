# Maquette — Page « Confidentialité » (ticket 037)

*Version 1 du 2026-12-19, rédigée par le designer. Statut : **à valider par le porteur** (structure, places des textes et des réglages). Textes : **proposés par le designer d'après la partie 9 de l'architecture et les décisions notées dans la fiche 037 ; texte définitif écrit par le product-owner** (CA1, recette PO requise) ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `confidentialite.html`. Sources : ticket 037 (CA1 à CA6 et ses décisions : visio S-050, état des messages, cookies `agendaView` et `rdv_client_deleted`, décision du porteur du 2026-12-18 sur `CONTACT_EMAIL`) ; `architecture.md` 5.3, 5.5, 7.0, 9.1 à 9.4 ; ticket 036 (copies de secours : 7 jours ; décision 51 : délai de 10 jours) ; `themes.md` partie 5 (identité du produit) ; `suppression-compte.md` (page publique sœur) ; `c2-vos-coordonnees.md` (mention et lien) ; `docs/tickets/LISEZMOI.md` (question 1 au porteur : responsable et contact).*

---

## 1. Problème
- **Un client** touche « Confidentialité » sous le formulaire de réservation, sur son téléphone, avant de donner son numéro : il veut savoir **en dix secondes** à qui va son numéro et si on peut l'effacer.
- **Un professionnel** (ou un parent, un patient) veut savoir ce que Rendo garde, et comment le faire corriger ou effacer.
- **Google Play et la CNDP** demandent une page publique, en HTML, qui nomme le responsable et un moyen de contact, et dit quelles données, pourquoi, où, combien de temps, et quels droits.
- Le nom du responsable et l'adresse de contact sont **publics** mais ne doivent **jamais être écrits dans le dépôt** (dépôt public, décision du porteur du 2026-12-18).

## 2. Proposition
- **Identité du produit** (crème, prune), jamais un thème : la page engage le produit, pas un professionnel (`themes.md`, partie 5). Adresse `/confidentialite`, en français et en arabe, sans compte.
- **En-tête** : logo (vers l'accueil) et lien de langue. **Ouverte depuis les Réglages** (adresse avec un paramètre, par exemple `?depuis=reglages`) : à la place du logo, un lien **« Retour aux réglages »**, parce que dans l'appli il n'y a pas de bouton « précédent » du navigateur.
- **Une colonne de lecture** (40 em au plus). Sur ordinateur, un **sommaire** à côté, qui reste visible et marque la partie en cours ; sur téléphone, le sommaire est une liste de liens sous « En bref ».
- **Ordre** (celui du CA2) :
  0. **Titre, date de mise à jour, une phrase** qui dit ce que contient la page.
  1. **En bref** : quatre phrases dans un encadré lilas (le minimum ; rien n'est vendu ; visio jamais enregistrée ; corriger ou effacer). Pour qui ne lira que ça.
  2. **Qui est responsable** : nom du responsable, adresse de contact, numéro de récépissé de la CNDP.
  3. **Les données que nous gardons**, en trois sous-parties : *si vous prenez rendez-vous* (client), *si vous êtes professionnel*, *ce que nous ne gardons jamais*.
  4. **Pourquoi nous les gardons** (finalités), en liste.
  5. **Où vont vos données** (destinataires et pays) : tableau sur ordinateur, une carte par service sur téléphone ; puis un encadré **« La visio »** (S-050) et la phrase sur l'état des messages WhatsApp.
  6. **Combien de temps** (durées), dont les copies de secours (7 jours).
  7. **Vos droits** : la phrase des quatre droits, puis *vous êtes client* / *vous êtes professionnel* (P11, lien « Comment supprimer votre compte » vers `/suppression-compte`), puis un encadré **« Écrivez-nous à {contact}. Nous répondons dans les 10 jours. »**
  8. **Cookies** : seulement les nécessaires, chacun avec sa raison et sa durée.
- **Pied** : « Supprimer votre compte », « Accueil », « Rendo ».
- **Aucune action principale** : page d'information (architecture 7.0). Les liens sont des liens, jamais des boutons pleins.
- **Les places réservées à l'étape 9** (compte client : adresse e-mail facultative, durée du compte client, suppression depuis « Mes rendez-vous ») sont marquées en jaune ; elles s'ajouteront avec les tickets 027.

### 2.1 Les trois valeurs qui viennent de réglages (jamais écrites dans le code ni dans le dépôt)
| Valeur affichée | Réglage du site (nom proposé, à confirmer par l'architecte) | Qui la saisit | Si le réglage est vide |
|---|---|---|---|
| Nom du responsable `{controllerName}` | `PRIVACY_CONTROLLER_NAME` | Le porteur, dans Render | **Production** : le site refuse de démarrer (la page serait fausse). Local et tests : un nom fictif (« Exemple SARL »). |
| Adresse de contact `{contact}` | `CONTACT_EMAIL` (décision du porteur du 2026-12-18) | Le porteur, dans Render ; son adresse actuelle pour l'instant, puis `contact@rendo.ma` | Idem ; même valeur que la page `/suppression-compte` (une seule source). |
| Numéro de récépissé de la CNDP `{cndpReceipt}` | `CNDP_RECEIPT` | Le porteur, quand il l'aura | La ligne **disparaît** (on n'écrit rien de faux en attendant). |

Les textes contiennent les repères `{controllerName}`, `{contact}`, `{cndpReceipt}` ; le code les remplit. L'adresse s'affiche comme un lien `mailto:`, de gauche à droite.

### 2.2 La date de mise à jour
Écrite **avec le texte** (dans les fichiers de traduction, clé `privacy.updatedAt`), changée par le PO à chaque modification du texte. Jamais la date de fabrication du site (elle changerait à chaque mise en ligne sans que le texte change).

## 3. Justification
- **« En bref » en premier** : la plupart des visiteurs viennent du formulaire et veulent une réponse tout de suite ; les quatre phrases suffisent à la majorité.
- **Séparer client et professionnel** : chacun trouve sa partie sans lire celle de l'autre ; le client n'a pas à lire le mot « métier » ou « abonnement ».
- **Sommaire** : la page est longue (surtout en arabe) ; il permet d'aller droit à « Vos droits » ou « Cookies ».
- **Cartes sur téléphone** : un tableau à trois colonnes ne tient pas à 360 px sans défilement de côté.
- **Encadré « Écrivez-nous »** : c'est l'action la plus utile de la page ; il se repère sans être un bouton (règle : page d'information, pas d'action principale).
- **« Retour aux réglages » depuis l'appli** : sinon le professionnel reste bloqué sur la page dans l'appli Android ou l'iPhone (pas de barre du navigateur).
- **Mêmes repères que la page de suppression** : une seule source pour l'adresse de contact et la durée des copies de secours (déjà demandé par `suppression-compte.md`).

## 4. Action principale
Aucune (page d'information, architecture 7.0). Liens : sommaire, `mailto:` vers le contact, « Comment supprimer votre compte », langue, retour.

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal, ordinateur | Sommaire à côté, sept parties | 1a |
| Téléphone, ouverte depuis un formulaire ou la page de présentation | Logo en haut, sommaire en liste | 2b, 2c |
| Téléphone, ouverte depuis les Réglages (appli) | « Retour aux réglages » à la place du logo | 2a |
| Arabe | De droite à gauche, logo arabe, adresse e-mail de gauche à droite | 2b |
| Récépissé CNDP pas encore saisi | Ligne absente | 1a (note) |
| Réglage `CONTACT_EMAIL` ou `PRIVACY_CONTROLLER_NAME` absent en production | Le site ne démarre pas (erreur claire dans le journal de Render) | — |
| Valeurs très longues | Nom du responsable long, adresse longue : passent à la ligne (`overflow-wrap: anywhere`) | — |
| Texte long en arabe | Interligne 1,75, colonne de 40 em, sommaire | 2b |
| Police à 200 %, 320 px | Une colonne, lien de langue sous le logo, mots longs coupés par un trait d'union | 2d |
| Chargement | Page rendue à l'avance, légère : pas d'état de chargement | — |
| Hors ligne | Page « hors ligne » (ticket 023), comme les autres pages | — |
| Vide, erreur | Sans objet | — |

## 6. Clavier et lecteur d'écran
- Un lien d'évitement « Aller au contenu » en premier (la page a un sommaire avant le texte sur ordinateur).
- Ordre : logo (ou « Retour aux réglages ») → langue → sommaire → titre (`h1`) → parties (`h2`), sous-parties (`h3`) → pied.
- Sommaire : `nav` nommée « Sur cette page » ; la partie en cours porte `aria-current="true"` ; chaque lien envoie le focus sur le titre de sa partie.
- Tableau : `th scope="col"` pour les colonnes, `th scope="row"` pour le nom du service ; sur téléphone, une liste de définitions (`dl`).
- Adresse e-mail et repères latins isolés (`<bdi>`, `dir="ltr"`) en arabe ; `lang` et `hreflang` sur le lien de langue.
- `<title>` : « Confidentialité · Rendo » / « الخصوصية · روندو ».

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** (`data-theme="brand"`), avec le test « pas de thème de professionnel » (ADR 007), même pour un professionnel connecté.
- **Contrastes** (valeurs de `identite-du-produit.md`, formule WCAG 2) : texte `#2A1830` sur crème 14,7:1 et sur blanc 16,5:1 ; texte secondaire `#5E4F63` 6,7:1 sur crème ; liens prune `#5B2A63` 9,5:1 sur crème, 10,7:1 sur blanc ; « En bref » : texte `#2A1830` sur lilas `#EFE4F0` 13,4:1 (lilas pâle déjà utilisé, `identite-du-produit.md`), coches prune 8,7:1 ; focus prune 9,5:1 ; bords des cartes décoratifs. Aucune couleur nouvelle.
- **Polices** : titres en Fraunces (français) ou Noto Naskh Arabic (arabe), texte en police du système (comme les autres pages du produit).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 % et 320 px** : une colonne, aucun défilement horizontal ; sur ordinateur, sous 56 em, le sommaire passe au-dessus du texte.

## 8. Critères d'acceptation (pour le développeur)
1. `/confidentialite` répond 200 sans session, en `fr` et en `ar` (même adresse, langue par cookie et lien de langue, comme les autres pages communes), en HTML ; `data-theme="brand"` même pour un professionnel connecté.
2. La page contient, dans cet ordre : titre, date (`privacy.updatedAt`), phrase d'introduction, « En bref », puis sept parties `h2` (responsable, données, finalités, destinataires, durées, droits, cookies), chacune avec un `id` stable pour le sommaire.
3. `{controllerName}` et `{contact}` viennent des réglages `PRIVACY_CONTROLLER_NAME` et `CONTACT_EMAIL` (aucune valeur réelle dans le dépôt : test qui cherche l'adresse fictive des tests et aucune autre adresse dans les fichiers de traduction) ; en production, l'absence de l'un des deux empêche le démarrage ; `{contact}` est un lien `mailto:`.
4. `CNDP_RECEIPT` vide → la ligne du récépissé n'est pas rendue ; rempli → « récépissé n° {cndpReceipt} ».
5. Ordinateur (≥ 56 em) : sommaire à côté du texte, collant ; téléphone : sommaire sous « En bref » ; destinataires en tableau sur ordinateur, en cartes (`dl`) sur téléphone.
6. Avec le paramètre « depuis les Réglages », l'en-tête montre « Retour aux réglages » (vers `/pro/reglages`) au lieu du logo.
7. Liens vers la page (CA3) : C2 (dans la mention), C1 (pied), P1 (pied), page de présentation (pied), `/suppression-compte` (pied), P9 (ligne « Confidentialité » du groupe « Préférences », valeur « Les données que Rendo garde », adresse avec le paramètre des Réglages) ; libellé `common.privacy` partout.
8. Page indexable en production (pas de `noindex`) ; `<link rel="alternate" hreflang>` si l'arabe a sa propre adresse (choix de l'architecte).
9. À 320 px et police à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé ; axe sans violation critique ou sérieuse dans les deux langues ; Playwright : page servie et liens présents depuis chaque écran cité (CA6).

## 9. Textes proposés (le PO écrit le texte final ; arabe à faire relire par un locuteur natif)

Les clés suivent `privacy.section.*` (fiche 037). Les phrases sont courtes (15 mots au plus) et au vouvoiement.

| Clé | Français | Arabe |
|---|---|---|
| `privacy.pageTitle` | Confidentialité · Rendo | الخصوصية · روندو |
| `privacy.title` | Confidentialité | الخصوصية |
| `privacy.updatedAt` | Mise à jour le {date}. | آخر تحديث في {date}. |
| `privacy.intro` | Cette page dit quelles données Rendo garde, pourquoi, où elles vont, et comment les faire corriger ou effacer. | تبيّن هذه الصفحة البيانات التي يحتفظ بها Rendo، ولماذا، وإلى أين تذهب، وكيف يمكنكم تصحيحها أو حذفها. |
| `privacy.backToSettings` | Retour aux réglages | العودة إلى الإعدادات |
| `privacy.toc.title` | Sur cette page | في هذه الصفحة |
| `privacy.skipToContent` *(lien d'évitement, visible au focus ; reprendre une clé commune si elle existe)* | Aller au contenu | الانتقال إلى المحتوى |
| `privacy.summary.title` | En bref | باختصار |
| `privacy.summary.minimum` | Nous gardons le minimum pour vos rendez-vous. | نحتفظ بالحد الأدنى اللازم لمواعيدكم. |
| `privacy.summary.noSale` | Rien n'est vendu ni utilisé pour de la publicité. | لا نبيع أي شيء ولا نستعمله للإشهار. |
| `privacy.summary.noRecording` | Les visios ne sont jamais enregistrées. | مكالمات الفيديو لا تُسجَّل أبدًا. |
| `privacy.summary.rights` | Vous pouvez faire corriger ou effacer vos données. | يمكنكم طلب تصحيح بياناتكم أو حذفها. |
| `privacy.section.controller.title` *(sommaire : « Qui est responsable »)* | Qui est responsable | من المسؤول |
| `privacy.section.controller.editor` | Rendo est édité par {controllerName}. | يُصدر Rendo من طرف {controllerName}. |
| `privacy.section.controller.contact` | Pour toute question sur vos données, écrivez à {contact}. | لأي سؤال عن بياناتكم، راسلونا على {contact}. |
| `privacy.section.controller.cndp` | Déclaration auprès de la CNDP : récépissé n° {cndpReceipt}. | تصريح لدى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي: وصل رقم {cndpReceipt}. |
| `privacy.section.data.title` *(sommaire : « Les données gardées »)* | Les données que nous gardons | البيانات التي نحتفظ بها |
| `privacy.section.data.client.title` | Si vous prenez rendez-vous | إذا كنتم تحجزون موعدًا |
| `privacy.section.data.client.items` | Le nom que vous donnez et votre numéro WhatsApp. / Vos rendez-vous : jour, heure, visio ou sur place, et leur état (réservé, confirmé, annulé). / Votre réponse au rappel, et si nos messages WhatsApp ont été envoyés, reçus ou lus. « Lu » dépend de votre réglage de confirmation de lecture dans WhatsApp. / Le fuseau horaire de votre téléphone. | الاسم الذي تقدّمونه ورقم واتساب الخاص بكم. / مواعيدكم: اليوم والساعة، فيديو أو حضوريًا، وحالتها (محجوز، مؤكَّد، ملغى). / جوابكم على التذكير، وهل أُرسلت رسائل واتساب أو وصلت أو قُرئت. تتوقف «قُرئت» على إعداد تأكيد القراءة لديكم في واتساب. / المنطقة الزمنية لهاتفكم. |
| `privacy.section.data.pro.title` | Si vous êtes professionnel | إذا كنتم مهنيين |
| `privacy.section.data.pro.items` | Votre nom affiché, votre métier, votre adresse e-mail et votre numéro WhatsApp. Ce numéro sert à vous connecter ; vos clients ne le voient jamais. / Votre langue, vos créneaux et votre thème. / Le nombre de vos messages WhatsApp et la durée de vos visios. / Les appareils où vous avez activé les notifications. | اسمكم المعروض ومهنتكم وبريدكم الإلكتروني ورقم واتساب الخاص بكم. يُستعمل هذا الرقم لتسجيل دخولكم، ولا يراه زبائنكم أبدًا. / لغتكم وأوقاتكم المتاحة ومظهركم. / عدد رسائل واتساب ومدة مكالمات الفيديو. / الأجهزة التي فعّلتم عليها الإشعارات. |
| `privacy.section.data.never.title` | Ce que nous ne gardons jamais | ما لا نحتفظ به أبدًا |
| `privacy.section.data.never.items` | Le contenu des visios : ni image ni son. / Le motif des rendez-vous et les notes de séance. / Un mot de passe ou une adresse postale. | محتوى مكالمات الفيديو: لا صورة ولا صوت. / سبب المواعيد وملاحظات الحصص. / كلمة مرور أو عنوان بريدي. |
| `privacy.section.purposes.title` *(sommaire : « Pourquoi »)* | Pourquoi nous les gardons | لماذا نحتفظ بها |
| `privacy.section.purposes.items` | Réserver un créneau et l'afficher dans l'agenda du professionnel. / Envoyer les rappels et les messages d'annulation sur WhatsApp. / Ouvrir la visio du rendez-vous. / Vous connecter avec un code. / Prévenir le professionnel quand un client réserve, confirme ou annule. / Compter l'usage compris dans l'abonnement du professionnel. / Protéger le service contre les abus. | حجز موعد وإظهاره في جدول مواعيد المهني. / إرسال التذكيرات ورسائل الإلغاء عبر واتساب. / فتح مكالمة الفيديو الخاصة بالموعد. / تسجيل دخولكم برمز. / تنبيه المهني عندما يحجز زبون أو يؤكد أو يلغي. / احتساب الاستعمال المشمول في اشتراك المهني. / حماية الخدمة من الاستعمال المسيء. |
| `privacy.section.recipients.title` *(sommaire : « Où elles vont »)* | Où vont vos données | إلى أين تذهب بياناتكم |
| `privacy.section.recipients.col.service` / `.col.data` / `.col.where` | Service / Ce qu'il reçoit / Où | الخدمة / ما تتلقاه / أين |
| `privacy.section.recipients.render` | Le site et la base de données : tout ce qui est décrit ci-dessus. — Allemagne (Francfort, Union européenne) | الموقع وقاعدة البيانات: كل ما سبق وصفه. — ألمانيا (فرانكفورت، الاتحاد الأوروبي) |
| `privacy.section.recipients.meta` | Le numéro, le nom du professionnel, le jour et l'heure, pour les rappels et les codes. — {pays à préciser par le PO} | الرقم واسم المهني واليوم والساعة، من أجل التذكيرات والرموز. — {…} |
| `privacy.section.recipients.livekit` | L'image et le son de la visio, pendant qu'elle a lieu, et sa durée. — Société américaine ; serveur le plus proche de vous | صورة مكالمة الفيديو وصوتها أثناء إجرائها، ومدتها. — شركة أمريكية؛ أقرب خادم إليكم |
| `privacy.section.recipients.resend` | L'adresse e-mail, pour envoyer un code de connexion. — États-Unis | البريد الإلكتروني، لإرسال رمز الدخول. — الولايات المتحدة |
| `privacy.section.recipients.google` | Seulement si le professionnel choisit « Continuer avec Google » : son nom et son adresse e-mail. — États-Unis | فقط إذا اختار المهني «المتابعة باستخدام Google»: اسمه وبريده الإلكتروني. — الولايات المتحدة |
| `privacy.section.recipients.push` | Les notifications du professionnel, chiffrées. — {à préciser par l'architecte} | إشعارات المهني، مشفّرة. — {…} |
| `privacy.section.recipients.video.title` | La visio | مكالمة الفيديو |
| `privacy.section.recipients.video.text` | Elle n'est jamais enregistrée, ni l'image ni le son. Rendo compte seulement sa durée. Rendo ne peut pas empêcher l'autre personne de filmer son propre écran. | لا تُسجَّل أبدًا، لا الصورة ولا الصوت. يحتسب Rendo مدتها فقط. لا يستطيع Rendo منع الطرف الآخر من تصوير شاشته. |
| `privacy.section.recipients.whatsappStatus` | Le professionnel voit l'état des messages WhatsApp envoyés à son client (envoyé, reçu, lu) et sa réponse au rappel. | يرى المهني حالة رسائل واتساب المرسلة إلى زبونه (أُرسلت، وصلت، قُرئت) وجوابه على التذكير. |
| `privacy.section.retention.title` | Combien de temps | المدة |
| `privacy.section.retention.items` | Les rendez-vous et les fiches des clients : tant que le professionnel garde son compte, ou jusqu'à ce qu'il les efface. / Le compte d'un professionnel : jusqu'à sa suppression. Tout est alors effacé dans l'heure. / Les liens personnels du rappel : ils ne marchent plus après le rendez-vous. / Les codes de connexion : {durée}. / Les journaux techniques : {durée}. / Les copies de secours de notre hébergeur : effacées au bout de 7 jours. | المواعيد وبطاقات الزبائن: ما دام المهني يحتفظ بحسابه، أو إلى أن يحذفها. / حساب المهني: إلى حين حذفه. يُحذف كل شيء حينها خلال ساعة. / الروابط الشخصية في التذكير: تتوقف بعد الموعد. / رموز الدخول: {…}. / السجلات التقنية: {…}. / النسخ الاحتياطية لدى مستضيفنا: تُحذف بعد 7 أيام. |
| `privacy.section.rights.title` | Vos droits | حقوقكم |
| `privacy.section.rights.intro` | Vous pouvez demander à voir vos données, les faire corriger, vous opposer à leur usage ou les faire effacer. | يمكنكم طلب الاطلاع على بياناتكم أو تصحيحها أو الاعتراض على استعمالها أو حذفها. |
| `privacy.section.rights.client.title` / `.text` | Vous êtes client / Demandez-le au professionnel : il peut corriger ou effacer votre fiche dans Rendo. Vous pouvez aussi nous écrire. | إذا كنتم زبناء / اطلبوا ذلك من المهني: يمكنه تصحيح بطاقتكم أو حذفها في Rendo. ويمكنكم أيضًا مراسلتنا. |
| `privacy.section.rights.pro.title` / `.text` | Vous êtes professionnel / Corrigez votre nom et votre métier dans Réglages, puis « Votre compte ». Vous pouvez aussi y supprimer votre compte. | إذا كنتم مهنيين / صحّحوا اسمكم ومهنتكم في «الإعدادات» ثم «حسابكم». ويمكنكم أيضًا حذف حسابكم من هناك. |
| `privacy.section.rights.deletionLink` | Comment supprimer votre compte | كيف تحذفون حسابكم |
| `privacy.section.rights.contact` | Écrivez-nous à {contact}. Nous répondons dans les 10 jours. | راسلونا على {contact}. نجيب خلال 10 أيام. |
| `privacy.section.cookies.title` | Cookies | ملفات تعريف الارتباط |
| `privacy.section.cookies.intro` | Rendo n'utilise que les cookies nécessaires à son fonctionnement. Aucun cookie de publicité ni de mesure d'audience. | لا يستعمل Rendo إلا ملفات تعريف الارتباط الضرورية لعمله. لا شيء للإشهار ولا لقياس عدد الزوار. |
| `privacy.section.cookies.items` | Votre session, pour garder votre connexion ouverte. / La langue choisie. / Votre réservation, gardée une heure au plus pour afficher sa confirmation. / Pour le professionnel : l'affichage de l'agenda choisi sur cet appareil, gardé un an. / Pour le professionnel : le nom du client qu'il vient de supprimer, gardé une minute au plus pour afficher la confirmation, puis effacé. | جلستكم، لإبقاء دخولكم مفتوحًا. / اللغة المختارة. / حجزكم، يُحتفظ به ساعة على الأكثر لعرض تأكيده. / للمهني: طريقة عرض جدول المواعيد المختارة على هذا الجهاز، يُحتفظ بها سنة. / للمهني: اسم الزبون الذي حذفه للتو، يُحتفظ به دقيقة على الأكثر لعرض التأكيد، ثم يُحذف. |
| `privacy.footer.deleteAccount` / `.home` | Supprimer votre compte / Accueil | حذف حسابكم / الصفحة الرئيسية |
| `common.privacy` *(existant ; liens des autres écrans)* | Confidentialité | الخصوصية |
| `proSettings.privacy` / `.hint` *(ligne de P9)* | Confidentialité / Les données que Rendo garde | الخصوصية / البيانات التي يحتفظ بها Rendo |

Dans les textes arabes, « Rendo », les noms de services et l'adresse e-mail sont isolés (`<bdi>`). Les listes (`items`) sont une clé par élément dans le code (le « / » ne sert qu'à ce tableau).

## 10. Questions et points pour l'équipe
- **Porteur — question 4** : le **nom affiché comme responsable** (question 1 de `docs/tickets/LISEZMOI.md`, encore ouverte ; l'adresse est déjà choisie). *Par défaut : le nom de ta structure légale si elle existe, sinon ton nom* ; saisi par toi comme réglage dans Render, jamais écrit dans le dépôt.
- **PO** (texte final) :
  - le rôle du professionnel pour les données de ses clients (qui est « responsable » de la fiche d'un client : place réservée dans la partie 1) ;
  - le pays de Meta pour WhatsApp ; dire ou non que l'on peut s'adresser à la CNDP (avec son adresse) ;
  - « Nous répondons dans les 10 jours » : repris de la décision 51 (page de suppression) ; à confirmer pour toutes les demandes ;
  - « Compter l'usage compris dans l'abonnement » : à garder tant qu'aucun prix n'est fixé ?
  - textes de l'étape 9 (compte client) à ajouter avec les tickets 027 ;
  - relecture de l'arabe, dont le nom complet de la CNDP.
- **Architecte** :
  - noms des réglages (`PRIVACY_CONTROLLER_NAME`, `CNDP_RECEIPT`) et refus de démarrer en production sans eux ;
  - durées des codes de connexion et des journaux techniques ;
  - service de notification (Google, Apple, Mozilla, Microsoft) à citer comme destinataire, et pays (lien avec le ticket 024) ;
  - liste exacte des cookies et de leurs noms (session Better Auth, langue, `agendaView`, `rdv_client_deleted`, témoin de C3) ;
  - paramètre « depuis les Réglages » (`?depuis=reglages` ou autre) et `hreflang`.
- **024 et 037 touchent P9** : pas en même temps (LISEZMOI des tickets).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Longueur réelle de la page en arabe (texte final du PO).
- Exigences exactes de Google Play et de la CNDP à la date du ticket (le PO les revérifie).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer). Statut : à valider par le porteur.
