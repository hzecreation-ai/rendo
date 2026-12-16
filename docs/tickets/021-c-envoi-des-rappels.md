# Ticket 021-c — Tâche planifiée : envoi des rappels dus et du message d'annulation

- **Statut** : à faire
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
- [ ] CA1 : script `apps/jobs` lancé toutes les 5 minutes (déjà prévu dans `render.yaml`) ; sélection `FOR UPDATE SKIP LOCKED` : deux exécutions simultanées n'envoient jamais deux fois le même message (test d'intégration).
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
- 2026-12-16, PO (réponses aux questions du designer, `docs/revues/2026-12-16-maquettes-etape-5-po.md`) : textes des trois modèles **fixés** (section « Textes exacts »). (1) Le lien de C4 est **avant-dernier**, sur sa ligne, suivi de « Pour toute question… » : Meta refuse un corps qui commence ou finit par une variable [F] (R14) ; cela précise la décision du 2026-12-14 (« en fin de message »), dont le fond (lien dans le texte, pas en bouton, S-007) est inchangé. (2) **Un seul modèle pour les deux rappels** [P] (S-040). (3) **Pas de nom du client** dans les messages [P] (S-041). (5) Langue du message = **langue du rendez-vous**, pour les rappels comme pour l'annulation [P] (S-025). (6) Bouton arabe « J'annule » = « أُلغي الموعد », avec la voyelle sur la première lettre (sans elle, il se lit aussi comme un ordre adressé à une femme) [P] (S-042) ; repli si la relecture native le juge peu naturel : « تأكيد الموعد » / « إلغاء الموعد » pour les deux boutons. (9) Modèles français déposés **avec les espaces insécables**, identiques aux clés `whatsapp.*` ; vérification au 021-z (S-043). (4) Le domaine `rendo.ma` doit être acheté par le porteur avant le dépôt chez Meta : question posée au porteur par le chef de projet.
- 2026-12-16, designer : textes proposés des trois modèles (fr, ar), variables, clés de traduction et règles de Meta dans `docs/design/maquettes/messages-whatsapp.md`, **à fixer par le PO** (six questions, partie 6). Écart signalé avec la décision du PO du 2026-12-14 : Meta refuse un corps de message qui finit par une variable ; le lien de C4 est donc **avant-dernier** (dernière ligne : « Pour toute question, contactez directement votre professionnel. »), et « Ce numéro ne lit pas les messages. » va dans le pied du modèle. Le texte du modèle d'annulation est aussi montré au professionnel avant qu'il annule (P6, ticket 018).
- 2026-12-15, chef de projet (revue + QA du ticket 008) : brancher dans la tâche planifiée la purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`, `packages/db`), écrite au ticket 008 et appelée par rien pour l’instant.
- 2026-12-14, PO : le lien personnel `MANAGE` (écran C4) est placé **dans le texte** des deux modèles de rappel, en fin de message, sur une ligne à part ; **pas de bouton lien de plus**. Raison [F] : au-delà de trois boutons, WhatsApp n'en montre que deux et cache les autres derrière « Voir toutes les options » ; le bouton « Rejoindre la visio » ne serait plus à un geste (S-007). Pas de lien dans `annulation_par_le_professionnel`.
- 2026-12-14, PO : les deux modèles de rappel disent que ce numéro n'envoie que des rappels et ne lit pas les messages, et invitent à contacter directement le professionnel (S-008). Texte exact fixé juste avant le développement.
- 2026-12-14, PO : le texte de `rappel_sur_place` ne mentionne jamais le lieu (« sur place ») : il sert aussi aux rendez-vous en visio tant que la visio est cachée (ticket 004, CA6).
- 2026-12-14, PO (recette des tickets 003 et 004) : les modèles de rappel donnent **la date et l'heure** du rendez-vous, jamais « demain », « ce soir » ni « dans une heure » [P] (S-018). Raisons : le rappel de la veille part 24 h avant l'instant (ADR 006) et peut tomber le même jour à la montre d'un client dont le pays change d'heure ; la tâche passe toutes les 5 minutes et un nouvel essai peut partir jusqu'à 30 minutes plus tard. Heure écrite avec les textes `time.*` du ticket 003 (le Maroc toujours en clair) ; aucun nom de fuseau d'`Intl`.
- 2026-12-14, PO : décision 25 du porteur appliquée. Les rappels et le message d'annulation donnent la date et l'heure **du Maroc**, avec `time.oneZone` (« 17 h 00 (heure du Maroc, GMT) ») ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » ni de date dans le calendrier du client (CA2 et « Textes exacts » réécrits) [P] (S-026). La règle « date et heure, jamais demain ni dans une heure » reste (S-018) : la tâche peut envoyer jusqu'à 30 minutes en retard, et un client hors du Maroc lit le message à une autre heure que la sienne.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
