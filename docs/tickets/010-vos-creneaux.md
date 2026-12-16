# Ticket 010 — Vos créneaux : jours, heures, durée, visio ou sur place (écran P3)

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #21)
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 003, 009 ; identité visuelle validée ; maquette de l'écran P3 validée (avec le choix du mode pour chaque plage)
- **Besoins** : périmètre point 1 ; règle de conception 1 ; décision 20.4 (mode par plage horaire) ; architecture parties 5.2 (`WeeklyAvailability.mode`, `Professional`), 6.1, 7.2 (P3)
- **Recette PO** : requise (propositions prêtes à cocher, durée par défaut, textes)
- **Branche** : `feature/010-vos-creneaux`

## Besoin (porteur)
« Le professionnel crée son compte et indique ses créneaux en deux minutes » (décision 16.1) ; « Le professionnel est prêt en deux minutes » (règle de conception 1).

## Objectif
Le professionnel indique en quelques gestes ses jours et heures de travail, la durée de ses rendez-vous et, **pour chaque plage**, si elle est en visio ou sur place, à partir de propositions prêtes à cocher, puis enregistre.

## Critères d'acceptation
- [ ] CA1 : écran P3 conforme à la maquette ; une action principale « Enregistrer ».
- [ ] CA2 : propositions prêtes à cocher (par ex. semaine type), fixées par le PO, modifiables jour par jour ; plusieurs plages par jour possibles.
- [ ] CA3 : durée du rendez-vous choisie parmi des valeurs simples (valeur par défaut du ticket 003) ; **chaque plage a son mode** (`VIDEO` ou `IN_PERSON`, enregistré dans `WeeklyAvailability.mode`) ; une plage nouvelle ou cochée depuis une proposition est en visio par défaut et se change en un geste ; un moyen simple de mettre toutes les plages dans le même mode est laissé au designer ; changer le mode d'une plage ne modifie pas les rendez-vous déjà pris.
- [ ] CA4 : contrôles : fin après début ; plages qui se chevauchent refusées ; au moins une plage pour enregistrer ; erreurs claires au vouvoiement.
- [ ] CA5 : heures saisies et affichées dans le fuseau du professionnel ; semaine qui commence selon l'usage marocain (à confirmer par le designer) ; noms des jours en `fr` et `ar`.
- [x] CA6 : au premier passage, « Enregistrer » mène à « Votre lien » (P4) ; depuis les Réglages (ticket 020), il revient aux Réglages. *Seconde moitié : ticket 020 (décision de l'architecte, notée au ticket 020).* *Modifié le 2026-12-15 (décision 38, ticket 011-b) : au premier passage, « Enregistrer » mène à l'agenda (`/pro`), et P3 devient « Étape 2 sur 2 », la dernière de l'inscription.*
- [ ] CA7 : utilisable entièrement au clavier et au lecteur d'écran (cases à cocher et heures étiquetées).
- [ ] CA8 : tests automatiques (enregistrement, contrôles, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 7 jours sur 7, plage de minuit à minuit, aucune plage ; plages en visio et sur place le même jour
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Arabe : pluriel poli, mots du Maroc, chiffres occidentaux ; **à faire relire par un locuteur natif** avant la publication publique (ne bloque pas ce ticket). Titre de l'onglet : `{proSlots.title} · Rendo`, comme les autres pages de l'espace (pas de clé à part). Aucune mention de fuseau ni d'« heure du Maroc » sur cet écran (décisions 25 et 26).

Paramètres : `{day}` = nom du jour (`common.day.*`, en minuscules en français) ; `{n}` = nombre ; `{hours}`, `{range}`, `{first}`, `{second}` = plage écrite par le code selon la règle « Écriture des heures » de la décision PO du 2026-12-15 ci-dessous (fr « 9 h – 12 h », « 14 h 30 – 18 h », fin de journée « 24 h » ; ar « 09:00 – 12:00 », fin de journée « 24:00 » ; en arabe, chaque plage dans un bloc isolé de gauche à droite).

| Clé | Texte | Relu PO |
|---|---|---|
| `proSetup.step` (existante, ticket 009) + `proSetup.stepName.slots` | fr : « vos créneaux » (→ « Étape 2 sur 3 : vos créneaux ») ; ar : « أوقاتكم المتاحة » (→ « الخطوة 2 من 3: أوقاتكم المتاحة ») | ☑ (2026-12-15) |
| `proSlots.title` | fr : « Vos créneaux » ; ar : « أوقاتكم المتاحة » | ☑ (2026-12-15) |
| `proSlots.intro` | fr : « Indiquez quand vos clients peuvent réserver. Vous pourrez tout changer plus tard. » ; ar : « حدّدوا متى يمكن لزبائنكم الحجز. يمكنكم تغيير كل شيء لاحقًا. » | ☑ (2026-12-15) |
| `proSlots.duration.label` | fr : « Durée d'un rendez-vous » ; ar : « مدة الموعد » | ☑ (2026-12-15) |
| `proSlots.duration.option` | fr : « {n} min » ; ar : « {n} دقيقة » (forme juste pour 15, 30, 45, 60, 90 et 120 ; à revoir si une valeur de moins de 11 est ajoutée) | ☑ (2026-12-15) |
| `proSlots.preset.legend` | fr : « Pour aller vite, cochez une ou plusieurs propositions » ; ar : « للسرعة، اختاروا اقتراحًا أو أكثر » | ☑ (2026-12-15) |
| `proSlots.preset.weekdayDaytime.label` | fr : « En semaine, en journée » ; ar : « أيام الأسبوع، خلال النهار » | ☑ (2026-12-15) |
| `proSlots.preset.weekdayDaytime.detail` | fr : « Du lundi au vendredi, {first} et {second} » ; ar : « من الاثنين إلى الجمعة، {first} و{second} » | ☑ (2026-12-15) |
| `proSlots.preset.weekdayEvening.label` | fr : « En semaine, le soir » ; ar : « أيام الأسبوع، في المساء » | ☑ (2026-12-15) |
| `proSlots.preset.weekdayEvening.detail` | fr : « Du lundi au vendredi, {range} » ; ar : « من الاثنين إلى الجمعة، {range} » | ☑ (2026-12-15) |
| `proSlots.preset.saturdayMorning.label` | fr : « Le samedi matin » ; ar : « صباح السبت » | ☑ (2026-12-15) |
| `proSlots.preset.saturdayMorning.detail` | fr : « {range} » ; ar : « {range} » | ☑ (2026-12-15) |
| `proSlots.preset.kept` (message discret et lu) | fr : « Certaines plages n'ont pas été ajoutées : elles chevauchaient les vôtres. » ; ar : « لم تُضَف بعض الفترات: كانت تتداخل مع فتراتكم. » | ☑ (2026-12-15) |
| `proSlots.week.title` | fr : « Votre semaine » ; ar : « أسبوعكم » | ☑ (2026-12-15) |
| `proSlots.week.help` | fr : « Changez les heures jour par jour. Pour chaque plage, choisissez visio ou sur place. » ; ar : « غيّروا الساعات يومًا بيوم. لكل فترة، اختاروا الفيديو أو الحضور. » | ☑ (2026-12-15) |
| `common.day.monday` (nouvelle clé commune) | fr : « lundi » ; ar : « الاثنين » | ☑ (2026-12-15) |
| `common.day.tuesday` | fr : « mardi » ; ar : « الثلاثاء » | ☑ (2026-12-15) |
| `common.day.wednesday` | fr : « mercredi » ; ar : « الأربعاء » | ☑ (2026-12-15) |
| `common.day.thursday` | fr : « jeudi » ; ar : « الخميس » | ☑ (2026-12-15) |
| `common.day.friday` | fr : « vendredi » ; ar : « الجمعة » | ☑ (2026-12-15) |
| `common.day.saturday` | fr : « samedi » ; ar : « السبت » | ☑ (2026-12-15) |
| `common.day.sunday` | fr : « dimanche » ; ar : « الأحد » | ☑ (2026-12-15) |
| `proSlots.range.to` (visible seulement, caché au lecteur d'écran) | fr : « à » ; ar : « – » | ☑ (2026-12-15) |
| `proSlots.range.start` (lu) | fr : « Début, {day}, plage {n} » ; ar : « البداية، {day}، الفترة {n} » | ☑ (2026-12-15) |
| `proSlots.range.end` (lu) | fr : « Fin, {day}, plage {n} » ; ar : « النهاية، {day}، الفترة {n} » | ☑ (2026-12-15) |
| `proSlots.range.modeLegend` (lu, nom du groupe « Visio / Sur place ») | fr : « Visio ou sur place, {day}, {hours} » ; ar : « فيديو أو حضوريًا، {day}، {hours} » | ☑ (2026-12-15) |
| `proSlots.range.remove` (lu, nom de la corbeille) | fr : « Retirer la plage du {day}, {hours} » ; ar : « حذف فترة {day}، {hours} » | ☑ (2026-12-15) |
| `proSlots.range.removed` (lu) | fr : « Plage retirée. » ; ar : « تم حذف الفترة. » | ☑ (2026-12-15) |
| ~~`proSlots.range.midnightHint`~~ **retirée, décision 37** | fr : « Une fin à 00:00 veut dire minuit, à la fin de la journée. » ; ar : « النهاية على 00:00 تعني منتصف الليل، في آخر اليوم. » | ☑ (2026-12-15) |
| `proSlots.day.add` | fr : « Ajouter une plage » ; ar : « إضافة فترة » | ☑ (2026-12-15) |
| `proSlots.day.empty` | fr : « Aucune plage » ; ar : « لا توجد فترات » | ☑ (2026-12-15) |
| `proSlots.mode.video` | fr : « Visio » ; ar : « فيديو » | ☑ (2026-12-15) |
| `proSlots.mode.inPerson` | fr : « Sur place » ; ar : « حضوريًا » | ☑ (2026-12-15) |
| `proSlots.allModes.label` | fr : « Toutes les plages : » ; ar : « كل الفترات: » | ☑ (2026-12-15) |
| `proSlots.allModes.video` | fr : « Tout en visio » ; ar : « الكل عبر الفيديو » | ☑ (2026-12-15) |
| `proSlots.allModes.inPerson` | fr : « Tout sur place » ; ar : « الكل حضوريًا » | ☑ (2026-12-15) |
| `proSlots.allModes.doneVideo` (lu) | fr : « Toutes les plages sont en visio. » ; ar : « كل الفترات عبر الفيديو. » | ☑ (2026-12-15) |
| `proSlots.allModes.doneInPerson` (lu) | fr : « Toutes les plages sont sur place. » ; ar : « كل الفترات حضورية. » | ☑ (2026-12-15) |
| `proSlots.back` | fr : « Retour » ; ar : « رجوع » | ☑ (2026-12-15) |
| `proSlots.save` | fr : « Enregistrer » ; ar : « حفظ » | ☑ (2026-12-15) |
| `common.saving` (existante, réutilisée) | fr : « Enregistrement… » ; ar : « جارٍ الحفظ… » | ☑ (2026-12-15) |
| `common.loading` (existante, réutilisée, chargement depuis les Réglages) | fr : « Chargement… » ; ar : « جارٍ التحميل… » | ☑ (2026-12-15) |
| `common.offline` (existante, réutilisée) | fr : « Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. » ; ar : « يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. » | ☑ (2026-12-15) |
| `proSlots.saved` (depuis les Réglages) | fr : « Vos créneaux sont enregistrés. » ; ar : « تم حفظ أوقاتكم. » | ☑ (2026-12-15) |
| `proSlots.existingUnchanged` (depuis les Réglages) | fr : « Les rendez-vous déjà pris ne changent pas. » ; ar : « المواعيد المحجوزة مسبقًا لا تتغير. » | ☑ (2026-12-15) |
| `proSlots.error.summaryTitle` | fr : « Vérifiez vos créneaux : » ; ar : « تحققوا من أوقاتكم: » | ☑ (2026-12-15) |
| `proSlots.error.noRange` | fr : « Ajoutez au moins une plage, ou cochez une proposition. » ; ar : « أضيفوا فترة واحدة على الأقل، أو اختاروا اقتراحًا. » | ☑ (2026-12-15) |
| `proSlots.error.timeRequired` (sous la plage ; depuis la décision 37, message de secours du serveur seulement) | fr : « Indiquez l'heure de début et l'heure de fin. » ; ar : « أدخلوا ساعة البداية وساعة النهاية. » | ☑ (2026-12-15) |
| `proSlots.error.quarterHour` (sous la plage ; depuis la décision 37, message de secours du serveur seulement) | fr : « Choisissez une heure au quart d'heure près, par exemple 9 h 15 ou 9 h 30. » ; ar : « اختاروا ساعة بالربع، مثلًا 09:15 أو 09:30. » | ☑ (2026-12-15) |
| `proSlots.error.endBeforeStart` (sous la plage) | fr : « L'heure de fin doit être après l'heure de début. » ; ar : « يجب أن تكون ساعة النهاية بعد ساعة البداية. » | ☑ (2026-12-15) |
| `proSlots.error.overlap` (sous la plage) | fr : « Cette plage chevauche celle de {hours}. Changez l'une des deux. » ; ar : « هذه الفترة تتداخل مع فترة {hours}. غيّروا إحداهما. » | ☑ (2026-12-15) |
| `proSlots.error.summary.timeRequired` (ligne de l'encadré, lien vers la plage) | fr : « Le {day} : une heure manque. » ; ar : « يوم {day}: إحدى الساعات غير محددة. » | ☑ (2026-12-15) |
| `proSlots.error.summary.quarterHour` | fr : « Le {day} : une heure n'est pas au quart d'heure. » ; ar : « يوم {day}: إحدى الساعات ليست بالربع. » | ☑ (2026-12-15) |
| `proSlots.error.summary.endBeforeStart` | fr : « Le {day} : une heure de fin est à corriger. » ; ar : « يوم {day}: يجب تصحيح ساعة نهاية إحدى الفترات. » | ☑ (2026-12-15) |
| `proSlots.error.summary.overlap` | fr : « Le {day} : deux plages se chevauchent. » ; ar : « يوم {day}: فترتان متداخلتان. » | ☑ (2026-12-15) |
| `proSlots.warning.tooShort` (information, non bloquante) | fr : « Cette plage est plus courte qu'un rendez-vous de {n} min : aucun client ne pourra la réserver. » ; ar : « هذه الفترة أقصر من موعد مدته {n} دقيقة: لن يتمكن أي زبون من حجزها. » | ☑ (2026-12-15) |
| `proSlots.error.saveFailed` | fr : « Vos créneaux n'ont pas pu être enregistrés. Réessayez dans un instant. » ; ar : « تعذّر حفظ أوقاتكم. أعيدوا المحاولة بعد قليل. » | ☑ (2026-12-15) |

## Hors périmètre
- Congés, jours bloqués, exceptions ponctuelles (partie 13.4).
- Adresse du lieu pour les rendez-vous sur place (partie 13.4).
- Synchronisation avec Google Agenda (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : durée par défaut **60 minutes**, choix parmi 15, 30, 45, 60, 90, 120 minutes [P] (S-001, S-002).
- 2026-12-14, PO : propositions prêtes à cocher, cumulables et modifiables jour par jour [P] : « en semaine, en journée » (lundi à vendredi, 9 h – 12 h et 14 h – 18 h) ; « en semaine, le soir » (lundi à vendredi, 18 h – 21 h) ; « le samedi matin » (9 h – 13 h). Libellés exacts fixés juste avant le développement (S-011).
- 2026-12-14, PO : la semaine commence le **lundi** [P], à confirmer par le designer (S-012).
- 2026-12-14, PO : visio ou sur place — question 5 posée au porteur ; recommandation : le mode se choisit **pour chaque plage horaire**, visio proposée par défaut. Si le porteur répond non : un seul mode pour tous les rendez-vous du professionnel (CA3 tel quel).
- 2026-12-14, porteur : « Oui, par plage horaire » (décision 20.4). CA3 réécrit en conséquence par l'architecte ; texte des clés `proSlots.mode.*` à fixer par le PO pour un choix par plage.
- 2026-12-15, PO (textes et règles, à partir de la maquette P3 validée, décision 23) : table « Textes exacts » fixée ; elle reprend la maquette sauf les écarts ci-dessous. Règles métier :
  - **Arrivée** : 60 minutes choisies (S-001), **rien de coché** (décision 23), les 7 jours du lundi au dimanche (S-012, confirmé par le designer) affichent « Aucune plage ».
  - **Propositions** (S-011, valeurs inchangées) [P] : « En semaine, en journée » = lundi à vendredi, 9 h – 12 h et 14 h – 18 h ; « En semaine, le soir » = lundi à vendredi, 18 h – 21 h ; « Le samedi matin » = samedi, 9 h – 13 h. Les trois se cumulent sans conflit (14 h – 18 h et 18 h – 21 h se touchent, ce qui est accepté). La coupure de 12 h à 14 h couvre aussi la prière du vendredi. Les heures des propositions sont **définies une seule fois** (constante de `packages/domain`) ; les textes `….detail` les reçoivent en paramètres au lieu de les recopier.
  - **Mode** : toute plage nouvelle ou venue d'une proposition est **en visio** (CA3) ; « Tout sur place » est visible au-dessus de la semaine pour le professionnel qui ne reçoit qu'en cabinet. Point à observer au pilote : un professionnel qui ne reçoit que sur place et ne touche pas au mode publierait des plages en visio.
  - **État d'une case** (remplace la règle de la maquette, partie 5) : la case reflète le **dernier geste**. Cochée par le professionnel, elle reste cochée, même si certaines de ses plages n'ont pas été ajoutées (message `preset.kept`) ; elle se décoche quand il la décoche, ou quand il retire ou change les heures d'une des plages qu'elle a ajoutées. Raison : avec la règle de la maquette, une case qu'on vient de cocher pouvait se décocher aussitôt (plage chevauchée), ce qui déroute. Au chargement depuis les Réglages, une case est cochée si toutes ses plages sont présentes avec leurs heures d'origine (règle de la maquette). Décocher retire seulement les plages ajoutées par cette case dont les heures n'ont pas changé, quel que soit leur mode (maquette).
  - **« Ajouter une plage »** (maquette) : jour vide → 9 h – 12 h ; sinon, de la fin de la dernière plage, pour 3 h, sans dépasser minuit ; s'il reste moins de 15 minutes avant minuit, la plage est créée à 9 h – 12 h (un chevauchement éventuel est signalé à l'enregistrement). Toujours en visio.
  - **Heures au quart d'heure** [P] : 00, 15, 30 ou 45 minutes, sur le navigateur et sur le serveur ; sinon `error.quarterHour`. Raison : les créneaux partent du début de la plage (S-020) ; une plage à 9 h 07 donnerait des rendez-vous à 9 h 07, 10 h 07, peu lisibles pour le client. Le contrôle natif du navigateur est désactivé (`noValidate`) pour que le message soit le nôtre, dans la langue de l'interface.
  - **Contrôles à l'enregistrement** (CA4), dans cet ordre pour une plage : heure vide → `timeRequired` ; heure hors quart d'heure → `quarterHour` ; fin pas après début → `endBeforeStart` (début égal à la fin compris) ; puis chevauchement dans le même jour → `overlap`. Plages qui se touchent : acceptées. Aucune plage → `noRange`. Une ligne d'encadré par plage fautive, dans l'ordre des jours.
  - **Minuit** : une fin à 00:00 veut dire minuit, fin de la journée ; la plage de 00:00 à 00:00 vaut la journée entière et est acceptée. Dans les textes construits par le code, cette fin s'écrit « 24 h » en français et « 24:00 » en arabe (« 22 h – 24 h »), jamais « 0 h », qui ferait croire à une plage à l'envers. Le champ d'heure, lui, montre 00:00. `midnightHint` s'affiche sous une plage dont la fin est 00:00.
  - **Plage trop courte** : avertissement `warning.tooShort` **gardé** [P], non bloquant, quand la plage dure moins que la durée choisie (S-020 : un créneau finit au plus tard à la fin de la plage, donc aucun créneau). Pas d'avertissement pour une plage qui n'est pas un multiple de la durée (reste perdu en fin de plage) : ce serait trop de bruit.
  - **Écriture des heures** (`principes.md`, partie 5) : français « 9 h », « 14 h 30 » (minutes écrites seulement si elles ne sont pas 00, espaces insécables), plage « 9 h – 12 h » ; arabe « 09:00 », plage « 09:00 – 12:00 », comme `formatTimeOfDay` et le champ d'heure ; toujours 24 heures, chiffres occidentaux. En arabe, chaque plage est dans un bloc isolé de gauche à droite (`<bdi dir="ltr">` ou équivalent), début à gauche.
  - **Aucune mention de fuseau** sur cet écran (décisions 25 et 26) ; heures du professionnel (`Africa/Casablanca` par défaut).
  - **Écarts avec la maquette** : (1) paramètres en anglais (`{day}`, `{hours}`) au lieu de `{jour}`, `{heures}` ; (2) noms des jours **en minuscules** en français (« Retirer la plage du lundi ») et lignes de l'encadré tournées en « Le {day} : … » pour que le jour ne commence jamais une phrase ; les titres de jour s'affichent avec une majuscule par la mise en forme (français seulement) ; (3) `….detail` avec heures en paramètres (voir plus haut) ; (4) titre arabe et nom de l'étape « أوقاتكم المتاحة » (« vos horaires disponibles ») au lieu de « أوقاتكم » seul, trop vague, même mot dans les deux comme au ticket 009 ; la clé de l'étape devient `proSetup.stepName.slots` (modèle du ticket 009) ; (5) `preset.kept` réécrit : « Certaines plages existaient déjà : elles sont gardées » ne disait pas que des plages de la proposition manquaient ; (6) `midnightHint` sans signe « = » ; (7) fin de `overlap` : « Changez l'une des deux » (fr) et « غيّروا إحداهما » (ar) ; (8) heures arabes sur deux chiffres (« 09:00 ») comme le reste du produit, au lieu de « 9:00 » ; (9) lignes de l'encadré réécrites pour rester justes quand le début est égal à la fin.
  - **Nouvelles clés** (absentes de la maquette) : `proSetup.stepName.slots`, `range.modeLegend` (le groupe se lisait « Lundi, 9 h – 12 h » sans dire de quoi il s'agit), `error.timeRequired`, `error.quarterHour` et leurs lignes d'encadré. Réutilisées : `common.saving`, `common.loading`, `common.offline`. Nouvelles clés communes : `common.day.*`.
  - **Registre des sources** : S-011 précisé (heures définies une fois, cumul sans conflit), et trois choix [P] à y ajouter (pas de 15 minutes, avertissement « plage trop courte », état des cases) ; à reporter dans `docs/sources.md` avec la recette.
- 2026-12-15, porteur (décision 37, sur proposition de l'architecte) : chaque heure de P3 se choisit dans une **liste native au quart d'heure** à la place du champ d'heure du téléphone : début de 00:00 à 23:45, fin de 00:15 à 24:00 (96 choix chacune), minuit écrit « 24 h » (fr) / « 24:00 » (ar) ; valeur envoyée `HH:MM`, « 24:00 » pour minuit ; textes des choix écrits par le formateur d'heures du domaine, aucune nouvelle clé ; pas de filtrage des fins selon le début. Remplace, dans les décisions du PO ci-dessus, la convention « fin 00:00 = minuit » et `range.midnightHint` (clé retirée). `timeRequired` et `quarterHour` ne peuvent plus venir de l'écran : gardés comme contrôles du serveur (message de secours) contre un navigateur contourné ; `endBeforeStart` et `overlap` inchangés.

## Réalisation (développeur, 15/12/2026)

### Ce qui a été fait
- **Écran P3** (`/pro/creneaux`) conforme à la maquette et aux règles du PO du 2026-12-15 : bandeau « Étape 2 sur 3 : vos créneaux », titre (focus à l'arrivée), durée en six pastilles (60 min choisie), trois propositions cumulables, « Votre semaine » du lundi au dimanche (titres de niveau 3, majuscule par la mise en forme en français), « Tout en visio / Tout sur place », plages avec début, fin (champs d'heure, pas de 15 min), « Visio | Sur place » et corbeille, « Ajouter une plage » par jour, « Retour » et une seule action « Enregistrer ». Ordinateur : colonne de 900 px, plage sur une ligne (mode avant la corbeille), pied de page fixé avec « Retour » et « Enregistrer ». Téléphone : plage en petite carte (heures et corbeille, puis le mode), barre du bas fixée selon la règle des 30 em (comme P2). Aucune mention de fuseau.
- **Règles** (`packages/domain/src/slots/weekly-schedule.ts`, utilisé par le navigateur **et** le serveur) : heures des propositions définies une seule fois (les textes `….detail` les reçoivent en paramètres) ; contrôles dans l'ordre `timeRequired` → `quarterHour` → `endBeforeStart` (égalité comprise) → `overlap` (la plage placée après à l'écran, avec celle qu'elle chevauche) ; `noRange` ; une ligne d'encadré par plage fautive, dans l'ordre des jours ; plages qui se touchent acceptées ; fin à 00:00 = minuit, enregistrée « 24:00 », 00:00 – 00:00 = journée entière ; « Ajouter une plage » (jour vide 9 h – 12 h, sinon 3 h après la dernière fin sans dépasser minuit, 9 h – 12 h s'il reste moins d'un quart d'heure) ; état des cases selon le dernier geste (cochée reste cochée avec `preset.kept` ; décochée si on la décoche, ou si on retire ou change les heures d'une de ses plages ; au chargement, cochée si toutes ses plages sont là) ; décocher retire seulement ses plages inchangées, quel que soit leur mode ; avertissement `tooShort` non bloquant ; écriture des heures fr « 9 h », « 14 h 30 », « 24 h » / ar « 09:00 », « 24:00 », plage arabe isolée de gauche à droite (caractères U+2066…U+2069, valables aussi dans les noms lus).
- **Enregistrement** : `forProfessional(…).replaceWeeklySchedule` remplace toute la semaine et la durée **en une transaction** ; les rendez-vous ne sont jamais touchés (test d'intégration). Action serveur `saveSlotsAction` ; `pro-slots/slots-flow.ts` lit le formulaire (valeurs d'un navigateur contourné écartées, longueurs bornées), vérifie, enregistre ; journal sans message de la base.
- **Champs non pilotés par React** (leçon du 009) : durée, cases, heures et modes en `defaultValue` / `defaultChecked`. À l'arrivée des scripts, le formulaire relit la page (durée, cases cochées entre-temps, heures) et applique les cases cochées ; le titre ne prend pas le focus si l'on est déjà dans un champ. Un choix changé par un geste (« Tout sur place », case décochée par une heure changée) recrée le champ concerné. L'envoi avec JavaScript passe par l'action sans réinitialiser le formulaire ; **sans JavaScript**, le serveur applique lui-même les cases cochées ou décochées.
- **États** : encadré d'erreurs (`role="alert"`, focus, liens vers chaque plage fautive), message sous la plage (`aria-invalid`, `aria-describedby`), `midnightHint` sous une fin à 00:00, `tooShort` en information, « Enregistrement… » (double appui sans effet), `saveFailed`, hors ligne (rien ne part, on peut continuer à régler). Messages d'action (`range.removed`, `allModes.done*`) dans une zone `role="status"` unique ; `preset.kept` visible et lu.
- **Accessibilité** : champs d'heure nommés « Début, lundi, plage 1 », groupe du mode « Visio ou sur place, lundi, 9 h – 12 h », corbeille « Retirer la plage du lundi, 9 h – 12 h », « Ajouter une plage » décrit par le nom du jour ; focus sur le début d'une plage ajoutée, sur « Ajouter une plage » après une corbeille. La corbeille existe en deux exemplaires (un seul affiché à la fois) pour que l'ordre du clavier suive l'ordre de l'écran sur téléphone comme sur ordinateur.
- **Mise en route** : `PRO_AFTER_PROFILE_PATH` pointe vers P3 ; après P3, `PRO_AFTER_SLOTS_PATH` = l'agenda provisoire tant que P4 (ticket 011) n'existe pas.
- **Textes** : `proSlots` (fr, ar), `proSetup.stepName.slots`, `common.day.*`, textes exacts du ticket.

### Fichiers modifiés
- Domaine : `packages/domain/src/slots/weekly-schedule.ts` (+ test), `slots/index.ts`.
- Base : `packages/db/src/professional-scope.ts` (`replaceWeeklySchedule`), `professional-scope.int.test.ts` (3 cas : remplacement sans toucher B ni les rendez-vous, transaction annulée, professionnel inconnu).
- Web : `app/(app)/pro/(espace)/creneaux/{page,slots-form}.tsx`, `creneaux/actions.ts` ; `pro-slots/{slots-flow,slots-services,label-template}.ts` (+ tests) ; `components/browser-state.ts` (« barre fixée », « en ligne », « scripts chargés », sortis de P2) ; `components/ui/icons.tsx` (coche, plus, corbeille, retour) ; `auth/paths.ts`, `auth/back-from-slots.ts` ; `server/pro-guard.ts`.
- **Hors périmètre strict, signalé** : P2 (`profil/{page,profile-form,actions}.tsx`), voir « Retour » ci-dessous ; `profile-form.tsx` utilise `components/browser-state.ts` (même code, déplacé).
- Textes : `packages/i18n/src/messages/{fr,ar}/{proSlots,proSetup,common}.json`, `messages/index.ts`.
- E2E : `e2e/tests/vos-creneaux.spec.ts` (nouveau), `captures-010.spec.ts` (nouveau, sur demande), `votre-profil.spec.ts` (« Continuer » mène maintenant à P3).

### Comment tester
- `pnpm check` : vert le 15/12/2026 (55 + 38 + 270 domaine, 100 % des lignes + 8 + 118 + 184 = 673 tests). `E2E_PORT=3172 pnpm test:e2e` : 724 réussis, 256 sautés (captures, cas propres à un format), 0 échec.
- À la main : `pnpm dev`, se connecter, remplir P2 → P3. Cocher « En semaine, en journée » puis « Enregistrer » ; rouvrir `/pro/creneaux` (case et plages retrouvées). Essayer 9 h 07, une fin avant le début, deux plages qui se chevauchent, 00:00 – 00:00, une plage de 30 min avec une durée de 60 min.
- Captures (non versionnées) : `docs/captures/010/` — A, B, C × téléphone et ordinateur (exemple de la maquette 1a : deux propositions, mercredi après-midi et samedi sur place) ; A en arabe × téléphone et ordinateur ; arrivée ; erreurs (aucune plage ; chevauchement, fin avant début, quart d'heure, plage trop courte, minuit) ; hors ligne ; 320 px à 200 % en Nuit et safran, fr et ar. Commande en tête de `captures-010.spec.ts`.

### Points d'attention pour la revue
- **« Retour » vers P2** (maquette) : la garde de P2 renvoie tout profil complet à l'agenda (ticket 009, CA6), donc « Retour » ne pouvait pas marcher. Solution retenue : « Retour » ouvre `/pro/profil?depuis=creneaux` ; seule cette adresse (et le champ caché qu'elle ajoute au formulaire de P2, relu par l'action) laisse un profil complet rouvrir P2, numéro déclaré déjà rempli ; « Continuer » revient sur P3. Sans ce paramètre, CA6 du 009 est inchangé (test e2e). À valider par le tech-lead ou l'architecte.
- **Depuis les Réglages (CA6, 2ᵉ moitié ; états 3a et 3h)** : l'écran des Réglages (ticket 020) n'existe pas. Le formulaire accepte déjà `context="settings"` (message `existingUnchanged`, pas de « Retour », champ caché relu par l'action), qui redirige alors vers une adresse provisoire (l'agenda). Restent au ticket 020 : la page sous les Réglages avec sa barre de titre (libellé « Retour aux réglages » à fixer par le PO, absent de la table), le squelette de chargement (`common.loading`) et l'affichage de `proSlots.saved`.
- **Après P3** : l'agenda provisoire, jusqu'à P4 (ticket 011, `PRO_AFTER_SLOTS_PATH`).
- **Champs d'heure natifs** : leur allure suit la langue du téléphone (« AM/PM » si le téléphone est en anglais des États-Unis, même sur la page arabe ; c'est le réglage par défaut de Playwright). Captures faites avec un navigateur en français, sauf à 320 px où Chrome garde « AM/PM » et où, à 200 %, la fin du champ est coupée (« 01:00 P »). `midnightHint` parle de « 00:00 », qu'un téléphone en 12 heures montre « 12:00 AM ». Champ en largeur automatique (6,5 em au moins).
- **Captures pleine page** : la fenêtre est agrandie à la hauteur de la page pour que la barre fixée apparaisse en bas, et non au milieu de l'image.
- **Cas marginal non traité** : une heure d'une plage venue d'une proposition changée *avant* le chargement des scripts laisse la case cochée (le serveur retire bien le rattachement de la plage).
- **Non vérifié** : sur le téléphone Android du porteur et sur iPhone (champs d'heure natifs, en arabe surtout ; police système au maximum ; mode sombre forcé) ; textes arabes non relus par un locuteur natif ; captures pas encore validées par le porteur (CA8). `docs/sources.md` non modifié : à reporter par le PO avec sa recette.

### Suites de la décision 37 et de la revue + QA (développeur, 15/12/2026)
- **Heures en liste** (décision 37) : chaque `<input type="time">` remplacé par un `<select>` natif non piloté (`defaultValue`) : début 00:00 → 23:45, fin 00:15 → 24:00, textes « 9 h », « 14 h 30 », « 24 h » / « 09:00 », « 24:00 » (`timeChoices`, `formatTimeChoice`, `END_OF_DAY` dans `weekly-schedule.ts`). Les choix sont calculés au rendu à partir de la seule valeur (rien de plus dans les données envoyées par le serveur) ; une valeur hors liste (ancienne donnée, navigateur contourné) reste affichée en premier choix. Minuit est « 24:00 » partout (écran, envoi, base) ; « 00:00 » en fin n'est plus minuit (→ `endBeforeStart`). `range.midnightHint` retirée (fr, ar, écran). `timeRequired` et `quarterHour` restent des contrôles du serveur. Au clavier : un seul arrêt par liste, taper « 14 » va à « 14 h » (test e2e). Le point « Champs d'heure natifs » ci-dessus n'a plus d'objet (plus d'« AM/PM », plus de champ coupé à 320 px à 200 %).
- **Poids** : HTML de P3 avec une semaine type enregistrée (16 plages, 3 072 choix) : 217 Ko brut, **13,2 Ko compressé** (gzip), contre 6,8 Ko pour la semaine vide.
- **Revue + QA** : branche `qa/010` fusionnée (`git merge`), ses tests adaptés aux listes (l'heure hors quart d'heure du test « le serveur refait les contrôles » est glissée dans la liste par le test). Défaut corrigé : chaque plage est comparée à toutes les plages valides placées avant elle, chevauchantes comprises (9–12, 10–13, 12 h 30–14 : 2ᵉ et 3ᵉ signalées dès le premier enregistrement ; test unitaire). Au-delà de 200 plages, le serveur refuse l'envoi avec `error.saveFailed` (journal « trop de plages reçues ») au lieu d'ignorer les suivantes ; test unitaire.
- Tests e2e retirés car sans objet : heure vidée, 9 h 07 et « fin à 00:00 » saisies à l'écran ; captures sans réglage de langue du navigateur.
- **Vérifications** : `pnpm check` vert (55 + 38 + 273 domaine, 100 % des lignes + 8 + 118 + 186 = 678 tests) ; `E2E_PORT=3172 pnpm test:e2e` : 736 réussis, 256 sautés, 0 échec. Captures refaites (14, `docs/captures/010/`, non versionnées), dont 320 px à 200 % en Nuit et safran, fr et ar : heures entières, rien de coupé.
- **Réserve de la recette PO, plage coupée après le tiret** (développeur, 15/12/2026) : `formatTimeRange` (`packages/domain/src/slots/weekly-schedule.ts`) colle maintenant le tiret des deux côtés (espace insécable avant ; après : gluon de mots U+2060 puis espace insécable). Une espace insécable seule ne suffit pas : d'après les règles de coupure d'Unicode, le tiret « – » autorise une coupure juste après lui même devant une espace insécable ; le gluon, invisible et non lu, l'interdit. Toutes les plages écrites passent par cette fonction (détail des propositions, erreur de chevauchement, noms lus « Retirer la plage… » et « Visio ou sur place… ») ; l'encadré d'erreurs ne cite pas de plage. Cas extrême 320 px avec texte à 200 % : la plage ne tient plus dans la colonne de la carte ; plutôt que de déborder (l'arabe débordait de 19 px), le détail des propositions et l'erreur sous une plage peuvent alors la couper en dernier recours (`wrap-anywhere`, `slots-form.tsx`). Tests : unitaire (aucune espace ordinaire dans une plage, fr et ar), e2e « détail des propositions : une plage ne se coupe pas en fin de ligne » (fr et ar, ordinateur, téléphone, 320 px à 100 % et 125 % ; mesure des lignes occupées par chaque plage ; il échouait avant la correction), attentes e2e mises à jour. `pnpm check` vert (55 + 38 + 274 domaine, 100 % des lignes + 8 + 118 + 186 = 679 tests) ; `E2E_PORT=3172 pnpm test:e2e` : 748 réussis, 256 sautés, 0 échec. Captures refaites (ordinateur A fr, téléphone A ar, et les autres) : plages entières.

## Revue + QA (15/12/2026)

**Verdict : vert.** Règles, enregistrement, cloisonnement et écran conformes au ticket et aux décisions du PO ; aucun défaut bloquant. Restent les essais sur appareil et la validation des captures par le porteur (CA8).

### Suite complète
- `pnpm install --frozen-lockfile`, `pnpm check` : vert (55 + 38 + 270 + 8 + 118 + 184 = 673 tests, 0 échec).
- `E2E_PORT=3182 pnpm test:e2e` : vert avant les ajouts de la QA (724 réussis, 256 sautés) et après (736 réussis, 256 sautés, 0 échec). Aucun test instable (BUG-002 non rencontré).

### Critères d'acceptation
- CA1 : ✅ captures refaites (A, B, C, téléphone et ordinateur, arabe, erreurs, hors ligne, 320 px à 200 %) et comparées à la maquette ; une seule action « Enregistrer ».
- CA2 : ✅ propositions cumulables, modifiables jour par jour, plusieurs plages par jour (unitaire + e2e ; scénario « recocher puis décocher après une heure changée » ajouté par la QA).
- CA3 : ✅ six durées, 60 par défaut ; mode par plage, visio par défaut, « Tout en visio / Tout sur place » ; rendez-vous déjà pris non touchés (intégration).
- CA4 : ✅ ordre des contrôles, égalité début = fin refusée, plages qui se touchent acceptées, `noRange` ; mêmes règles côté navigateur et côté serveur (`checkWeeklySchedule` de `@rdv/domain`, seule source) ; contrôle refait par le serveur prouvé sans JavaScript (test ajouté).
- CA5 : ✅ lundi d'abord, jours fr et ar, aucune mention de fuseau (e2e fr et ar).
- CA6 : ✅ première moitié (vers l'agenda provisoire tant que P4 n'existe pas) ; seconde moitié renvoyée au ticket 020 comme écrit dans « Réalisation ».
- CA7 : ✅ clavier seul (ordinateur), champs et groupes nommés, axe sans violation bloquante dans les trois thèmes, fr et ar, avec erreurs. ⚠️ Lecteur d'écran réel non essayé.
- CA8 : ✅ tests automatiques, suite verte ; ⚠️ captures pas encore validées par le porteur.

### Conditions de vérification
Trois thèmes ✅ ; police à 200 % à 320 px (Nuit et safran, fr et ar) ✅ ; téléphone et ordinateur ✅ ; hors ligne ✅ ; réseau lent ✅ ; sans JavaScript ✅ ; états vide, erreur, chargement (« Enregistrement… ») ✅ ; minuit à minuit, 7 jours, aucune plage, modes mêlés le même jour ✅ ; fr et ar (RTL, heures de gauche à droite) ✅ ; textes : 56 clés, 112 textes identiques au tableau, vérifiés par script, même jeu de clés fr/ar ✅. Thème clair / sombre : sans objet (trois thèmes fixes).

### Revue de code
Bloquant :
- (aucun)

Important :
- **À l'attention de l'architecte (AM/PM, pas tranché ici)** : sur ce poste, les captures de `captures-010.spec.ts` montrent « 09:00 AM » sur téléphone **et** sur ordinateur malgré `test.use({ locale: "fr-FR" })` (le format semble suivre la langue du système, pas celle du navigateur de Playwright). Les captures présentées au porteur montreront donc AM/PM si elles sont refaites sur ce poste ; « Réalisation » dit le contraire.

Mineur :
- `packages/domain/src/slots/weekly-schedule.ts:185` : une plage n'est comparée qu'aux plages **sans erreur** placées avant elle. Lundi 9 h – 12 h, 10 h – 13 h et 12 h 30 – 14 h : seule la 2ᵉ est signalée ; la 3ᵉ ne l'est qu'au second enregistrement, une fois la 2ᵉ corrigée. Conforme à la lettre de la règle, un peu déroutant ; à voir avec le PO si besoin.
- `apps/web/src/pro-slots/slots-flow.ts:106` : au-delà de 200 plages (`MAX_WEEKLY_RANGES`), le serveur ignore les suivantes sans le dire, alors que le navigateur n'a pas de limite. Cas irréaliste ; noté seulement.
- `slots-flow.ts:109` : un champ `weekday` absent vaut 0 (dimanche) ; ne peut venir que d'un navigateur contourné, sans risque.
- Pendant « Enregistrement… », seuls les champs d'heure passent en lecture seule ; durée, cases et modes restent modifiables (sans effet sur l'envoi en cours).
- Cas marginal déjà signalé par le développeur (heure changée avant le chargement des scripts) : confirmé, sans conséquence sur ce qui est enregistré.

Hors périmètre (P2, `?depuis=creneaux`) : sans régression — sans le paramètre, un profil complet est toujours renvoyé à l'agenda (e2e), tests du 009 verts. Le bien-fondé de la solution reste à l'architecte.

Sécurité et vie privée : professionnel pris de la session dans l'action ; écriture par `forProfessional` (filtre sur le professionnel, prouvé par contre-épreuve) ; entrées bornées ; journal sans message de la base ni donnée personnelle.

### Petites corrections faites par la QA
- Le test « décocher retire… ; changer une heure décoche la case » annonçait en commentaire un comportement qu'il ne vérifiait pas : complété (voir ci-dessous).

### Tests ajoutés par la QA (commit 2f951e4)
- `vos-creneaux.spec.ts` « décocher retire… » : recocher après une heure changée → `preset.kept`, case cochée ; décocher → la plage changée reste, les autres partent.
- `vos-creneaux.spec.ts` « garde : un compte sans profil complet est renvoyé sur P2 ».
- `vos-creneaux.spec.ts` « le serveur refait les contrôles » (sans JavaScript) : 13:07 refusé par le serveur, saisie gardée, semaine et durée enregistrées inchangées.
- `pro-connexion.spec.ts` : `/pro/creneaux` sans session → P1.

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- Chevauchement écrit `<=` → 2 tests du domaine rouges (plages qui se touchent, propositions cumulées).
- `$transaction` retirée de `replaceWeeklySchedule` → test « une erreur en cours de route n'enregistre rien » rouge.
- Filtre `owned` retiré de la suppression → test « sans toucher B » rouge.
- Relecture du formulaire à l'arrivée des scripts coupée → test « réseau lent » rouge.
- `isQuarterHour` toujours vrai → nouveau test serveur sans JavaScript rouge.

### Non vérifié
- Non vérifié sur le téléphone Android du porteur ni sur iPhone (champs d'heure natifs, AM/PM, police système au maximum, mode sombre forcé).
- Lecteur d'écran réel (TalkBack, NVDA) non essayé.
- Arabe non relu par un locuteur natif.
- Captures non validées par le porteur.

### Contre-vérification (15/12/2026, après la décision 37, HEAD da4ca61)
**Verdict : vert.** Les listes d'heures, la fin « 24:00 » et les deux mineurs corrigés sont conformes à la décision 37 et à la maquette P3 version 2 ; aucun défaut bloquant ni important.

- Suite : `pnpm check` vert (55 + 38 + 273 + 8 + 118 + 186 = 678 tests) ; `E2E_PORT=3182 pnpm test:e2e` : 744 réussis, 256 sautés, 0 échec (avec les 2 tests ajoutés ci-dessous).
- Listes : 96 choix chacune (début 0 h → 23 h 45, fin 0 h 15 → 24 h), aucun « AM/PM » avec un navigateur en anglais des États-Unis, pas de « 00:00 » dans les fins ni de « 24:00 » dans les débuts (test e2e ajouté). Captures refaites : listes en « 9 h », « 14 h » (fr) et « 09:00 » (ar), plus aucun AM/PM ; le point « Important » de la première passe n'a plus d'objet.
- Valeur hors liste d'une ancienne donnée (9 h 07 mis en base) : affichée en premier choix (« 9 h 07 », 97 entrées), refusée à l'enregistrement (`quarterHour`), puis corrigée et enregistrée (test e2e ajouté).
- « 24:00 » de bout en bout : choix, envoi, base, réaffichage (e2e « minuit », unitaire) ; une fin « 00:00 » envoyée à la main est refusée (`endBeforeStart`, unitaire).
- Clavier : taper « 14 » choisit « 14 h », un seul arrêt de tabulation par liste (e2e). En arabe, il faut taper « 09 » pour 09:00 (écart assumé par la maquette).
- 320 px à 200 %, fr et ar : aucun débordement (e2e), listes l'une sous l'autre sans texte coupé (capture). Réseau lent et sans JavaScript : verts.
- Poids : pour une semaine type (5 jours × 2 plages + samedi), le document HTML de P3 fait **11,4 Ko compressé** (gzip, 13 Ko annoncés), mais **164 Ko une fois décompressé** (24 listes de 96 entrées, écrites dans le HTML et dans les données de React). Mineur : sans gêne mesurée, à surveiller sur un téléphone d'entrée de gamme.
- Tests retirés (saisie d'une heure vide ou de 9 h 07 à l'écran, aide « 00:00 = minuit ») : justifiés, ces cas ne peuvent plus venir de l'écran. Les contrôles restent couverts par des tests unitaires et par le test serveur sans JavaScript, qui glisse une valeur hors liste.
- Mineurs corrigés : les chevauchements sont comparés à toutes les plages précédentes (unitaire 9–12, 10–13, 12 h 30–14) ; au-delà de 200 plages, l'envoi est refusé avec le message de secours, sans troncature (unitaire).
- Textes : 110 textes identiques au tableau (script), `midnightHint` retirée en fr et en ar, plus aucune référence dans le code.
- Contre-épreuves (annulées, `git diff` vide) : fin « 00:00 » traitée comme minuit → test unitaire « navigateur contourné » rouge ; liste des fins commençant à 00:00 → nouveau test e2e « 96 choix » rouge.
- Non vérifié : liste native sur le téléphone Android du porteur et sur iPhone (96 entrées, ouverture sur l'heure choisie, arabe), lecteur d'écran réel, arabe non relu par un locuteur natif, captures non validées par le porteur.

## Recette PO (15/12/2026)
Acceptée avec réserves, recette sur dossier (ticket, textes fr et ar, règles du domaine, captures 010) : textes identiques au tableau, vouvoiement, 60 min par défaut, rien de coché à l'arrivée, visio par défaut et « Tout sur place », heures « 9 h / 14 h 30 / 24 h » et « 09:00 / 24:00 », aucune mention de fuseau, erreurs justes. Clés : `midnightHint` supprimée ; `timeRequired` et `quarterHour` (et leurs lignes d'encadré) gardées comme messages de secours du serveur. « 09 » à taper en arabe pour aller à 09:00 : accepté. Réserve levée le même jour (f757beb) : une plage ne se coupe plus après le tiret (seulement en dernier recours à 320 px avec texte à 200 %). Registre des sources mis à jour (S-011 précisé, S-029 à S-031). Non vérifié sur appareil.

## PR
