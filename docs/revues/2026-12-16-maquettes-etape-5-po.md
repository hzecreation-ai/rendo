# Avis du product-owner — maquettes de l'étape 5 (P6, C4, messages WhatsApp)

*Date : 2026-12-16. Auteur : product-owner. Avis fait **sur dossier** (lecture des fiches `p6-rendez-vous.md`, `c4-votre-rendez-vous.md`, `messages-whatsapp.md`, de la section « Étape 5 » de `docs/design/maquettes/LISEZMOI.md` et des tickets 018, 021, 021-b, 021-c, 021-e, 021-f, 021-z). Planches HTML non ouvertes. Arabe : avis de sens seulement ; **la relecture par un locuteur natif reste à faire avant le code**.*

## Résumé

- Les neuf questions du designer sont tranchées ci-dessous, sauf la 4 (domaine `rendo.ma`), qui est un choix du porteur.
- Les quatre propositions présentées au porteur restent **dans le périmètre de la première version** et ne contredisent aucun des quatre points de « ce que le produit ne fait pas ». Recommandation : oui aux quatre, avec une condition sur la 3 (pas de promesse d'envoi tant que WhatsApp n'est pas branché pour de vrai, partie 3).
- Quatre changements de texte (partie 2, question 7) : bouton arabe « J'annule » avec voyelle, « Message en échec » au lieu de « Message non envoyé » dans l'agenda, message de P6 après annulation qui promet l'envoi et non la réception, une phrase arabe de C4 plus claire.
- Textes fixés reportés dans les tickets 018, 021-c, 021-e, 021-f ; règles [P] ajoutées au registre (S-040 à S-046), référence R14.

## 1. Réponses aux questions du designer

### Q1. Lien de C4 avant-dernier dans le rappel — **accepté**
Meta refuse un modèle dont le corps commence ou finit par une variable (« dangling parameters ») [F] (Meta, « Template review » [R14]). Le lien finit par la variable du jeton : il ne peut donc pas être la dernière ligne. Ma décision du 2026-12-14 (ticket 021-c) visait deux choses : le lien **dans le texte et non en bouton** (S-007), et **sur une ligne à part**. Les deux restent vraies. « En fin de message » était un détail de place : il est remplacé par « avant-dernier, suivi de la phrase "Pour toute question…" ». L'autre voie (l'adresse entière en variable suivie d'un point) est écartée : un point collé à l'adresse est souvent pris dans le lien par les téléphones, et l'adresse deviendrait fausse.

### Q2. Un seul modèle pour les deux rappels — **accepté** [P]
Le texte ne dit jamais « demain » ni « dans une heure » (S-018) : le même texte convient à la veille et à une heure avant. Deux modèles au lieu de quatre à faire accepter par Meta, et deux fois moins de textes à tenir identiques à l'aperçu. Le client distingue les deux rappels par l'heure de réception ; il n'en a pas besoin pour agir.

### Q3. Pas le nom du client dans le message — **accepté** [P]
Raisons : un même numéro peut réserver pour plusieurs personnes (parent et enfants, `bookedName` différent) ; « Bonjour Yasmine » envoyé au père serait faux ; le nom serait une donnée de plus confiée à Meta, sans utilité pour le rappel (loi 09-08, article 3 : données « adéquates, pertinentes et non excessives », appui déjà cité en S-008, non relu mot à mot). Le cas du parent avec deux rendez-vous le même jour chez le même professionnel est couvert par l'heure, écrite en gras.

### Q4. Domaine `rendo.ma` écrit dans les modèles — **choix du porteur** (partie 4)

### Q5. Langue du message = langue du rendez-vous — **accepté** [P]
C'est la langue de la page quand le client a réservé : la seule information qu'on a sur la langue qu'il lit. La langue du professionnel ne compte pas : le message est pour le client. Déjà inscrit en S-025 pour les rappels ; vaut aussi pour le message d'annulation. P6 montre l'aperçu dans cette langue, avec la mention « (en arabe, la langue du client) » quand elle diffère de celle de l'écran : retenu.

### Q6. Bouton arabe « ألغي الموعد » — **changé en « أُلغي الموعد »** (avec la voyelle sur la première lettre) [P], sous réserve de la relecture native
- Ce bouton est **la parole du client** : quand il appuie, WhatsApp envoie le libellé dans la discussion comme s'il l'avait écrit. La première personne (« j'annule le rendez-vous ») est donc la bonne forme, comme le porteur l'a voulu (« je confirme / j'annule », décision 13.9). Le vouvoiement ne s'applique pas ici : le produit ne parle pas, et le bouton ne donne aucun ordre au client.
- Écrit sans voyelle, « ألغي » se lit aussi comme un impératif adressé à une femme (« annule ! »). Avec la damma sur l'alif (« أُلغي »), il ne peut se lire que « j'annule ». 12 caractères, sous la limite de 25.
- « أؤكد الموعد » (« je confirme le rendez-vous ») n'a pas cette ambiguïté : gardé.
- **Question au relecteur natif** : « أُلغي الموعد » est-il naturel pour un Marocain ? Si non, solution de repli : la paire au nom d'action « تأكيد الموعد » / « إلغاء الموعد », courante dans les interfaces arabes, à appliquer alors aux deux boutons du message et au bouton « Je confirme » de C4, pour garder les mêmes mots partout.

### Q7. Textes exacts — **fixés**, avec quatre changements
Les textes de la partie 9 des fiches P6 et C4 et de la partie 5 de `messages-whatsapp.md` sont acceptés, sauf :

1. **`whatsapp.button.cancel` (ar)** : « أُلغي الموعد » (Q6).
2. **`proAgenda.messageFailed`** : « Message en échec » / « فشل إرسال رسالة » au lieu de « Message non envoyé ». Raison : sur P6, « Pas envoyé » (gris) désigne un rappel **normalement sauté** (rendez-vous annulé, réservé moins de 24 h avant) ; « Message non envoyé » (framboise) désignerait un **échec**. Deux mots presque identiques pour un cas normal et un cas à traiter : le professionnel les confondrait. « Échec » est déjà le mot de l'état sur P6 ; l'étiquette de l'agenda le reprend.
3. **`proAppointment.cancelDone`** : « Rendez-vous annulé. Le message WhatsApp sera envoyé à {client} dans quelques minutes. » / « تم إلغاء الموعد. ستُرسل رسالة واتساب إلى {client} خلال دقائق. » au lieu de « {client} va recevoir un message… ». Raison : on maîtrise l'envoi, pas la réception (numéro sans WhatsApp, téléphone éteint) ; la carte « Messages WhatsApp » dira ensuite « Reçu » ou « Échec ».
4. **`clientAppointment.linkExpired.text` (ar)** : « لا تعمل روابط التذكيرات بعد انتهاء الموعد. لحجز موعد جديد، استعملوا رابط الحجز الخاص بمن حجزتم عنده. » au lieu de « …الذي أرسله إليكم صاحب الموعد ». Raison : « صاحب الموعد » peut désigner le client lui-même ; « من حجزتم عنده » (« celui ou celle chez qui vous avez réservé ») est la tournure déjà choisie dans les messages, sans genre. À faire relire.

Et deux ajouts (partie 3) : `proAppointment.cancelConfirm.textNoMessage` et `proAppointment.cancelDoneNoMessage`.

**Mots des états des messages** : « Prévu, Envoyé, Reçu, Lu, Échec, Pas envoyé » **acceptés** [P]. « Reçu » plutôt que « Remis » : mot courant, et c'est le sens (arrivé sur le téléphone, pas forcément lu). À savoir (pas de texte à l'écran) : un client qui a coupé les confirmations de lecture dans WhatsApp ne passera jamais à « Lu » ; « Reçu » ne veut donc pas dire « pas lu ». Le CA2 du 021-f (« remis », « sans objet ») est remplacé par ces mots.

**Étiquette de l'agenda seulement pour un rendez-vous à venir et non annulé** : accepté [P]. Un échec sur un rendez-vous passé ou annulé n'appelle plus d'action.

### Q8. Langue de la page C4 quand le navigateur diffère du rendez-vous — **la langue du rendez-vous l'emporte sur celle du navigateur** [P]
Ordre retenu : 1. le cookie de langue s'il existe (choix exprès du client sur cet appareil) ; 2. sinon la **langue du rendez-vous** ; 3. sinon la langue du navigateur. Raison : le client arrive sur C4 depuis un message qu'il vient de lire dans la langue du rendez-vous ; lui ouvrir la page dans l'autre langue casse la continuité. Beaucoup de téléphones marocains sont réglés en français par des personnes qui lisent l'arabe : le réglage du téléphone dit moins que la langue choisie à la réservation. C'est différent de C1, où l'on ne sait encore rien du client. **C4 garde le lien de langue de l'en-tête, comme C1**, pour changer d'avis. Point à confirmer par l'architecte (faisabilité : la page connaît le rendez-vous avant d'être rendue).

### Q9. Espaces insécables dans les modèles déposés chez Meta — **déposer avec les vraies espaces** [P], vérifier au 021-z
Les modèles français sont déposés avec U+00A0 avant « : » et à l'intérieur de « » (S-038), **à l'identique des clés `whatsapp.*`** : le test qui compare l'aperçu de P6 au message envoyé l'exige. Au ticket 021-z : vérifier sur un vrai téléphone que Meta les garde (une ligne étroite ne doit jamais commencer par « : » ou « »). **Si Meta les retire ou refuse le modèle**, on change le texte au lieu de garder des espaces ordinaires : « Voir votre rendez-vous : » devient « Pour voir votre rendez-vous, ouvrez ce lien. » et « « Rejoindre la visio » » devient « *Rejoindre la visio* » (gras) ; les clés `whatsapp.*` suivent.

## 2. Autres points relevés à la lecture

- **Catégorie « utilitaire »** : les textes ne contiennent rien de promotionnel, rien sur Rendo, aucun lien vers la page de présentation. Bien. Ne rien y ajouter (pas de « Réservez avec Rendo »), sinon Meta peut reclasser en « marketing », plus cher et soumis au refus du client.
- **Annulation par le professionnel sans lien** : maintenu. Le client qui veut un autre rendez-vous contacte le professionnel, ou rouvre le lien du rappel (C4 propose « Choisir un autre créneau » si le porteur l'accepte).
- **« Lu » et « Reçu » visibles par le professionnel** : c'est une donnée sur le client (il a lu ou non le rappel). Elle vient de WhatsApp et le client peut la couper, mais la page « confidentialité » doit le dire : ajouté au ticket 037.

## 3. Pas de promesse d'envoi tant que WhatsApp n'est pas branché pour de vrai [P]

Le ticket 018 (P6, annulation) peut être rendu visible avant le 021-z. Or, tant que `WHATSAPP_MODE` vaut `fake`, aucun message ne part. La maquette prévoit pourtant, interrupteur `REMINDERS_VISIBLE` éteint, de montrer quand même l'aperçu du message et la phrase « va recevoir un message ». Ce serait une promesse fausse : le professionnel ne préviendrait pas son client, qui viendrait pour rien.

Règle : **l'aperçu du message et toute phrase qui annonce un envoi au client n'apparaissent que si le message partira**. Proposition pour l'architecte : les lier à `REMINDERS_VISIBLE` (allumé en recette pour essayer, allumé en production seulement au 021-z avec `WHATSAPP_MODE=real`). Sinon, P6 dit :
- `proAppointment.cancelConfirm.textNoMessage` : « {jour}, {début} – {fin}. Le créneau redeviendra libre pour vos clients. Pensez à prévenir {client} vous-même. » / « {jour}، {début} – {fin}. سيصبح هذا الوقت متاحًا من جديد لزبائنكم. لا تنسوا إخبار {client} بأنفسكم. »
- `proAppointment.cancelDoneNoMessage` : « Rendez-vous annulé. Pensez à prévenir {client} vous-même. » / « تم إلغاء الموعد. لا تنسوا إخبار {client} بأنفسكم. »

Cela remplace la ligne « Interrupteur `REMINDERS_VISIBLE` éteint : … aperçu du message d'annulation compris » de la fiche P6 (partie 5). Le `Reminder` d'annulation est créé dans tous les cas (CA3 du 018) ; seul l'écran change.

## 4. Question pour le porteur (Q4)

**« Avant qu'on dépose les messages WhatsApp chez Meta (ticket 021-z), peux-tu acheter `rendo.ma` ? »**
- Pourquoi : l'adresse est écrite en toutes lettres dans les messages (`https://rendo.ma/rdv/…`). Une fois les messages acceptés par Meta, changer d'adresse oblige à les redéposer tous les six et à attendre un nouvel accord. Et pour l'essai réel du 021-z, le lien du message doit déjà ouvrir la page : le domaine doit pointer vers le site de recette ou de production.
- Le domaine était libre le 2026-12-14 (décision 27), à 34,99 USD la première année ; il peut être pris par quelqu'un d'autre d'ici là.
- **Recommandation : l'acheter maintenant, avant le ticket 021-z. Par défaut : on écrit `rendo.ma` dans les messages et on attend que tu l'aies acheté pour les déposer chez Meta.**

## 5. Les quatre propositions au porteur, vues du périmètre

| Proposition | Dans le périmètre ? | « Ce que le produit ne fait pas » | Recommandation |
|---|---|---|---|
| 1. « Je confirme » sur C4 | Oui : point 4 (« je confirme / j'annule »). Deuxième endroit pour la même action, même fonction serveur que le bouton du rappel. | Rien de contredit. | Oui. Sans lui, la seule action de la page serait l'annulation. |
| 2. « Choisir un autre créneau » sur C4 | Oui : point 3 (le client réserve par le lien). C'est la page de réservation du **même** professionnel, pas un report (hors périmètre, non ajouté). | Pas un annuaire : on ne montre aucun autre professionnel. Pas de paiement. | Oui. |
| 3. Montrer au pro le message exact avant d'annuler | Oui : précision « quand le professionnel annule, le client reçoit un message » (décision 17.12). | Rien de contredit ; pas de fonction propre à un métier. | Oui, **avec la règle de la partie 3** (pas d'aperçu ni de promesse si le message ne part pas). |
| 4. Carte « Messages WhatsApp » sur P6 et étiquette « Message en échec » dans l'agenda | Oui : ticket 021-f (le professionnel voit la réponse et l'échec d'un message). Pas de « renvoyer », pas de SMS de secours (13.4), comme le demande le ticket. | Rien de contredit ; rien n'est facturé au client. | Oui, avec le libellé « Message en échec » (partie 1, Q7). |

## 6. Ce qui reste à faire
- Designer : reporter dans les fiches P6, C4 et `messages-whatsapp.md` les changements de la partie 1 (Q6, Q7, Q8) et de la partie 3.
- Architecte : confirmer l'interrupteur de la partie 3 et l'ordre des langues de C4 (Q8).
- Relecture native de l'arabe (dont « أُلغي الموعد » et la phrase de la page « lien plus valable »).
- Porteur : question de la partie 4, et ses quatre choix de la section « Étape 5 » de `docs/design/maquettes/LISEZMOI.md`.
- 021-z : vérifier les espaces insécables chez Meta (Q9) et la règle « pas de variable en début ni en fin » le jour du dépôt.

## Sources
- [R14] Meta for Developers, WhatsApp Business Platform, « Template review » — https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-review/ — consulté par recherche le 2026-12-16 : un modèle ne peut ni commencer ni finir par une variable. Page non relue en entier : à relire au 021-z.
- S-007, S-008, S-018, S-025, S-038 du registre `docs/sources.md`.
