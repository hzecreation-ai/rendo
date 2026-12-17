# Ticket 021-c — Tâche planifiée : envoi des rappels dus et du message d'annulation

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #55)
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 004, 005, 015, 018, 021-a, 021-b
- **Besoins** : périmètre point 4 ; précisions « deux rappels » et « quand le professionnel annule » ; architecture parties 5.2, 6.1, 8.1 (hors réseau, 3 tentatives), 10 ; ADR 002, 004, 006
- **Recette PO** : requise (variables des modèles : nom du professionnel, date, heure du Maroc dite en clair)
- **Branche** : `feature/021-c-envoi-des-rappels`

## Besoin (porteur)
« Le rappel part tout seul par WhatsApp » (décision 16.4) ; « Le professionnel n'a rien à faire : le rappel part tout seul » (`docs/besoins.md`, parcours 2).

## Objectif
Toutes les 5 minutes, la tâche planifiée envoie les messages dus (`Reminder` `PLANNED` dont l'heure est passée) : rappels de la veille et d'une heure avant, et messages d'annulation par le professionnel. Chaque envoi est tracé et compté. En recette, les envois vont au faux.

## Critères d'acceptation
- [ ] CA1 : script `apps/jobs` lancé toutes les 5 minutes par **une seule** tâche planifiée qui fait aussi les purges quotidiennes (décision de l'architecte du 2026-12-16 ci-dessous ; bloc écrit dans `render.yaml`, activé par le ticket « Passer la recette en payant ») ; sélection `FOR UPDATE SKIP LOCKED` : deux exécutions simultanées n'envoient jamais deux fois le même message (test d'intégration).
- [ ] CA2 : variables du message calculées sur le serveur : nom du professionnel, date et heure **à l'heure du Maroc** avec la mention « heure du Maroc » (texte `time.oneZone` du ticket 003), quel que soit le fuseau enregistré du client (décision 25) ; langue du rendez-vous.
- [ ] CA3 : modèle choisi par la règle du ticket 004 (`rappel_sur_place` tant que la visio n'est pas visible) ; pour `rappel_visio`, lien personnel `JOIN_VIDEO` créé (ticket 021-b) et passé en variable du bouton ; pour chaque rappel, lien personnel `MANAGE` (écran C4) créé et placé selon la décision du ticket 021-e (corps du message ou bouton lien).
- [ ] CA4 : avant l'envoi, le rendez-vous est revérifié : annulé ou passé → `SKIPPED` (sauf le message d'annulation). Cette vérification est refaite avant **chaque** envoi, y compris un nouvel essai après un échec : un rappel en échec puis rendez-vous annulé n'est jamais envoyé (test) (recette PO du ticket 004, 2026-12-14 ; `getRemindersToSkip` ne saute que les rappels `PLANNED`).
- [ ] CA5 : succès → `SENT`, `sentAt`, `waMessageId` ; un `UsageEvent` `WA_UTILITY` (refId = id du `Reminder`) ; échec → nouvel essai au passage suivant, 3 tentatives au plus sur 30 minutes, puis `FAILED` avec `errorCode` ; numéro sans WhatsApp → `FAILED` sans nouvel essai.
- [ ] CA6 : un message dû depuis plus longtemps que sa raison d'être (rappel « une heure avant » après le début du rendez-vous) → `SKIPPED`.
- [ ] CA7 : journaux sans numéro complet ni jeton.
- [ ] CA8 : tests (faux client WhatsApp, horloge simulée : veille, une heure avant, annulation, échec puis réussite, trois échecs, double exécution) ; suite complète verte ; en recette, les messages du faux apparaissent dans le journal du serveur.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : Meta injoignable
- [x] États vide, chargement, erreur : aucun message dû ; erreurs de Meta
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 500 messages dus au même passage ; nom en arabe
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche) : variables en `fr` et `ar`

## Textes exacts
Fixés par le PO le 2026-12-16 (`docs/revues/2026-12-16-maquettes-etape-5-po.md`), d'après `docs/design/maquettes/messages-whatsapp.md`. **Arabe à faire relire par un locuteur natif avant le dépôt chez Meta.** Français : espace insécable U+00A0 avant « : » et à l'intérieur de « » (S-038), dans les modèles déposés comme dans les clés. Variables : `pro_name`, `date` (jour et date au Maroc, sans année, langue du rendez-vous), `time` (`time.oneZone`), `manage_token` ; aucun nom du client.

**Modèle `rappel_sur_place`** (les deux rappels ; aussi pour la visio tant qu'elle est cachée)

| | Français | Arabe | Relu PO |
|---|---|---|---|
| Corps | `Bonjour,`<br>`Rappel de votre rendez-vous avec {{pro_name}} le *{{date}} à {{time}}*.`<br><br>`Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous.`<br><br>`Voir votre rendez-vous :`<br>`https://rendo.ma/rdv/{{manage_token}}`<br><br>`Pour toute question, contactez directement votre professionnel.` | `مرحبًا،`<br>`تذكير بموعدكم مع {{pro_name}} يوم *{{date}} على الساعة {{time}}*.`<br><br>`يمكنكم تأكيده أو إلغاؤه بالزرين أسفله.`<br><br>`لرؤية موعدكم:`<br>`https://rendo.ma/rdv/{{manage_token}}`<br><br>`للاستفسار، تواصلوا مباشرة مع من حجزتم عنده.` | ☑ 2026-12-16 |
| Pied | Ce numéro ne lit pas les messages. | هذا الرقم لا يقرأ الرسائل. | ☑ 2026-12-16 |
| Boutons (réponse rapide) | Je confirme · J'annule | أؤكد الموعد · أُلغي الموعد | ☑ 2026-12-16 |

**Modèle `rappel_visio`** (déposé avec les autres, utilisé après 022-z) : corps de `rappel_sur_place` avec, après la phrase « Vous pouvez le confirmer… », la ligne ci-dessous ; troisième bouton « lien » `https://rendo.ma/visio/{{1}}` (jeton `JOIN_VIDEO`).

| | Français | Arabe | Relu PO |
|---|---|---|---|
| Ligne ajoutée | Au moment du rendez-vous, appuyez sur « Rejoindre la visio » : rien à installer. | عند حلول الموعد، اضغطوا على «الانضمام إلى الفيديو» دون تثبيت أي شيء. | ☑ 2026-12-16 |
| Boutons | Je confirme · J'annule · Rejoindre la visio | أؤكد الموعد · أُلغي الموعد · الانضمام إلى الفيديو | ☑ 2026-12-16 |

**Modèle `annulation_par_le_professionnel`** (sans bouton, sans lien ; montré aussi au professionnel sur P6, ticket 018)

| | Français | Arabe | Relu PO |
|---|---|---|---|
| Corps | `Bonjour,`<br>`{{pro_name}} a annulé votre rendez-vous du {{date}} à {{time}}.`<br>`Pour un autre rendez-vous, contactez directement votre professionnel.` | `مرحبًا،`<br>`تم إلغاء موعدكم المقرر يوم {{date}} على الساعة {{time}} من طرف {{pro_name}}.`<br>`لموعد آخر، تواصلوا مباشرة مع من حجزتم عنده.` | ☑ 2026-12-16 |
| Pied | Ce numéro ne lit pas les messages. | هذا الرقم لا يقرأ الرسائل. | ☑ 2026-12-16 |

**Copie dans les fichiers de traduction** (aperçu de P6 et test qui compare au message envoyé au faux)

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `whatsapp.greeting` | Bonjour, | مرحبًا، | ☑ 2026-12-16 |
| `whatsapp.reminder.body` | Rappel de votre rendez-vous avec {proName} le {date} à {time}. | تذكير بموعدكم مع {proName} يوم {date} على الساعة {time}. | ☑ 2026-12-16 |
| `whatsapp.reminder.actions` | Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous. | يمكنكم تأكيده أو إلغاؤه بالزرين أسفله. | ☑ 2026-12-16 |
| `whatsapp.reminder.videoHint` | Au moment du rendez-vous, appuyez sur « Rejoindre la visio » : rien à installer. | عند حلول الموعد، اضغطوا على «الانضمام إلى الفيديو» دون تثبيت أي شيء. | ☑ 2026-12-16 |
| `whatsapp.reminder.manageLink` | Voir votre rendez-vous : | لرؤية موعدكم: | ☑ 2026-12-16 |
| `whatsapp.contactPro` | Pour toute question, contactez directement votre professionnel. | للاستفسار، تواصلوا مباشرة مع من حجزتم عنده. | ☑ 2026-12-16 |
| `whatsapp.footer` | Ce numéro ne lit pas les messages. | هذا الرقم لا يقرأ الرسائل. | ☑ 2026-12-16 |
| `whatsapp.button.confirm` | Je confirme | أؤكد الموعد | ☑ 2026-12-16 |
| `whatsapp.button.cancel` | J'annule | أُلغي الموعد | ☑ 2026-12-16 |
| `whatsapp.button.joinVideo` | Rejoindre la visio | الانضمام إلى الفيديو | ☑ 2026-12-16 |
| `whatsapp.cancelledByPro.body` | {proName} a annulé votre rendez-vous du {date} à {time}. | تم إلغاء موعدكم المقرر يوم {date} على الساعة {time} من طرف {proName}. | ☑ 2026-12-16 |
| `whatsapp.cancelledByPro.next` | Pour un autre rendez-vous, contactez directement votre professionnel. | لموعد آخر، تواصلوا مباشرة مع من حجزتم عنده. | ☑ 2026-12-16 |
| Format de l'heure | `time.oneZone` du ticket 003 (« 16 h 00 (heure du Maroc, GMT) »), une fois, précédé de la date au Maroc (« mercredi 16 décembre ») | « 16:00 (بتوقيت المغرب، GMT) », date « الأربعاء 16 دجنبر » | ☑ 2026-12-16 |

## Hors périmètre
- Réception des réponses (021-d) ; branchement réel (021-z).
- SMS de secours, rappels depuis le numéro du professionnel (partie 13.4).
- Heure du client à l'étranger (décision 25) : le rappel donne l'heure du Maroc à tous les clients.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-17, PO (question (a) du développeur, recette) : **accepté**. Le rappel de la veille est sauté (`SKIPPED`) dès que l'heure du rappel « une heure avant » est atteinte. Raisons : deux messages identiques à quelques minutes d'écart fatiguent le client et ressemblent à une erreur ; le rappel « une heure avant » suffit alors ; avant H-1, un rappel de la veille en retard reste juste, puisqu'il donne la date et l'heure et jamais « demain » (S-018). Pas de seuil plus fin (« sauter si H-1 part dans moins de N minutes ») : plus compliqué, sans gain visible. [P] (S-055)
- 2026-12-17, PO (question (b) du développeur, recette) : **accepté tel quel**, conforme à l'architecture 8.1. La fenêtre de 30 minutes reste comptée depuis l'heure où le message était dû. Conséquence admise : si la tâche a été arrêtée plus de 30 minutes, un premier échec passager est définitif ; il faut deux événements rares en même temps, et le professionnel voit l'échec (021-f) et peut prévenir son client. Point à surveiller au pilote : une reprise après un arrêt envoie beaucoup de messages d'un coup, ce qui rend une limite de Meta (`RATE_LIMITED`) plus probable justement dans ce cas ; si le pilote montre de tels échecs, rouvrir pour compter la fenêtre depuis la première tentative (garder alors l'heure de la **première** tentative). [P] (S-056)
- 2026-12-16, architecte (question du chef de projet sur S-046 et le message d'annulation) : la tâche planifiée **ne lit pas `REMINDERS_VISIBLE`** ; cet interrupteur ne règle que ce que disent les écrans (P6 au 018, carte du 021-f). Le message d'annulation est **toujours créé** par l'annulation (018, CA3), quelle que soit la position de l'interrupteur, et la tâche le traite comme les rappels : il part là où `WHATSAPP_MODE` l'envoie (au faux tant que ce n'est pas `real`), avec les règles CA4 à CA6 (rendez-vous commencé → `SKIPPED`). Raison : une seule règle pour tous les messages, et la trace en base reste juste quand on allume. La cohérence « l'écran promet un envoi seulement si le message part » est tenue par la configuration : `REMINDERS_VISIBLE=true` n'est posé sur Render **qu'avec** `WHATSAPP_MODE=real` (021-z en recette, 028 en production ; détail au ticket 018). Langue du message : la `locale` du `Reminder` (langue du rendez-vous, voir 021-e). Conséquence à noter au 021-z : en recette, les messages encore `PLANNED` et dus au moment de passer en `real` partiront vraiment au premier passage (aux seuls numéros autorisés par le numéro de test de Meta) ; sans effet en production, où il n'y a aucun rendez-vous avant.
- 2026-12-16, architecte (question du chef de projet sur la purge du ticket 021-b, CA4) : **une seule tâche planifiée pour tout `apps/jobs`** (option b), ce que prévoyait déjà l'architecture (partie 4 : « tâche planifiée : envoi des rappels dus, purge des jetons expirés »).
  - **Ce que fait ce ticket** : un point d'entrée unique de `run-job.mjs` (nom au choix du développeur, par ex. `scheduled`) qui, à chaque passage, envoie les messages dus, puis, **si l'heure GMT est 3 h** (passages de 03:00 à 03:55), lance `daily-purge` (liens personnels expirés, ticket 021-b) et la purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`, décision du 2026-12-15). Les purges sont sans effet quand il n'y a plus rien à effacer : les douze passages de cette heure-là ne coûtent rien de plus et une heure de passage retardée ne fait pas sauter la purge du jour. Aucun état à garder, aucune tâche de plus. Un échec de purge est journalisé (sans jeton ni numéro) et n'empêche jamais l'envoi des rappels : les rappels passent en premier. Test : purge lancée à 03:00 et 03:55 GMT, pas à 02:55 ni à 04:00 (horloge simulée).
  - **`render.yaml`** : le bloc en commentaire `rendo-recette-purge` (ticket 021-b) est remplacé ici par un seul bloc `rendo-recette-jobs`, toujours **en commentaire**, `schedule: "*/5 * * * *"`, commande du point d'entrée unique, variables `DATABASE_URL` et celles de WhatsApp du ticket 021-a. Il est activé (retirer les « # ») par le ticket « Passer la recette en payant » (`docs/deploiement.md`), pas par ce ticket.
  - **Raisons** : une tâche planifiée Render coûte au moins 1 $/mois chacune et est reconstruite à chaque fusion dans `develop` (temps de build en plus) ; deux tâches pour la même base et le même code n'apportent rien ; la purge n'est pas urgente (un lien expiré est déjà refusé à la lecture, CA3 du 021-b).
  - **Vérifié le 2026-12-16** dans https://render.com/docs/cronjobs : 1 $/mois minimum par tâche planifiée, facturée à la seconde ; horaires en **UTC** (= heure du Maroc, GMT) ; jamais deux passages de la même tâche en même temps (un passage dû attend la fin du précédent : `FOR UPDATE SKIP LOCKED` reste utile pour un lancement à la main pendant un passage) ; arrêt d'office après 12 h.
  - **Sur la recette gratuite, la tâche des rappels ne tourne pas** : l'offre gratuite n'a pas de tâche planifiée, et un site gratuit qui s'endort après 15 minutes ne peut pas la remplacer. Alternative écartée : un déclenchement planifié par GitHub Actions appelant une adresse du site (retards fréquents, passages sautés, adresse à protéger, recette différente de la production). Ce ticket se développe et se teste **en local** (`pnpm --filter @rdv/jobs …`, horloge simulée) ; la partie « en recette » du CA8 se vérifie après le passage en payant.
  - **Conséquence pour le porteur** : le passage de la recette en payant (prévu « juste avant l'étape 5 » dans `docs/deploiement.md`, décision du 2026-12-14) doit être fait **avant la vérification en recette de ce ticket, et au plus tard avant le ticket 021-z** (l'essai réel du 021-z demande la tâche toutes les 5 minutes, un site qui ne s'endort pas pour recevoir les réponses de Meta du 021-d, et une base qui ne disparaît pas au bout de 30 jours). Coût de la recette payante : site 7 $ + base 6 $ + une tâche planifiée ≈ 1 $ = **≈ 14 $/mois (≈ 140 DH)**, le même montant que la production du pilote (architecture, partie 8.4), donc dans le budget validé. Production du pilote : la même tâche unique, ≈ 1 $/mois.
- 2026-12-16, PO (réponses aux questions du designer, `docs/revues/2026-12-16-maquettes-etape-5-po.md`) : textes des trois modèles **fixés** (section « Textes exacts »). (1) Le lien de C4 est **avant-dernier**, sur sa ligne, suivi de « Pour toute question… » : Meta refuse un corps qui commence ou finit par une variable [F] (R14) ; cela précise la décision du 2026-12-14 (« en fin de message »), dont le fond (lien dans le texte, pas en bouton, S-007) est inchangé. (2) **Un seul modèle pour les deux rappels** [P] (S-040). (3) **Pas de nom du client** dans les messages [P] (S-041). (5) Langue du message = **langue du rendez-vous**, pour les rappels comme pour l'annulation [P] (S-025). (6) Bouton arabe « J'annule » = « أُلغي الموعد », avec la voyelle sur la première lettre (sans elle, il se lit aussi comme un ordre adressé à une femme) [P] (S-042) ; repli si la relecture native le juge peu naturel : « تأكيد الموعد » / « إلغاء الموعد » pour les deux boutons. (9) Modèles français déposés **avec les espaces insécables**, identiques aux clés `whatsapp.*` ; vérification au 021-z (S-043). (4) Le domaine `rendo.ma` doit être acheté par le porteur avant le dépôt chez Meta : question posée au porteur par le chef de projet.
- 2026-12-16, designer : textes proposés des trois modèles (fr, ar), variables, clés de traduction et règles de Meta dans `docs/design/maquettes/messages-whatsapp.md`, **à fixer par le PO** (six questions, partie 6). Écart signalé avec la décision du PO du 2026-12-14 : Meta refuse un corps de message qui finit par une variable ; le lien de C4 est donc **avant-dernier** (dernière ligne : « Pour toute question, contactez directement votre professionnel. »), et « Ce numéro ne lit pas les messages. » va dans le pied du modèle. Le texte du modèle d'annulation est aussi montré au professionnel avant qu'il annule (P6, ticket 018).
- 2026-12-15, chef de projet (revue + QA du ticket 008) : brancher dans la tâche planifiée la purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`, `packages/db`), écrite au ticket 008 et appelée par rien pour l’instant.
- 2026-12-14, PO : le lien personnel `MANAGE` (écran C4) est placé **dans le texte** des deux modèles de rappel, en fin de message, sur une ligne à part ; **pas de bouton lien de plus**. Raison [F] : au-delà de trois boutons, WhatsApp n'en montre que deux et cache les autres derrière « Voir toutes les options » ; le bouton « Rejoindre la visio » ne serait plus à un geste (S-007). Pas de lien dans `annulation_par_le_professionnel`.
- 2026-12-14, PO : les deux modèles de rappel disent que ce numéro n'envoie que des rappels et ne lit pas les messages, et invitent à contacter directement le professionnel (S-008). Texte exact fixé juste avant le développement.
- 2026-12-14, PO : le texte de `rappel_sur_place` ne mentionne jamais le lieu (« sur place ») : il sert aussi aux rendez-vous en visio tant que la visio est cachée (ticket 004, CA6).
- 2026-12-14, PO (recette des tickets 003 et 004) : les modèles de rappel donnent **la date et l'heure** du rendez-vous, jamais « demain », « ce soir » ni « dans une heure » [P] (S-018). Raisons : le rappel de la veille part 24 h avant l'instant (ADR 006) et peut tomber le même jour à la montre d'un client dont le pays change d'heure ; la tâche passe toutes les 5 minutes et un nouvel essai peut partir jusqu'à 30 minutes plus tard. Heure écrite avec les textes `time.*` du ticket 003 (le Maroc toujours en clair) ; aucun nom de fuseau d'`Intl`.
- 2026-12-14, PO : décision 25 du porteur appliquée. Les rappels et le message d'annulation donnent la date et l'heure **du Maroc**, avec `time.oneZone` (« 17 h 00 (heure du Maroc, GMT) ») ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » ni de date dans le calendrier du client (CA2 et « Textes exacts » réécrits) [P] (S-026). La règle « date et heure, jamais demain ni dans une heure » reste (S-018) : la tâche peut envoyer jusqu'à 30 minutes en retard, et un client hors du Maroc lit le message à une autre heure que la sienne.

## Réalisation (développeur, 17/12/2026)

**Tâche unique** (décision de l'architecte du 2026-12-16) : `node scripts/run-job.mjs scheduled` (`pnpm --filter @rdv/jobs job:scheduled`). À chaque passage : envoi des messages dus **d'abord**, puis, si le passage commence entre 03:00 et 03:59 GMT, `daily-purge` (liens personnels expirés du 021-b **et** compteurs de limitation de débit, `deleteExpiredRateLimitCounters`). Un échec d'une partie est journalisé (type et code de l'erreur seulement) et n'empêche pas l'autre ; le passage finit alors en erreur (code 1). Lanceur `run-job.mjs` inchangé (chargeur de modules de Vite, déjà là) ; aucune dépendance ajoutée. `render.yaml` : bloc `rendo-recette-jobs` **en commentaire** (`*/5 * * * *`, `DATABASE_URL`, `WHATSAPP_MODE=fake`, `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` en `sync: false`) à la place de `rendo-recette-purge`. La tâche ne lit pas `REMINDERS_VISIBLE`.

**Jamais deux fois le même message** (CA1, consigne « issue inconnue ») :
1. `claimDueReminderForJob` (`@rdv/db`) choisit le plus ancien message dû (`PLANNED`, `dueAt` passé, moins de 3 tentatives) avec `FOR UPDATE SKIP LOCKED`, compte la tentative, pose la marque « envoi en cours » (`errorCode = SENDING`) et l'heure (`lastAttemptAt`), et **valide avant l'envoi** ;
2. `sendClaimedReminderForJob` verrouille le rendez-vous (`FOR SHARE` : une annulation attend la fin de l'envoi) puis le message (`FOR UPDATE`, même ordre que l'annulation du 018, pas d'interblocage), vérifie la marque, revérifie le rendez-vous, crée les liens, envoie, écrit le résultat dans la même transaction ;
3. une ligne restée marquée, non verrouillée et choisie depuis plus de 2 minutes (tâche arrêtée pendant un envoi) passe à `FAILED` / `OUTCOME_UNKNOWN` au passage suivant, **sans nouvel essai** (`failInterruptedRemindersForJob`).
Un message en échec passager n'est pas réessayé dans le même passage (il attend le suivant).

**Règles** (`packages/domain/src/reminders/reminder-dispatch.ts`, pures) :
- CA4 : revérification avant **chaque** tentative : rappel d'un rendez-vous annulé → `SKIPPED` ; message d'annulation envoyé même si le rendez-vous est annulé.
- CA6 : « une heure avant » et annulation → `SKIPPED` dès le début du rendez-vous ; rappel de la veille → `SKIPPED` dès l'heure du rappel « une heure avant » (H-1), pour ne pas envoyer deux rappels à la suite après un arrêt de la tâche (**ajout à confirmer par le PO**). Un message sauté ne compte pas de tentative.
- CA5 : succès → `SENT`, `sentAt`, `waMessageId`, modèle utilisé, `UsageEvent` `WA_UTILITY` (refId = id du `Reminder`). Limite atteinte ou panne annoncée par Meta (avec un code) → `PLANNED` (nouvel essai au passage suivant) tant qu'il reste une tentative et que `dueAt + 30 min` n'est pas passé, sinon `FAILED` ; sans WhatsApp ou refus → `FAILED` tout de suite ; **issue inconnue** (délai dépassé, réponse 200 illisible, connexion coupée après l'envoi de la demande, 5xx sans code) → `FAILED` / `OUTCOME_UNKNOWN`, jamais renvoyé. `errorCode` = `NOT_ON_WHATSAPP`, `RATE_LIMITED`, `REJECTED`, `UNAVAILABLE` ou `OUTCOME_UNKNOWN`.
- CA2 : `date` = jour au Maroc (`formatAgendaDay`, comme l'aperçu de P6 du 018), `time` = `time.oneZone` (`formatMessageTime`, `@rdv/i18n`), toujours `Africa/Casablanca` quel que soit le fuseau du client ; langue = `Reminder.locale` ; `pro_name` nettoyé (retours à la ligne, tabulations, espaces répétées → une espace, règle de Meta).
- CA3 : modèle par `selectReminderTemplate` (004) au moment de l'envoi ; `rappel_sur_place` et `rappel_visio` : `manage_token` (lien `MANAGE` créé à chaque rappel, dans le corps, avant-dernière ligne comme décidé au 021-e) ; `rappel_visio` : lien `JOIN_VIDEO` en bouton n° 2 ; annulation : ni lien ni bouton. Variables nommées `pro_name`, `date`, `time`, `manage_token`, sans nom du client.
- `VIDEO_VISIBLE` : paramètre `isVideoVisible` de `sendDueReminders`, **faux** dans le point d'entrée (la tâche ne lit pas encore la variable ; à brancher au 022-d / 022-z).

**Service WhatsApp** (021-a, petits ajouts) : `WhatsAppSendError.isOutcomeUnknown` (posé par le vrai client : délai dépassé, réponse illisible, coupure sauf connexion jamais ouverte `ENOTFOUND`/`ECONNREFUSED`/…, 5xx sans code de Meta) ; faux : `timeOutNextSend()` et `messageIdPrefix` (chaque passage est un nouveau processus qui recompterait `wamid.FAKE-1`, alors que `waMessageId` est unique en base : le point d'entrée pose un préfixe aléatoire).

**Textes** : clés `whatsapp.reminder.*`, `whatsapp.contactPro`, `whatsapp.button.*` (fr avec espaces insécables, ar), copiées de la section « Textes exacts » ; `buildReminderMessage` (texte lu par le client, sans les étoiles du gras du modèle) à côté de `buildCancelledByProMessage` ; les tests reconstruisent le texte à partir des variables envoyées au faux.

**Journal** (CA7) : identifiant du `Reminder`, modèle, numéro de tentative, type et code de l'erreur de Meta, totaux (« Rappels : 3 envoyé(s), 1 sauté(s), 0 à réessayer, 0 en échec. » ou « Rappels : aucun message dû. ») ; le faux écrit « [WhatsApp factice] modèle rappel_sur_place (fr) à +2126••••78 : wamid.FAKE-… ». Jamais un numéro complet, un nom ni un jeton (test).

### Fichiers modifiés
- Domaine : `packages/domain/src/reminders/reminder-dispatch.ts` (+ test), `packages/domain/src/index.ts`.
- Base : `packages/db/src/reminder-dispatch.ts` (+ `.int.test.ts`), `packages/db/src/index.ts`, `packages/db/src/index.test.ts` (4 exports `…ForJob`), `packages/db/src/access-links.ts` (`createAccessLinkForJob` accepte une transaction), `packages/db/prisma/schema.prisma` et migration `20261217090000_reminder_last_attempt` (`Reminder.lastAttemptAt`).
- Intégrations : `packages/integrations/src/whatsapp/whatsapp-client.ts`, `cloud-api-whatsapp-client.ts` (+ test), `fake-whatsapp-client.ts` (+ test).
- Textes : `packages/i18n/src/messages/{fr,ar}/whatsapp.json`, `packages/i18n/src/whatsapp-messages.ts` (+ test), `packages/i18n/src/index.ts`.
- Tâche : `apps/jobs/src/send-due-reminders.ts` (+ `.int.test.ts`), `apps/jobs/src/scheduled-pass.ts` (+ test), `apps/jobs/src/daily-purge.ts` (+ test), `apps/jobs/src/index.ts`, `apps/jobs/package.json` (scripts `job:scheduled`, `job:reminders`), `apps/jobs/vitest.config.ts` (nouveau).
- Déploiement : `render.yaml` (bloc en commentaire), `docs/deploiement.md`.

### Comment tester
- `pnpm --filter @rdv/jobs test` : envoi complet sur une base jetable avec le faux et une horloge simulée (veille, une heure avant, aucun message dû, client à Paris, arabe, nom très long, visio visible ou cachée, rendez-vous commencé, tâche arrêtée longtemps, échec puis annulation, annulation par le pro, échec puis réussite, trois échecs, plus de 30 minutes, sans WhatsApp, délai dépassé, passage interrompu, deux passages simultanés, 500 messages, journal, passage de 03:00) ; passage planifié (purge à 03:00 et 03:55, pas à 02:55 ni 04:00 ; échecs isolés).
- `pnpm --filter @rdv/db test reminder-dispatch` : `FOR UPDATE SKIP LOCKED` (ligne verrouillée sautée sans attendre ; dix choix simultanés sur cinq messages), marque, double envoi du même message, envoi interrompu ou juste commencé. Contre-épreuve : sans `SKIP LOCKED`, deux tests échouent.
- À la main : `docker compose up -d db`, `pnpm db:migrate`, puis `pnpm --filter @rdv/jobs job:scheduled` (lit `.env.local`, `WHATSAPP_MODE` absent = faux).
- `pnpm check` : **vert** le 17/12/2026 (1 446 tests : racine 71, i18n 133, domain 465, integrations 125, db 208, web 412, jobs 32 ; format, lint, types, build).
- Bout en bout liés (décision 43) : rien de neuf à l'écran ; seule la fonction du texte de l'aperçu de P6 (018) a été retouchée, donc `rendez-vous-pro` rejoué sur Chromium : téléphone et ordinateur 24 réussis, 4 sautés ; interrupteur des messages allumé (`-views-off`, aperçu du message d'annulation) 6 réussis. Ports **3131/3132** au lieu de 3121 : le port 3122 du second serveur était déjà pris par un autre agent. Suite complète laissée à la CI.
- Fichier de jobs rejoué plusieurs fois : vert (500 messages en 7 s environ). Une exécution a échoué pendant une panne de la redirection de port de Docker Desktop (la base répondait dans le conteneur, pas depuis le poste, pendant une vingtaine de minutes, deux fois) : rejouée verte ensuite ; Docker n'a pas été redémarré (outil partagé).

### Conditions de vérification
- Hors ligne / Meta injoignable : panne annoncée → nouvel essai ; plus de 30 minutes → `FAILED` ; délai dépassé ou coupure en cours de route → `FAILED` / `OUTCOME_UNKNOWN`, jamais renvoyé ; connexion jamais ouverte → issue connue (tests du vrai client avec une fausse fonction `fetch`). Testé.
- États vide et erreur : « Rappels : aucun message dû. » ; chaque erreur de Meta (faux) ; base coupée pendant un envoi (transaction annulée, marque levée ou passée en échec au passage suivant). Testé.
- Valeurs extrêmes : 500 messages au même passage ; nom en arabe ; nom très long avec retours à la ligne. Testé.
- Français et arabe : variables et texte reconstruit dans les deux langues. Testé. Arabe non relu par un locuteur natif.
- Thème, police agrandie, petit écran, usage réel : sans objet (rien de visible).

### Non vérifié
- **En recette** (CA8, dernière partie) : la tâche planifiée n'existe pas encore (offre gratuite) ; à vérifier après le ticket « Passer la recette en payant » (journal de la tâche : lignes « [WhatsApp factice] … »).
- Lanceur réel essayé le 17/12/2026 sur une **base jetable** migrée (pas sur la base locale partagée, non migrée par ce ticket) : `node scripts/run-job.mjs scheduled` → « [WhatsApp factice] modèle rappel_sur_place (fr) à +2126••••78 : wamid.FAKE-<préfixe>-1 », « Rappels : 1 envoyé(s)… », code 0 ; second passage → « Rappels : aucun message dû. » ; base sans tables → « Échec de l'envoi des rappels : PrismaClientKnownRequestError (P2028). », code 1. Base supprimée ensuite.
- Aucun envoi réel à Meta (021-z). Pas d'essai sur appareil : sans objet.

### Points d'attention pour la revue
- **Migration** ajoutée (`lastAttemptAt`, colonne facultative) : sans elle, un passage lancé à la main pouvait classer « interrompu » un envoi que l'autre passage venait de choisir (vu par le test de double exécution : un message passé en échec sans être envoyé, jamais deux fois).
- **Rappel de la veille sauté à partir de H-1** (CA6, lecture du développeur) : à confirmer par le PO.
- **Fenêtre des 30 minutes** comptée depuis `dueAt` : si la tâche a été arrêtée plus de 30 minutes, un premier échec passager est définitif (`FAILED`).
- Panne réseau avant toute connexion (adresse introuvable, refus) : issue connue, nouvel essai ; toute autre coupure : issue inconnue, `FAILED` sans nouvel essai (choix prudent, le professionnel voit l'échec au 021-f).
- Une transaction reste ouverte pendant l'appel à Meta (10 s au plus, transaction arrêtée à 60 s) ; une annulation du même rendez-vous attend ce temps-là.
- `VIDEO_VISIBLE` pas lu par la tâche (faux) : à brancher avec la visio (022-d / 022-z).
- `.env.example` non touché (consigne) : `WHATSAPP_MODE` y manque toujours (signalé au 021-a).
- Au 021-z : les messages `PLANNED` dus au moment de passer en `real` partiront au premier passage (décision de l'architecte).

## Revue + QA (17/12/2026)

**Verdict : vert.** Aucun bloquant : un message ne peut pas partir deux fois (choix `SKIP LOCKED`, marque enregistrée avant l'envoi, issue inconnue → `FAILED` sans nouvel essai), la purge ne gêne jamais l'envoi, les journaux ne contiennent ni numéro ni jeton. Deux tests ajoutés par la QA ; quelques remarques mineures pour la suite.

### Suite complète
- `pnpm check` : **vert** (format, lint, types, build ; 1 448 tests : racine 71, i18n 133, domain 465, integrations 125, db 209, web 412, jobs 33 ; 0 échec).
- Bout en bout liés (décision 43) : `rendez-vous-pro` (aperçu du message d'annulation sur P6, seule partie visible touchée) sur Chromium téléphone et ordinateur, interrupteur des messages éteint et allumé, `E2E_PORT=3141` : 34 réussis, 4 sautés. Suite complète laissée à la CI.
- Le port 5433 de Docker Desktop a coupé deux fois pendant la passe (« Connection terminated unexpectedly », base saine dans le conteneur) : tests rejoués après son retour, verts. Aucun conteneur ni démon arrêté.

### Critères d'acceptation
- CA1 : ✅ point d'entrée unique `scheduled` (`scheduled-pass.ts`), envoi d'abord, purge de 03:00 à 03:59 GMT (tests à 03:00, 03:55, pas à 02:55, 04:00, 12:00) ; `render.yaml` : bloc `rendo-recette-jobs` entièrement en commentaire, `*/5 * * * *`, aucun secret (clés de Meta en `sync: false`). `SKIP LOCKED` : tests « ligne verrouillée sautée sans attendre », « dix choix simultanés sur cinq messages », « deux passages en même temps ».
- CA2 : ✅ date au Maroc (`formatAgendaDay`) et `time.oneZone`, client à Paris → heure du Maroc, arabe (date, heure, nom), langue = `Reminder.locale` ; nom nettoyé (retours à la ligne, tabulations). Texte reconstruit à partir des variables envoyées au faux et comparé aux clés ; insécables U+00A0 vérifiées dans `fr/whatsapp.json`.
- CA3 : ✅ `rappel_sur_place` par défaut (visio cachée) ; `rappel_visio` avec `JOIN_VIDEO` en bouton n° 2 quand la visio est visible ; `MANAGE` créé à chaque rappel, avant-dernière ligne ; annulation sans lien ni bouton.
- CA4 : ✅ revérification sous verrou avant chaque tentative ; test « rappel en échec puis rendez-vous annulé : jamais envoyé au nouvel essai ».
- CA5 : ✅ `SENT`, `sentAt`, `waMessageId`, modèle, `UsageEvent` `WA_UTILITY` (refId = id du message) ; échec puis réussite, trois échecs, plus de 30 minutes, sans WhatsApp, délai dépassé.
- CA6 : ✅ « une heure avant » et annulation sautés dès le début du rendez-vous ; veille sautée dès H-1 (lecture du développeur, **à confirmer par le PO**).
- CA7 : ✅ test sur tout le journal (numéro complet, fin du numéro, jeton, nom du client absents) ; `describeError` ne recopie jamais le texte d'une erreur de base.
- CA8 : ✅ en local (faux, horloge simulée) ; ⚠️ partie « en recette » non vérifiable (tâche planifiée absente de l'offre gratuite).

### Conditions de vérification
- Meta injoignable : ✅ (panne annoncée → nouvel essai ; coupure en cours de route ou délai dépassé → issue inconnue ; connexion jamais ouverte → issue connue) ; aucun message dû : ✅ ; erreurs de Meta : ✅ ; 500 messages : ✅ ; nom en arabe : ✅ ; fr et ar : ✅. Thème, police, petit écran : sans objet (rien de visible).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `packages/db/src/professional-scope.ts` (annulation du 018) et `client-appointment.ts` (021-d / 021-e) passent les rappels `PLANNED` à `SKIPPED` sans effacer `errorCode` : un rappel sauté peut garder `SENDING` (annulation juste entre le choix et l'envoi, fenêtre de quelques millisecondes) ou `UNAVAILABLE` (en attente d'un nouvel essai). Sans effet sur l'envoi ; à savoir au 021-f : afficher d'après le statut seul, ou effacer `errorCode` dans ces deux écritures.
- Liens personnels : une tentative en échec passager valide sa transaction et garde un lien `MANAGE` jamais envoyé (hash seul, purgé à l'expiration, sans risque). À l'inverse, si l'écriture du résultat échoue après l'acceptation de Meta, la transaction est annulée avec le lien : le client a peut-être reçu un lien qui ne marche pas (cas rare, déjà marqué `OUTCOME_UNKNOWN`, visible au 021-f).
- Le verrou `FOR SHARE` du rendez-vous n'est tenu par aucun test : en le retirant, la justesse reste assurée par le verrou du message et la condition `status = PLANNED` des écritures d'annulation ; il ne sert qu'à ordonner. Acceptable.
- Heures de la marque (`lastAttemptAt`) prises sur l'horloge du passage, pas sur celle de la base : sans effet tant que les passages tournent sur la même machine (Render).

Points demandés :
- **Migration `lastAttemptAt`** : justifiée (sans elle, un passage lancé à la main pouvait classer « interrompu » un envoi que l'autre passage venait de choisir ; contre-épreuve ci-dessous). Sans risque : colonne facultative, sans valeur par défaut, aucune réécriture de la table ni des lignes existantes ; l'ancien code l'ignore.
- **Service WhatsApp du 021-a** : `isOutcomeUnknown` vaut par défaut `isTimeout`, donc rien ne change pour les appelants existants ; `timeOutNextSend()` et `messageIdPrefix` ne changent pas le comportement par défaut du faux (`wamid.FAKE-1`, test existant vert). 125 tests de `integrations` verts.
- **Avis technique sur les deux questions du PO** : (a) sauter la veille à partir de H-1 est cohérent et simple ; la seule autre règle défendable serait « sauter la veille si le rappel H-1 part dans moins de N minutes », plus compliquée sans gain clair. (b) La fenêtre de 30 minutes depuis `dueAt` suit l'architecture (8.1) ; si le PO préfère la compter depuis la première tentative, `lastAttemptAt` le permet maintenant (petit changement), mais il faudrait alors garder la première heure de tentative, pas la dernière.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA (commit séparé)
- `apps/jobs/src/send-due-reminders.int.test.ts`, « Meta accepte, puis l'écriture du résultat échoue : FAILED OUTCOME_UNKNOWN, jamais renvoyé » : le chemin « envoi commencé puis transaction annulée » (`hasSendStarted`) n'avait aucun test ; reproduit par un `waMessageId` déjà pris en base.
- `packages/db/src/reminder-dispatch.int.test.ts`, « marque levée pour un nouvel essai : l'ancien choix n'envoie plus rien » : seule la vérification de la marque distingue ce cas (statut et tentatives inchangés).

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- `SKIP LOCKED` retiré du choix → « ligne verrouillée sautée, sans attendre » rouge (attente de 5 s).
- Condition `lastAttemptAt` retirée de `failInterruptedRemindersForJob` → « un envoi choisi à l'instant par un autre passage… n'est pas touché » rouge.
- Vérification de la marque retirée de `sendClaimedReminderForJob` → les 16 tests d'origine **restent verts** ; le test ajouté devient rouge.
- `hasSendStarted` ignoré dans `sendOne` → le test ajouté rouge (le message aurait été réessayé).
- Issue inconnue ignorée dans `decideAfterFailedAttempt` → 1 rouge ; coupure en cours de route classée « connexion jamais ouverte » dans le vrai client → 1 rouge ; purge à `>= 3 h` au lieu de `=== 3` → 2 rouges (04:00, 12:00).

### Non vérifié
- En recette (CA8) : après le ticket « Passer la recette en payant ».
- Lanceur réel `node scripts/run-job.mjs scheduled` : pas rejoué par la QA (essayé par le développeur sur une base jetable).
- Aucun envoi réel à Meta (021-z) ; arabe non relu par un locuteur natif ; WebKit non rejoué pour les bout en bout (CI).

## Recette PO (17/12/2026)

**Verdict : accepté (vert).** Recette **sur dossier** : lecture de la fiche (réalisation, revue + QA), de `docs/design/maquettes/messages-whatsapp.md`, des clés `packages/i18n/src/messages/{fr,ar}/whatsapp.json` et `time.json`, de `packages/i18n/src/whatsapp-messages.ts`, `packages/domain/src/reminders/reminder-dispatch.ts`, `apps/jobs/src/send-due-reminders.ts` et des fonctions de date et d'heure (`formatAgendaDay`, `formatTimeOfDay`). Pas d'essai sur appareil (rien de visible à l'écran ; aucun envoi réel avant le 021-z).

**1. Messages reconstruits avec les variables envoyées** (rendez-vous du mercredi 16 décembre à 16 h, professionnelle « Nadia Tazi ») :
- Rappel, français : « Bonjour, / Rappel de votre rendez-vous avec Nadia Tazi le *mercredi 16 décembre à 16 h 00 (heure du Maroc, GMT)*. / Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous. / Voir votre rendez-vous : / https://rendo.ma/rdv/… / Pour toute question, contactez directement votre professionnel. » ✅ identique au texte fixé et au rendu de la maquette.
- Rappel, arabe : « مرحبًا، / تذكير بموعدكم مع Nadia Tazi يوم *الأربعاء 16 دجنبر على الساعة 16:00 (بتوقيت المغرب، GMT)*. / … » ✅ (vouvoiement au pluriel de politesse : موعدكم، يمكنكم، تواصلوا ; chiffres occidentaux ; mois « دجنبر » de l'usage marocain).
- Annulation, français : « Bonjour, / Nadia Tazi a annulé votre rendez-vous du mercredi 16 décembre à 16 h 00 (heure du Maroc, GMT). / Pour un autre rendez-vous, contactez directement votre professionnel. » ✅ ; arabe : « تم إلغاء موعدكم المقرر يوم الأربعاء 16 دجنبر على الساعة 16:00 (بتوقيت المغرب، GMT) من طرف Nadia Tazi. » ✅
- Vérifié : la mention « heure du Maroc, GMT » vient de `time.oneZone`, une seule fois, et l'heure est toujours calculée en `Africa/Casablanca`, quel que soit le fuseau du client (décisions 25 et 26) ✅ ; la date est sans année, en minuscules, dans la langue du rendez-vous (`Reminder.locale`, S-025), comme le modèle Meta (`language: locale`) ✅ ; aucun « demain » ni « dans une heure » (S-018) ✅ ; aucun nom du client (S-041) ✅ ; « 16 h 00 » avec espaces insécables, et U+00A0 présentes dans « Voir votre rendez-vous : » et « « Rejoindre la visio » : » (S-038, S-043) ✅ ; nom du professionnel nettoyé des retours à la ligne (règle de Meta) ✅ ; corps qui ne commence ni ne finit par une variable (« Bonjour, » en tête, phrase fixe en fin ; R14) ✅ ; boutons et pied conformes ✅.
- Un rappel dont l'heure est déjà passée au moment de la réservation est créé `SKIPPED` (ticket 004) : cohérent avec S-005 et la réponse (a).

**2. Questions du développeur** : (a) et (b) acceptées, réponses datées dans « Décisions » ; registre : S-055 et S-056.

**Réserves** : aucune qui demande un changement de code. Rappels hors de ce ticket, déjà connus :
- arabe des trois modèles à faire relire par un locuteur natif **avant le dépôt chez Meta** (021-z) ;
- au 021-f, afficher l'état du message d'après son statut seul (remarque mineure de la QA : un rappel sauté peut garder un `errorCode`) ;
- au pilote, surveiller les échecs `RATE_LIMITED` / `UNAVAILABLE` après une reprise de la tâche (S-056) ;
- vérification « en recette » (CA8) après le passage de la recette en payant.

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
