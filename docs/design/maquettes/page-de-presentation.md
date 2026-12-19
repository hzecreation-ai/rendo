# Maquette — Page de présentation du produit (ticket 033)

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner (toutes les promesses de la page) ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `page-de-presentation.html`. Sources : ticket 033 ; décisions 5, 19, 21, 22 ; `identite-du-produit.md` (piste « Carnet » et textes validés du haut de page) ; `principes.md` 7 ter (lien « Mes rendez-vous ») ; `CLAUDE.md` (périmètre, « Ce que le produit ne fait pas »).*

---

## 1. Problème
Un professionnel découvre le produit (souvent par un lien reçu sur son téléphone, puis il revient sur son ordinateur). En quelques secondes, il doit comprendre **ce que fait l'outil** et avoir envie de **créer son compte**. La page doit être « très bien designée » (décision 19.2), rapide sur un réseau mobile faible, en français et en arabe, et **ne parler ni des thèmes** (décision 21), **ni de prix, ni de témoignages, ni de chiffres** inventés.

## 2. Proposition
Une page en sept blocs, dans l'identité « Carnet » (crème, prune, titres à empattements) :
1. **En-tête** : nom du produit, « Mes rendez-vous » (discret, pour un client qui revient), lien de langue, « Se connecter » (à contour). Sur téléphone, « Mes rendez-vous » passe dans le pied de page.
2. **Haut de page** (repris de la planche validée) : surtitre, **accroche au « vous »** validée, phrase d'explication, **« Créer votre compte »**, « Vous avez déjà un compte ? Se connecter » ; à côté, un **exemple de l'outil** : la page de réservation d'une professionnelle inventée (avec la caméra ou le repère de lieu à côté de chaque heure) et le rappel WhatsApp avec « Je confirme / J'annule ».
3. **Trois points** : le lien, le rappel, la visio.
4. **« Comment ça marche »** : trois étapes numérotées en grands chiffres prune (créer son compte, indiquer ses créneaux, partager son lien).
5. **« Pour vos clients aussi, c'est simple »** : réserver sans compte, rappel la veille et une heure avant, visio dans le navigateur jamais enregistrée ; avec un second exemple de rappel (une heure avant, avec « Rejoindre la visio »).
6. **« Tout au même endroit »** : agenda sur ordinateur et téléphone, historique et nombre de rendez-vous, français et arabe.
7. **Bandeau final** (fond lilas pâle) : « Commencez par votre lien. » et de nouveau « Créer votre compte ». Puis le **pied de page** : Confidentialité, Mes rendez-vous, Se connecter, langue.

## 3. Justification
- Chaque phrase vient du **périmètre validé** (`CLAUDE.md`, sept points et précisions) : rien d'inventé. Les exemples (Nadia Tazi, rappels) sont **signalés comme exemples**.
- **Montrer l'outil** plutôt que le décrire : la page de réservation et le rappel se comprennent d'un coup d'œil, sans jargon.
- L'exemple de page est dessiné **en code**, pas en image : léger sur un réseau faible, net sur tous les écrans, lisible en arabe. Il est dans les couleurs que verront les clients (Argile, thème d'un nouveau compte), **sans le dire**.
- Les **grands chiffres à empattements** et le **filet prune** au début de chaque étape rappellent un carnet : c'est l'identité, sans image décorative.
- Le bouton principal apparaît **deux fois** (haut et bas) : c'est la même action, pas une seconde action.

## 4. Action principale (une seule)
**Créer votre compte** → P1 (`/pro/connexion`). Secondaires : « Se connecter » (même destination), « Mes rendez-vous » (client, vers C6 ou C7), lien de langue, Confidentialité.

**Professionnel déjà connecté** (ticket 033, CA2) : la page reste identique pour tous (préparée à l'avance, donc rapide) ; « Créer votre compte » et « Se connecter » l'emmènent **directement dans son espace** (P1 le redirige). Option si l'architecte peut le faire sans ralentir la page : l'en-tête affiche « Ouvrir votre espace » à la place de « Se connecter » (planche 4a).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal, ordinateur, français | Page entière | 1a |
| Normal, ordinateur, arabe (`/ar`) | Page entière, de droite à gauche | 2a |
| Téléphone, français et arabe | Une colonne, bouton pleine largeur | 3a, 3b |
| Police à 200 %, 320 px, arabe | Titre sur plusieurs lignes, en-tête sur deux lignes, rien de coupé | 3c |
| Professionnel connecté | Option d'en-tête « Ouvrir votre espace » | 4a |
| Vide, erreur | Sans objet : page fixe, sans données | — |
| Chargement / réseau lent | Le texte s'affiche d'abord dans la police du téléphone ; les titres passent en Fraunces quand la police arrive (deux familles, un poids, titres seulement) ; l'exemple est du code, rien à attendre | — |
| Hors ligne | La page n'est pas visible hors ligne avant le ticket 023 (page hors ligne commune) | — |

## 6. Clavier et lecteur d'écran
- Ordre : nom du produit → Mes rendez-vous → langue → Se connecter → titre (`h1` = l'accroche) → Créer votre compte → Se connecter → sections (`h2`) → bandeau final → pied de page.
- Un lien « Aller au contenu » invisible jusqu'au focus, en premier.
- Les exemples (page de réservation, rappels) sont des images pour le lecteur d'écran (`role="img"` avec une description) ; leurs faux boutons ne sont pas focalisables.
- Les grands chiffres des étapes sont décoratifs : la liste est une `<ol>`, le lecteur d'écran dit « 1 sur 3 ».
- Langue de la page `lang="fr"` ou `lang="ar"` ; le lien de langue porte `lang` et `hreflang` ; le nom latin du produit est isolé (`<bdi>`) dans la page arabe.

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** (`data-theme="brand"`), jamais un thème de professionnel ; l'exemple de page utilise les couleurs d'Argile, à l'intérieur de l'image d'exemple seulement.
- **Contrastes** (`identite-du-produit.md`) : bouton prune, texte blanc 10,7:1 ; texte 14,7:1 sur le crème ; texte secondaire 6,7:1 ; le bandeau final lilas pâle `#EFE4F0` avec texte encre prune `#2A1830` (calculé environ 13:1).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : le titre peut prendre une dizaine de lignes en arabe sur 320 px ; aucune hauteur fixe ; l'exemple de l'outil passe sous le texte et garde ses proportions.
- **Grands écrans (1440 px)** : contenu limité à 1200 px de large, centré.

## 8. Critères d'acceptation (pour le développeur)
1. `/` en français, `/ar` en arabe (`dir="rtl"`), `data-theme="brand"` ; le lien de langue passe de l'une à l'autre.
2. Aucun nom de thème (« Argile », « Nuit et safran », « Encre », ni en arabe), ni le mot « thème », ni clé `proTheme.*` sur la page (test automatique, `fr` et `ar`).
3. Aucun prix, chiffre d'usage, témoignage, logo de client, mention de paiement, d'annuaire ou de métier particulier.
4. « Créer votre compte » (haut et bas) et « Se connecter » mènent à `/pro/connexion` ; un professionnel connecté arrive directement dans son espace.
5. « Mes rendez-vous » mène à C7 si le client est connecté, sinon à C6.
6. Les exemples sont faits en HTML et CSS (pas d'image lourde), avec une description pour le lecteur d'écran.
7. Seules les polices de titres (Fraunces, Noto Naskh Arabic) sont téléchargées, en un poids, pour l'alphabet de la page ; le reste est dans la police du système.
8. À 320 px et police à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé, « Créer votre compte » atteignable.
9. Au clavier seul : lien « Aller au contenu », puis tout l'en-tête, puis le bouton principal ; focus visible (prune, 3 px).
10. Un seul `h1` (l'accroche) ; titres de section en `h2`.
11. axe : aucune violation critique ou sérieuse, téléphone et ordinateur, `fr` et `ar`.
12. Budget du ticket 033 (CA5) : JavaScript initial ≤ 100 Ko, affichage principal ≤ 2,5 s en réseau lent simulé.

## 9. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

Les textes du haut de page sont ceux de la planche validée le 2026-12-14 (`identite-du-produit.md`), repris sous les clés du ticket 033.

| Clé | Français | Arabe |
|---|---|---|
| `landing.meta.title` | {produit} — vos rendez-vous clients en un seul endroit | {produit} — مواعيد زبائنكم في مكان واحد |
| `landing.meta.description` | Partagez votre lien, vos clients réservent. Rappel sur WhatsApp et visio dans le navigateur. En français et en arabe. | شاركوا رابطكم ويحجز زبائنكم. تذكير عبر واتساب ومكالمة فيديو في المتصفح. بالعربية وبالفرنسية. |
| `landing.skipLink` *(nouvelle)* | Aller au contenu | الانتقال إلى المحتوى |
| *(clé à fixer par le PO dans `landing.*` ; l'ancienne `client.myAppointments.link` n'existe pas, mise à jour du 2026-12-19)* | Mes rendez-vous | مواعيدي |
| `landing.nav.login` *(nouvelle)* | Se connecter | تسجيل الدخول |
| `landing.footer.language` | العربية *(page française)* / Français *(page arabe)* | — |
| `landing.hero.kicker` *(nouvelle)* | Pour tous les professionnels qui reçoivent sur rendez-vous | لجميع المهنيين الذين يعملون بالمواعيد |
| `landing.hero.title` | Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. | سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد. |
| `landing.hero.subtitle` | Partagez votre lien : vos clients choisissent leur créneau. Le rappel part tout seul sur WhatsApp, et la visio s'ouvre en un geste. | شاركوا رابطكم: يختار زبائنكم الموعد الذي يناسبهم. يُرسَل التذكير تلقائيًا عبر واتساب، وتُفتح مكالمة الفيديو بلمسة واحدة. |
| `landing.cta.createAccount` | Créer votre compte | أنشئوا حسابكم |
| `landing.cta.alreadyAccount` *(nouvelle)* | Vous avez déjà un compte ? | لديكم حساب؟ |
| `landing.cta.openSpace` | Ouvrir votre espace | فتح فضائكم |
| `landing.example.caption` *(nouvelle)* | Exemple : la page de réservation d'une professionnelle, et le rappel reçu par son client. | مثال: صفحة الحجز لدى مهنية، والتذكير الذي يتلقاه زبونها. |
| `landing.example.reminderLabel` *(nouvelle)* | Rappel sur WhatsApp | تذكير عبر واتساب |
| `landing.example.reminderText` *(nouvelle)* | Votre rendez-vous avec Nadia Tazi est demain, mardi 22 décembre, à 11 h 15. | موعدكم مع نادية التازي غدًا، الثلاثاء 22 دجنبر، على الساعة 11:15. |
| `landing.example.confirm` / `.cancel` *(nouvelles)* | Je confirme / J'annule | أؤكد الموعد / أُلغي الموعد *(corrigé par le ticket 043 (2026-12-17) : mêmes mots que les boutons du rappel, `whatsapp.button.confirm` / `.cancel`)* |
| `landing.example.alt` *(nouvelle, lue)* | Exemple : la page de réservation d'une professionnelle, avec visio ou sur place à côté de chaque heure, et le rappel reçu par son client sur WhatsApp, avec Je confirme et J'annule. | مثال: صفحة الحجز لدى مهنية، مع الفيديو أو الحضور بجانب كل ساعة، والتذكير الذي يتلقاه زبونها عبر واتساب، مع «أؤكد الموعد» و«أُلغي الموعد». *(corrigé par le ticket 043 (2026-12-17))* |
| `landing.section.clients.exampleAlt` *(lue)* | Exemple : le rappel reçu une heure avant un rendez-vous en visio, avec Je confirme, J'annule et Rejoindre la visio. | مثال: التذكير قبل ساعة من موعد عبر الفيديو، مع «أؤكد الموعد» و«أُلغي الموعد» و«الانضمام إلى الفيديو». *(corrigé par le ticket 043 (2026-12-17))* |
| `landing.section.points.link` | Un lien à partager. Vos clients n'installent rien. | رابط تشاركونه. لا يحتاج زبائنكم إلى تثبيت أي شيء. |
| `landing.section.points.reminder` | Un rappel sur WhatsApp, pour confirmer ou annuler. | تذكير عبر واتساب للتأكيد أو الإلغاء. |
| `landing.section.points.video` | La visio s'ouvre depuis le rappel, en un geste. | تُفتح مكالمة الفيديو من التذكير بلمسة واحدة. |
| `landing.section.steps.title` | Comment ça marche | كيف يعمل؟ |
| `landing.section.steps.1.title` / `.text` | Créez votre compte / Avec Google, ou avec un code reçu par e-mail. Aucun mot de passe à retenir. | أنشئوا حسابكم / عبر Google، أو برمز يصلكم عبر البريد الإلكتروني. لا كلمة مرور لتتذكروها. |
| `landing.section.steps.2.title` / `.text` | Indiquez vos créneaux / Cochez vos jours et vos heures. Pour chaque plage : visio ou sur place. | حدّدوا أوقاتكم / اختاروا أيامكم وساعاتكم. لكل فترة: فيديو أو حضوريًا. |
| `landing.section.steps.3.title` / `.text` | Partagez votre lien / Envoyez-le sur WhatsApp. Vos clients réservent, et le rendez-vous arrive dans votre agenda. | شاركوا رابطكم / أرسلوه عبر واتساب. يحجز زبائنكم، ويظهر الموعد في جدول مواعيدكم. |
| `landing.section.clients.title` | Pour vos clients aussi, c'est simple | وبالنسبة لزبائنكم، الأمر بسيط أيضًا |
| `landing.section.clients.noAccount` | Pas de compte à créer pour réserver la première fois : un nom et un numéro WhatsApp suffisent. | لا حاجة لإنشاء حساب للحجز أول مرة: يكفي الاسم ورقم واتساب. |
| `landing.section.clients.reminders` | Un rappel sur WhatsApp la veille et une heure avant, pour confirmer ou annuler d'un geste. | تذكير عبر واتساب في اليوم السابق وقبل ساعة، للتأكيد أو الإلغاء بلمسة واحدة. |
| `landing.section.clients.video` | La visio s'ouvre dans le navigateur, sans rien installer. Elle n'est jamais enregistrée. | تُفتح مكالمة الفيديو في المتصفح دون تثبيت أي شيء، ولا تُسجَّل أبدًا. |
| `landing.section.clients.exampleLabel` | Rappel sur WhatsApp, une heure avant | تذكير عبر واتساب، قبل ساعة |
| `landing.section.clients.exampleText` | Votre rendez-vous en visio avec Nadia Tazi commence à 11 h 15. | يبدأ موعدكم عبر الفيديو مع نادية التازي على الساعة 11:15. |
| `landing.section.clients.exampleJoin` | Rejoindre la visio | الانضمام إلى الفيديو *(corrigé par le ticket 022-d, constaté par le ticket 043 (2026-12-17) : `whatsapp.button.joinVideo`)* |
| `landing.section.clients.exampleNote` | Exemple de rappel. Son texte exact sera fixé plus tard. | مثال للتذكير. سيُحدَّد نصه النهائي لاحقًا. |
| `landing.section.all.title` | Tout au même endroit | كل شيء في مكان واحد |
| `landing.section.all.agenda` | Votre agenda, sur ordinateur et sur téléphone. | جدول مواعيدكم، على الحاسوب وعلى الهاتف. |
| `landing.section.all.history` | L'historique de chaque client et le nombre de vos rendez-vous. | سجل كل زبون وعدد مواعيدكم. |
| `landing.section.all.languages` | En français et en arabe. | بالعربية وبالفرنسية. |
| `landing.final.title` | Commencez par votre lien. | ابدؤوا برابطكم. |
| `landing.footer.privacy` | Confidentialité | الخصوصية |

## 10. Points pour l'équipe
- **« Créer votre compte » ou « Créer mon compte »** : le ticket 033 et l'architecture (7.0) écrivent « Créer mon compte » ; la planche validée par le porteur le 2026-12-14 dit « Créer votre compte » (vouvoiement). Je garde la version validée ; le PO tranche et aligne les documents.
- **Promesses à faire vérifier par le PO** : « la veille et une heure avant » (décision 17.6) ; « jamais enregistrée » (décision d'architecture) ; « sans rien installer » (le navigateur demande une fois l'accès à la caméra) ; « en un geste ». « Sur ordinateur et sur téléphone » suppose l'appli Android et le site sur iPhone (étape 8).
- **Moment de la mise en ligne publique** : la page est construite à l'étape 3, mais certains blocs décrivent des fonctions des étapes 5 à 8 (rappels, visio, historique). Elle n'est publique qu'au ticket 028, quand tout existe. En recette, c'est sans conséquence ; le PO dit s'il préfère masquer ces blocs d'ici là.
- **Nom du produit** : **Rendo** (décision 28 du 2026-12-14) ; `{produit}` vaut « Rendo » dans les textes ci-dessus. Le logo (et donc le symbole de l'en-tête et l'image d'aperçu du lien) attend le choix du porteur dans `docs/design/logo.md` (ticket 033 en dépend).
- **Exemple de rappel** : textes donnés comme exemples ; le vrai texte viendra du ticket 021-c (modèles acceptés par Meta).

## 11. Ce qui n'a pas pu être vérifié
- Poids réel des polices de titres et temps d'affichage (mesurés au ticket 033).
- Contraste du bandeau final calculé à la main.
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple par `rendo.ma` dans la maquette (décision 28) ; renvoi vers `logo.md`.
