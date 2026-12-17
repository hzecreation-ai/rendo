# Ticket 018 — Ouvrir un rendez-vous et l'annuler (écran P6)

- **Statut** : en cours
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : aucun
- **Dépendances** : 004, 016-a (lignes de l'affichage Jour ; les blocs de la semaine et les cases du mois du 016-b et du 016-c ouvrent le même écran) ; identité visuelle validée ; maquette de l'écran P6 validée
- **Besoins** : précision « quand le professionnel annule, le client reçoit automatiquement un message WhatsApp » ; règle de conception 3 ; architecture parties 5.2 (`Reminder` de type `CANCELLED_BY_PROFESSIONAL`), 6.1 (annulation par le professionnel), 7.2 (P6) ; ADR 004
- **Recette PO** : requise (confirmation d'annulation, textes)
- **Branche** : `feature/018-rendez-vous-et-annulation`

## Besoin (porteur)
« Quand le professionnel annule : le client reçoit automatiquement un message WhatsApp » (décision 17.12).

## Objectif
Depuis l'agenda, le professionnel ouvre un rendez-vous (client, numéro, jour, heure, mode, statut) et peut l'annuler après confirmation. L'annulation libère le créneau, arrête les rappels et **prépare** le message WhatsApp au client ; l'envoi lui-même est fait par la tâche planifiée (ticket 021-c).

## Critères d'acceptation
- [ ] CA1 : écran P6 conforme à la maquette ; action principale « Annuler » (le bouton « Rejoindre la visio » viendra au ticket 022-d) ; lien vers la fiche du client (écran provisoire si 019 n'est pas fusionné).
- [ ] CA2 : annulation après une confirmation explicite (pas d'annulation en un seul clic accidentel) ; rendez-vous **commencé** (heure de début atteinte), passé ou déjà annulé : pas de bouton « Annuler » ; le numéro du client reste visible pour le prévenir directement (recette PO du ticket 004, S-023). Test : bouton présent 1 minute avant le début, absent à l'heure de début.
- [ ] CA3 : effet de l'annulation dans une seule transaction : statut `CANCELLED`, `cancelledBy` = professionnel, `cancelledAt` ; rappels restants `SKIPPED` ; un `Reminder` `CANCELLED_BY_PROFESSIONAL` créé `PLANNED` si le rendez-vous n'a pas commencé (règle 5.2) ; créneau de nouveau libre sur C1.
- [ ] CA4 : seul le professionnel du rendez-vous peut l'ouvrir et l'annuler (test « A ne peut rien faire chez B »).
- [ ] CA5 : le numéro du client s'affiche en entier pour son professionnel, de gauche à droite aussi en arabe.
- [ ] CA6 : tests automatiques (transaction d'annulation, créneau libéré, message préparé, cloisonnement, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007) ; bouton « Annuler » bien distinct, en particulier dans le thème A
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : annulation envoyée deux fois → un seul effet
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : rendez-vous qui commence dans 1 minute
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel sur téléphone, hors du bureau
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-16 (`docs/revues/2026-12-16-maquettes-etape-5-po.md`), d'après la partie 9 de `docs/design/maquettes/p6-rendez-vous.md`. **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038. Texte de l'aperçu du message : clés `whatsapp.cancelledByPro.*` du ticket 021-c.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proAppointment.pageTitle` (onglet) | Rendez-vous · {client} | موعد · {client} | ☑ 2026-12-16 |
| `proAppointment.title` (barre du téléphone) | Rendez-vous | الموعد | ☑ 2026-12-16 |
| `proAppointment.back` | Votre agenda | جدول مواعيدكم | ☑ 2026-12-16 |
| `proAppointment.backLabel` (nom de la flèche) | Retour à l'agenda | العودة إلى جدول المواعيد | ☑ 2026-12-16 |
| `proAppointment.section.appointment` | Rendez-vous | الموعد | ☑ 2026-12-16 |
| `proAppointment.section.client` | Client | الزبون | ☑ 2026-12-16 |
| `proAppointment.bookedAt` | Réservé le {jour} à {heure} | تم الحجز يوم {jour} على الساعة {heure} | ☑ 2026-12-16 |
| `proAppointment.cancelledAt` | Annulé par vous le {jour} à {heure} | ألغيتموه يوم {jour} على الساعة {heure} | ☑ 2026-12-16 |
| `proAppointment.phoneLabel` (lu seulement) | Numéro WhatsApp : | رقم واتساب: | ☑ 2026-12-16 |
| `proAppointment.openClient` | Voir la fiche du client | عرض بطاقة الزبون | ☑ 2026-12-16 |
| `proAppointment.cancel` | Annuler le rendez-vous | إلغاء الموعد | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.question` | Annuler ce rendez-vous ? | إلغاء هذا الموعد؟ | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.text` (message envoyé) | {jour}, {début} – {fin}. Le créneau redeviendra libre pour vos clients. Ce message sera envoyé à {client} sur WhatsApp : | {jour}، {début} – {fin}. سيصبح هذا الوقت متاحًا من جديد لزبائنكم. وستُرسل هذه الرسالة إلى {client} على واتساب: | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.textNoMessage` (aucun envoi, voir Décisions) | {jour}, {début} – {fin}. Le créneau redeviendra libre pour vos clients. Pensez à prévenir {client} vous-même. | {jour}، {début} – {fin}. سيصبح هذا الوقت متاحًا من جديد لزبائنكم. لا تنسوا إخبار {client} بأنفسكم. | ☑ 2026-12-16 (ajout du PO) |
| `proAppointment.cancelConfirm.previewLabel` | Message WhatsApp, envoyé par Rendo | رسالة واتساب، يرسلها روندو | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.previewOtherLanguage` | Message WhatsApp, envoyé par Rendo (en {langue}, la langue du client) | رسالة واتساب، يرسلها روندو (بـ{langue}، لغة الزبون) | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.failedWarning` | Les rappels n'ont pas pu être envoyés à ce numéro. Ce message risque de ne pas arriver : prévenez aussi votre client vous-même. | تعذّر إرسال التذكيرات إلى هذا الرقم. قد لا تصل هذه الرسالة: أخبروا زبونكم بأنفسكم أيضًا. | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.yes` | Oui, annuler le rendez-vous | نعم، إلغاء الموعد | ☑ 2026-12-16 |
| `proAppointment.cancelConfirm.no` | Non, garder le rendez-vous | لا، الإبقاء على الموعد | ☑ 2026-12-16 |
| `proAppointment.cancelDone` (message envoyé) | Rendez-vous annulé. Le message WhatsApp sera envoyé à {client} dans quelques minutes. | تم إلغاء الموعد. ستُرسل رسالة واتساب إلى {client} خلال دقائق. | ☑ 2026-12-16 (changé par le PO) |
| `proAppointment.cancelDoneNoMessage` (aucun envoi) | Rendez-vous annulé. Pensez à prévenir {client} vous-même. | تم إلغاء الموعد. لا تنسوا إخبار {client} بأنفسكم. | ☑ 2026-12-16 (ajout du PO) |
| `proAppointment.started` | Ce rendez-vous a commencé : il ne peut plus être annulé ici. Pour prévenir votre client, utilisez son numéro. | بدأ هذا الموعد: لم يعد ممكنًا إلغاؤه هنا. لإخبار زبونكم، استعملوا رقمه. | ☑ 2026-12-16 |
| `proAppointment.error.cancelFailed` | Le rendez-vous n'a pas pu être annulé. Vérifiez votre connexion, puis réessayez. | تعذّر إلغاء الموعد. تحقّقوا من الاتصال ثم أعيدوا المحاولة. | ☑ 2026-12-16 |
| `proAppointment.error.alreadyCancelled` | Ce rendez-vous vient d'être annulé par le client. Aucun message ne lui sera envoyé. | ألغى الزبون هذا الموعد للتو. لن تُرسل إليه أي رسالة. | ☑ 2026-12-16 |
| `proAppointment.error.started` | Ce rendez-vous vient de commencer : il ne peut plus être annulé ici. | بدأ هذا الموعد للتو: لم يعد ممكنًا إلغاؤه هنا. | ☑ 2026-12-16 |
| `proAppointment.notFound.title` | Ce rendez-vous est introuvable | هذا الموعد غير موجود | ☑ 2026-12-16 |
| `proAppointment.notFound.text` | Il a peut-être été supprimé avec la fiche du client. | ربما حُذف مع بطاقة الزبون. | ☑ 2026-12-16 |
| `proAppointment.notFound.action` | Retour à l'agenda | العودة إلى جدول المواعيد | ☑ 2026-12-16 |
| `proAppointment.loadFailed` | Ce rendez-vous n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض هذا الموعد. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-16 |
| Existants repris | `proAgenda.status.*`, `proAgenda.past`, `proAgenda.timeRange`, `common.retry` | idem | — |

## Hors périmètre
- Déplacer un rendez-vous, marquer une absence (partie 13.4).
- Envoi du message WhatsApp (ticket 021-c) ; statut du message visible (ticket 021-f).
- Messagerie interne (écartée, partie 5.1).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, architecte (question du chef de projet sur S-046 : quel interrupteur, et que fait 018 avant 021-c) :
  - **Un seul interrupteur pour l'écran : `REMINDERS_VISIBLE`**, lu par le serveur à chaque requête dans `apps/web/src/server/feature-flags.ts` (même module et même lecture que `AGENDA_VIEWS_VISIBLE`, ADR 008 § 6 : `"true"` allumé, `"false"` éteint, absent ou autre → défaut du code), transmis aux composants par leurs propriétés. Allumé : aperçu du message, `cancelConfirm.text`, `cancelConfirm.failedWarning` (si un rappel est `FAILED`) et `cancelDone`. Éteint : `cancelConfirm.textNoMessage` et `cancelDoneNoMessage`, **aucun** aperçu ni avertissement d'échec. P6 ne lit **pas** `WHATSAPP_MODE` : ce réglage dit où partent les messages (tâche planifiée, plus tard les codes de connexion du 027), pas ce que dit l'écran ; le lier à l'écran forcerait le serveur des tests de bout en bout à passer en `real`.
  - **Défaut du code : faux, et il le reste** (contrairement au 016-c pour l'agenda). Le vrai se pose comme variable Render, **toujours en même temps que `WHATSAPP_MODE=real`** : recette au 021-z, production au 028. Règle de cohérence : `REMINDERS_VISIBLE=true` seulement là où `WHATSAPP_MODE=real`, sauf en local et dans le deuxième serveur Playwright (aucun vrai client). La proposition « allumé en recette pour essayer » avant le 021-z est donc **écartée** : en recette, rien ne part avant le 021-z ; l'état allumé se vérifie en local et par les tests.
  - **Avant le 021-c** : rien de spécial. Interrupteur éteint (défaut) → l'écran dit « Pensez à prévenir {client} vous-même. » ; le `Reminder` `CANCELLED_BY_PROFESSIONAL` est quand même créé `PLANNED` (CA3), dans la langue du rendez-vous (voir 021-e : `locale` recopiée du rappel `DAY_BEFORE`), et attend la tâche planifiée. Tests : les deux positions (unitaires avec le booléen en paramètre ; Playwright : éteint sur le serveur principal, allumé sur le deuxième serveur de l'ADR 008, à ajouter à sa liste de tests).
  - Lecture de la langue du rendez-vous pour l'aperçu : fonction de `packages/db` partagée avec 021-e (voir sa fiche), écrite par le premier des deux tickets fusionné.
- 2026-12-16, PO (`docs/revues/2026-12-16-maquettes-etape-5-po.md`) : textes **fixés** (section « Textes exacts »). **Pas de promesse d'envoi si le message ne part pas** [P] (S-046) : l'aperçu du message, `cancelConfirm.text` et `cancelDone` ne s'affichent que si le message d'annulation partira vraiment ; sinon `cancelConfirm.textNoMessage` et `cancelDoneNoMessage` (« Pensez à prévenir {client} vous-même. »). Raison : tant que `WHATSAPP_MODE` vaut `fake`, rien ne part ; un professionnel qui croirait son client prévenu ne le préviendrait pas. Proposition pour l'architecte : lier ce choix à `REMINDERS_VISIBLE` (allumé en recette pour essayer, en production seulement au 021-z avec `WHATSAPP_MODE=real`) ; cela remplace, dans la maquette P6 (partie 5), « aperçu du message d'annulation compris » quand l'interrupteur est éteint. Le `Reminder` d'annulation est créé dans tous les cas (CA3). `cancelDone` promet l'**envoi**, pas la réception (« Le message WhatsApp sera envoyé à {client}… »). Montrer le message exact avant d'annuler reste dans le périmètre (décision 17.12) : choix 3 du porteur, recommandé avec cette règle.
- 2026-12-14, PO : ticket placé à l'étape 5, avec les rappels : son effet principal (le message WhatsApp au client quand le professionnel annule) n'existe qu'avec eux, et 021-c en dépend.
- 2026-12-14, PO (recette du ticket 004) : plus de bouton « Annuler » dès l'heure de début (CA2) [P] (S-023). Raisons : le message d'annulation n'est plus envoyé après le début (règle 5.2), un client qui attend ne serait donc pas prévenu ; sans « absent » en V1, le bouton servirait à noter un client absent et fausserait le nombre d'annulations par le professionnel. Le domaine (004) permet encore l'annulation pendant la séance ; c'est l'écran qui ne la propose pas.
- 2026-12-16, designer (maquette `docs/design/maquettes/p6-rendez-vous.md`, **à valider par le porteur**, ne change pas les CA tant qu'elle ne l'est pas) : précisions proposées pour le CA1 et le CA2 : « Annuler le rendez-vous » reste à contour framboise (jamais plein, `themes.md` 4) ; la confirmation s'ouvre **sur le même écran** (aussi sans JavaScript, `?annuler`) et **montre le message WhatsApp exact** que le client recevra (texte du modèle `annulation_par_le_professionnel`, langue du rendez-vous) : ce texte doit donc être fixé par le PO avant le développement (`messages-whatsapp.md`) ; si un message précédent est en échec, la confirmation le dit ; sur téléphone, P6 est un écran secondaire (flèche retour, sans menu du bas) ; retour à l'agenda sur l'affichage et la période d'origine. Clés de texte proposées : partie 9 de la fiche (dont `proAppointment.cancelDone`, `.started`, `.error.*`, `.notFound.*`).
- 2026-12-14, PO : décision 25 du porteur (le Maroc seulement) : P6 montre le jour et l'heure du Maroc, comme tous les écrans ; le fuseau enregistré du client n'est pas affiché. Sur les écrans du professionnel, la mention « heure du Maroc » n'est pas ajoutée : il est au Maroc et lit sa propre heure (règle « un écran, une seule action principale », moins de texte) [P] (S-026). Le message d'annulation au client donne l'heure du Maroc (ticket 021-c).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
