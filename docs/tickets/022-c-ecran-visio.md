# Ticket 022-c — Écran de visio : entrée et salle à deux (écran C5)

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #54)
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
- 2026-12-17, PO (recette), question (a) « micro et caméra tous deux refusés : un mot dans l'aperçu ? » : **non, pas de texte nouveau.** L'alerte juste dessous (`video.error.permissionsDenied`, lue par les lecteurs d'écran) dit déjà ce qui manque et sa conséquence (« {nom} ne pourra pas vous entendre ») ; l'icône du micro barré montre ce qui compte le plus (pas de son) ; un deuxième texte répéterait l'alerte. Choix du projet [P], aucune règle nouvelle au registre.
- 2026-12-17, PO (recette), question (b) « nom de l'autre en bas du cadre, loin de son image, sur téléphone tenu droit » : **acceptable pour fusionner 022-c, à corriger avant d'ouvrir la visio (au 022-e, CA5 ajouté).** Raisons : c'est la configuration la plus fréquente du produit (client sur téléphone tenu droit, professionnel sur ordinateur en largeur, `CLAUDE.md`, contexte d'usage) ; l'étiquette porte aussi l'icône « micro coupé » de l'autre, l'indice qui répond à « je ne vous entends pas » ; et la maquette validée la place « en bas de début de l'image », pas du cadre. Pas bloquant ici : la visio reste cachée (`VIDEO_VISIBLE` éteint) jusqu'au 022-z. Même correction pour sa propre image quand on est seul (« Vous » / « أنتم » en haut du cadre, loin de l'image en bandeau).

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

## Revue + QA (17/12/2026)

**Verdict : rouge** (un seul bloquant, petit à corriger). Entrée, salle à deux, caméra refusée, interrupteur et cloisonnement sont justes ; jamais d'enregistrement ; mais dans la salle, à 320 px avec la police à 200 %, le message d'attente sort de l'écran par le haut (critère 18 de la maquette, condition « police agrandie »).

### Suite complète
- `pnpm check` (worktree QA, base 5433) : **vert** — format, lint, types, 1 403 tests unitaires et d'intégration (i18n 132, domain 438, integrations 113, db 193, jobs 2, web 454, racine 71), build.
- E2E `visio.spec.ts`, ce poste (`E2E_PORT=3161`, Chromium téléphone et ordinateur, avec et sans visio) : visio cachée (client et professionnel), entrée, arabe, trois thèmes, lien inconnu, cloisonnement : **verts** ; tout ce qui entre dans la salle **rouge sur ce poste seulement** (problème connu de LiveKit sous Docker Desktop : dans l'essai CA1, la salle s'ouvre mais le micro n'est pas publié, « Micro coupé »). Premier passage gâché par des coupures de la base partagée (`Connection terminated`, `P1001`), rejoué.
- **CI de la PR #54 (commit 6fda556, exécution 50050785755)** : 9 vérifications vertes ; journaux lus : `visio.spec.ts` vert dans `chromium-phone-views-off` et `chromium-desktop-views-off`, y compris « à deux » (CA2) et l'entrée en audio seul (CA4) ; WebKit sauté (pas de caméra simulée).

### Critères d'acceptation
- CA1 : ✅ une seule demande (`mediaRequests` = 1, et 1 aussi après un refus), explication pendant l'attente (`role="status"`), « Entrer » en `aria-disabled` pendant l'attente, aperçu en miroir, bascules `aria-pressed`, une seule action principale, aucun champ — e2e + lecture.
- CA2 : ✅ par la CI (deux images nommées, `object-fit: contain`, trois boutons ≥ 56 px dans l'ordre Micro, Caméra, Raccrocher, inversés en arabe, axe ; raccrocher sans confirmation, focus sur le titre, « Revenir dans la visio » direct avec la caméra gardée coupée) ; construite avec `@livekit/components-react` (lecture). Non vu sur ce poste.
- CA4 : ✅ caméra refusée → `cameraDenied` en `role="alert"`, « Entrer sans caméra » puis salle avec caméra coupée et micro allumé (CI) ; couper la caméra en salle → le professionnel ne reçoit plus d'image (CI).
- CA7 : ⚠️ Playwright contre LiveKit local, Chromium, fr et ar, axe dans les trois thèmes : ✅ ; WebKit : non (pas de caméra simulée), noté ; captures : incomplètes (voir plus bas), pas encore validées par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ (axe e2e + 12 captures de l'entrée A, B, C, fr et ar, téléphone et ordinateur) ; salle commune sombre : CI.
- Police 200 % à 320 px : entrée ✅ (capture) ; **salle ❌** (bloquant 1).
- Arabe : ✅ `dir="rtl"`, panneau et aperçu inversés sur ordinateur (capture B ar), ordre des commandes inversé (CI) ; langue de la page : BUG-013.
- États : attente de l'accès, refus, tout refusé, seul en salle, l'autre arrive / repart : ✅ (e2e, CI) ; réseau lent : au 022-e.
- Clavier et lecteur d'écran : focus sur Micro à l'arrivée, sur le titre après « Raccrocher », annonces polies dans une seule zone `status` (e2e, CI) ; pas d'essai avec un vrai lecteur d'écran.

### Revue de code
Bloquant :
1. `apps/web/src/video/video-room.tsx` (zone `role="status"` en `absolute inset-x-4 bottom-4` dans un cadre `overflow-hidden`) — à 320 px et police à 200 %, le message « En attente de {nom}. Restez sur cette page… » grandit vers le haut et sa première ligne est coupée (« En attente de Nadia » invisible ; capture `etat-320px-police-200-salle-A-argile-fr-telephone.png`), et il recouvre sa propre image. Critère 18 de la maquette (« aucun texte coupé »). Piste : plafonner la taille de ce texte comme les étiquettes de nom (`min(…, 18px)`, maquette 7), ou une hauteur maximale avec défilement ; ajouter au test e2e un cas 320 px / 200 % qui vérifie que la zone `status` tient entière dans l'écran.

Important :
2. `apps/web/src/security-headers.ts` — `connect-src` élargi **aussi en production** à `ws://` et `http://` sur `localhost` / `127.0.0.1` (tout port) et à tout `*.livekit.cloud`. Pas exploitable seul (la CSP ne protège qu'en cas de script injecté), mais en cas de faille, un script injecté pourrait joindre des services du poste du visiteur ou envoyer des données vers n'importe quel projet LiveKit Cloud. Proposition : adresses locales seulement en développement ou pour le build des tests (variable lue au build, la CSP étant figée par `next.config.ts`) ; en production, le seul hôte du projet LiveKit (`LIVEKIT_URL` connu au build sur Render) au ticket 022-z au plus tard. Avis à demander à l'architecte ; non bloquant tant que `VIDEO_VISIBLE` est éteint.
3. `video-room.tsx` (`ControlButton`) — à 200 % sur 320 px, « Raccrocher » se coupe au milieu du mot (« Raccro / cher »). À juger par le designer (plafonner la taille du mot, comme 2) ; à corriger avec le bloquant si la même règle suffit.

Mineur :
4. `video-prejoin.tsx` (`enter`) — si la publication du micro ou de la caméra échoue après la connexion, on entre « Micro coupé » sans message. Acceptable ici (les boutons permettent de réessayer) ; à traiter avec le réseau au 022-e.
5. `.github/workflows/ci.yml` — image `livekit/livekit-server:v1.14.1` désignée par son étiquette, alors que les actions sont figées par empreinte ; `--network host` sans risque sur une machine de CI jetable ; clés `devkey` / `secret` publiques du mode développement. À faire relire par le devops (déjà demandé par le développeur).
6. `video-call-labels.ts` — textes `video.left.*` lus directement dans les messages pour contourner le garde-fou gauche/droite : acceptable (pas de variable, messages typés) ; à terme, une liste d'exceptions dans le garde-fou serait plus propre.
7. Aperçu sans texte quand micro et caméra sont refusés (icône seule) : le message d'erreur `role="alert"` explique déjà ; pas de clé fixée. Au PO s'il veut un mot.
8. Lien depuis P6 absent : prévu au 022-d (adresse `proVideoPath` prête).

Hors ticket : **BUG-013** — `/visio/{jeton}` ne s'ouvre pas dans la langue du rendez-vous (relais limité à `/rdv/`), test reproducteur désactivé dans `visio.spec.ts`.

Sécurité et vie privée (points demandés) : jeton d'accès LiveKit gardé en mémoire le temps de `room.connect`, jamais journalisé, jamais stocké (`localStorage`, cookie) ; seul le nom de l'erreur est journalisé côté serveur ; aucune API d'enregistrement (garde-fou `no-video-recording` vert, rien dans le diff) ; interrupteur éteint : `/visio/{jeton}`, `/pro/rendez-vous/{id}/visio` (avant même la lecture de la session) et `POST /api/visio/entree` répondent 404 ; pages `noindex`, rendues à la demande (`private, no-store`) ; professionnel A : 404 sur la visio d'un rendez-vous de B ou d'un rendez-vous sur place, route d'entrée refusée.

### Petites corrections faites par la QA (commit séparé)
- `apps/web/src/app/(app)/visio/[token]/layout.tsx` : commentaire « Aucune page encore » devenu faux.

### Tests ajoutés par la QA
- `visio.spec.ts` « entrée du professionnel : « introuvable », même pour son propre rendez-vous en visio » (interrupteur éteint : page 404 et route 404).
- `visio.spec.ts` « cloisonnement : A n'ouvre ni la visio d'un rendez-vous de B, ni celle d'un rendez-vous sur place » (page 404 sans nom du client, route `NOT_FOUND`).
- `visio.spec.ts` « BUG-013 : … langue du rendez-vous » (`test.fixme`, rouge vérifié : `lang` « fr » au lieu de « ar »).

### Contre-épreuves
- Contrôle de l'interrupteur retiré de la page du professionnel → le test « introuvable » échoue (200 au lieu de 404) ; annulé.
- Condition « rendez-vous en visio » retirée de `readVideoAppointment` → le test de cloisonnement échoue (200 au lieu de 404) ; annulé. `git diff` vide après les deux.

### Captures (`docs/captures/022-c/`, hors Git)
- Ajoutées par la QA : entrée en thèmes B et C, fr et ar, téléphone et ordinateur (8), copiées aussi dans le dossier du développeur (19 en tout).
- Manquent toujours : salle seul, salle à deux, « Vous avez quitté la visio », salle à 200 % après correction. Ce poste n'ouvre pas la salle ; la CI ne garde `e2e/test-results/` qu'en cas d'échec et saute `captures-022c` (pas de `CAPTURES_DIR`). Voie la plus simple : petit ajout dans `ci.yml` (devops) — en lancement manuel, poser `CAPTURES_DIR`, lancer `captures-022c` et publier le dossier en artefact ; puis `gh run download <id> -n captures-022c` (rien à installer).

### Non vérifié
- Salle sur ce poste (vue seulement par les journaux de la CI) ; WebKit / iPhone ; téléphone Android du porteur ; vrai lecteur d'écran ; arabe relu par un locuteur natif ; paysage du téléphone (lecture du code seulement).

## Corrections après la revue + QA (développeur, 17/12/2026)
- **Bloquant 1 (message d'attente à 320 px / 200 %)** : `video-room.tsx` — taille du texte plafonnée à 18 px (comme les étiquettes de nom), zone d'annonce bornée au cadre de l'image (haut et bas), au-delà le panneau défile et reste atteignable au clavier. Test e2e « salle à 320 px avec la police à 200 % » : le panneau tient entier dans le cadre, aucun défaut de mise en page, axe.
- **Point 3 (« Raccro/cher »)** : libellés des trois boutons plafonnés à 16 px, sans coupure au milieu d'un mot ; zone à toucher inchangée (rond de 56 px). Même test : aucun mot réparti sur deux lignes, chaque bouton ≥ 48 px.
- **Point 2 (CSP)** : `connect-src` n'a plus les adresses locales en production. Production : l'hôte de `LIVEKIT_URL` lue au build (`wss://` et `https://`), sinon `*.livekit.cloud` (note pour le 022-z : poser `LIVEKIT_URL` sur Render avant le build). Adresses locales seulement en développement et dans le nouveau build des tests `pnpm --filter @rdv/web build:e2e` (`apps/web/scripts/build-for-e2e.mjs`, lancé par `pnpm test:e2e`). Tests unitaires mis à jour (production avec et sans `LIVEKIT_URL`, jamais de local en production, développement et tests).
- **Captures en CI** : job `captures-022c` dans `ci.yml` (à part, ne bloque rien) : sur la PR de `feature/022-c-ecran-visio`, ou à la demande (Actions > CI > Run workflow, case « Produire aussi les captures de la visio »). Il construit le site des tests, démarre LiveKit, lance seulement `captures-022c` (Chromium téléphone et ordinateur) et publie l'artefact `captures-022c` (7 jours). Actions épinglées par empreinte, les mêmes que les autres jobs. `captures-022c.spec.ts` complété : salle seul, salle à deux en fr et ar (vue du client sur téléphone et ordinateur, vue du professionnel), page « Vous avez quitté la visio » du client et du professionnel, départ de l'autre vu par le client.
- Fusions : branche `qa/022-c`, puis `origin/develop` (conflit `docs/tests.md` : 7.23 de develop puis 7.24 de la QA).
- Vérifications : `pnpm check` vert (1 498 tests). E2E `visio.spec.ts` sur ce poste : inexploitable cette fois (base partagée coupée pendant la série : « Connection terminated unexpectedly » ; la salle ne s'ouvre pas sur ce poste) ; aucun échec lié aux changements ; la CSP du build des tests a été vérifiée dans `.next/routes-manifest.json`. **Le nouveau test 320 px / 200 % et les captures de la salle restent à confirmer par la CI.**
- Non traités, comme demandé : micro non publié sans message (022-e), langue de `/visio/` (BUG-013).

## Revue + QA, seconde passe (17/12/2026) — sur les corrections seulement

**Verdict : vert.** Le bloquant est corrigé, les deux points importants aussi ; il reste seulement des remarques mineures.

### Suite complète
- Fusion de `origin/feature/022-c-ecran-visio` (fa2a1c4, a280593) dans `qa/022-c`, sans conflit.
- `pnpm check` : **vert**, 1 498 tests (racine 71, i18n 137, domain 465, integrations 125, db 210, web 457, jobs 33), build.
- `pnpm test:e2e visio.spec.ts` (`E2E_PORT=3161`, Chromium ordinateur, avec et sans visio) : le **nouveau test 320 px / 200 % est vert sur ce poste**, de même que la visio cachée (client et professionnel), les trois thèmes, le cloisonnement et le lien inconnu. Les 5 tests qui ont besoin d'une salle complète échouent comme au premier passage (problème connu de LiveKit sous Windows, et coupures de la base `P1001` / `Connection terminated`) ; ils n'ont rien à voir avec les corrections.
- CI 50058520260 (fa2a1c4) : le test 320 px / 200 % est vert sur `chromium-phone-views-off` et `chromium-desktop-views-off`. Deux échecs, sans lien avec les corrections : C4 `document-title` (BUG-012, corrigé ailleurs) et les captures « à deux » en arabe, réparées par a280593 : exécution 50060646682, job `captures-022c` vert ; le seul échec restant est BUG-012 (webkit-desktop, C4).

### Corrections vérifiées
1. **Message d'attente** : texte plafonné à 18 px, zone `role="status"` bornée en haut et en bas du cadre, défilement au-delà. Captures de la CI `etat-320px-police-200-salle-A-argile-fr-telephone.png` et `…-ar-telephone.png` : le message est **entier**, lisible, sans mot coupé. **Défaut corrigé.** Libellés plafonnés à 16 px : « Raccrocher » et « مغادرة » tiennent sur une ligne.
2. **CSP** : le build de production (`pnpm build`, celui de `pnpm check`, de la CI `build` et de Render dans `render.yaml`) donne `connect-src 'self' wss://*.livekit.cloud https://*.livekit.cloud`, **sans aucune adresse locale** (vu dans `.next/routes-manifest.json`). Le build des tests (`build:e2e`) ajoute les adresses locales (même vérification). Les parties e2e de la CI passent par `pnpm test:e2e`, donc par `build:e2e`, et le job de captures aussi. Les adresses locales ne peuvent entrer en production que si `CSP_ALLOWS_LOCAL_VIDEO_SERVER=1` est posée au build : rien ne la pose hors du script des tests (`git grep`). Même un `LIVEKIT_URL` local, en production, retombe sur LiveKit Cloud (test unitaire).
3. **Job `captures-022c`** : à part, ne figure pas dans les `needs` du job `e2e`, donc ne bloque aucune vérification attendue. Actions épinglées par empreinte (checkout, cache, upload-artifact), droits en lecture seule hérités, aucun secret (clés LiveKit `devkey` / `secret` publiques du mode développement, base `rdv` / `rdv` de la CI). 35 captures produites (run 50058520260) : salle seul, salle à deux, départ de l'autre, pages de fin client et professionnel, 200 %.

### Contre-épreuves
- `security-headers.ts` : adresses locales forcées en production → 3 tests unitaires rouges ; annulé.
- `video-room.tsx` remis à l'état d'avant la correction (build des tests refait) → le test 320 px / 200 % échoue (`"top": false` : le panneau sort du cadre par le haut) ; annulé, build refait. `git diff` vide après les deux.

### Remarques (mineures, non bloquantes)
- `video-room.tsx` : le panneau d'annonce a `tabIndex={0}` en permanence, même quand il ne défile pas. Cela ajoute un arrêt de tabulation sans rôle après « Raccrocher » (la maquette, partie 6, prévoit Micro → Caméra → Raccrocher). Piste : ne le rendre focalisable que s'il déborde. À faire au 022-e ou plus tard.
- `ci.yml` : la condition `github.head_ref == 'feature/022-c-ecran-visio'` restera dans `develop` après la fusion. Il vaudrait mieux la retirer à la fusion (garder seulement le lancement à la main) : avis du devops ou du tech-lead.
- CSP : `LIVEKIT_URL` est lue **au build**. Si elle change sur Render, il faut reconstruire, sinon la visio est refusée par la CSP. C'est déjà noté dans `docs/deploiement.md` ; à rappeler au 022-z.
- Capture `salle-a-deux-client-fr-telephone.png` : l'étiquette du nom de l'autre est en bas du cadre, loin de l'image quand l'image est en bandeau (téléphone tenu droit, image de l'ordinateur en largeur). À montrer au designer, sans urgence.
- Toujours ouverts depuis la première passe : micro non publié sans message (022-e), BUG-013, image LiveKit désignée par son étiquette.

### Non vérifié
- WebKit et iPhone ; téléphone Android du porteur ; lecteur d'écran à la main.

## Recette PO (17/12/2026)

**Verdict : accepté avec réserves.** Faite **sur dossier** : lecture de la fiche, des textes codés (`packages/i18n/src/messages/fr/video.json`, `ar/video.json`), de `apps/web/src/video/video-prejoin.tsx`, et des 35 captures de la CI (exécution 50058520260 ; image verte = caméra simulée). Pas d'essai sur appareil (téléphone du porteur, iPhone) : prévu au 022-z.

### Textes
- **Les 31 clés du tableau sont codées mot pour mot**, en français et en arabe (comparaison clé par clé). Espaces insécables du français avant « : » présents (S-038 ; aucune espace ordinaire avant « : ; ? ! » dans `fr/video.json`).
- **Vouvoiement** partout (« Acceptez », « Restez », « Vous pouvez… ») ; en arabe, pluriel de politesse (« اقبلوا », « ابقوا », « يمكنكم »).
- **Formes neutres en arabe** : aucun verbe ni pronom accordé avec `{name}` (« معكم الآن », « في انتظار عودة », « تلقائيًا », « تظهر صورتكم », `cameraDenied` sans le nom). Règle « فيديو » dans les boutons et mots courts, « مكالمة الفيديو » dans les phrases : respectée (S-047).
- **« La visio n'est jamais enregistrée. »** / « لا تُسجَّل مكالمة الفيديو أبدًا. » : présente sous l'action principale de l'entrée, dans tous les états (S-050). Vraie : aucune API d'enregistrement (garde-fou vert, revue + QA).
- Aucun mot propre à un métier (« visio », jamais « consultation » ni « séance ») ; rien qui présente la visio comme une téléconsultation.

### Explication de l'autorisation caméra et micro (CA1)
- `permissionHint` s'affiche **pendant** l'attente de la réponse du navigateur, avec « En attente de votre réponse… » dans l'aperçu (code, et e2e de la revue + QA : une seule demande). Pas de capture de cet état (il dure le temps de la fenêtre du navigateur) : vérifié par le code et les tests.
- Aide aux réglages : « l'icône juste à côté de l'adresse », sans « cadenas » (S-051). À vérifier sur un vrai Chrome Android et Safari iPhone au 022-z (déjà noté).

### Cas refusés (CA4)
- **Caméra refusée** (captures fr téléphone et ordinateur) : alerte claire, action principale « Entrer sans caméra » (icône micro), « Réessayer » en second, aide aux réglages ; l'aperçu dit « Caméra coupée » et le niveau du micro reste visible : on comprend qu'on sera entendu. Conforme.
- **Tout refusé** (captures ar, thème C) : « Réessayer » en principal, « Entrer quand même » en lien, conséquence dite (« لن يُسمع صوتكم »). Conforme. Aperçu sans texte : voir décision (a), accepté tel quel.
- `deviceUnavailable` : texte conforme (pas de capture ; état difficile à simuler).

### Salle et page de fin
- Salle seul, à deux, autre parti (fr et ar, téléphone et ordinateur) : textes conformes ; « n'est plus dans la visio » ne prête pas à l'autre un geste qu'il n'a peut-être pas fait ; boutons Micro, Caméra, Raccrocher avec leurs mots, inversés en arabe ; 320 px à 200 % : message d'attente entier, « Raccrocher » sur une ligne.
- **Page « Vous avez quitté la visio »** : client — titre, « Vous pouvez fermer cette page. », « Revenir dans la visio » (fr et ar) ; professionnel — titre, « Retour au rendez-vous » en principal, « Revenir dans la visio » en second, sans la phrase « fermer cette page » (il a un endroit où revenir). Un seul « Retour au rendez-vous ». Conforme à la maquette.
- Heures : « (heure du Maroc, GMT) » côté client, aucune mention côté professionnel (décision 26). Conforme.

### Périmètre
Rien hors de la première version : ni discussion écrite, ni partage d'écran, ni enregistrement, ni groupe, ni minuteur ; rien de facturé ni montré au client sur les minutes. Rien ne contredit « ce que le produit ne fait pas ».

### Réserves (ne bloquent pas la fusion de 022-c ; la visio reste cachée jusqu'au 022-z)
1. **Étiquette du nom loin de l'image** sur téléphone tenu droit (décision (b) ci-dessus) : **reportée au 022-e, CA5** (ajouté le 2026-12-17). À faire avant d'allumer la visio.
2. **Relecture de l'arabe par un locuteur natif** : toujours à faire avant l'ouverture au public (« مغادرة », « معكم الآن في مكالمة الفيديو », règle « فيديو » / « مكالمة الفيديو »).
3. Remarques mineures de la revue + QA (panneau d'annonce focalisable même sans défilement, micro non publié sans message) : déjà rattachées au 022-e ; d'accord.

## PR
