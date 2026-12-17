# Ticket 022-e — Écran de visio : réseau faible, navigateur incompatible et refus du serveur (écran C5)

- **Statut** : en cours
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
