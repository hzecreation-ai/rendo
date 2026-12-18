# Ticket 021-f — Réponse du client et état des rappels visibles dans l'agenda

- **Statut** : en revue
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 016-c (les trois affichages de l'agenda : la réponse du client se voit sur la ligne, sur le bloc de la semaine et dans le nombre du mois ; découpage du 016 le 2026-12-15), 018, 021-d ; identité visuelle validée ; maquettes des écrans P5 et P6 (états des rappels) validées
- **Besoins** : périmètre point 4 ; architecture parties 7.2 (P5, P6), 8.1 (échec visible du professionnel), 10
- **Recette PO** : requise (libellés des états)
- **Branche** : `feature/021-f-etat-des-rappels`

## Besoin (porteur)
« Le client répond directement au rappel, et le professionnel voit la réponse » (`docs/besoins.md`, partie 8, point 9).

## Objectif
Dans l'agenda et sur la fiche d'un rendez-vous, le professionnel voit si le client a confirmé ou annulé depuis le rappel, et si un message n'a pas pu partir (pour prévenir lui-même son client).

## Critères d'acceptation
- [ ] CA1 : P5 : la confirmation ou l'annulation par le client se voit sur la ligne du rendez-vous (déjà prévue par les statuts du ticket 016) et un message en échec est signalé.
- [ ] CA2 : P6 : état de chaque message (rappel de la veille, rappel d'une heure avant, message d'annulation) : prévu, envoyé, remis, lu, échec, sans objet ; en cas d'échec, une phrase simple (par ex. numéro sans WhatsApp).
- [ ] CA3 : états lisibles sans dépendre de la couleur seule ; annoncés au lecteur d'écran.
- [ ] CA4 : affichage derrière l'interrupteur `REMINDERS_VISIBLE` (fiche parent 021) ; test des deux positions.
- [ ] CA5 : tests (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite des états sur P5 et P6, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-16 (`docs/revues/2026-12-16-maquettes-etape-5-po.md`), d'après la partie 9 de `docs/design/maquettes/p6-rendez-vous.md`. **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proAppointment.messages.title` | Messages WhatsApp | رسائل واتساب | ☑ 2026-12-16 |
| `proAppointment.messages.reply.label` | Réponse du client : | ردّ الزبون: | ☑ 2026-12-16 |
| `proAppointment.messages.reply.none` | Pas encore de réponse | لا ردّ بعد | ☑ 2026-12-16 |
| `proAppointment.messages.reply.confirmed` | A confirmé le {jour} à {heure} | تم التأكيد يوم {jour} على الساعة {heure} | ☑ 2026-12-16 |
| `proAppointment.messages.reply.cancelled` | A annulé le {jour} à {heure} | تم الإلغاء يوم {jour} على الساعة {heure} | ☑ 2026-12-16 |
| `proAppointment.messages.kind.dayBefore` | Rappel de la veille | تذكير اليوم السابق | ☑ 2026-12-16 |
| `proAppointment.messages.kind.hourBefore` | Rappel une heure avant | تذكير قبل ساعة | ☑ 2026-12-16 |
| `proAppointment.messages.kind.cancellation` | Message d'annulation | رسالة الإلغاء | ☑ 2026-12-16 |
| `proAppointment.messages.status.planned` | Prévu | مبرمج | ☑ 2026-12-16 |
| `proAppointment.messages.status.sent` | Envoyé | أُرسل | ☑ 2026-12-16 |
| `proAppointment.messages.status.delivered` | Reçu | وصل | ☑ 2026-12-16 |
| `proAppointment.messages.status.read` | Lu | قُرئ | ☑ 2026-12-16 |
| `proAppointment.messages.status.failed` | Échec | فشل الإرسال | ☑ 2026-12-16 |
| `proAppointment.messages.status.skipped` | Pas envoyé | لم يُرسل | ☑ 2026-12-16 |
| `proAppointment.messages.plannedAt` | {jour} à {heure} | {jour} على الساعة {heure} | ☑ 2026-12-16 |
| `proAppointment.messages.plannedSoon` | Part dans quelques minutes | ستُرسل خلال دقائق | ☑ 2026-12-16 |
| `proAppointment.messages.sentAt` | Envoyé le {jour} à {heure} | أُرسل يوم {jour} على الساعة {heure} | ☑ 2026-12-16 |
| `proAppointment.messages.error.noWhatsApp` | Ce numéro n'a pas WhatsApp. Prévenez votre client vous-même. | هذا الرقم لا يستعمل واتساب. أخبروا زبونكم بأنفسكم. | ☑ 2026-12-16 |
| `proAppointment.messages.error.other` | Le message n'a pas pu partir. Prévenez votre client vous-même. | تعذّر إرسال الرسالة. أخبروا زبونكم بأنفسكم. | ☑ 2026-12-16 |
| `proAppointment.messages.skipped.cancelled` | Le rendez-vous a été annulé avant. | أُلغي الموعد قبل وقت الإرسال. | ☑ 2026-12-16 |
| `proAppointment.messages.skipped.bookedLate` | Le rendez-vous a été réservé moins de 24 heures avant. | تم حجز الموعد قبل أقل من 24 ساعة. | ☑ 2026-12-16 |
| `proAppointment.messages.skipped.late` | Il n'a pas pu partir à temps. | تعذّر إرساله في الوقت المناسب. | ☑ 2026-12-16 |
| `proAgenda.messageFailed` | Message en échec | فشل إرسال رسالة | ☑ 2026-12-16 (changé par le PO) |

## Hors périmètre
- Renvoyer un rappel à la main, SMS de secours (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, PO (`docs/revues/2026-12-16-maquettes-etape-5-po.md`) : textes **fixés** (section « Textes exacts »). Mots des états **« Prévu, Envoyé, Reçu, Lu, Échec, Pas envoyé »** retenus ; ils remplacent « remis » et « sans objet » du CA2 [P] (S-045). Étiquette de l'agenda : **« Message en échec »** (et non « Message non envoyé », trop proche de « Pas envoyé », qui désigne un rappel sauté normalement), seulement pour un rendez-vous **à venir et non annulé** [P] (S-045). À savoir : un client qui a coupé les confirmations de lecture ne passe jamais à « Lu » ; aucune conclusion à en tirer à l'écran. « Lu » et « Reçu » visibles du professionnel : à dire dans la page « confidentialité » (ticket 037). La carte « Messages WhatsApp » reste dans le périmètre (pas de « renvoyer », pas de SMS) : choix 4 du porteur, recommandé.
- 2026-12-16, designer (maquette `docs/design/maquettes/p6-rendez-vous.md`, parties 2.4 à 2.6, **à valider par le porteur**, ne change pas les CA tant qu'elle ne l'est pas) : précisions proposées : **CA1** : sur P5, seul l'échec s'ajoute à la ligne (étiquette framboise « Message non envoyé » avec « ! », clé `proAgenda.messageFailed` ; dans la grille, icône en tête du bloc et nom lu complété), seulement pour un rendez-vous à venir et non annulé ; la réponse du client reste portée par le statut. **CA2** : carte « Messages WhatsApp » de P6 avec, en tête, « Réponse du client » (aucune, confirmé le…, annulé le…) ; mots des états « Prévu, Envoyé, Reçu, Lu, Échec, Pas envoyé », chacun avec son icône et une date ; raison d'un `SKIPPED` déduite à l'affichage (annulé avant, réservé moins de 24 h avant, parti trop tard) : à confirmer par l'architecte. Clés : partie 9 de la fiche (ajouts `.reply.*`, `.plannedAt`, `.plannedSoon`, `.sentAt`, `.skipped.*`).

## Réalisation (développeur, 18/12/2026)

Tout reste derrière `REMINDERS_VISIBLE` (défaut éteint) : éteint, P5 et P6 sont exactement ceux du 018 et du 016 (ni carte, ni étiquette). Aucune dépendance, aucune migration.

- **CA1** : `AgendaAppointment.hasFailedMessage` (un `Reminder` `FAILED`, lu avec l'agenda) ; `loadAgenda` calcule `isMessageFailed` = interrupteur allumé **et** `isMessageFailureShown` (domaine : échec, non annulé, début pas encore atteint). Ligne (Jour, Semaine en liste) : étiquette framboise « ! » + `proAgenda.messageFailed`, ajoutée aussi au nom lu. Grille de la semaine : icône « ! » en tête du bloc et « message en échec » dans le nom lu. Mois : rien de plus (la réponse du client se voit déjà dans le nombre, qui ne compte pas les annulés). P6 : même étiquette sous le nom.
- **CA2** : carte « Messages WhatsApp » (`apps/web/src/pro-appointment/messages-card.tsx`) : « Réponse du client » (`getClientReply` : annulation du client > confirmation > aucune), puis une ligne par message enregistré, dans l'ordre annulation, veille, une heure avant (`sortProMessages`), mot + icône + date (`getMessageDetail`). Échec : `error.noWhatsApp` si `errorCode = NOT_ON_WHATSAPP`, sinon `error.other`. `SKIPPED` : raison déduite (`getMessageSkipReason`, voir points d'attention). Ordinateur : « Rendez-vous » et « Client » empilées à gauche, messages à droite (réserve du PO au 018). Téléphone : carte commune, messages, puis « Réservé le… ».
- **CA3** : chaque état a mot et icône (horloge, coche, double coche, œil, « ! », tiret) ; chaque ligne est lue d'un seul tenant (« Rappel de la veille, lu, envoyé le… »), icônes décoratives.
- **CA4** : testé dans les deux positions (unitaire `loadAgenda`, e2e premier serveur éteint, deuxième allumé).
- **Mise à jour au retour sur l'onglet** (laissée par le 018) : `refresh-on-return.tsx`, `router.refresh` au retour au premier plan ou du réseau, seulement interrupteur allumé ; rien hors ligne.

### Fichiers modifiés
- Domaine : `packages/domain/src/reminders/reminder-display.ts` (+ `.test.ts`), `packages/domain/src/index.ts`.
- Base : `packages/db/src/professional-scope.ts` (`hasFailedMessage` sur `AgendaAppointment` ; `ProAppointmentDetail` + `confirmedAt` et `messages`), `packages/db/src/index.ts` (type `ProAppointmentMessage`), `agenda-scope.int.test.ts`, `pro-appointment.int.test.ts`.
- Textes : `packages/i18n/src/messages/{fr,ar}/proAppointment.json` (`messages.*`), `{fr,ar}/proAgenda.json` (`messageFailed`). Variables nommées `{day}` / `{time}` comme les clés existantes (`{jour}` / `{heure}` dans la fiche).
- Web : `apps/web/src/agenda/agenda-payload.ts`, `server/agenda/load-agenda.ts` (+ test), `app/(app)/pro/(espace)/(menu)/page.tsx`, `app/api/pro/agenda/route.ts`, `agenda-day-list.tsx`, `agenda-week.tsx`, `agenda-message-failed.test.tsx` (nouveau, rendu serveur de la ligne et du bloc), `rendez-vous/[id]/page.tsx`, `pro-appointment/messages-card.tsx` et `refresh-on-return.tsx` (nouveaux), `components/ui/icons.tsx` (`DoubleCheckIcon`, `EyeIcon`, `DashIcon`).
- E2e : `e2e/tests/etat-des-rappels.spec.ts` (nouveau), `e2e/tests/captures-021f.spec.ts` (nouveau, sur demande), `e2e/tests/helpers/database.ts` (champs facultatifs `confirmedAt`, `sentAt`, `errorCode`, statuts `DELIVERED`/`READ`, message `CANCELLED_BY_PROFESSIONAL` ; usages existants inchangés).

### Comment tester
- `pnpm check` : **vert** le 18/12/2026 (racine 71, i18n 145, domain 504, integrations 130, db 242, web 599 + 1 sauté, jobs 40). Un premier passage avait 5 fichiers d'intégration web en délai dépassé sur la base partagée ; rejoué, vert.
- E2e (`E2E_PORT=3351`) : `etat-des-rappels`, `rendez-vous-pro`, `agenda-jour`, `agenda-semaine` sur les 8 projets : 267 réussis, 53 sautés ; 4 échecs d'un de mes tests (expression régulière et espace insécable), corrigé puis `etat-des-rappels` rejoué seul : 32 réussis, 4 sautés (320 px sur ordinateur).
- Captures : `docs/captures/021-f/` (29 images, ignorées par Git) : Argile fr et ar, téléphone et ordinateur : P5 ligne en échec, P6 confirmé/lu, en échec, annulé par le client, annulé par vous ; Nuit et safran (ar) et Encre (fr) : P5 et P6 en échec ; 320 px à 200 % en arabe. Commande en tête de `captures-021f.spec.ts`.
- À la main : `REMINDERS_VISIBLE=true pnpm dev`, puis `pnpm db:seed` et passer un `Reminder` à `FAILED`.

### Conditions de vérification
- Trois thèmes : axe P6 en échec et ligne de l'agenda, fr et ar (e2e) ; captures en matrice réduite.
- Police à 200 % et 320 px, fr et ar : aucun débordement (e2e `layoutProblems`), icônes masquées sous 20 em, état sous le nom.
- Hors ligne : la mise à jour au retour attend le réseau. Vide : aucun message en base → seule « Réponse du client ». Chargement/erreur : ceux du 018 (inchangés).
- Clavier, lecteur d'écran : ligne lue d'un seul tenant, carte titrée `h2`, pas de nouvel élément focalisable.
- Thème sombre : sans objet (pas de mode sombre en V1).

### Points d'attention pour la revue
- **Raison d'un « Pas envoyé »** (partie 2.5, « à confirmer par l'architecte ») : réservé tard si `dueAt < createdAt` ; « annulé avant » si le rendez-vous est annulé **avant la limite d'envoi** du message (`getReminderDeadline`), pas seulement avant `dueAt` : la tâche ne saute pour retard qu'à partir de cette limite, donc une annulation après `dueAt` mais avant la limite (tâche en retard) reste « annulé avant ». Sinon « parti trop tard ».
- **Codes de Meta** (`131026`…) écrits par le webhook du 021-d : phrase `error.other`, jamais `noWhatsApp` (on ne l'affirme que sur `NOT_ON_WHATSAPP` du 021-c). À revoir au 021-z si le PO veut traiter 131026 comme « sans WhatsApp ».
- **« À venir »** pour l'étiquette = début pas encore atteint (un rendez-vous commencé ne la porte plus).
- **Annulé par le professionnel** : « Réponse du client » garde une confirmation antérieure, sinon « Pas encore de réponse ».
- **Grille de la semaine** : non vérifiable en e2e avec l'interrupteur allumé (le deuxième serveur a les affichages éteints) : couverte par `agenda-message-failed.test.tsx` (rendu serveur), pas de capture.
- **P6 et le 019** : je n'ai pas touché au lien de retour ni à « Voir la fiche du client ». Le bloc des cartes est enveloppé dans un nouveau `div` (réindenté) : conflit possible avec le 019 s'il touche ces lignes. `hasFailedMessage` est passé de `ProAppointmentDetail` à `AgendaAppointment` (même nom, même sens).
- Arabe : textes de la fiche, pas encore relus par un locuteur natif (comme indiqué dans la fiche).
- **Non vérifié sur appareil** (téléphone Android du porteur).

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR

- 2026-12-17, PO (recette du 018) : ce ticket reprend sur ordinateur la disposition de la maquette P6 (cartes « Rendez-vous » et « Client » à gauche, carte « Messages WhatsApp » à droite) et la mise à jour de P6 au retour sur l'onglet, laissées par le 018.
