# Ticket 024 — Notifications au professionnel : réservation, confirmation, annulation

- **Statut** : à faire
- **Taille** : M
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 006 (conclusions de l'essai), 015, 020, 021-d, 021-e, 023 ; identité visuelle validée ; maquette de l'entrée « Notifications » des Réglages et de la demande d'autorisation validée ; clés de notification (VAPID) générées et saisies par le porteur dans la recette
- **Besoins** : précision « notification sur le téléphone du professionnel quand un client réserve, confirme ou annule » ; périmètre point 3 (« il le voit aussitôt ») ; architecture parties 5.2 (`PushSubscription`), 7.2 (notifications, P9), 8.3 ; ADR 001
- **Recette PO** : requise (textes des notifications, moment de la demande d'autorisation)
- **Maquette** : `docs/design/maquettes/notifications.html` et `.md` (designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/024-notifications`

## Besoin (porteur)
« Notification sur le téléphone du professionnel quand un client réserve, confirme ou annule » (décision 17.8).

## Objectif
Le professionnel active les notifications depuis ses Réglages ; il reçoit alors une notification quand un client réserve, confirme depuis le rappel, ou annule (depuis le rappel ou l'écran C4). Un appui sur la notification ouvre le rendez-vous (P6).

## Critères d'acceptation
- [ ] CA1 : interface `PushSender` dans `packages/integrations` (bibliothèque `web-push` 4.0.0) et son faux ; aucun envoi réel en test.
- [ ] CA2 : P9 : entrée « Notifications » ; la demande d'autorisation du navigateur n'est déclenchée que par un geste du professionnel, jamais au chargement ; état affiché (activées, refusées avec la marche à suivre, non disponibles).
- [ ] CA3 : abonnement enregistré (`PushSubscription`) pour l'utilisateur connecté ; plusieurs appareils possibles ; abonnement expiré (réponse 404 ou 410) supprimé.
- [ ] CA4 : envoi déclenché par : réservation (ticket 015), « Je confirme » et « J'annule » (021-d), annulation depuis C4 (021-e) ; jamais pour une action du professionnel lui-même.
- [ ] CA5 : contenu de la notification : sans numéro de téléphone ; nom du client et heure dans le fuseau du professionnel ; langue du professionnel ; appui → P6 du rendez-vous.
- [ ] CA6 : l'envoi ne bloque ni ne fait échouer l'action qui le déclenche (envoi après l'enregistrement, erreurs journalisées).
- [ ] CA7 : essai réel en recette : sur le téléphone Android du porteur (Chrome, puis l'appli du ticket 025 si elle existe), notification reçue écran verrouillé ; sur iPhone avec le site ajouté à l'écran d'accueil si un iPhone est disponible (sinon noté).
- [ ] CA8 : tests (déclencheurs, contenu, abonnement expiré, Playwright `fr` et `ar` sur l'écran de réglage, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) pour l'entrée « Notifications » des Réglages : 6 captures en matrice réduite, axe dans chaque thème (ADR 007) ; icône de la notification : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : téléphone hors réseau puis de retour
- [x] États vide, chargement, erreur : autorisation refusée, navigateur sans notifications
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom de client très long ; 20 réservations en une minute
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel hors du bureau
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (`docs/revues/2026-12-19-maquettes-etape-8-po.md`). Ils **remplacent** la partie 9 de la maquette `notifications.md`. Arabe : **relecture native à faire avant la fusion**. Dans l'arabe, « Rendo », « iPhone », « Safari », les noms des navigateurs et les noms latins des clients sont isolés. Les étapes numérotées ont une clé par étape. Les mots entre guillemets des étapes (« Applications », « Autorisations »…) sont à vérifier sur le téléphone du porteur et sur un iPhone pendant le ticket, et à corriger s'ils ont changé (correction relue par le PO).

**Réglages (P9) et écran « Notifications »**
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proSettings.notifications.title` | Notifications | الإشعارات | ☑ 2026-12-19 |
| `proSettings.notifications.state.on` | Activées sur cet appareil | مفعّلة على هذا الجهاز | ☑ 2026-12-19 |
| `proSettings.notifications.state.off` | Désactivées sur cet appareil | غير مفعّلة على هذا الجهاز | ☑ 2026-12-19 |
| `proSettings.notifications.state.blocked` | Bloquées sur cet appareil | محظورة على هذا الجهاز | ☑ 2026-12-19 |
| `proSettings.notifications.state.unavailable` | Pas disponibles ici | غير متاحة هنا | ☑ 2026-12-19 |
| `proSettings.notifications.pageTitle` | Notifications · Rendo | الإشعارات · روندو | ☑ 2026-12-19 |
| `proSettings.notifications.intro` | Recevez une notification sur cet appareil quand un client réserve, confirme ou annule. | توصّلوا بإشعار على هذا الجهاز عندما يحجز زبون موعدًا أو يؤكده أو يلغيه. | ☑ 2026-12-19 |
| `proSettings.notifications.example` | Exemple | مثال | ☑ 2026-12-19 |
| `proSettings.notifications.exampleAlt` (texte de remplacement de l'exemple) | Exemple de notification : Nouveau rendez-vous, Karim Benali, mardi 22 décembre à 14 h 30 | مثال لإشعار: موعد جديد، كريم بنعلي، الثلاثاء 22 دجنبر على الساعة 14:30 | ☑ 2026-12-19 |
| `proSettings.notifications.exampleNote` | Un appui ouvre le rendez-vous. Le numéro du client n'y figure jamais. | لمسة واحدة تفتح الموعد. لا يظهر فيه رقم الزبون أبدًا. | ☑ 2026-12-19 |
| `proSettings.notifications.perDevice` | Ce réglage vaut pour cet appareil. Faites de même sur vos autres appareils. | هذا الإعداد خاص بهذا الجهاز. افعلوا الشيء نفسه على أجهزتكم الأخرى. | ☑ 2026-12-19 |
| `proSettings.notifications.perDevice.desktop` | Ce réglage vaut pour cet ordinateur et ce navigateur. Activez-le aussi sur votre téléphone. | هذا الإعداد خاص بهذا الحاسوب وهذا المتصفح. فعّلوه أيضًا على هاتفكم. | ☑ 2026-12-19 |
| `proSettings.notifications.enable` | Activer les notifications | تفعيل الإشعارات | ☑ 2026-12-19 |
| `proSettings.notifications.waiting` | En attente de votre réponse… | في انتظار جوابكم… | ☑ 2026-12-19 |
| `proSettings.notifications.waitingHelp` | Répondez à la question de votre téléphone ou de votre navigateur. | أجيبوا عن سؤال هاتفكم أو متصفحكم. | ☑ 2026-12-19 |
| `proSettings.notifications.enabled` | Les notifications sont activées sur cet appareil. | الإشعارات مفعّلة على هذا الجهاز. | ☑ 2026-12-19 |
| `proSettings.notifications.enabledText` | Rendo vous préviendra ici quand un client réserve, confirme ou annule. | سيُنبّهكم Rendo هنا عندما يحجز زبون موعدًا أو يؤكده أو يلغيه. | ☑ 2026-12-19 |
| `proSettings.notifications.testSent` | Une notification d'essai vient de s'afficher. | ظهر للتو إشعار تجريبي. | ☑ 2026-12-19 (sans « en haut de votre écran » : sur ordinateur, elle s'affiche ailleurs) |
| `proSettings.notifications.testMissing` | Rien ne s'est affiché ? Vérifiez que le mode « Ne pas déranger » est coupé. | لم يظهر شيء؟ تأكّدوا من أن وضع «عدم الإزعاج» غير مفعّل. | ☑ 2026-12-19 (ajout PO : texte secondaire sous `testSent`) |
| `proSettings.notifications.disable` | Désactiver sur cet appareil | إيقاف الإشعارات على هذا الجهاز | ☑ 2026-12-19 |
| `proSettings.notifications.disabledDone` | Les notifications sont désactivées sur cet appareil. | تم إيقاف الإشعارات على هذا الجهاز. | ☑ 2026-12-19 |
| `proSettings.notifications.denied` | Les notifications sont bloquées pour Rendo sur cet appareil. | الإشعارات محظورة على Rendo في هذا الجهاز. | ☑ 2026-12-19 |
| `proSettings.notifications.denied.howTitle` | Pour les débloquer | لإلغاء الحظر | ☑ 2026-12-19 |
| `proSettings.notifications.denied.app.1` / `.2` / `.3` | Ouvrez les Paramètres du téléphone. / Touchez « Applications », puis « Rendo ». / Touchez « Notifications », puis activez-les. | افتحوا إعدادات الهاتف. / اضغطوا على «التطبيقات»، ثم «Rendo». / اضغطوا على «الإشعارات»، ثم فعّلوها. | ☑ 2026-12-19 |
| `proSettings.notifications.denied.chrome.1` / `.2` / `.3` | Touchez l'icône juste à côté de l'adresse, en haut. / Touchez « Autorisations », puis « Notifications ». / Choisissez « Autoriser ». | اضغطوا على الأيقونة الموجودة بجانب العنوان، في الأعلى. / اضغطوا على «الأذونات»، ثم «الإشعارات». / اختاروا «السماح». | ☑ 2026-12-19 (S-051 : pas de « cadenas », pas de « à gauche ») |
| `proSettings.notifications.denied.desktop.1` / `.2` / `.3` | Cliquez sur l'icône juste à côté de l'adresse. / Ouvrez « Notifications » et choisissez « Autoriser ». / Rechargez la page. | انقروا على الأيقونة الموجودة بجانب العنوان. / افتحوا «الإشعارات» واختاروا «السماح». / أعيدوا تحميل الصفحة. | ☑ 2026-12-19 (S-051) |
| `proSettings.notifications.denied.iphone.1` / `.2` / `.3` | Ouvrez les Réglages de l'iPhone. / Touchez « Notifications », puis « Rendo ». / Activez « Autoriser les notifications ». | افتحوا إعدادات iPhone. / اضغطوا على «الإشعارات»، ثم «Rendo». / فعّلوا «السماح بالإشعارات». | ☑ 2026-12-19 |
| `proSettings.notifications.denied.after` | Revenez ensuite ici : l'écran se mettra à jour tout seul. | عودوا بعد ذلك إلى هنا: ستتحدّث الشاشة تلقائيًا. | ☑ 2026-12-19 |
| `proSettings.notifications.iphone.title` | Sur iPhone, ajoutez d'abord Rendo à votre écran d'accueil | على iPhone، أضيفوا Rendo أولًا إلى شاشتكم الرئيسية | ☑ 2026-12-19 (S-065) |
| `proSettings.notifications.iphone.1` / `.2` / `.3` | Dans Safari, touchez le bouton Partager. / Choisissez « Sur l'écran d'accueil ». / Ouvrez Rendo depuis la nouvelle icône, puis revenez ici. | في Safari، اضغطوا على زر المشاركة. / اختاروا «إضافة إلى الشاشة الرئيسية». / افتحوا Rendo من الأيقونة الجديدة، ثم عودوا إلى هنا. | ☑ 2026-12-19 |
| `proSettings.notifications.iphone.update` | Il faut un iPhone à jour (iOS 16.4 ou plus récent). | يلزم iPhone محدَّث (iOS 16.4 أو أحدث). | ☑ 2026-12-19 (S-065, [F] R18) |
| `proSettings.notifications.unsupported` | Ce navigateur ne peut pas afficher les notifications de Rendo. | لا يستطيع هذا المتصفح عرض إشعارات Rendo. | ☑ 2026-12-19 |
| `proSettings.notifications.unsupported.how` | Ouvrez Rendo dans Chrome, Edge, Firefox ou Safari. | افتحوا Rendo في Chrome أو Edge أو Firefox أو Safari. | ☑ 2026-12-19 |
| `proSettings.notifications.error` | Les notifications n'ont pas pu être activées. Réessayez dans un instant. | تعذّر تفعيل الإشعارات. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-19 |
| `proSettings.backLabel`, `proSettings.back`, `common.offline` | *(existants, inchangés)* | | — |

**Contenu des notifications** (S-061, S-062)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `push.booked.title` | Nouveau rendez-vous | موعد جديد | ☑ 2026-12-19 |
| `push.confirmed.title` | Rendez-vous confirmé | تم تأكيد موعد | ☑ 2026-12-19 (aussi quand le client confirme depuis C4) |
| `push.cancelled.title` | Rendez-vous annulé par le client | موعد ألغاه الزبون | ☑ 2026-12-19 (comme `proAgenda.status.cancelledByClient`) |
| `push.body` (les trois événements) | {client} · {when} | {client} · {when} | ☑ 2026-12-19 ; `{client}` = `bookedName` entier ; en arabe, nom latin isolé |
| `push.when` | {weekday} {day} {month} à {time} | {weekday} {day} {month} على الساعة {time} | ☑ 2026-12-19 ; **toujours la date, jamais « aujourd'hui » ni « demain »** (S-062) ; jour et mois en toutes lettres, sans majuscule en français, mois marocains en arabe (« دجنبر ») ; `{time}` « 14 h 30 » / « 14:30 », chiffres 0 à 9 ; heure du Maroc sans mention (décision 26) ; exemple : « Karim Benali · mardi 22 décembre à 14 h 30 » |
| `push.test.title` | Notifications activées | تم تفعيل الإشعارات | ☑ 2026-12-19 |
| `push.test.body` | Rendo vous préviendra ici quand un client réserve, confirme ou annule. | سيُنبّهكم Rendo هنا عندما يحجز زبون موعدًا أو يؤكده أو يلغيه. | ☑ 2026-12-19 |

Les clés `push.when.today` et `push.when.tomorrow` de la maquette ne sont **pas** créées. Le dessin de l'exemple (planches 2a à 4f) est à mettre à jour par le designer avec la date (« mardi 22 décembre à 14 h 30 »).

## Hors périmètre
- Notifications au client (il est prévenu par WhatsApp).
- Notifications par e-mail ou SMS (non prévues).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 3 ; ADR 009 proposée) : faisable avec `web-push` 4.0.0, sans autre dépendance. Clés VAPID saisies par le porteur, une paire par environnement, jamais changées en service ; `subject` = adresse `https://` du site ; abonnements limités aux services Google, Mozilla, Apple, Microsoft, 10 appareils au plus ; envoi après la réponse (`after()`), `TTL` 24 h, `urgency: high`, `topic` = identifiant du rendez-vous sans tirets ; texte mis en forme par le serveur (date entière, décision du PO ci-dessous) ; désabonnement de l'appareil à la déconnexion ; P1 accepte un `retour` limité à `/pro/…` (session expirée → P6).
- 2026-12-19, PO (`docs/revues/2026-12-19-maquettes-etape-8-po.md`) : textes fixés (« Textes exacts »). (1) **Nom du client et date** dans la notification (variante A de la maquette), jamais le numéro, le métier ni le mode [P] (S-061), sous réserve de la réponse du porteur à la question 2 ; à revoir avant de démarcher psychologues et thérapeutes. (2) **Toujours la date entière** (« mardi 22 décembre à 14 h 30 »), jamais « aujourd'hui » ni « demain » : une notification peut arriver en retard (téléphone hors réseau, attente jusqu'à 24 h) et rester des heures sur l'écran ; même règle que les rappels (S-018) [P] (S-062). Remplace la proposition de la maquette. (3) « Rendez-vous confirmé » aussi pour une confirmation depuis C4. (4) Notification d'essai à l'activation : oui. (5) Demande d'autorisation seulement après un geste, depuis les Réglages (S-063).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
