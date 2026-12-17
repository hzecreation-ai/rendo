# Ticket 022-c — Écran de visio : entrée et salle à deux (écran C5)

- **Statut** : en cours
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
