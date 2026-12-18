# Maquette — P3 Vos créneaux (ticket 010)

*Version 1 du 2026-12-14, rédigée par le designer. Statut : validée par le porteur le 2026-12-14 (décision 23). Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Version 2, mise à jour du 2026-12-15, décision 37 : chaque heure se choisit dans une **liste déroulante au quart d'heure** (liste native du navigateur) à la place du champ d'heure du téléphone. Parties touchées : 3, 5, 6, 7, 8, 9, 10, 11, 12 et la planche (toutes les heures sont des listes).*
*Planche : `p3-vos-creneaux.html`. Sources : ticket 010 et ses décisions PO ; `docs/sources.md` S-001, S-002, S-011, S-012 ; `docs/revues/2026-12-14-ordre-des-etapes-po.md` partie 6 ; décision 20.4 ; `architecture.md` 6.1 et 7.2.*

---

## 1. Problème
Le professionnel doit dire **quand** ses clients peuvent réserver, **combien de temps** dure un rendez-vous et, pour chaque plage horaire, si c'est **en visio ou sur place** (décision 20.4). C'est l'écran le plus riche du parcours, et il doit pourtant se faire en quelques secondes pour tenir « prêt en deux minutes ».

## 2. Proposition
De haut en bas, du plus rapide au plus détaillé :
1. **Durée d'un rendez-vous** : six pastilles (15, 30, 45, **60**, 90, 120 min), 60 min déjà choisie (S-001, S-002).
2. **« Pour aller vite, cochez une ou plusieurs propositions »** : trois cartes à cocher, cumulables (S-011) :
   - En semaine, en journée — du lundi au vendredi, 9 h – 12 h et 14 h – 18 h ;
   - En semaine, le soir — du lundi au vendredi, 18 h – 21 h ;
   - Le samedi matin — 9 h – 13 h.
   **Rien n'est coché à l'arrivée** (voir la question au porteur dans `LISEZMOI.md`).
3. **« Votre semaine »**, du **lundi au dimanche** : pour chaque jour, ses plages. Chaque plage montre son heure de début, son heure de fin, un choix **« Visio | Sur place »** et une corbeille. Sous chaque jour, « Ajouter une plage ». Un jour sans plage affiche « Aucune plage ».
4. **« Toutes les plages : Tout en visio / Tout sur place »** : deux boutons secondaires pour tout mettre dans le même mode d'un geste.
5. **Action unique : « Enregistrer »**. Au premier passage, elle mène à P4 ; depuis les Réglages, elle ramène aux Réglages.

Sur **ordinateur** : une colonne centrée de 900 px ; chaque plage tient sur une ligne ; « Enregistrer » est dans un pied de page qui reste visible, avec « Retour » (vers P2) au début.
Sur **téléphone** : chaque plage est une petite carte sur deux lignes (heures et corbeille ; puis « Visio | Sur place » pleine largeur) ; « Enregistrer » en bas, toujours visible ; « Retour » en fin de page.

## 3. Justification
- **Le chemin le plus court fait deux gestes** : cocher une proposition, puis « Enregistrer ». Tout le reste est facultatif.
- Les propositions **remplissent la semaine visible** : le professionnel voit tout de suite ce que sa case a produit, et peut ajuster un jour sans quitter l'écran.
- **Visio par défaut** (ticket 010, CA3) et changement **en un geste** sur chaque plage ; « Tout sur place » couvre le professionnel qui ne reçoit qu'en cabinet.
- Le mode est toujours écrit **avec un mot et une icône** (caméra, repère de lieu), jamais seulement une couleur.
- **Lundi en premier**, dans les deux langues (S-012) : **confirmé par le designer** le 2026-12-14, comme déjà écrit dans `principes.md` partie 5.
- Heures en **listes déroulantes natives** (`<select>`), une entrée par quart d'heure (décision 37 du 2026-12-15) :
  - « Début » : de « 0 h » à « 23 h 45 » (96 entrées) ; « Fin » : de « 0 h 15 » à « 24 h » (96 entrées). En arabe : « 00:00 » à « 23:45 », puis « 00:15 » à « 24:00 ».
  - Chaque entrée est écrite selon la règle des heures du PO (français « 9 h », « 14 h 30 » ; arabe « 09:00 », « 14:30 ») : **l'écran montre exactement ce que liront les clients**, toujours sur 24 heures, quelle que soit la langue du téléphone.
  - **Minuit en fin de plage s'écrit « 24 h »** (« 24:00 » en arabe) : plus besoin d'expliquer qu'une fin à 00:00 veut dire minuit, l'aide disparaît.
  - On ne peut choisir qu'un quart d'heure : l'erreur « quart d'heure » ne peut plus venir de l'écran.
  - Pourquoi pas le champ d'heure du téléphone (version 1) : il suit la langue du téléphone et peut afficher « AM/PM » même sur la page arabe, il se coupe à 320 px avec la police à 200 % (« 01:00 P »), il écrit minuit « 12:00 AM », et on ne peut pas le forcer en 24 heures.
  - La liste reste **native** (pas de liste dessinée par nous) : sur Android elle s'ouvre en grande liste à toucher, sur iPhone en roue, au clavier on tape l'heure ; le lecteur d'écran la connaît sans travail en plus.

## 4. Action principale (une seule)
**Enregistrer.** Les autres commandes (cases, choix du mode, corbeille, « Ajouter une plage », « Tout en visio / sur place », « Retour ») sont secondaires : cases, liens ou boutons à contour.

## 5. Règles de comportement (pour le développeur ; valeurs à confirmer par le PO)
| Geste | Effet |
|---|---|
| Cocher une proposition | Ajoute ses plages aux jours concernés, **en visio**. Une plage qui chevaucherait une plage déjà présente n'est pas ajoutée ; message discret « Certaines plages existaient déjà : elles sont gardées. » |
| Décocher une proposition | Retire les plages de cette proposition dont les heures n'ont pas été changées (quel que soit leur mode). |
| État d'une case | Cochée si toutes ses plages sont présentes avec leurs heures d'origine ; sinon décochée (par exemple après avoir retiré la plage du mardi). |
| « Ajouter une plage » | Jour vide : 9 h – 12 h. Sinon : commence à la fin de la dernière plage, dure 3 h, s'arrête au plus tard à « 24 h » (minuit). S'il reste moins de 15 minutes avant minuit, la plage est créée à 9 h – 12 h (règle du ticket 010 ; un chevauchement éventuel est signalé à l'enregistrement). Mode visio. Le focus va sur l'heure de début de la nouvelle plage. |
| Corbeille | Retire la plage sans confirmation (rien n'est perdu avant « Enregistrer ») ; le focus va sur « Ajouter une plage » du même jour ; message lu « Plage retirée. » |
| « Visio » / « Sur place » | Change le mode de cette plage seulement. |
| « Tout en visio » / « Tout sur place » | Change toutes les plages ; message lu « Toutes les plages sont en visio. » (ou « sur place »). |
| Changer la durée | Ne change aucune plage ; une plage plus courte que la durée montre un avertissement (non bloquant). |
| Heures | Choix dans une liste au quart d'heure : « Début » de 0 h à 23 h 45, « Fin » de 0 h 15 à 24 h. Les deux listes restent **complètes** (la liste « Fin » ne se raccourcit pas quand on change le début : une liste qui change sous le doigt surprend) ; une fin avant le début est signalée à l'enregistrement. Deux plages qui se touchent (12 h et 12 h) sont acceptées. **« 24 h » = minuit, fin de la journée** ; la journée entière s'écrit « 0 h – 24 h ». |
| Changer une heure | Ne déplace pas l'autre heure de la plage (pas de calcul automatique de la fin). |
| Quitter sans enregistrer | Pas de confirmation (même règle que le menu « Thème ») ; les changements non enregistrés sont perdus. |
| Rendez-vous déjà pris | Ne changent jamais (heure ni mode) ; message d'information dans la version « Réglages ». |

Contrôles à l'enregistrement (ticket 010, CA4), pas pendant la frappe : fin après début ; pas de chevauchement dans un même jour ; au moins une plage.

## 6. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée, vide | 60 min choisie, rien de coché, chaque jour « Aucune plage » | 2a |
| Normal | Propositions cochées, semaine remplie, modes mêlés | 1a, 2b, 2c, 2d, 2e |
| Chargement (depuis les Réglages) | ~~Squelette ; « Chargement… » lu par le lecteur d'écran~~ *Remplacé le 2026-12-18 (ticket 046)* : les Réglages restent affichés, fine barre du thème en haut ; « Chargement… » lu si l'attente dépasse une seconde (`indicateur-de-chargement.md`) | 3a |
| Aucune plage à l'enregistrement | Encadré d'erreur en haut, focus dessus | 3b |
| Fin avant début ; chevauchement | Encadré récapitulatif avec liens vers chaque plage fautive ; bord framboise et message sous la plage | 3c |
| Plage trop courte | Avertissement d'information, non bloquant | 3d |
| Enregistrement en cours / échec | « Enregistrement… » ; puis encadré d'erreur, tout est gardé | 3e |
| Hors ligne | Encadré gris ; on peut continuer à modifier | 3f |
| Valeurs extrêmes | 7 jours sur 7, journée entière « 0 h – 24 h » (sans aide sous la plage), trois plages un même jour, heures au quart (« 12 h 15 – 13 h 45 »), visio et sur place le même jour | 3g, 2e |
| Liste d'heures ouverte | Liste native du navigateur ou du téléphone, ouverte sur l'heure choisie ; le reste de l'écran ne bouge pas | non dessinée (native) |
| Depuis les Réglages | Barre de titre avec retour, pas d'étape, message « Les rendez-vous déjà pris ne changent pas. » | 3h |
| Police à 200 % | Pastilles sur plusieurs lignes, heures l'une sous l'autre (chaque liste garde « 23 h 45 » en entier), choix du mode qui peut s'empiler, « Enregistrer » à la fin | 3i |
| 320 px | Aucun débordement ; les deux listes et la corbeille sur une ligne à taille normale | 2e |
| 320 px et police à 200 %, `fr` et `ar` | Les deux listes l'une sous l'autre, chacune assez large pour « 23 h 45 » / « 24:00 » sans coupure ; corbeille à côté ou dessous | 3j |

Erreurs qui **ne peuvent plus venir de l'écran** (décision 37) : heure hors quart d'heure (`proSlots.error.quarterHour`) et heure vide (`timeRequired`), puisqu'une liste a toujours une valeur au quart d'heure. Le serveur garde ces contrôles (requête fabriquée à la main) ; les textes restent dans le ticket, l'écran ne les montre jamais en usage normal.

## 7. Clavier et lecteur d'écran
- Ordre : titre → durée (groupe radio, flèches) → propositions (cases, Espace) → « Tout en visio » → « Tout sur place » → jours dans l'ordre, et dans chaque plage : début → fin → corbeille → mode (groupe radio) → « Ajouter une plage » → « Retour » → « Enregistrer ». Sur ordinateur, le mode est avant la corbeille (ordre visuel).
- Chaque jour est un titre de niveau 3 : on saute d'un jour à l'autre avec la touche des titres du lecteur d'écran.
- Chaque liste d'heure a un nom complet lu : « Début, lundi, plage 1 » ; le lecteur d'écran dit ensuite la valeur et le rôle (« 9 h, liste déroulante » ; en arabe « 09:00 »). Le groupe du mode : « Lundi, 9 h – 12 h » puis « Visio, bouton radio, coché ».
- **Liste d'heure au clavier** (comportement natif, rien à programmer) :
  - liste fermée et focus dessus : flèche bas / haut = quart d'heure suivant / précédent ; Début / Fin = première / dernière heure ;
  - **taper les chiffres** va à la première entrée qui commence ainsi : « 14 » → « 14 h », « 9 » → « 9 h », « 24 » → « 24 h » (fin) ; en arabe les entrées commencent par un zéro : « 09 » → « 09:00 », « 14 » → « 14:00 » ;
  - Alt + flèche bas (ou Espace selon le navigateur) ouvre la liste ; Entrée choisit ; Échap ferme sans changer.
- Sur téléphone, avec TalkBack ou VoiceOver : un double appui ouvre la liste native ; on glisse d'une heure à l'autre, l'heure choisie est annoncée cochée.
- Le texte de chaque entrée est **le texte lu** : jamais « 00:00 » pour la fin, toujours « 24 h » / « 24:00 ».
- La corbeille se lit « Retirer la plage du lundi, 9 h – 12 h ».
- Messages d'action (« Plage retirée. », « Toutes les plages sont en visio. ») dans une zone `role="status"` unique.
- Erreurs : encadré `role="alert"` qui reçoit le focus, liens vers les plages fautives ; champs `aria-invalid` reliés à leur message.
- En arabe, les heures restent de gauche à droite (`dir="ltr"` sur le bloc des heures et sur chaque liste), début à gauche.

## 8. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a à 2c), **Nuit et safran** (2d), **Encre** (2e) : mêmes places. Le choix actif « Visio » ou « Sur place » est plein de la couleur du thème, texte blanc (contraste ≥ 6,3:1 dans les trois thèmes).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Listes d'heure** : même bord, même rayon et même hauteur (48 px au moins) que les autres champs du thème ; flèche native du navigateur ; largeur **selon le contenu** (la plus longue entrée, « 23 h 45 » ou « 24:00 », plus la flèche), jamais une largeur fixe qui couperait le texte.
- **Police à 200 %** : rien n'est coupé ; la barre du bas n'est plus fixée quand l'écran fait moins de 30 em de haut.
- **320 px** : les deux listes et la corbeille tiennent sur une ligne ; sinon elles passent à la ligne.
- **320 px et police à 200 %** (planche 3j) : « Début » et « Fin » passent l'une sous l'autre, chacune garde « 23 h 45 » entier (en arabe « 23:45 », « 24:00 ») ; la corbeille reste sur la ligne de la fin ou passe dessous ; aucun défilement horizontal. C'est le cas où l'ancien champ d'heure se coupait.

## 9. Critères d'acceptation (pour le développeur)
1. À l'arrivée (premier passage) : 60 min choisie, aucune proposition cochée, les 7 jours affichés **du lundi au dimanche** en `fr` et en `ar`, chacun « Aucune plage ».
2. Cocher « En semaine, en journée » ajoute 9 h – 12 h et 14 h – 18 h du lundi au vendredi, **en visio** ; le décocher les retire.
3. Un seul geste sur « Sur place » change le mode d'une plage ; « Tout sur place » change toutes les plages et annonce « Toutes les plages sont sur place. ».
4. Chemin le plus court : cocher une proposition, puis « Enregistrer » → P4 (au premier passage) ; aucune autre action exigée.
5. « Enregistrer » sans plage : encadré `proSlots.error.noRange`, focus dessus, rien n'est envoyé.
6. Fin avant début : refus, message `proSlots.error.endBeforeStart` sous la plage ; plages qui se chevauchent le même jour : refus, `proSlots.error.overlap` ; plages qui se touchent : acceptées.
7. Chaque heure est une liste déroulante native (`<select>`) : « Début » propose exactement 96 entrées de 0 h à 23 h 45, « Fin » 96 entrées de 0 h 15 à 24 h, par quart d'heure, écrites « 9 h », « 14 h 30 », « 24 h » en `fr` et « 09:00 », « 14:30 », « 24:00 » en `ar`, **sur 24 heures quelle que soit la langue du navigateur** (vérifié avec un navigateur réglé en anglais des États-Unis : aucun « AM/PM »). Aucun `<input type="time">` sur l'écran.
7 bis. Fin « 24 h » enregistrée comme minuit, fin de la journée ; « 0 h – 24 h » (journée entière) acceptée. Relue depuis la base, une fin de journée s'affiche « 24 h », jamais « 0 h ». Aucune aide « 00:00 = minuit » à l'écran (`proSlots.range.midnightHint` n'est plus affiché).
7 ter. Aucun parcours à l'écran ne produit `proSlots.error.quarterHour` ni `timeRequired` ; le serveur refuse toujours une heure hors quart d'heure envoyée à la main.
8. Chaque plage enregistrée garde son mode (`VIDEO` ou `IN_PERSON`) ; les rendez-vous déjà pris ne changent pas.
9. Pendant l'envoi : « Enregistrement… », double appui sans effet ; échec : `proSlots.error.saveFailed`, rien n'est perdu ; hors ligne : `common.offline`.
10. Depuis les Réglages : pas d'étape « 2 sur 3 », message `proSlots.existingUnchanged`, retour aux Réglages après enregistrement.
11. Tout se fait au clavier seul (cases, durée, heures, mode, corbeille, ajout, enregistrement), focus visible ; chaque liste d'heure et chaque groupe de mode ont un nom qui contient le jour. Liste « Début » ayant le focus, taper « 14 » choisit « 14 h » (`ar` : « 14:00 ») ; flèche bas passe au quart d'heure suivant.
12. À 320 px et police à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé (ni dans les listes d'heure : « 23 h 45 » et « 24 h » entiers), « Enregistrer » atteignable.
13. axe : aucune violation critique ou sérieuse dans les trois thèmes, `fr` et `ar`.

## 10. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `proSetup.step` + `proSetup.step.slots` | Étape 2 sur 3 : vos créneaux | الخطوة 2 من 3: أوقاتكم |
| `proSlots.title` | Vos créneaux | أوقاتكم المتاحة |
| `proSlots.intro` *(nouvelle)* | Indiquez quand vos clients peuvent réserver. Vous pourrez tout changer plus tard. | حدّدوا متى يمكن لزبائنكم الحجز. يمكنكم تغيير كل شيء لاحقًا. |
| `proSlots.duration.label` | Durée d'un rendez-vous | مدة الموعد |
| `proSlots.duration.option` *(nouvelle)* | {n} min | {n} دقيقة |
| `proSlots.preset.legend` | Pour aller vite, cochez une ou plusieurs propositions | للسرعة، اختاروا اقتراحًا أو أكثر |
| `proSlots.preset.weekdayDaytime.label` | En semaine, en journée | أيام الأسبوع، خلال النهار |
| `proSlots.preset.weekdayDaytime.detail` | Du lundi au vendredi, 9 h – 12 h et 14 h – 18 h | من الاثنين إلى الجمعة، 9:00 – 12:00 و14:00 – 18:00 |
| `proSlots.preset.weekdayEvening.label` | En semaine, le soir | أيام الأسبوع، في المساء |
| `proSlots.preset.weekdayEvening.detail` | Du lundi au vendredi, 18 h – 21 h | من الاثنين إلى الجمعة، 18:00 – 21:00 |
| `proSlots.preset.saturdayMorning.label` | Le samedi matin | صباح السبت |
| `proSlots.preset.saturdayMorning.detail` | 9 h – 13 h | 9:00 – 13:00 |
| `proSlots.preset.kept` *(nouvelle)* | Certaines plages existaient déjà : elles sont gardées. | بعض الفترات كانت موجودة: تم الاحتفاظ بها. |
| `proSlots.week.title` *(nouvelle)* | Votre semaine | أسبوعكم |
| `proSlots.week.help` *(nouvelle)* | Changez les heures jour par jour. Pour chaque plage, choisissez visio ou sur place. | غيّروا الساعات يومًا بيوم. لكل فترة، اختاروا الفيديو أو الحضور. |
| `common.day.monday` … `common.day.sunday` *(nouvelles)* | Lundi, Mardi, Mercredi, Jeudi, Vendredi, Samedi, Dimanche | الاثنين، الثلاثاء، الأربعاء، الخميس، الجمعة، السبت، الأحد |
| `proSlots.range.to` *(nouvelle)* | à | – *(tiret entre deux heures)* |
| `proSlots.range.start` *(nouvelle, lue par le lecteur d'écran)* | Début, {jour}, plage {n} | البداية، {jour}، الفترة {n} |
| `proSlots.range.end` *(nouvelle, lue)* | Fin, {jour}, plage {n} | النهاية، {jour}، الفترة {n} |
| `proSlots.range.remove` *(nouvelle, lue)* | Retirer la plage du {jour}, {heures} | حذف فترة {jour}، {heures} |
| `proSlots.range.removed` *(nouvelle, lue)* | Plage retirée. | تم حذف الفترة. |
| ~~`proSlots.range.midnightHint`~~ | **Retirée de l'écran** (décision 37 du 2026-12-15) : minuit s'écrit « 24 h » dans la liste « Fin ». Le PO décide s'il supprime la clé. | — |
| *(entrées des listes d'heure, pas de clé)* | Écrites par le code selon la règle des heures : « 0 h », « 0 h 15 » … « 23 h 45 », « 24 h » | « 00:00 », « 00:15 » … « 23:45 », « 24:00 » |
| `proSlots.day.add` *(nouvelle)* | Ajouter une plage | إضافة فترة |
| `proSlots.day.empty` *(nouvelle)* | Aucune plage | لا توجد فترات |
| `proSlots.mode.video` | Visio | فيديو |
| `proSlots.mode.inPerson` | Sur place | حضوريًا |
| `proSlots.allModes.label` *(nouvelle)* | Toutes les plages : | كل الفترات: |
| `proSlots.allModes.video` *(nouvelle)* | Tout en visio | الكل عبر الفيديو |
| `proSlots.allModes.inPerson` *(nouvelle)* | Tout sur place | الكل حضوريًا |
| `proSlots.allModes.doneVideo` *(nouvelle, lue)* | Toutes les plages sont en visio. | كل الفترات عبر الفيديو. |
| `proSlots.allModes.doneInPerson` *(nouvelle, lue)* | Toutes les plages sont sur place. | كل الفترات حضورية. |
| `proSlots.back` *(nouvelle)* | Retour | رجوع |
| `proSlots.save` | Enregistrer | حفظ |
| `common.saving` | Enregistrement… | جارٍ الحفظ… |
| `proSlots.saved` *(nouvelle, depuis les Réglages)* | Vos créneaux sont enregistrés. | تم حفظ أوقاتكم. |
| `proSlots.existingUnchanged` *(nouvelle)* | Les rendez-vous déjà pris ne changent pas. | المواعيد المحجوزة مسبقًا لا تتغير. |
| `proSlots.error.summaryTitle` | Vérifiez vos créneaux : | تحققوا من أوقاتكم: |
| `proSlots.error.noRange` | Ajoutez au moins une plage, ou cochez une proposition. | أضيفوا فترة واحدة على الأقل، أو اختاروا اقتراحًا. |
| `proSlots.error.endBeforeStart` | L'heure de fin doit être après l'heure de début. | يجب أن تكون ساعة النهاية بعد ساعة البداية. |
| `proSlots.error.overlap` | Cette plage chevauche celle de {heures}. Changez l'une des heures. | هذه الفترة تتداخل مع فترة {heures}. غيّروا إحدى الساعتين. |
| `proSlots.error.summary.endBeforeStart` *(nouvelle)* | {jour} : la fin est avant le début | {jour}: النهاية قبل البداية |
| `proSlots.error.summary.overlap` *(nouvelle)* | {jour} : deux plages se chevauchent | {jour}: فترتان متداخلتان |
| `proSlots.warning.tooShort` *(nouvelle)* | Cette plage est plus courte qu'un rendez-vous de {n} min : aucun client ne pourra la réserver. | هذه الفترة أقصر من موعد مدته {n} دقيقة: لن يتمكن أي زبون من حجزها. |
| `proSlots.error.saveFailed` | Vos créneaux n'ont pas pu être enregistrés. Réessayez dans un instant. | تعذّر حفظ أوقاتكم. أعيدوا المحاولة بعد قليل. |

Écriture des heures (règle du PO, ticket 010, décision du 2026-12-15) : « 9 h », « 14 h 30 » en français (minutes écrites seulement si elles ne sont pas 00, espaces insécables) ; « 09:00 », « 14:30 » en arabe ; fin de journée « 24 h » / « 24:00 », jamais « 0 h » ; toujours sur 24 heures ; chiffres 0 à 9 dans les deux langues. Les textes arabes du tableau ci-dessus écrits « 9:00 » suivent la version du ticket 010 (« 09:00 »), qui l'emporte.

## 11. Points pour l'équipe
- **Rien de coché à l'arrivée** : choix du designer (le professionnel ne publie pas sans le vouloir des horaires qu'il n'a pas lus). Coûte un geste de plus qu'une proposition déjà cochée. Question posée au porteur dans `LISEZMOI.md`.
- **Avertissement « plage trop courte »** : non demandé par le ticket ; proposé car une telle plage ne donnerait aucun créneau sans que le professionnel le sache. Le PO décide s'il le garde.
- **Ajout et chevauchement des propositions** (partie 5) : règles du designer, à confirmer par le PO et l'architecte (ticket 003 pour le calcul des créneaux).
- **Fin « 24 h » = minuit** : à l'écran, la fin de journée est l'entrée « 24 h » de la liste ; son rangement en base (fin 00:00 ou 1440 minutes dans `WeeklyAvailability`) reste un choix de l'architecte, sans effet sur l'écran.
- **Clés devenues inutiles à l'écran** (`midnightHint`, `quarterHour`, `summary.quarterHour`, `timeRequired`) : le PO décide de les garder (contrôle du serveur) ou de les supprimer.
- **Liste au quart d'heure en arabe** : on tape « 09 » et non « 9 » pour aller à 09:00 (les entrées commencent par un zéro, règle du PO). Petit écart avec le français, jugé acceptable ; à revoir si le pilote montre une gêne.
- **Libellé arabe « فيديو » pour « Visio »** : court, compris de tous ; à confirmer par le relecteur natif (autre choix : « عن بُعد »).

## 12. Ce qui n'a pas pu être vérifié
- Allure de la **liste native** sur Android (Chrome et appli) et sur iPhone (roue de Safari), en arabe en particulier : longueur de la liste (96 entrées) et position à l'ouverture sur l'heure choisie. Le problème de la version 1 (« AM/PM », « م/ص », « 12:00 AM ») ne se pose plus : le texte des entrées est écrit par nous.
- Confort d'une liste de 96 entrées sur téléphone (défilement pour aller de 9 h à 18 h) : à observer pendant le pilote.
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple par `rendo.ma` dans la maquette (décision 28).
- 2026-12-15 — version 2, mise à jour du 2026-12-15, décision 37 (designer) : heures en listes déroulantes natives au quart d'heure (« Début » 0 h à 23 h 45, « Fin » 0 h 15 à 24 h ; minuit « 24 h » / « 24:00 ») à la place des champs d'heure du téléphone ; aide « 00:00 = minuit » retirée ; erreur « quart d'heure » impossible depuis l'écran ; clavier, lecteur d'écran et 320 px à 200 % complétés ; planche mise à jour (nouvel extrait 3j).
