# Ticket 024 — Notifications au professionnel : réservation, confirmation, annulation

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #91)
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
- [x] CA7 (Android, Chrome ; appli 025 et iPhone restent à voir) : essai réel en recette : sur le téléphone Android du porteur (Chrome, puis l'appli du ticket 025 si elle existe), notification reçue écran verrouillé ; sur iPhone avec le site ajouté à l'écran d'accueil si un iPhone est disponible (sinon noté).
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
- 2026-12-19, architecte, après la revue + QA : **(1) Actions serveur au lieu de la route `POST/DELETE /api/pro/notifications/abonnement` : écart accepté.** Raisons : (a) *requêtes d'un autre site* : une action serveur n'accepte que `POST`, et Next.js refuse l'appel si l'en-tête `Origin` ne correspond pas à l'hôte (sur Render, l'hôte transmis par le proxy est bien celui du site : rien à régler dans `serverActions.allowedOrigins`) ; s'y ajoutent le cookie de session `SameSite=Lax` et le contrôle `readReadyProForApi` dans chaque action ; c'est au moins aussi sûr que la route, qui aurait dû refaire ce contrôle d'origine à la main ; (b) *déconnexion depuis l'appli Android (025)* : l'appli est le site ouvert par Chrome (Trusted Web Activity), même origine, même JavaScript, même service worker ; le formulaire de déconnexion y retire l'abonnement comme dans Chrome (l'abonnement est d'ailleurs commun à l'appli et à Chrome sur le même téléphone, ce qui est voulu) ; sans JavaScript, la déconnexion marche et l'abonnement oublié tombe à la première réponse 404/410 ; à vérifier sur l'appareil avec CA7 ; (c) *réabonnement par le service worker* : le service worker ne peut pas appeler une action serveur (identifiant lié à chaque fabrication), il lui faudrait une route. Mais il n'a aujourd'hui **aucun** gestionnaire `pushsubscriptionchange`, et ce n'est pas demandé : Chrome (donc Android et l'appli 025) ne déclenche pas cet événement, et un abonnement perdu se voit à la visite suivante de l'écran (`isPushSubscriptionKnownAction` → « Désactivées », le professionnel réactive d'un geste). Si un jour on veut le réabonnement automatique (Firefox, Safari), on ajoutera **à ce moment-là** une petite route `POST` avec contrôle d'origine explicite, par un ticket ; inutile maintenant. Pas d'ADR nouvelle : c'est une précision d'exécution de l'ADR 009, à reporter dans son texte (« actions serveur ») quand elle sera passée à « acceptée ».
- 2026-12-19, architecte : **(2) Mineur du rattachement (`savePushSubscription`, `upsert` par `endpoint`) : acceptable, sans reprise.** C'est le bon comportement pour un navigateur partagé : quand un deuxième professionnel active les notifications sur le même navigateur, l'appareil doit cesser de recevoir les noms des clients du premier. L'abus demande de connaître l'adresse d'abonnement d'un autre appareil, une adresse secrète et longue, jamais journalisée ni affichée ; même alors, l'attaquant ne reçoit rien (l'envoi part toujours vers l'appareil de la victime) : le seul effet est que la victime ne reçoit plus ses notifications, ce qui se voit sur son écran « Notifications » (« Désactivées ») et se répare d'un geste. Aucune fuite de données. Garder le test « passe à ce compte » ; aucune autre action.

## Réalisation (développeur, 19/12/2026)

Notification Web Push au professionnel quand un **client** réserve, confirme ou annule (rappel WhatsApp ou C4) ; jamais pour une action du professionnel. Écran « Notifications » des Réglages selon la maquette (désactivées, en attente de la réponse, activées, bloquées avec les étapes de l'appareil, iPhone hors écran d'accueil, navigateur sans notifications, échec, hors ligne). Textes exacts du ticket, par clés.

- **Envoi** (`packages/integrations/src/push/`) : interface `PushSender`, `WebPushSender` (`web-push` 4.0.0, seul import de la bibliothèque ; `TTL` 24 h, `urgency: high`, `topic` = identifiant du rendez-vous sans tirets, délai 5 s), faux `FakePushSender` (aucun réseau, dépôt dans un dossier pour les tests). Clés lues par `readVapidConfig` (paire vérifiée, `subject` = adresse `https://` du site). Liste blanche des services (Google, Mozilla, Apple, Microsoft), clés de l'appareil vérifiées (65 et 16 octets).
- **Sans clés** (`VAPID_*` absentes ou fausses) : pas de ligne « Notifications » dans P9, l'écran répond « introuvable », rien n'est envoyé ; le reste du site marche. Un avertissement au journal (sans valeur) si les clés sont présentes mais fausses.
- **Base** (`packages/db/src/push-subscriptions.ts`) : enregistrement par `endpoint` (rattaché au compte qui active), 10 appareils au plus (le plus ancien sort), retrait par l'écran, à la déconnexion, sur réponse 404/410, et avec le compte (cascade existante). `writeClientReply` rend maintenant l'identifiant du rendez-vous et du professionnel.
- **Déclencheurs** (après la réponse, `after()`, dans un `try/catch` : un échec ne bloque jamais l'action) : réservation (`onBooked` du `booking-flow`, seulement pour une réservation nouvelle, pas pour un double envoi), réponse WhatsApp (webhook) et C4.
- **Texte** (`packages/i18n/src/push-messages.ts`, `push.json`) : titre selon l'événement, « {nom} · {jour} {date} {mois} à {heure} » dans la langue et le fuseau du professionnel ; toujours la date entière, jamais le numéro ; en arabe, nom isolé (FSI/PDI). Appui → `/pro/rendez-vous/{id}`.
- **Service worker** (`/sw.js`, ticket 023) : gestionnaires `push` (toujours une notification ; icônes du produit ; étiquette = rendez-vous, `renotify`) et `notificationclick` (fenêtre du site déjà ouverte sinon nouvelle ; seules les adresses `/pro/…` sont suivies). **Toujours aucun cache** (test conservé).
- **P1 `?retour=`** (`auth/pro-return-path.ts`) : l'appui ouvre `/pro/connexion?retour=/pro/rendez-vous/{id}` ; connecté → tout de suite au rendez-vous, sinon après la connexion (champ caché). Limité à `/pro/…` ; ignoré pendant la mise en route.
- **Déconnexion** (`sign-out-form.tsx`, P9 et bandeau de la mise en route) : l'abonnement de l'appareil est retiré dans le navigateur et sur le serveur avant la déconnexion ; sans JavaScript, déconnexion comme avant.
- **Clés** : script `pnpm --filter @rdv/integrations vapid:keys "<dossier hors du dépôt>"` (refuse un dossier du dépôt, n'affiche rien) ; pas-à-pas du porteur dans `docs/deploiement.md` (« Notifications au professionnel ») ; `render.yaml` : `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY` en `sync: false` ; `.env.example` inchangé (lignes vides déjà présentes). `PUSH_MODE=fake` réservé aux tests de bout en bout (clés tirées au hasard à chaque lancement dans `playwright.config.ts`).
- **Page « Confidentialité »** : vérifiée, conforme (appareils activés gardés ; texte chiffré vers le service de notification ; rien n'est gardé dans le navigateur par le site).

### Fichiers modifiés
- `packages/integrations` : `src/push/*` (nouveaux, avec tests), `src/index.ts`, `package.json` (script `vapid:keys`), `scripts/cles-vapid.mjs`.
- `packages/db` : `src/push-subscriptions.ts` et `.int.test.ts` (nouveaux), `src/client-appointment.ts` (+ test), `src/index.ts`, `src/index.test.ts`.
- `packages/i18n` : `messages/{fr,ar}/push.json` (nouveaux), `messages/{fr,ar}/proSettings.json` (groupe `notifications`), `messages/index.ts`, `calendar.ts` (`calendarDateWords`), `push-messages.ts` (+ test), `index.ts`.
- `apps/web` : `push/*` (nouveaux : état de l'appareil, API du navigateur, actions serveur, lecture de l'abonnement, icônes), `server/push/*` (nouveaux : réglages, envoi après la réponse), `app/(app)/pro/(espace)/reglages/notifications/` (page et panneau), `reglages/notifications-row.tsx`, `reglages/page.tsx`, `sign-out-form.tsx`, `sign-out-button.tsx`, `actions.ts` (déconnexion), `(produit)/pro/connexion/{page,actions,login-form}`, `auth/paths.ts`, `auth/pro-return-path.ts` (+ test), `booking/booking-flow.ts` et `booking-services.ts` (+ test), `api/webhooks/whatsapp/route.ts`, `rdv/[token]/actions.ts`, `installable/service-worker.ts` (+ test), `components/ui/message.tsx` (icône imposée), `components/ui/icons.tsx` (`BellOffIcon`), `styles/themes/notification-example.css`, `app/globals.css`, `client-appointment/client-appointment-view.test.ts`.
- `e2e` : `playwright.config.ts`, `tests/helpers/push.ts`, `tests/notifications.spec.ts`, `tests/captures-024.spec.ts` (nouveaux), `tests/reglages.spec.ts` (ordre du clavier avec la nouvelle ligne).
- `render.yaml`, `docs/deploiement.md`.

### Comment tester
- `pnpm check` : vert (2 148 tests unitaires et d'intégration, fabrication).
- `E2E_PORT=3681 pnpm test:e2e notifications.spec.ts reglages.spec.ts pro-connexion.spec.ts site-installable.spec.ts votre-rendez-vous.spec.ts reserver-sans-compte.spec.ts` : 456 réussis, 63 sautés, 1 échec par lenteur (`site-installable`, « reliée au manifeste », webkit-desktop, délai de 30 s dépassé pendant la charge) qui passe rejoué seul. `notifications.spec.ts` seul : 61 réussis, 11 sautés (cas propres à un appareil).
- Captures (non versionnées) : `docs/captures/024/` (36 fichiers : ligne des Réglages, désactivées, en attente, activées, visite suivante, bloquées, iPhone ; fr et ar ; téléphone et ordinateur ; 320 px à 200 %). `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-024 --project=chromium-phone --project=chromium-desktop --project=webkit-phone --workers=2`.
- En recette (CA7) : suivre « Notifications au professionnel » de `docs/deploiement.md` (clés à tirer et saisir par le porteur), puis activer depuis le téléphone et faire une réservation de test.

### Points d'attention pour la revue
- **Clés renommées** (une clé JSON ne peut pas être à la fois un texte et un groupe) : `perDevice` → `perDevice.default` et `perDevice.desktop` ; `denied` → `denied.text` (avec `denied.howTitle`, `denied.{app,chrome,desktop,iphone}.{1,2,3}`, `denied.after`) ; `unsupported` → `unsupported.text` et `unsupported.how`. Textes inchangés.
- **Actions serveur au lieu de la route** `POST/DELETE /api/pro/notifications/abonnement` prévue par l'architecte : même contrôle (professionnel prêt, service connu, clés valides) avec la protection d'origine de Next.js. À confirmer par l'architecte.
- Le navigateur des tests n'a pas de vrai service de notification : l'autorisation, le service worker et l'abonnement sont **simulés** dans la page (`e2e/tests/helpers/push.ts`) ; l'envoi passe par le faux du serveur. Le vrai chiffrement est testé en unitaire (`web-push-sender.test.ts`, sans réseau).
- La question du navigateur et la notification elle-même ne se capturent pas (dessinées par le système) : l'exemple de l'écran les représente.
- Sans `https` (`pnpm dev` en local), le vrai mode refuse les clés (`BAD_SUBJECT`) : pas de notifications en local, sauf `PUSH_MODE=fake`.
- Nom de client très long : le texte est coupé à 500 caractères par le service worker ; le système raccourcit l'affichage. 20 réservations en une minute : 20 notifications distinctes (une étiquette par rendez-vous).
- **Non vérifié sur appareil** (téléphone Android du porteur, appli du ticket 025, iPhone) : CA7 reste à faire en recette, une fois les clés saisies.
- Arabe à relire par le PO (textes du ticket ; sur iPhone, « أولًا » du titre s'affiche un peu haut dans la capture WebKit, à regarder sur un vrai iPhone).

### Corrections après la revue + QA (19/12/2026)
- **Exemple de notification à 320 px et police à 200 %** : la grande icône quitte la colonne du texte sous 15 em de large (requête de conteneur `@container/notification`) ; le petit symbole à côté de « Rendo » reste. À largeur normale, aspect de la maquette inchangé. Le test QA « l'exemple de notification reste lisible » passe.
- **`PUSH_MODE` inconnu** : plus d'erreur levée (la page des Réglages ne plante plus) ; traité comme une absence de clés, avertissement `BAD_MODE` au journal sans la valeur (`createPushSetup`, test ajouté ; `docs/deploiement.md` mis à jour).
- Branche mise à jour avec `develop` (tickets 025 et 037) ; conflits résolus dans `render.yaml`, `e2e/playwright.config.ts`, `docs/deploiement.md` (réglages des deux tickets gardés) et `docs/tests.md` (partie de develop d'abord, la nôtre renumérotée 7.45).
- `pnpm check` vert (2 179 tests) ; e2e `notifications` et `reglages` (site reconstruit) : 164 réussis, 24 sautés, aucun échec. Captures « désactivées » et 320 px / 200 % refaites dans `docs/captures/024/`.

### Corrections après la CI rouge de la PR #91 (19/12/2026)
- **Exemple de notification à 320 px / 200 % sous Linux** : 4 lignes en CI (polices plus larges qu'en local). Le seuil n'est **pas** relâché : à cette taille, les marges de la carte « Exemple » passent de 1 à 0,5 rem (`@max-[18em]/frame:p-2`) et celles de l'exemple de 0,875 à 0,5 rem. Le texte a maintenant 190 px au lieu de 134 ; mesuré avec Verdana bold (plus large que les polices de la CI) : 3 lignes. Aspect inchangé à largeur normale.
- **`site-installable` sur WebKit (« reliée au manifeste »)** : ce n'était pas une lenteur, la page `/pro/reglages` se **bloquait** (reproduit 6 fois sur 6 en local après `/pro`, `/pro/clients`, `/pro/lien`) : l'appel `navigator.serviceWorker.getRegistration()` de la ligne « Notifications », pendant que le service worker prend la main, figeait la page dans le WebKit des tests. Correction : l'abonnement n'est lu que si les notifications sont autorisées (`Notification.permission === "granted"`), seul cas où il peut servir ; 6 sur 6 réussis ensuite. Reste à regarder sur un vrai iPhone une fois les notifications autorisées.
- **« Invalid Server Actions request » du journal de la CI** : attendus, sans lien avec le 024. La CI de `develop` (run 50492824377) en a autant (12) : ils viennent des tests qui envoient exprès des formulaires trafiqués ou sans JavaScript (par exemple `votre-compte.spec.ts`, « champs ajoutés au formulaire »). Les tests de `?retour=` ne font que des navigations GET.
- `pnpm check` vert (2 179 tests) ; e2e `notifications`, `reglages` et `site-installable` (site reconstruit) : 204 réussis, 32 sautés, 0 échec.

## Revue + QA (19/12/2026)

**Verdict : rouge** (à corriger). Le fond est solide : déclencheurs, contenu, sécurité de `retour=`, abonnements, service worker sans cache. Il reste un défaut visible : à 320 px avec la police à 200 %, l'exemple de notification de l'écran se coupe lettre par lettre (fr et ar).

### Suite complète
- `pnpm check` : vert, deux fois (avant et après les ajouts de la QA) : 2 148 tests unitaires et d'intégration (domain 537, db 291, i18n 195, integrations 161, web 837, jobs 48, dépôt 79), fabrication réussie.
- E2E liés, `E2E_PORT=3711` : `notifications`, `reglages`, `pro-connexion`, `site-installable` : 315 réussis, 28 sautés, 1 échec par lenteur (`site-installable` « reliée au manifeste », webkit-desktop, délai de 30 s dépassé pendant la charge ; rejoué seul 3 fois : 3 réussis en 2 s, même cas que celui noté par le développeur, pas lié au ticket). `votre-rendez-vous`, `reserver-sans-compte`, `rendez-vous-pro` : 221 réussis, 43 sautés, 0 échec.
- Nouveau test QA « l'exemple de notification reste lisible » : **4 échecs** (chromium-phone et webkit-phone, fr et ar ; 10 lignes pour le titre en fr, 4 en ar). Il passe dès que l'icône ne prend plus la colonne (essai QA, annulé).

### Critères d'acceptation
- CA1 : ✅ `PushSender`, `WebPushSender` (`web-push` 4.0.0, seul import), `FakePushSender` ; aucun envoi réseau en test (`web-push-sender.test.ts` remplace `sendNotification`).
- CA2 : ✅ question posée seulement par l'appui sur « Activer » (compteur e2e à 0 au chargement de P9 et de l'écran) ; états activées, bloquées (étapes selon l'appareil), iPhone, non disponibles, erreur, hors ligne.
- CA3 : ✅ abonnement lié au compte de la session ; plusieurs appareils ; 10 au plus ; 404/410 → retiré (unitaire + intégration) ; retiré à la déconnexion et avec le compte (cascade).
- CA4 : ✅ réservation, C4 (confirmer, annuler), webhook (`REPLY_APPLIED` seulement) ; P6 n'envoie rien (e2e ajouté par la QA, avec contre-épreuve).
- CA5 : ✅ nom tapé, date entière, langue et fuseau du pro, jamais le numéro, appui → P1 `?retour=` → P6.
- CA6 : ✅ envoi dans `after()`, `try/catch` partout, rien ne remonte (unitaire « base injoignable »).
- CA7 : ⚠️ **non vérifié sur appareil** (téléphone Android du porteur, appli 025, iPhone) : à faire en recette après la saisie des clés.
- CA8 : ⚠️ tests présents et verts, sauf le nouveau test de lisibilité ; captures à refaire après la correction, puis à valider par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ axe sans violation bloquante (désactivées puis activées). Fr et ar (RTL) : ✅. Téléphone et ordinateur : ✅ (4 projets).
- Petit écran et police à 200 % : ❌ pas de défilement de côté, mais **exemple illisible** (captures `desactivees-fr-320px-200pc.png` et `desactivees-ar-320px-200pc.png` du développeur, et nouveau test).
- Hors ligne : ✅ (message, rien n'est demandé). États refus, navigateur sans notifications, erreur : ✅. Nom très long et 20 réservations : ✅ (unitaires).
- Clavier : ✅ ordre de P9 mis à jour (`reglages.spec.ts`) ; lecteur d'écran réel : non essayé.

### Revue de code
Bloquant :
- (aucun)

Important (à corriger avant le vert) :
- `apps/web/src/app/(app)/pro/(espace)/reglages/notifications/notifications-panel.tsx`, `ExampleNotification` : la grille `minmax(0,1fr)_2.5rem`, les marges et l'icône (tout en `rem`) ne laissent qu'environ 30 px au texte à 320 px et 200 % ; le titre et la ligne se coupent lettre par lettre (`overflow-wrap:anywhere`). Proposition : sous une largeur donnée (ou en `em`), passer l'icône au-dessus ou la masquer, comme le font les systèmes avec une grande police ; à voir avec le designer si besoin. Critère : le test QA « fr/ar : 320 px et police à 200 %, l'exemple de notification reste lisible » doit passer.

Mineur (pas de reprise exigée) :
- `packages/db/src/push-subscriptions.ts`, `savePushSubscription` : l'`upsert` par `endpoint` rattache l'appareil au compte qui l'envoie. C'est voulu (navigateur partagé, test « passe à ce compte ») ; un autre pro ne peut le faire que s'il connaît l'adresse secrète de l'appareil. Risque faible, noté pour l'architecte.
- `PUSH_MODE` d'une valeur inconnue : `readPushMode` lève l'erreur à chaque appel de `getPushSetup()` (rien n'est gardé), donc la page des Réglages répondrait par une erreur. C'est documenté (`docs/deploiement.md`) et ce n'est qu'une faute de réglage, mais « le reste du site marche » ne tient plus dans ce cas.
- **Actions serveur au lieu de la route** `POST/DELETE /api/pro/notifications/abonnement` : les contrôles sont les mêmes (pro prêt par `readReadyProForApi`, liste blanche HTTPS sans port ni identifiants, clés de 65 et 16 octets, ≤ 1 024 caractères, protection d'origine de Next.js ; lecture et effacement limités au compte de la session). Je n'y vois pas de faiblesse ; **l'architecte doit confirmer** cet écart à son avis.
- `push-endpoint.test.ts` : un hôte ajouté par erreur à la liste blanche ne fait échouer aucun test unitaire (seul l'e2e « échec de l'enregistrement », avec `push.example.invalid`, le verrait). Acceptable.

Vérifié sans remarque : `retour=` (`safeProReturnPath` + `safeReturnPath`, aussi pour P1 déjà connecté et le lien de langue) ; service worker toujours **sans cache** (T023-03 inchangé), `notificationclick` limité à `/pro/…` ; aucune clé réelle dans le dépôt, `render.yaml` en `sync: false` ; journaux sans adresse d'appareil, nom ni numéro ; textes identiques à la fiche (102 valeurs fr et ar comparées par script, clés renommées comprises) ; pas de `push.when.today` ni `.tomorrow`.

### Petites corrections faites par la QA (commit séparé)
- `packages/integrations/scripts/cles-vapid.mjs` : le script **acceptait d'écrire les clés dans le dépôt** si le dossier était écrit avec une autre casse (`c:/dev/claude/…` au lieu de `C:/DEV/claude/…`, même dossier sous Windows) : `realpathSync` ne remet pas la casse. Passage à `realpathSync.native` ; et `cles-notifications.txt` ajouté à `.gitignore` par prudence. Essais : dépôt (3 casses) refusé, dossier hors dépôt accepté, paire tirée valide, rien d'affiché. Le fichier écrit pendant l'essai fautif a été supprimé aussitôt.

### Tests ajoutés par la QA
- `notifications.spec.ts` : « le client réserve par le lien » (« Nouveau rendez-vous », sans le numéro, une seule notification) ; « le client annule depuis C4, professionnel en arabe » (titre, nom isolé, date en arabe) ; « le professionnel annule lui-même (P6) : aucune notification » ; formes encodées de `retour=` (`%2F%2F`, `%2F%5C`, `%5C%5C`, `%2e%2e`…) qui ne quittent jamais le site ; « 320 px et police à 200 %, l'exemple de notification reste lisible » (en échec, voir « Important »).
- Test « le client confirme » : la date fixe (22/12/2026) est remplacée par une date à J+10. L'ancien test se serait **sauté tout seul** à partir du 22/12, sans prévenir personne.
- `push-subscriptions.int.test.ts` : valeur 10 vérifiée (le test se servait de la constante elle-même).

### Contre-épreuves (toutes annulées, `git diff` du code vide ensuite)
- `safeProReturnPath` sans le contrôle `/pro/` → 2 tests unitaires en échec ; garde-fou contourné (toute adresse en `/` acceptée) → l'e2e « appui sur la notification » échoue, la page part sur un autre site.
- Plafond porté à 11 → test d'intégration en échec (après l'ajout de la QA ; avant, il passait).
- Envoi ajouté à l'annulation de P6 → l'e2e « le professionnel annule lui-même » échoue (13 lignes reçues).
- `onBooked` vidé → l'e2e « le client réserve par le lien » échoue (0 notification).
- Exemple sans l'icône dans la grille → le test de lisibilité passe (preuve qu'il mesure le bon défaut).

### Non vérifié
- CA7 : téléphone Android du porteur, appli Android (025), iPhone : **non vérifié sur appareil**. Un vrai service de notification n'a jamais été appelé (le navigateur des tests est simulé).
- Lecteur d'écran réel ; relecture native de l'arabe (déjà demandée par la fiche) ; position de « أولًا » sur un vrai iPhone.

### Contre-vérification (19/12/2026, après `392b855` et la fusion de `develop`)
**Verdict : vert.** Exemple lisible à 320 px et 200 % : le test QA passe, et les nouvelles captures fr et ar sont lisibles (icône hors de la colonne sous 15 em). Un `PUSH_MODE` inconnu ne fait plus planter de page (`BAD_MODE`, test ajouté). Fusion de `develop` (025, 037) vérifiée : aucune ligne de `develop` perdue dans `render.yaml` ni `playwright.config.ts` ; dans `deploiement.md`, la ligne courte des clés VAPID est remplacée par la ligne détaillée du 024 ; dans `tests.md`, les sections sont renumérotées 7.44 (025) et 7.45 (024). `pnpm check` vert (2 179 tests) ; e2e `notifications`, `reglages`, `site-installable`, `appli-android` (port 3711, site reconstruit) : 212 réussis, 32 sautés, 0 échec. Contre-épreuve : la grande icône remise dans la colonne → le test de lisibilité échoue (10 lignes en fr, 4 en ar) ; annulée, `git diff` vide. Toujours **non vérifié sur appareil** (CA7).

### Relecture après la CI rouge (19/12/2026, `ef75f3d`)
Vert. La garde ajoutée à `readCurrentSubscription` (abonnement lu seulement si l'autorisation est donnée) ne change pas l'état affiché : `readPushDevice` ne se servait déjà de l'abonnement que dans ce cas. États vérifiés par les e2e : autorisées et abonné (« Activées », « Désactiver »), autorisées sans abonnement (après « Désactiver » : bouton « Activer »), refusées (étapes, sans bouton), pas encore demandé (bouton, aucune question), réactivation (autorisation remise : le bouton revient seul). Contre-épreuve : garde inversée (abonnement ignoré quand l'autorisation est donnée) → 7 tests en échec par projet (activer/désactiver fr et ar, textes, déconnexion, axe des 3 thèmes) ; annulée, `git diff` vide. E2E `notifications`, `reglages`, `site-installable` (port 3711) : 204 réussis, 32 sautés, 0 échec. Mineur : après un retrait de l'autorisation dans le navigateur, la déconnexion ne retire plus l'abonnement côté serveur ; il part au premier 404/410 du service, sans notification affichée entre-temps.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** (fiche, captures `docs/captures/024/` refaites après la correction de 320 px, fichiers de textes `push.json` et `proSettings.json` fr et ar, `push-messages.ts`, `docs/deploiement.md`). **Non vérifié sur l'appareil de test** : CA7 sera fait par le porteur.

**Textes** : conformes aux « Textes exacts ». Les clés renommées (`perDevice.default` / `.desktop`, `denied.text`, `unsupported.text` / `.how`) portent bien les textes fixés, fr et ar, sans changement d'un mot (relu sur les fichiers arabes ; comparaison complète par script faite par la QA). Les textes visibles dans les captures (désactivées, activées, bloquées, iPhone, fr et ar, téléphone et ordinateur, 320 px à 200 %) sont ceux de la fiche ; le vouvoiement est respecté ; aucun « cadenas » ni « à gauche » (S-051).

**Règle « nom + date complète »** : respectée. Titre selon l'événement, ligne `{client} · {jour} {date} {mois} à {heure}` ; `push.when.today` et `.tomorrow` n'existent pas ; le numéro, le métier et le mode ne sont même pas des entrées de la fonction qui écrit le texte ; en arabe, nom isolé et mois marocain (« دجنبر »). L'exemple de l'écran montre bien « Karim Benali · mardi 22 décembre à 14 h 30 » / « الثلاثاء 22 دجنبر على الساعة 14:30 ». Le texte réel de la notification sur le téléphone reste à voir au CA7.

**« أولًا » sur iPhone (décision du PO)** : **gardé tel quel.** C'est le signe du tanwin posé sur la ligature lam-alif, dessiné haut par la police dans WebKit ; le mot est juste, lisible, et ne chevauche pas la ligne du dessus. Pas de ticket. Seule exception : si, sur un vrai iPhone, le signe touche la ligne du dessus ou est coupé, remplacer par « أولا » (sans tanwin, graphie courante), correction acceptée d'avance par le PO.

**Pas-à-pas des clés (`docs/deploiement.md`, « Notifications au professionnel »)** : corrigé par le PO. Le porteur n'ouvre plus de terminal : l'équipe lui prépare le fichier hors du projet, comme pour l'essai 006 ; il ne fait que copier deux valeurs dans Render. Ajouts : adresse de Render, « copier seulement ce qui suit `=` », attente de « Live », interdiction explicite de coller les clés ailleurs que dans Render (conversation, e-mail, WhatsApp, capture), que faire si la ligne « Notifications » n'apparaît pas ou si rien n'arrive, essai téléphone verrouillé.

**Réserves** (ne bloquent pas la fusion) :
1. **CA7 sur l'appareil**, par le porteur : notification d'essai, réservation, confirmation et annulation reçues sur le téléphone Android (Chrome puis l'appli 025), écran verrouillé ; appui → le rendez-vous ; noter « iPhone non disponible » si c'est le cas. À noter dans cette fiche.
2. **Mots des étapes** (« Applications », « Autorisations », « Notifications », « Autoriser ») : à comparer au vrai téléphone du porteur pendant le CA7 ; correction relue par le PO si l'un a changé.
3. **Relecture native de l'arabe** : réserve générale du projet, inchangée.
4. Mineur, sans ticket : en français, la césure automatique coupe « fi-gure » dans la note de l'exemple (`exampleNote`) sur téléphone. Acceptable ; à revoir seulement si le porteur le remarque.

**Sources** : règles S-061 (nom et date, jamais le numéro) et S-062 (date entière) [P], S-063 (demande après un geste), S-065 et R18 [F] (iOS 16.4) : déjà au registre `docs/sources.md`, rien à ajouter.

## Essai sur appareil (19/12/2026)

CA7, essai du porteur sur la recette, avec ses propres clés tirées et saisies par lui dans Render : sur son téléphone Android (site installé depuis Chrome), la notification d’essai arrive, puis « Nouveau rendez-vous » après une réservation faite depuis un autre appareil ; la notification arrive aussi téléphone verrouillé (porteur : « ça marche »). **Reste non vérifié** : dans l’appli Android du ticket 025 (pas encore installée) et sur iPhone.

## PR
