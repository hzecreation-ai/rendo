# Ticket 022-e — Écran de visio : réseau faible, navigateur incompatible et refus du serveur (écran C5)

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #60) ; captures validées par le porteur le 2026-12-17 (« oui »)
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 022-c ; maquette de l'écran C5 (états d'erreur) validée
- **Besoins** : périmètre point 5 ; contexte d'usage (réseau mobile instable, navigateur intégré d'Instagram, iPhone dans Safari) ; architecture parties 7.1 (C5), 8.2, 10 ; ADR 003
- **Recette PO** : requise (messages d'erreur)
- **Branche** : `feature/022-e-visio-reseau-erreurs`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel, sans rien installer » (décision 16.5) ; « la visio doit rester utilisable sur un réseau mobile instable » (`CLAUDE.md`, contexte d'usage).

## Objectif
L'écran de visio du ticket 022-c reste utilisable quand le réseau faiblit ou se coupe, prévient avant d'entrer si le navigateur ne convient pas, et explique clairement chaque refus du serveur. Seconde moitié de l'ancien ticket 022-c, découpé sur l'avis du PO.

## Critères d'acceptation
- [ ] CA1 : réseau faible : diffusion en plusieurs qualités et réception adaptée (réglages LiveKit actifs), résolution maximale 540p, reconnexion automatique ; connexion perdue → message clair et bouton « Réessayer ».
- [ ] CA2 : navigateur incompatible (par exemple navigateur intégré d'une appli) détecté **avant** d'entrer → conseil d'ouvrir le lien dans Chrome ou Safari, avec un bouton pour copier le lien.
- [ ] CA3 : refus du serveur affichés clairement, chacun avec ce qu'il faut faire : trop tôt (avec l'heure d'ouverture), terminé, annulé, lien invalide.
- [ ] CA4 : tests Playwright contre le serveur LiveKit local : coupure puis retour du réseau simulés, navigateur incompatible simulé, quatre refus ; `fr` et `ar` ; axe dans les trois thèmes ; suite complète verte ; captures validées par le porteur.
- [ ] CA5 *(ajouté par le PO le 2026-12-17, réserve de la recette du 022-c)* : dans la salle, l'étiquette du nom de l'autre (avec son icône « micro coupé ») est collée au coin bas de début de **son image affichée**, pas du cadre, comme le prévoit la maquette C5 ; vrai aussi quand l'image est en bandeau (téléphone tenu droit, autre personne sur ordinateur en largeur) et en arabe. Même règle pour « Vous » sur sa propre image quand on est seul. Capture avant / après de `salle-a-deux-client-fr-telephone` et `salle-seul-ar-telephone`. Aucun texte nouveau.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1 ; fond de la visio décidé par le designer)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone en portrait et paysage, ordinateur
- [x] Hors ligne / réseau lent : coupure et retour du réseau pendant la séance
- [x] États vide, chargement, erreur : c'est l'objet du ticket
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur réseau mobile, arrivé depuis Instagram
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant) : erreurs annoncées
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-17 (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, partie 3.2). Espaces insécables du français selon S-038. `{heure}` avec `time.oneZone` côté client, sans mention côté professionnel (S-026). Arabe à faire relire par un locuteur natif. Les clés `video.retry` et `video.opened` ne sont pas créées (`common.retry` et `appointment.videoOpenNow` existent).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `video.network.weak` | Votre connexion est faible. Couper votre caméra peut améliorer le son. | اتصالكم ضعيف. إغلاق الكاميرا قد يحسّن الصوت. | ☑ 2026-12-17 |
| `video.network.weakOther` | La connexion de {nom} est faible. Son image peut se figer. | اتصال {nom} ضعيف. قد تتوقف الصورة للحظات. | ☑ 2026-12-17 |
| `video.network.reconnecting` | Connexion perdue. Reconnexion… | انقطع الاتصال. جارٍ إعادة الاتصال… | ☑ 2026-12-17 |
| `video.error.connectionLost.title` | La connexion a été coupée | انقطع الاتصال | ☑ 2026-12-17 |
| `video.error.connectionLost.text` | Vérifiez votre réseau, puis réessayez. | تحقّقوا من الشبكة ثم أعيدوا المحاولة. | ☑ 2026-12-17 |
| bouton « Réessayer » | `common.retry` *(existante)* | | — |
| `video.error.unsupportedBrowser.title` | Ouvrez ce lien dans Chrome ou Safari | افتحوا هذا الرابط في Chrome أو Safari | ☑ 2026-12-17 |
| `video.error.unsupportedBrowser.text` | Ce navigateur ne permet pas la visio. Copiez le lien, puis collez-le dans Chrome ou Safari. | هذا المتصفح لا يدعم مكالمات الفيديو. انسخوا الرابط ثم ألصقوه في Chrome أو Safari. | ☑ 2026-12-17 |
| `video.error.unsupportedBrowser.menuHint` | Ou cherchez « Ouvrir dans le navigateur » dans le menu de cette appli. | أو ابحثوا عن «فتح في المتصفح» في قائمة هذا التطبيق. | ☑ 2026-12-17 |
| `video.copyLink` | Copier le lien | نسخ الرابط | ☑ 2026-12-17 |
| `video.linkCopied` | Lien copié. Collez-le dans Chrome ou Safari. | تم نسخ الرابط. ألصقوه في Chrome أو Safari. | ☑ 2026-12-17 |
| `video.error.tooEarly.title` | La visio n'est pas encore ouverte | لم تُفتح مكالمة الفيديو بعد | ☑ 2026-12-17 |
| `video.error.tooEarly.text` | Elle ouvrira le {jour} à {heure}. | ستُفتح يوم {jour} على الساعة {heure}. | ☑ 2026-12-17 |
| `video.error.tooEarly.hint` *(client ; si la question 4 au porteur est acceptée)* | Si vous gardez cette page ouverte, la visio s'affichera ici à cette heure-là. Sinon, revenez avec le bouton « Rejoindre la visio » de votre rappel. | إذا أبقيتم هذه الصفحة مفتوحة، ستظهر مكالمة الفيديو هنا في ذلك الوقت. وإلا، عودوا عبر زر «الانضمام إلى الفيديو» في التذكير. | ☑ 2026-12-17 |
| `video.error.tooEarly.hint` *(client ; si la question 4 est refusée)* | Revenez à ce moment-là avec le bouton « Rejoindre la visio » de votre rappel. | عودوا في ذلك الوقت عبر زر «الانضمام إلى الفيديو» في التذكير. | ☑ 2026-12-17 |
| annonce à l'ouverture | `appointment.videoOpenNow` (ticket 022-d) | | — |
| `video.error.ended.title` | Ce rendez-vous est terminé | انتهى هذا الموعد | ☑ 2026-12-17 |
| `video.error.ended.text` | La visio n'est plus ouverte. | لم تعد مكالمة الفيديو مفتوحة. | ☑ 2026-12-17 |
| `video.error.cancelled.title` | Ce rendez-vous a été annulé | تم إلغاء هذا الموعد | ☑ 2026-12-17 |
| `video.error.cancelled.text` | La visio n'aura pas lieu. | لن تتم مكالمة الفيديو. | ☑ 2026-12-17 |
| `video.error.roomFull.title` | Il y a déjà deux personnes dans cette visio | يوجد شخصان بالفعل في مكالمة الفيديو هذه | ☑ 2026-12-17 |
| `video.error.roomFull.text` | Si vous l'avez ouverte sur un autre appareil, quittez-la d'abord, puis réessayez. | إن فتحتموها على جهاز آخر، غادروها أولًا ثم أعيدوا المحاولة. | ☑ 2026-12-17 |
| `video.error.serverUnavailable` | Le service de visio ne répond pas pour le moment. Réessayez dans un instant. | خدمة الفيديو لا تستجيب حاليًا. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-17 |
| `video.error.openedElsewhere.title` | La visio s'est ouverte sur un autre appareil | فُتحت مكالمة الفيديو على جهاز آخر | ☑ 2026-12-17 (recette 022-b, S-053) |
| `video.error.openedElsewhere.text` | Elle ne peut être ouverte que sur un seul appareil à la fois. | لا يمكن فتحها إلا على جهاز واحد في كل مرة. | ☑ 2026-12-17 (recette 022-b, S-053) |
| bouton de l'appareil remplacé | `video.left.rejoin` *(« Revenir dans la visio », 022-c)* ; pas de reconnexion automatique | | ☑ 2026-12-17 |
| lien invalide, expiré, inconnu (`video.error.invalidLink`) | page « lien plus valable » de C4 : clés `clientAppointment.linkExpired.*` (fixées le 2026-12-16), aucune clé nouvelle | | ☑ 2026-12-17 |
| `clientAppointment.rebook` | *(existante)* Choisir un autre créneau | *(existante)* | — |

## Hors périmètre
- Entrée et salle (022-c) ; boutons « Rejoindre la visio » (022-d) ; essais réels (022-z).
- Partage d'écran, discussion écrite, enregistrement, séances de groupe : non prévus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : ticket créé en découpant 022-c sur l'avis du PO : 022-c garde l'entrée, la salle et la caméra refusée ; 022-e prend le réseau faible, le navigateur incompatible et les refus du serveur.
- 2026-12-17, designer : maquette des états d'erreur de C5 prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html`, partie 4 (réseau faible, reconnexion, échec, navigateur incompatible, trop tôt, terminé, annulé, lien plus valable, salle pleine) et fiche `c5-visio.md` (tableau 2.4, critères 10 à 13, textes proposés à fixer par le PO). Le lien invalide reprend la page « lien plus valable » de C4. Question 4 au porteur dans `docs/design/maquettes/LISEZMOI.md`.
- 2026-12-17, PO (`docs/revues/2026-12-17-maquette-c5-visio-po.md`) : textes fixés (tableau ci-dessus). Conseil « réseau faible » au conditionnel (« peut améliorer le son ») : couper sa caméra allège ce qu'on envoie, sans garantie (S-052). « Service de visio » pour l'erreur du serveur. Recommandation au porteur : oui à la question 4 (le rappel d'une heure avant arrive 45 minutes avant l'ouverture : cas fréquent), avec le texte d'aide adapté ; si elle est refusée, la seconde version de `video.error.tooEarly.hint` s'applique.
- 2026-12-17, porteur (décision 46) : maquette C5 validée, oui aux cinq questions ; donc la question 4 est acceptée et la première version de `video.error.tooEarly.hint` s'applique.

## Réalisation (développeur, 17/12/2026)

Écran C5 quand quelque chose ne va pas (maquette validée, décision 46 ; textes du tableau ci-dessus, mot pour mot, `fr` et `ar`). La visio reste cachée derrière `VIDEO_VISIBLE`.

- **Page de l'arrivée calculée par le serveur** (`video-page-state.ts`, heure du serveur) : annulé et terminé d'abord, puis navigateur qui ne convient pas, puis « trop tôt », sinon l'entrée. Ces pages ne demandent **jamais** l'accès à la caméra (testé : 0 demande).
- **CA2, navigateur** : reconnu sur le serveur par son nom (navigateurs intégrés d'Instagram et de Facebook, Android et iPhone ; WhatsApp n'en fait pas partie, il ouvre Chrome ou Safari), puis dans la page par les fonctions (WebRTC, accès caméra et micro) **avant** la demande d'accès. Page 4d : titre, texte, aide du menu, « Copier le lien » (copie l'adresse de la page, repli pour les navigateurs sans presse-papiers), « Lien copié… » dans une zone `status`.
- **CA3, refus** : trop tôt (jour et heure d'ouverture ; `time.oneZone` côté client, aucune mention côté professionnel ; aide du client « si vous gardez cette page ouverte… » ; carte du rendez-vous) qui **passe seule à l'entrée** à l'heure d'ouverture, délai donné par le serveur, avec l'annonce `appointment.videoOpenNow` (`role="status"`) ; terminé (professionnel : « Retour au rendez-vous » en bouton plein, une seule fois) ; annulé (client : « Choisir un autre créneau » vers `/{slug}` ; professionnel : « Retour au rendez-vous ») ; lien invalide : page « lien plus valable » de C4 (inchangée ; aussi pour un lien de visio d'un rendez-vous sur place). Refus reçu en appuyant sur « Entrer » (l'état a changé depuis l'affichage) : la page est rechargée et le serveur montre la bonne page ; `ROOM_FULL` : page 4i, titre focalisé, « Réessayer » rentre directement ; service injoignable, trop de demandes, réseau coupé : `video.error.serverUnavailable` sous le bouton (`role="alert"`), qui réessaie. `common.error.generic` n'est plus utilisé par C5.
- **Autre appareil** (recette 022-b, S-053) : fermeture LiveKit `DUPLICATE_IDENTITY` → page `video.error.openedElsewhere.*` avec « Revenir dans la visio » (et « Retour au rendez-vous » pour le professionnel), **sans** reconnexion automatique.
- **CA1, réseau** : réglages LiveKit (540p, simulcast 180p/360p, `adaptiveStream`, `dynacast`) et **politique de reconnexion** : essais à 0 ; 0,3 ; 1,2 ; 2,7 s puis toutes les 3 s, abandon quand l'essai suivant commencerait après 30 s (`video-connection.ts`). Pendant la reconnexion : voile sur la dernière image, `video.network.reconnecting` dans une zone `status` toujours présente, « Raccrocher » utilisable (planche 4b). Échec : page sombre `video.error.connectionLost.*`, titre focalisé, « Réessayer » rentre sans repasser par l'entrée (4c). Connexion faible (qualité LiveKit « faible » ou « perdue ») : bandeau au-dessus de l'image (4a), la sienne (`network.weak`) avant celle de l'autre (`network.weakOther`), retiré après 5 s de bonne connexion (pas de clignotement).
- **CA5** : l'image est posée dans une boîte qui a exactement la taille de l'image **affichée** (format lu sur la vidéo, unités de conteneur) ; l'étiquette du nom de l'autre (avec « micro coupé ») et « Vous » quand on est seul y sont au coin bas de début, collées à l'image même en bandeau, aussi en arabe. Aucun texte nouveau.
- **Remarques de la QA du 022-c** : panneau d'annonce focalisable **seulement s'il défile** (Tab : Micro → Caméra → Raccrocher) ; micro ou caméra qui ne s'allument pas (à l'entrée ou par les boutons de la salle) → bandeau `video.error.deviceUnavailable` au lieu d'un « Micro coupé » muet.
- Couleurs du bandeau et du voile (planche 7) en jetons communs `--color-room-warning`, `--color-room-warning-bg`, `--color-room-veil`, contrastes testés.

### Fichiers modifiés
- Logique pure (+ tests) : `apps/web/src/video/video-support.ts`, `video-connection.ts`, `video-page-state.ts`, `video-entry-client.ts` (`entryRefusalScreen`), `video-room-options.ts` (+ nouveau test des réglages).
- Écran : `apps/web/src/video/video-call.tsx`, `video-prejoin.tsx`, `video-room.tsx`, `video-status-views.tsx` (nouveau), `video-labels.ts` ; serveur : `apps/web/src/server/video/video-call-labels.ts`, `video-initial-state.ts` (nouveau) ; pages `apps/web/src/app/(app)/visio/[token]/page.tsx`, `apps/web/src/app/(app)/pro/(espace)/rendez-vous/[id]/visio/page.tsx`.
- Style : `apps/web/src/styles/themes/common.css`, `apps/web/src/app/globals.css`, `theme-tokens.test.ts`, `apps/web/src/components/ui/icons.tsx` (`SignalIcon`, `BrowserIcon`, `PeopleIcon`).
- Textes : `packages/i18n/src/messages/{fr,ar}/video.json`.
- Tests de bout en bout : `e2e/tests/visio-erreurs.spec.ts` (nouveau), `e2e/tests/captures-022e.spec.ts` (nouveau) ; CI : `.github/workflows/ci.yml` (le job `captures-022c` lance aussi `captures-022e` ; sa règle de déclenchement n'est pas changée).

### Comment tester
- `pnpm check` ; `E2E_PORT=3231 pnpm test:e2e visio-erreurs --project=chromium-phone-views-off --project=chromium-desktop-views-off` (serveur LiveKit local lancé pour les tests « dans la salle » et « CA5 »).
- Captures : Actions > CI > Run workflow sur `feature/022-e-visio-reseau-erreurs`, case « Produire aussi les captures de la visio » ; artefact `captures-022c` (captures 022-c **et** 022-e). Avant / après du CA5 : `salle-a-deux-client-fr-telephone` et `salle-seul-ar-telephone` (avant : exécution 50058520260 du 022-c).
- À la main : un rendez-vous en visio dans 2 h (trop tôt), passé de 3 h (terminé), annulé ; le même lien `/visio/{jeton}` ouvert dans le navigateur d'Instagram ; couper le Wi-Fi pendant la visio (voile, puis après 30 s « La connexion a été coupée »).

### Résultats
- `pnpm check` : **vert**, 1 591 tests (racine 71, i18n 141, domain 478, integrations 125, db 216, web 520, jobs 40), build.
- E2E sur ce poste (`E2E_PORT=3231`, Chromium téléphone et ordinateur, visio allumée) : **verts** pour tout ce qui précède la salle : navigateur d'Instagram et navigateur sans WebRTC (aucune demande d'accès, copie du lien vérifiée dans le presse-papiers), trop tôt (fr, ar, professionnel) et passage seul à l'entrée avec l'annonce, terminé (professionnel, client en arabe), annulé (trois thèmes avec axe, arabe, professionnel), annulé pendant que la page est ouverte, service indisponible et hors ligne, salle pleine ; non-régression `visio.spec.ts` (hors salle) et `rejoindre-la-visio.spec.ts` (022-d) : 62 tests verts en rejeu à 4 workers. Un premier passage à 12 workers a eu 21 échecs dus aux coupures de la base partagée (`sql-runner : Connection terminated`) et aux tests qui entrent dans la salle.
- **Dans la salle** (coupure et retour du réseau, autre appareil, CA5) : **non vérifié sur ce poste** (LiveKit sous Docker Desktop, problème connu) ; la salle s'y est ouverte une fois, le voile « Reconnexion… » est apparu, puis la page « La connexion a été coupée » (la reconnexion n'aboutit pas ici). **À confirmer par la CI** (Linux), avec les captures du job `captures-022c` lancé à la main.
- Non vérifié sur appareil (téléphone Android du porteur, iPhone), ni dans le vrai navigateur d'Instagram, ni sur une vraie coupure de Wi-Fi : au 022-z.

### Points d'attention pour la revue
- **Hors périmètre strict, signalé** : `ci.yml` (filtre des captures élargi à `captures-022`) ; jetons de couleur ajoutés (planche 7).
- **CI** : le job de captures ne part tout seul que sur la branche du 022-c (`github.head_ref == 'feature/022-c-ecran-visio'`, non modifié comme demandé) ; pour le 022-e, le lancer à la main. Proposition au devops / tech-lead : remplacer cette condition par une étiquette de PR (par ex. `captures`) ou ne garder que le lancement à la main.
- **« Vous » seul dans la salle** : collé au bas de l'image (CA5) ; quand l'image remplit toute la hauteur du cadre (caméra de téléphone tenue droite, en vrai), le message d'attente, en bas du cadre, peut le recouvrir en partie. À regarder sur les captures par le designer.
- **Connexion faible** : la qualité est mesurée par le serveur LiveKit ; pas de moyen fiable de la provoquer dans un test de bout en bout : logique testée en unitaire (`isWeakConnection`, `networkNoticeOf`), rendu à voir au 022-z sur un vrai réseau. Pas de capture du bandeau.
- **Coupure simulée** dans les tests : la connexion de signalisation (WebSocket `/rtc`) est coupée par Playwright (`routeWebSocket`) ; l'image (UDP) ne l'est pas. C'est ce qui déclenche la reconnexion de LiveKit ; une vraie coupure (Wi-Fi) reste à essayer au 022-z.
- **Refus reçu à l'entrée → rechargement** : choix pour avoir une seule source de vérité (le serveur) au lieu de refaire les pages dans le navigateur ; pas de boucle possible (après rechargement, rien n'entre tout seul).
- **Copie impossible** (presse-papiers refusé et repli refusé) : l'adresse s'affiche, sélectionnable, pour une copie à la main ; ce n'est pas un texte (aucune clé).
- **`deviceUnavailable` réutilisé dans la salle** (micro ou caméra qui ne s'allument pas) : texte déjà fixé pour l'entrée ; à confirmer par le PO pour cet usage.
- **Pro sur la page « connexion coupée »** : seul « Réessayer », comme la planche 4c (pas de « Retour au rendez-vous »).
- Arabe à faire relire par un locuteur natif (déjà noté par le PO).

## Revue + QA (17/12/2026)

**Verdict : vert.** Les pages d'erreur, la reconnexion et l'étiquette collée à l'image sont conformes à la maquette et aux textes du PO. Le serveur ne laisse rien fuiter. La CI de la PR #60 était rouge à cause d'un ancien test du 022-c, devenu ambigu (pas un défaut du produit) : la QA l'a corrigé en une ligne. Il reste à envoyer ce commit et à faire repasser la CI.

### Suite complète
- `pnpm check` (worktree QA) : **vert**, 1 591 tests (racine 71, i18n 141, domain 478, integrations 125, db 216, web 520, jobs 40), build.
- E2E sur ce poste (`E2E_PORT=3251`, `chromium-phone-views-off` et `chromium-desktop-views-off`) : `visio-erreurs` « avant la salle » **32/32 verts** (dont le test ajouté par la QA). Non-régression hors salle de `visio.spec` et de `rejoindre-la-visio` (avec `chromium-phone`) : **36/36 verts**.
- CI de la PR #60 (exécution 50102089378, commit fa4c171) : check, integration, build et e2e parties 1 à 3 verts. **Partie 4/4 rouge** : `visio.spec.ts:388`, « à deux : chacun voit l'autre… (CA2) », sur Chromium téléphone et ordinateur, toujours avec l'erreur `strict mode violation: getByRole('status') resolved to 4 elements`. Le 022-e ajoute des zones `status` à la salle (bandeaux, voile, annonce de l'ouverture). Le test du 022-c cherchait « la » zone `status` sans préciser laquelle. Corrigé par la QA (voir plus bas). Le reste de ce test ne s'est pas exécuté en CI sur cette branche. D'après la lecture du code, aucune autre assertion n'est touchée par le 022-e.
- Dans la même exécution, les tests du 022-e qui entrent dans la salle sont **verts sur Linux** : coupure et retour du réseau, autre appareil, CA5 (seul fr/ar, à deux), Chromium téléphone et ordinateur.
- Captures (exécution 50102169314, job `captures-022c` réussi, 137 images) : relues par la QA.

### Critères d'acceptation
- CA1 : ✅ réglages 540p, simulcast 180p/360p, `adaptiveStream`, `dynacast` et politique de reconnexion (`video-room-options.test.ts`). Reconnexion bornée (`video-connection.test.ts`, contre-épreuve). Voile, puis « La connexion a été coupée », puis « Réessayer » : e2e vert en CI et captures `salle-reconnexion-*` et `salle-connexion-coupee-*` relues. Le bandeau « connexion faible » n'est vérifié qu'en unitaire.
- CA2 : ✅ Instagram et Facebook sont reconnus sur le serveur, un navigateur sans WebRTC dans la page. **Aucune demande caméra** sur ces pages (e2e, contre-épreuve). La copie du lien est vérifiée dans le presse-papiers. Arabe et axe vérifiés. Captures `etat-navigateur-integre-*` relues.
- CA3 : ✅ trop tôt (jour et heure ; « (heure du Maroc, GMT) » côté client seulement, contre-épreuve côté pro), avec passage seul à l'entrée et annonce. Terminé, annulé et lien invalide (page C4) vérifiés. Salle pleine et service indisponible aussi. Changement d'état après l'affichage → rechargement vers la bonne page.
- CA4 : ✅ sauf la validation des captures par le porteur (à faire). Tests e2e coupure et retour (CI), navigateur, refus, fr et ar, axe dans les trois thèmes (page « annulé »).
- CA5 : ✅ test de placement vert en CI (fr, ar, à deux avec micro coupé). Captures `salle-a-deux-client-fr-telephone` et `salle-seul-ar-telephone` relues : étiquette collée au coin bas de début de l'image en bandeau, à droite en arabe.

### Conditions de vérification
- Trois thèmes : ✅ (annulé, axe ; captures trop tôt A/B/C) ; police agrandie et 320 px : ✅ captures `etat-320px-police-200-*` (trop tôt, navigateur, entrée, salle), sans débordement ; téléphone et ordinateur : ✅ ; fr et ar : ✅ ; hors ligne : ✅ entrée hors ligne (e2e) et coupure de la signalisation (CI) ; erreurs annoncées : ✅ (`alert` pour le service, `status` pour le voile et la copie, titre focalisé sur les pages qui remplacent la salle).

### Revue de code
Bloquant :
- (aucun)

Important :
- I1 (corrigé par la QA, à faire repasser) : `e2e/tests/visio.spec.ts:388`. Le sélecteur `getByRole("status")` n'est plus unique depuis le 022-e, d'où la CI rouge. Commit QA séparé : lecture dans `[data-room-notice]`. **CI à relancer** après l'envoi de la branche.

Mineur :
- M1 `apps/web/src/video/video-connection.ts` : aucun essai n'est *lancé* après 30 s. En revanche, le dernier essai peut durer quelques secondes (délais internes de LiveKit) : la page « connexion coupée » peut donc arriver un peu après 30 s. C'est conforme au « environ 30 s » de la maquette.
- M2 `apps/web/src/video/video-room.tsx` (`toggleMicrophone` / `toggleCamera`) : si le micro ne s'allume pas, couper ensuite la caméra avec succès efface le bandeau `deviceUnavailable`, alors que le micro reste en échec. Proposition : un état par appareil.
- M3 `apps/web/src/video/video-room.tsx` (`useIsWeakConnection`) : seuls les changements de qualité sont écoutés, pas la qualité au montage. Si la connexion est déjà faible à l'arrivée, le bandeau n'apparaît qu'au premier changement suivant.
- M4 `apps/web/src/video/video-entry-client.ts` : `RATE_LIMITED` affiche « Le service de visio ne répond pas… ». C'est acceptable, à confirmer par le PO avec l'usage de `deviceUnavailable` dans la salle (point déjà ouvert par le développeur).
- M5 (sécurité, lu et accepté) : sur la page « navigateur », si la copie échoue, l'adresse affichée contient le jeton personnel. C'est le lien de la personne, déjà dans sa barre d'adresse : ce n'est pas une fuite. Le `VideoEntryBody` des pages d'erreur ne contient que ce jeton (client) ou l'identifiant du rendez-vous (pro), jamais de jeton LiveKit (test ajouté). L'accès du pro à son seul rendez-vous n'a pas changé (`agendaScopeOf`, T022c-02).
- M6 (CI) : le job de captures ne part seul que sur la branche du 022-c. La proposition du développeur (étiquette de PR) est à trancher par le devops ou le tech-lead.

Minuteries : `TooEarlyView` (minuterie et `visibilitychange`), `useIsWeakConnection` (minuterie de 5 s) et `useIsScrollable` (`ResizeObserver`) sont nettoyés au démontage. Le délai de la page « trop tôt » vient du serveur et ne dépasse pas un jour (`openingRefreshPlan`). Contrastes : jetons `room-warning` testés, et le texte sur le voile mesure 9,4:1 au pire (image blanche dessous, calcul de la QA).

### Petites corrections faites par la QA (commit séparé)
- `5e77948` : `e2e/tests/visio.spec.ts:388`, sélecteur de l'annonce d'arrivée rendu unique (I1). Non rejoué ici, car la salle ne s'ouvre pas sur ce poste. Le journal de la CI montre que la zone visée est la seule qui contient ce texte.

### Tests ajoutés par la QA
- `bd34275`, « pages d'erreur : aucune demande d'entrée ni jeton de la salle dans la page (QA 022-e) » (`visio-erreurs.spec.ts`). Annulé, trop tôt et terminé : aucun appel de `/api/visio/entree`, aucun jeton LiveKit (`eyJ…`), aucune adresse du serveur de visio dans le HTML, aucune demande caméra.

### Contre-épreuves
- Contrôle des fonctions du navigateur retiré de l'entrée (`video-prejoin.tsx`) → « navigateur sans connexion directe » rouge.
- « heure du Maroc » mise aussi côté pro (`video-initial-state.ts`) → « trop tôt, côté professionnel » rouge.
- Appel de `/api/visio/entree` ajouté aux pages d'information (`video-status-views.tsx`) → test ajouté par la QA rouge (`Received: 1`).
- `RECONNECT_GIVE_UP_MS` porté à 300 s → « abandon quand le prochain essai commencerait après 30 secondes » rouge.
- Tout annulé, `git diff` du code vide, site reconstruit.
- Le CA5 n'a pas eu de contre-épreuve : la salle ne s'ouvre pas sur ce poste.

### Non vérifié
- La salle sur ce poste Windows (vérifiée seulement par la CI Linux) ; le correctif I1 non rejoué en local.
- Le bandeau « connexion faible » en vrai (pas de capture) ; une vraie coupure Wi-Fi (seule la signalisation est coupée dans les tests) ; le vrai navigateur d'Instagram.
- WebKit et iPhone ; **non vérifié sur appareil** (téléphone Android du porteur) : au 022-z.
- Lecteur d'écran à la main ; arabe relu par un locuteur natif.
- Les captures restent à valider par le porteur. Le cas où « Vous » peut être recouvert par le message d'attente (image de caméra en hauteur) n'a pas de capture : à voir par le designer.

## Recette PO (17/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : lecture de la fiche (réalisation, revue + QA), des textes `packages/i18n/src/messages/{fr,ar}/video.json` et des captures de la CI (exécution 50102169314). Non vérifié sur appareil (au 022-z).

### Textes
- `fr` et `ar` conformes, mot pour mot, au tableau « Textes exacts » (variables `{day}`/`{time}` et `{name}` dans les fichiers, à la place de `{jour}`/`{heure}`/`{nom}` du tableau : simple nom de variable, sans effet à l'écran). Première version de `video.error.tooEarly.hint` bien appliquée (décision 46).
- **Aucun texte ne change, aucune clé nouvelle.** Arabe toujours à faire relire par un locuteur natif.

### Décisions
1. **`video.error.deviceUnavailable` dans la salle** (micro ou caméra qui ne s'allume pas) : **accepté tel quel**. Le texte (« Votre caméra ou votre micro ne répond pas. Une autre appli l'utilise peut-être : fermez-la, puis réessayez. ») vaut aussi dans la salle : « réessayez » se comprend comme un nouvel appui sur le bouton Micro ou Caméra. Mieux qu'un « Micro coupé » muet : la personne sait pourquoi on ne l'entend pas.
2. **M4, « trop de demandes » affiché comme `video.error.serverUnavailable`** : **accepté**. Le refus pour trop de demandes vient d'appuis répétés ; le conseil « Réessayez dans un instant » est exactement ce qu'il faut faire. Un texte qui parlerait de « trop de demandes » donnerait l'impression d'une faute de la personne, sans rien lui apprendre de plus. Pas de clé nouvelle.
3. **M2 (bandeau effacé alors que le micro reste en échec)** : **à corriger plus tard, avant d'allumer la visio** → réserve, `BUG-015-visio-avertissements-salle.md` (cas 1). Le risque est réel (la personne parle sans être entendue) mais limité : le bouton reste sur « Micro coupé », la visio est encore cachée par `VIDEO_VISIBLE` et la correction ne change aucun texte. Ne bloque pas la fusion du 022-e ; à faire avant le 022-z.
4. **M3 (connexion déjà faible à l'arrivée, pas de bandeau)** : même logique, ajouté au même bug (cas 2), car c'est précisément le cas visé (client sur réseau mobile faible).
5. **CA5** : **conforme**. `salle-a-deux-client-fr-telephone` : l'image du professionnel est en bandeau ; l'étiquette « Professionnel e2e » avec l'icône « micro coupé » est collée au coin bas gauche **de l'image**, pas du cadre noir. `salle-seul-ar-telephone` : « أنتم » au coin bas droit de l'image en bandeau (début en arabe). Vérifié aussi sur `salle-a-deux-client-ar-ordinateur` (image avec bandes noires sur les côtés : étiquette à l'intérieur de l'image, à droite) et `salle-reconnexion-fr-telephone` (« Vous » collé à l'image sous le voile). Le cas « image de caméra en hauteur où le message d'attente recouvre « Vous » » reste sans capture : à regarder au 022-z sur le téléphone du porteur, pas une réserve.
6. Autres points vus sur les captures, sans remarque : navigateur intégré (arabe, « Lien copié » en vert), service indisponible (alerte au-dessus du bouton), reconnexion (voile lisible sur la dernière image).
7. M1 (page « connexion coupée » un peu après 30 s) : accepté, conforme à « environ 30 s ».

### Réserves (tickets créés)
- `docs/tickets/BUG-015-visio-avertissements-salle.md` : M2 et M3, à corriger avant le 022-z. Numéro à vérifier par le chef de projet (créé depuis le worktree de la QA).

### Reste à faire hors PO
- Validation des captures par le porteur (CA4) ; CI à faire repasser avec le correctif I1 ; essais réels (vrai Wi-Fi coupé, vrai navigateur d'Instagram, iPhone) au 022-z.

## PR
