# Ticket 022-c — Écran de visio : entrée et salle à deux (écran C5)

- **Statut** : en revue
- **Taille** : M
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 007, 022-b ; identité visuelle validée ; maquette de l'écran C5 validée (entrée et salle, téléphone et ordinateur)
- **Besoins** : périmètre point 5 ; règle de conception 2 ; contexte d'usage (réseau mobile instable, iPhone dans Safari, navigateur intégré d'Instagram) ; architecture parties 7.1 (C5), 8.2, 10 ; ADR 003
- **Recette PO** : requise (textes, messages d'erreur, explication de l'autorisation caméra et micro)
- **Branche** : `feature/022-c-ecran-visio`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel, sans rien installer » (décision 16.5).

## Objectif
À `/visio/{jeton}` (client) et depuis P6 (professionnel), un écran d'entrée montre l'aperçu de la caméra et du micro avec un bouton « Entrer », puis une salle à deux avec trois boutons : micro, caméra, raccrocher. Le réseau faible, le navigateur incompatible et les refus du serveur sont traités au ticket 022-e.

## Critères d'acceptation
- [ ] CA1 : écran d'entrée conforme à la maquette : aperçu, état du micro et de la caméra, action principale « Entrer » ; une seule demande d'autorisation caméra et micro, expliquée juste avant.
- [ ] CA2 : salle conforme à la maquette, construite avec `@livekit/components-react` : deux vignettes, boutons micro, caméra, raccrocher ; gros boutons nommés pour les lecteurs d'écran ; disposition correcte en `ar` (droite à gauche).
- [ ] CA3 : *(déplacé le 2026-12-14 au ticket 022-e, CA1 : réseau faible et reconnexion.)*
- [ ] CA4 : caméra refusée → explication et entrée en audio seul possible ; couper la caméra = audio seul.
- [ ] CA5 : *(déplacé au ticket 022-e, CA2 : navigateur incompatible.)*
- [ ] CA6 : *(déplacé au ticket 022-e, CA3 : refus du serveur.)*
- [ ] CA7 : tests Playwright contre le serveur LiveKit local avec caméra et micro simulés (Chromium ; WebKit si le simulateur le permet, sinon noté), `fr` et `ar`, axe dans les trois thèmes ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C), thème du professionnel du rendez-vous : 6 captures en matrice réduite (entrée et salle), axe dans chaque thème (ADR 007) ; fond de la salle décidé par le designer
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone en portrait et paysage, ordinateur
- [x] Hors ligne / réseau lent : au ticket 022-e
- [x] États vide, chargement, erreur : l'autre personne n'est pas encore arrivée
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : noms très longs
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur réseau mobile
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-17 (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, partie 3.1). Espaces insécables du français selon S-038. `{nom}` = nom de l'autre personne (022-b, CA3). Arabe à faire relire par un locuteur natif.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `video.pageTitle` *(onglet)* | Visio · {nom} | فيديو · {nom} | ☑ 2026-12-17 |
| `video.prejoin.title` *(client)* | Votre visio | موعدكم عبر الفيديو | ☑ 2026-12-17 |
| `video.prejoin.titlePro` | Visio avec {client} | فيديو مع {client} | ☑ 2026-12-17 |
| `video.prejoin.back` *(pro)* | Retour au rendez-vous | العودة إلى الموعد | ☑ 2026-12-17 |
| `video.prejoin.permissionHint` | Votre navigateur va demander l'accès à la caméra et au micro. Acceptez pour que {nom} vous voie et vous entende. | سيطلب منكم المتصفح الإذن باستعمال الكاميرا والميكروفون. اقبلوا حتى تظهر صورتكم ويُسمع صوتكم. | ☑ 2026-12-17 |
| `video.prejoin.waitingPermission` | En attente de votre réponse… | في انتظار ردّكم… | ☑ 2026-12-17 |
| `video.prejoin.preview` *(nom de l'aperçu)* | Votre image | صورتكم | ☑ 2026-12-17 |
| `video.you` | Vous | أنتم | ☑ 2026-12-17 |
| `video.prejoin.enter` | Entrer dans la visio | الدخول إلى الفيديو | ☑ 2026-12-17 |
| `video.prejoin.entering` | Connexion… | جارٍ الاتصال… | ☑ 2026-12-17 |
| `video.prejoin.notRecorded` | La visio n'est jamais enregistrée. | لا تُسجَّل مكالمة الفيديو أبدًا. | ☑ 2026-12-17 |
| `video.room.title` *(titre caché)* | Visio avec {nom} | فيديو مع {nom} | ☑ 2026-12-17 |
| `video.room.controls` *(nom du groupe)* | Commandes de la visio | أزرار مكالمة الفيديو | ☑ 2026-12-17 |
| `video.room.mic.on` / `.off` | Micro / Micro coupé | الميكروفون / الميكروفون مغلق | ☑ 2026-12-17 |
| `video.room.camera.on` / `.off` | Caméra / Caméra coupée | الكاميرا / الكاميرا مغلقة | ☑ 2026-12-17 |
| `video.room.hangUp` | Raccrocher | مغادرة | ☑ 2026-12-17 |
| `video.room.otherImage` *(nom de l'image)* | Image de {nom} | صورة {nom} | ☑ 2026-12-17 |
| `video.room.waitingForOther` | En attente de {nom}. Restez sur cette page : la visio commence dès son arrivée. | في انتظار {nom}. ابقوا في هذه الصفحة: تبدأ مكالمة الفيديو تلقائيًا. | ☑ 2026-12-17 |
| `video.room.otherJoined` *(annonce)* | {nom} a rejoint la visio. | {nom} معكم الآن في مكالمة الفيديو. | ☑ 2026-12-17 |
| `video.room.otherLeft` | {nom} n'est plus dans la visio. Vous pouvez attendre son retour ici. | في انتظار عودة {nom} إلى مكالمة الفيديو. يمكنكم البقاء في هذه الصفحة. | ☑ 2026-12-17 |
| `video.error.cameraDenied` | La caméra n'est pas autorisée. Vous pouvez entrer sans caméra : {nom} vous entendra. | الكاميرا غير مسموح بها. يمكنكم الدخول بالصوت فقط. | ☑ 2026-12-17 |
| `video.audioOnly` | Entrer sans caméra | الدخول بالصوت فقط | ☑ 2026-12-17 |
| `video.error.permissionsDenied` | Le micro et la caméra ne sont pas autorisés. Sans micro, {nom} ne pourra pas vous entendre. | الميكروفون والكاميرا غير مسموح بهما. بدون ميكروفون، لن يُسمع صوتكم. | ☑ 2026-12-17 |
| `video.permissions.howTo` | Pour changer cela, ouvrez les réglages du site dans votre navigateur (souvent l'icône juste à côté de l'adresse), puis réessayez. | لتغيير ذلك، افتحوا إعدادات الموقع في المتصفح (غالبًا الرمز بجانب العنوان)، ثم أعيدوا المحاولة. | ☑ 2026-12-17 |
| `video.enterAnyway` | Entrer quand même | الدخول رغم ذلك | ☑ 2026-12-17 |
| `video.error.deviceUnavailable` | Votre caméra ou votre micro ne répond pas. Une autre appli l'utilise peut-être : fermez-la, puis réessayez. | الكاميرا أو الميكروفون لا يستجيب. ربما يستعمله تطبيق آخر: أغلقوه ثم أعيدوا المحاولة. | ☑ 2026-12-17 |
| `video.left.title` | Vous avez quitté la visio | غادرتم مكالمة الفيديو | ☑ 2026-12-17 |
| `video.left.text` *(client)* | Vous pouvez fermer cette page. | يمكنكم إغلاق هذه الصفحة. | ☑ 2026-12-17 |
| `video.left.rejoin` | Revenir dans la visio | العودة إلى الفيديو | ☑ 2026-12-17 |
| `common.retry` | *(existante)* Réessayer | *(existante)* إعادة المحاولة | — |

## Hors périmètre
- Partage d'écran, discussion écrite, enregistrement, séances de groupe : non prévus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : avis — ticket trop chargé pour une taille M (entrée, salle, réseau faible, navigateur incompatible, cinq refus du serveur) ; découpage suggéré : « entrée et salle » puis « réseau faible, navigateur incompatible, erreurs ». Décision laissée à l'architecte.
- 2026-12-14, architecte : découpé comme proposé. 022-c garde l'entrée, la salle et la caméra refusée (CA1, CA2, CA4, CA7) ; le réseau faible, le navigateur incompatible et les refus du serveur passent au nouveau ticket 022-e (S). Taille de 022-c gardée à M (construction de la salle avec LiveKit).
- 2026-12-17, designer : maquette de C5 prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html` (planches 0 à 3, 5 et 7 pour ce ticket) et fiche `c5-visio.md` (textes proposés avec leurs clés, à fixer par le PO ; critères 1 à 9 et 18 à 20). Couleurs de la salle fixées (planche 7). Questions 1, 2 et 5 au porteur dans `docs/design/maquettes/LISEZMOI.md`.
- 2026-12-17, PO (`docs/revues/2026-12-17-maquette-c5-visio-po.md`) : textes fixés (tableau ci-dessus). Arabe : « فيديو » dans les boutons et mots courts, « مكالمة الفيديو » dans les phrases (S-047) ; « Raccrocher » = « مغادرة » (on sort seul, l'autre reste) ; formes sans genre pour les noms. « Rien n'est enregistré » remplacé par « La visio n'est jamais enregistrée » (le rendez-vous et les minutes, eux, sont enregistrés ; S-050). Aide aux autorisations sans « cadenas » (Chrome n'en affiche plus, S-051). Recommandation au porteur : oui aux questions 1, 2 et 5 ; pour la 1, le repli « Activer la caméra et le micro » s'applique au seul navigateur qui l'exige.
- 2026-12-17, porteur (décision 46) : maquette C5 validée, oui aux cinq questions (demande d'accès dès l'arrivée, « Entrer dans la visio » gardé, « Je confirme » qui disparaît pendant la fenêtre sans changer le statut, page « trop tôt » qui s'ouvre seule à l'heure, « Raccrocher » sans confirmation).

## Réalisation (développeur, 17/12/2026)

Écran C5 (maquette validée, décision 46) : entrée et salle à deux, côté client (`/visio/{jeton}`, lien `JOIN_VIDEO` de 022-b) et côté professionnel (`/pro/rendez-vous/{id}/visio`), cachés derrière l'interrupteur `VIDEO_VISIBLE` (défaut faux).

- **Entrée (CA1, CA4)** : la demande d'accès part dès l'arrivée, une seule fois pour la caméra et le micro, avec l'explication affichée pendant l'attente ; aperçu en miroir (« Votre image »), indicateur de niveau du micro, bascules Micro et Caméra ; une seule action principale. Caméra refusée → explication + « Entrer sans caméra » (audio seul) et « Réessayer » ; tout refusé → « Réessayer » en principal, « Entrer quand même » possible, aide aux réglages du site ; appareil occupé → message `deviceUnavailable`. La logique de ces cas est pure et testée (`media-access.ts`).
- **Salle (CA2)** : construite avec `@livekit/components-react` (`RoomContext`, `VideoTrack`, `RoomAudioRenderer`, `useTracks`…) ; vignette de l'autre (image entière, nom, micro coupé), sa propre image en miroir, trois boutons ronds de 56 px nommés (Micro, Caméra, Raccrocher ; `aria-pressed`), annonces dans une seule zone `status` (attente, arrivée, départ), focus sur Micro à l'entrée ; en arabe, ordre et positions inversés. Couleurs de la salle (planche 7) en jetons communs, contrastes testés. « Raccrocher » sans confirmation, puis « Vous avez quitté la visio » et « Revenir dans la visio » (retour direct avec les choix d'avant).
- **Entrée dans la salle** : `POST /api/visio/entree` (022-b), puis connexion ; l'aperçu est arrêté et la salle rallume le micro et la caméra choisis sur les mêmes appareils (méthode de LiveKit). Caméra ou micro coupés avant d'entrer : laissés éteints, les boutons de la salle les rallument. Réglages de la salle : 540p au plus, simulcast 180p/360p, adaptiveStream, dynacast (`video-room-options.ts`). Rien n'active d'enregistrement (garde-fou `no-video-recording` vert).
- **Sécurité** : la CSP (`security-headers.ts`) autorise en `connect-src` LiveKit Cloud (`wss://*.livekit.cloud`, `https://*.livekit.cloud`) et les adresses locales (`ws://` et `http://` sur `localhost` et `127.0.0.1`, tout port) pour le serveur de développement et les tests ; rien d'autre (test).
- **CI** : nouvelle étape « Démarrer le serveur de visio LiveKit local » dans chaque partie e2e (`ci.yml`) : même image que `docker-compose.yml`, clés publiques de développement, lancée sur le réseau de la machine (`--network host`) et annonçant l'adresse de la machine.

### Fichiers modifiés
- Écran : `apps/web/src/video/` (nouveau : `media-access.ts` + test, `video-entry-client.ts` + test, `video-prejoin.tsx`, `video-room.tsx`, `video-call.tsx`, `video-when.tsx`, `video-labels.ts`, `video-room-options.ts`), `apps/web/src/server/video/video-call-labels.ts`, pages `apps/web/src/app/(app)/visio/[token]/page.tsx` et `apps/web/src/app/(app)/pro/(espace)/rendez-vous/[id]/visio/page.tsx`.
- Textes : `packages/i18n/src/messages/{fr,ar}/video.json` (clés du tableau ci-dessus), `packages/i18n/src/messages/index.ts`.
- Serveur : `apps/web/src/server/feature-flags.ts` (+ test : `isVideoVisible`), `apps/web/src/server/managed-appointment.ts` (`getVideoLinkAppointment`), `packages/db/src/client-appointment.ts` (+ test d'intégration : usage `JOIN_VIDEO`), `apps/web/src/app/api/visio/entree/route.ts` (404 quand l'interrupteur est éteint), `apps/web/src/pro-appointment/pro-appointment-flow.ts` (+ test : `proVideoPath`), `apps/web/src/security-headers.ts` (+ test).
- Style : `apps/web/src/styles/themes/common.css`, `apps/web/src/app/globals.css`, `apps/web/src/styles/themes/theme-tokens.test.ts`, `apps/web/src/components/ui/icons.tsx`.
- Tests de bout en bout : `e2e/tests/visio.spec.ts`, `e2e/tests/captures-022c.spec.ts`, `e2e/tests/helpers/media.ts`, `e2e/tests/helpers/database.ts` (`createAccessLinkFor`), `e2e/playwright.config.ts` (LiveKit réel et `VIDEO_VISIBLE=true` sur le deuxième serveur, tests `@video-on`, caméra et micro simulés de Chromium).
- CI et doc : `.github/workflows/ci.yml`, `docs/deploiement.md` (visio en local, interrupteur `VIDEO_VISIBLE`).

### Comment tester
- `pnpm check` ; `pnpm test:e2e visio.spec.ts --project=chromium-desktop --project=chromium-desktop-views-off --project=chromium-phone --project=chromium-phone-views-off` avec le serveur LiveKit lancé (`docker compose --profile livekit up -d livekit`).
- Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-022c --project=chromium-phone-views-off --project=chromium-desktop-views-off` depuis `e2e/` (site construit).
- À la main : `VIDEO_VISIBLE=true`, `LIVEKIT_MODE=real` et les variables LiveKit ; un rendez-vous en visio commencé ; ouvrir `/visio/{jeton}` sur le téléphone et `/pro/rendez-vous/{id}/visio` sur l'ordinateur.

### Résultats
- `pnpm check` : vert (format, lint, types, tests unitaires et d'intégration : 1 403 tests, dont les nouveaux `media-access`, `video-entry-client`, `feature-flags`, `security-headers`, `theme-tokens`, `pro-appointment-flow`, `client-appointment.int`), build.
- E2E `visio.spec.ts` sur ce poste (Chromium téléphone et ordinateur, `E2E_PORT=3122`) : **vert jusqu'à l'entrée dans la salle** (visio cachée par défaut, page et route ; une seule demande d'accès ; aperçu et bascules ; caméra refusée ; tout refusé ; arabe ; axe dans les trois thèmes ; lien inconnu). **Tout ce qui se passe dans la salle n'a pas pu être vérifié ici** : sur ce poste (Windows, Docker Desktop), les messages du serveur LiveKit vers le navigateur cessent d'arriver juste après l'offre WebRTC (constaté message par message : le serveur envoie, le navigateur ne reçoit plus), avec le serveur partagé comme avec un serveur d'essai à moi (retiré depuis). La salle s'est ouverte une seule fois sur une dizaine d'essais. Détail et pistes : `docs/deploiement.md`, « Visio en local ». **CA2 (salle à deux) et la fin de CA4 (entrée en audio seul) restent donc à vérifier par la CI**, où LiveKit tourne sans redirection de ports. En plus, la base partagée (port 5433) a été injoignable par moments (erreur `P1001`, 20 à 40 s) : plusieurs tests sont tombés pour cette seule raison.
- Captures (`docs/captures/022-c/`, hors Git) : 11 images faites (entrée A en fr et ar, téléphone et ordinateur ; entrée du professionnel ; caméra refusée ; tout refusé en arabe, thème C ; 320 px et police à 200 %, entrée et salle). Manquent, pour la même raison : entrée B et C, salle seul et à deux, « Vous avez quitté la visio ». À refaire avec `captures-022c.spec.ts` dès que la salle s'ouvre (CI ou autre poste).
- Non vérifié sur appareil (téléphone Android du porteur) ni sur iPhone / WebKit (pas de caméra simulée dans WebKit : les tests de la visio ne tournent que dans Chromium).

### Points d'attention pour la revue
- **Hors périmètre strict, signalé** : la route `/api/visio/entree` (022-b) répond 404 quand `VIDEO_VISIBLE` est éteint ; la CSP (`security-headers.ts`) s'ouvre à LiveKit Cloud et aux adresses locales ; nouvelle étape LiveKit dans `ci.yml` (à faire relire par le devops) ; `docs/deploiement.md`.
- **CI** : première exécution des tests de la salle à surveiller (étape LiveKit, options de Chromium `--use-fake-ui-for-media-stream`, `--allow-loopback-in-peer-connection`, `--disable-features=WebRtcHideLocalIpsWithMdns`). Si la salle ne s'ouvre pas non plus en CI, le problème n'est pas propre au poste : à regarder avant la fusion.
- **Entrée** : l'aperçu est arrêté puis la salle rallume micro et caméra sur les mêmes appareils (l'accès étant accordé, rien n'est redemandé). Micro ou caméra coupés avant d'entrer : non publiés (et non « publiés coupés ») ; même résultat visible pour l'autre.
- **Textes de fin de visio** lus directement dans les messages (`video-call-labels.ts`) : le garde-fou « gauche / droite en dur » prend la clé `video.left.*` (fixée par le PO) pour une position. Ces trois textes n'ont pas de variable.
- **Choix provisoires, au ticket 022-e** : refus du serveur à l'entrée → message générique `common.error.generic` ; coupure réseau dans la salle → page « Vous avez quitté la visio ».
- **Pas de texte fixé** pour : micro et caméra tous deux refusés dans l'aperçu (icône micro barré seule) ; jour et heure affichés sur deux lignes (pas de clé « jour, heure »).
- **Langue** : le relais de la langue du rendez-vous (`proxy.ts`) ne couvre que `/rdv/` ; `/visio/{jeton}` suit le cookie puis le navigateur.
- **Lien depuis P6** : l'adresse existe (`proVideoPath`), mais aucun bouton n'est ajouté sur P6 (pas de texte fixé ici ; à placer avec le ticket qui traite la fenêtre de la visio sur P6).
- **Police à 200 % sur 320 px** : la salle reste utilisable, mais le message d'attente recouvre sa propre image et les mots longs se coupent (« Raccro-cher »). À juger en revue.
- Pas de maintien de l'écran allumé pendant la visio (non demandé) ; arabe à faire relire par un locuteur natif (déjà noté par le PO).

### Correction après la première CI (PR #54, 17/12/2026)
- La salle s'ouvre en CI (CA1 et CA4 verts). Échec corrigé : la page « Vous avez quitté la visio » du professionnel avait deux « Retour au rendez-vous » (le lien du haut de l'entrée et le bouton plein). Conforme à la planche 4j : seul le bouton plein reste (`afterCallHeader` de `VideoCall`, vide pour le professionnel) ; le test vérifie qu'il n'y en a qu'un, vers P6.
- `votre-rendez-vous.spec.ts` (axe `document-title`) : sans lien avec ce ticket (même échec sur develop, CI de la fusion de la PR #50) ; traité à part (BUG-012).

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
