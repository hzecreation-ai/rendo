# Ticket 018 — Ouvrir un rendez-vous et l'annuler (écran P6)

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #49)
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
| `proAppointment.pageTitle` (onglet) | Rendez-vous · {client} · Rendo | موعد · {client} · Rendo | ☑ 2026-12-17 (« · Rendo » ajouté à la recette, comme les autres écrans du professionnel) |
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
| `proAppointment.cancelConfirm.previewOtherLanguage` | Message WhatsApp, envoyé par Rendo (en {langue}, la langue du client) | رسالة واتساب، يرسلها روندو (ب{langue}، لغة الزبون) | ☑ 2026-12-17 (arabe corrigé à la recette : sans trait d'allongement, donne « بالعربية ») |
| `proAppointment.cancelConfirm.languageName.fr` (valeur de {langue}) | français | الفرنسية | ☑ 2026-12-17 (fixé à la recette) |
| `proAppointment.cancelConfirm.languageName.ar` (valeur de {langue}) | arabe | العربية | ☑ 2026-12-17 (fixé à la recette) |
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

## Réalisation (développeur, 17/12/2026)

Écran P6 à l'adresse `/pro/rendez-vous/{id}` (remplace l'écran provisoire du 016-a), ouvert depuis les lignes, blocs et cases de l'agenda. Nom tapé à la réservation en titre, statut (et « Passé »), jour et heures du Maroc sans mention de fuseau, mode, numéro WhatsApp entier (de gauche à droite aussi en arabe), « Voir la fiche du client ». Sur ordinateur : menu de côté, « Votre agenda », deux cartes, bouton au bout de la ligne du nom. Sur téléphone : écran secondaire (flèche « Retour à l'agenda », titre « Rendez-vous », pas de menu du bas), une seule carte, bouton en bas pleine largeur (fixé seulement si l'écran est assez haut, pas à 200 %).

Annulation en deux temps sur le même écran (aussi sans JavaScript : `?annuler`, puis formulaire ordinaire) ; Échap ou « Non » referment et rendent le focus au bouton ; focus sur la question à l'ouverture ; message de fin dans `role="status"`, focalisé. Plus de bouton dès l'heure de début (règle du domaine `getProAppointmentState`, testée à 1 minute avant et à l'heure de début), ni sur un rendez-vous annulé ou passé. Après « Oui », retour sur P6 avec `?issue=done|alreadyCancelled|started` ; le message ne s'affiche que s'il correspond à l'état relu (une adresse gardée ne fait jamais dire « annulé » à tort).

Transaction (`cancelAppointmentAsProfessional`, `packages/db`) : ligne du rendez-vous verrouillée (`FOR UPDATE`) puis relue ; décision par `decideProCancellation` (`@rdv/domain`) ; statut `CANCELLED`, `cancelledBy = PROFESSIONAL`, `cancelledAt` ; rappels `PLANNED` passés à `SKIPPED` ; `Reminder` `CANCELLED_BY_PROFESSIONAL` créé `PLANNED`, dû maintenant, modèle `annulation_par_le_professionnel`, dans la langue du rendez-vous (sinon celle du professionnel). Deux envois, même simultanés : un seul effet (test d'intégration avec deux appels en parallèle). Annulé par le client ou commencé entre-temps : refus, rien d'écrit.

Interrupteur `REMINDERS_VISIBLE` (`apps/web/src/server/feature-flags.ts`, défaut **faux**) : éteint → `textNoMessage` et `cancelDoneNoMessage`, ni aperçu ni avertissement ; allumé → `text`, aperçu du message exact (construit par `buildCancelledByProMessage` de `@rdv/i18n` à partir des clés `whatsapp.*`, dans la langue du rendez-vous, avec `previewOtherLanguage` si elle diffère de la page), `failedWarning` si un message est `FAILED`, `cancelDone`.

Langue du rendez-vous : `getAppointmentLocale(db, appointmentId)` dans **`packages/db/src/appointment-locale.ts`, seul dans son fichier**, avec `appointment-locale.int.test.ts` (partagée avec le 021-e ; le second fusionné règle le conflit, voir plus bas).

### Fichiers modifiés
- Domaine : `packages/domain/src/appointments/pro-cancellation.ts` (+ test), `packages/domain/src/index.ts`.
- Base : `packages/db/src/appointment-locale.ts` (+ `.int.test.ts`), `packages/db/src/professional-scope.ts` (`getProAppointment`, `cancelAppointmentAsProfessional`, types `ProAppointmentDetail`, `ProCancellationOutcome`), `packages/db/src/pro-appointment.int.test.ts`, `packages/db/src/index.ts`, `packages/db/src/index.test.ts`.
- Textes : `packages/i18n/src/messages/{fr,ar}/proAppointment.json`, `packages/i18n/src/messages/{fr,ar}/whatsapp.json` (seulement `greeting`, `cancelledByPro.*`, `footer`), `packages/i18n/src/messages/index.ts`, `packages/i18n/src/whatsapp-messages.ts` (+ test), `packages/i18n/src/index.ts`.
- Site : `apps/web/src/app/(app)/pro/(espace)/rendez-vous/[id]/{page,actions,not-found}.tsx|ts` (l'ancien `(menu)/rendez-vous/[id]/page.tsx` est supprimé), `apps/web/src/app/(app)/pro/(espace)/clients/[id]/page.tsx` (fiche client **provisoire**, remplacée par le 019), `apps/web/src/pro-appointment/pro-appointment-flow.ts` (+ test), `apps/web/src/pro-appointment/cancel-controls.tsx`, `apps/web/src/app/(app)/pro/(espace)/menu-frame.tsx` (option `secondary`), `apps/web/src/components/ui/button.tsx` (variantes `cancel` et `danger`), `apps/web/src/server/feature-flags.ts` (+ test), `apps/web/src/styles/themes/common.css`, `apps/web/src/app/globals.css`, `apps/web/src/styles/themes/theme-tokens.test.ts` (jetons communs de la bulle `--color-bubble-*`), commentaire de `agenda-day-list.tsx`.
- Tests de bout en bout : `e2e/tests/rendez-vous-pro.spec.ts`, `e2e/tests/captures-018.spec.ts`, `e2e/tests/agenda-jour.spec.ts` (le test de l'écran provisoire vise maintenant P6), `e2e/tests/helpers/database.ts` (numéro et rappels des rendez-vous de test, `appointmentIdOf`, `readAppointment`), `e2e/playwright.config.ts` (deuxième serveur : `REMINDERS_VISIBLE=true` et étiquette `@reminders-on`).

### Comment tester
- `pnpm check` : vert le 17/12/2026 (1 209 tests unitaires et d'intégration : domain 426, db 174, web 355, i18n 115, integrations 82, e2e/typecheck 55, jobs 2 ; build réussi).
- Bout en bout liés (décision 43), `E2E_PORT=3450` : `rendez-vous-pro` + `agenda-jour` dans les 4 projets Chromium (95 réussis, 3 sautés) ; `rendez-vous-pro` dans les 4 projets WebKit (34 réussis, 2 sautés) ; écrans qui partagent le cadre (`logo-espace-pro`, `votre-lien`, `theme-du-professionnel`, `agenda-semaine`, `agenda-mois`, Chromium : 144 réussis, 40 sautés). La suite complète est laissée à la CI.
- À la main : `pnpm dev`, ouvrir un rendez-vous depuis l'agenda ; `REMINDERS_VISIBLE=true` dans l'environnement local pour voir l'aperçu.

### Captures
82 captures dans `docs/captures/018/` (dossier ignoré par Git, copié aussi dans le dépôt principal) : états « à venir », « confirmation », « annulé », 3 thèmes × fr/ar × téléphone/ordinateur, interrupteur éteint et allumé ; 320 px à 200 % (fr, ar, nom très long, numéro étranger) ; commencé ; introuvable ; client qui a réservé en arabe avec un rappel en échec. Script : `e2e/tests/captures-018.spec.ts` (`CAPTURES_DIR=…`). **À valider par le porteur.**

### Points d'attention pour la revue
- **Variable à ajouter** (devops, `.env.example` et `docs/deploiement.md`, non touchés ici) : `REMINDERS_VISIBLE` (défaut faux ; `true` seulement avec `WHATSAPP_MODE=real`, au 021-z et au 028).
- **Conflit attendu avec le 021-e** : `packages/db/src/appointment-locale.ts` et son test, ainsi que les lignes d'export de `packages/db/src/index.ts` et `index.test.ts`. Signature ici : `getAppointmentLocale(db: Pick<DbClient, "reminder">, appointmentId: string): Promise<Locale | null>` (accepte aussi une transaction).
- **Conflit possible avec le 021-c** : `messages/{fr,ar}/whatsapp.json` (seulement les 4 clés de l'aperçu ici, textes du PO à l'identique) et `buildCancelledByProMessage`, à réutiliser par le 021-c pour le texte envoyé au faux WhatsApp.
- **Clé ajoutée, non fixée par le PO** : `proAppointment.cancelConfirm.languageName.{fr,ar}` (« français »/« arabe », « الفرنسية »/« العربية »), la valeur `{langue}` de `previewOtherLanguage` (tirée de la planche 3g). À confirmer par le PO ; en arabe le résultat est « بـالعربية ».
- **Titre de l'onglet** : exactement `pageTitle` (« Rendez-vous · {client} »), sans « · Rendo » comme les autres écrans : à trancher par le PO si l'on veut l'uniformiser.
- **Écarts à la maquette** : pas d'état « chargement » à squelette (un `loading.tsx` rendait la page « introuvable » en 200 au lieu de 404 et doublait la zone principale pendant la transition : la page est rendue par le serveur d'un coup, « Oui » montre un indicateur d'envoi) ; pas de carte « Messages WhatsApp » ni d'étiquette « Message en échec » (021-f) ; sur ordinateur, les cartes « Rendez-vous » et « Client » sont côte à côte, la colonne de droite reviendra aux messages au 021-f ; `loadFailed` est un message avec « Réessayer » (lien vers la même adresse), comme l'agenda.
- **Retour à l'agenda** : `/pro?date={jour du rendez-vous}` ; l'affichage est celui retenu par l'appareil (cookie `agendaView`), sinon celui par défaut ; un affichage choisi seulement par l'adresse (`?view=`) n'est pas retrouvé.
- **ADR 008, point 6** : le deuxième serveur Playwright porte maintenant aussi `REMINDERS_VISIBLE=true` (tests `@reminders-on`) ; la liste de l'ADR est à compléter par l'architecte.
- Nom très long avec une partie latine entre parenthèses, en arabe à 200 % : les parenthèses se coupent selon les règles du sens d'écriture (capture `police-200-320px-a-venir-A-argile-ar-telephone`) ; rien n'est coupé ni ne déborde.
- Non vérifié : sur l'appareil du porteur (téléphone Android, appli), lecteur d'écran réel, mode sombre forcé ; arabe non relu par un locuteur natif.

## Revue + QA (17/12/2026)

**Verdict : vert**, avec un défaut important hors périmètre (BUG-011, coupure réseau pendant l'envoi) et des points mineurs pour le PO. Passe faite sur `de53690`, worktree séparé, `E2E_PORT=3510`.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert. 1 209 tests unitaires et d'intégration (domain 426, db 174, web 355, i18n 115, integrations 82, e2e/typecheck 55, jobs 2), 0 échec ; format, lint, types et build réussis.
- Bout en bout liés, sur les 4 projets et les projets « views-off » (deuxième serveur : `REMINDERS_VISIBLE=true`, tests `@reminders-on`) :
  - `rendez-vous-pro` + `agenda-jour` : 189 réussis, 7 sautés (cas « téléphone seulement » ou « Chromium seulement »), 0 échec.
  - Écrans qui partagent `menu-frame` : `logo-espace-pro`, `votre-lien`, `theme-du-professionnel` : 173 réussis, 21 sautés, 2 échecs WebKit par délai dépassé (`votre-lien.spec.ts:516` sur `webkit-phone`, `theme-du-professionnel.spec.ts:63` sur `webkit-desktop`) ; rejoués seuls 3 fois dans les deux projets : 12/12 réussis. Instabilité due à la charge (plusieurs agents compilent), pas au ticket.
  - `agenda-semaine`, `agenda-mois`, `vos-creneaux`, `votre-profil` : 289 réussis, 79 sautés, 0 échec.
- La suite e2e complète est laissée à la CI.

### Critères d'acceptation
- CA1 : ✅ écran conforme à la maquette (captures relues : ordinateur avec menu de côté, « Votre agenda », nom et statut, bouton au bout de la ligne ; téléphone en écran secondaire avec flèche et titre, sans menu du bas, une carte, bouton en bas ; confirmation sur place ; « Annulé par vous » et message vert). Seule action « Annuler le rendez-vous », à contour framboise ; « Voir la fiche du client » mène à la fiche provisoire `/pro/clients/{id}` (cloisonnée par `getClient`). Écarts annoncés : voir plus bas.
- CA2 : ✅ deux temps (lien `?annuler` puis « Oui ») ; Échap et « Non » referment ; pas de bouton à l'heure de début, sur un passé ou un annulé, même par `?annuler` ; numéro toujours visible. Test du domaine « présent 1 minute avant, absent à l'heure de début » + e2e « juste avant / commencé / passé ».
- CA3 : ✅ `cancelAppointmentAsProfessional` : ligne verrouillée (`FOR UPDATE` filtré sur le professionnel), relue, décision par `decideProCancellation`, puis statut, `cancelledBy`, `cancelledAt`, rappels `PLANNED` → `SKIPPED`, `CANCELLED_BY_PROFESSIONAL` `PLANNED` dans la langue du rendez-vous (sinon celle du professionnel), le tout dans une transaction. Créneau libéré (test d'intégration : un autre client réserve la même heure). Deux envois simultanés : un seul effet. Annulé par le client ou commencé entre-temps : refus, rien d'écrit (intégration et e2e).
- CA4 : ✅ A ne voit ni n'annule rien de B : `null` / `NOT_FOUND` en base, 404 sur la page (identifiant d'un autre, inconnu, mal formé), même page « introuvable » ; le professionnel vient de la session, jamais du formulaire.
- CA5 : ✅ numéro entier `+212 6 61 23 45 67`, `dir="ltr"` isolé. Vérifié en plus par la QA en mesurant la position des caractères dans la page arabe (Chromium téléphone et ordinateur, WebKit ordinateur) : « + » à gauche, « 7 » à droite ; même chose pour la plage horaire « 16:00 – 17:00 ».
- CA6 : ✅ tests présents et verts (domaine, intégration, unitaires de l'écran, Playwright fr et ar, axe dans les trois thèmes, interrupteur dans ses deux positions). ⚠️ Captures **à valider par le porteur**.

### Conditions de vérification
- Trois thèmes : ✅ axe dans A, B, C (fr et ar) ; bouton « Annuler » bien distinct dans A (contour framboise sur blanc).
- Police à 200 % et 320 px : ✅ (fr, ar, nom très long, numéro étranger ; bouton atteignable, rien de coupé).
- Hors ligne : ✅ quand le navigateur se sait hors ligne ; ❌ coupure pendant l'envoi alors qu'il se croit en ligne → **BUG-011** (voir « Important »).
- Deux envois → un seul effet : ✅ (intégration en parallèle ; sans JavaScript, le second envoi tombe sur `ALREADY_CANCELLED_BY_PROFESSIONAL` et affiche le même message).
- États : introuvable ✅, erreur au chargement ✅ (lecture du code : message et « Réessayer »), chargement : pas de squelette (écart accepté, voir plus bas).
- fr et ar, téléphone et ordinateur : ✅. Clavier : focus sur la question à l'ouverture, retour au bouton à la fermeture, message de fin `role="status"` focalisé (e2e). Zones de 48 px : flèche `size-12`, liens `min-h-12`, boutons du système.
- Sans JavaScript : ✅ (`?annuler`, « Non » par lien, « Oui » par formulaire, redirection 303).
- Aucune mention de fuseau côté professionnel : ✅ (e2e et lecture) ; seul l'aperçu du message au client porte « heure du Maroc, GMT », comme le modèle WhatsApp (décision 26).
- `REMINDERS_VISIBLE` : ✅ défaut faux ; éteint, ni aperçu, ni avertissement d'échec, ni phrase d'envoi (`textNoMessage`, `cancelDoneNoMessage`) ; allumé, aperçu exact dans la langue du client, `previewOtherLanguage` et `failedWarning`. P6 ne lit pas `WHATSAPP_MODE`. Conforme à S-046 et à la décision de l'architecte.

### Textes
Les 29 clés `proAppointment.*` et les 4 clés `whatsapp.*` sont identiques aux textes fixés (fr et ar, espaces insécables du français) et au modèle `annulation_par_le_professionnel` de `messages-whatsapp.md`. Clés **non fixées par le PO** : voir « Mineur ».

### Écarts à la maquette annoncés par le développeur : acceptables
- **Pas de squelette de chargement** : acceptable. La page est rendue d'un bloc par le serveur ; un `loading.tsx` cassait le 404 de « introuvable » (réponse 200), ce qui est plus grave qu'un squelette absent. « Oui » a son indicateur d'envoi.
- **Pas de carte « Messages WhatsApp »** : acceptable, elle appartient au 021-f (la maquette le dit) et, interrupteur éteint, la maquette elle-même n'en montre pas.
- **Cartes « Rendez-vous » et « Client » côte à côte sur ordinateur** (la maquette les empile à gauche, messages à droite) : acceptable tant qu'il n'y a pas de carte « Messages » ; **à reprendre au 021-f** (colonne de gauche empilée, messages à droite). À noter dans la fiche du 021-f.
- Sans JavaScript, la maquette parlait d'une « clé d'idempotence » : remplacée par le verrou et la relecture de l'état, qui donnent le même résultat (deux envois = un seul effet, testé). Acceptable.

### Revue de code
Bloquant :
- (aucun)

Important :
- **BUG-011** (hors périmètre du seul 018) : réseau coupé pendant l'envoi de « Oui » alors que le navigateur se croit en ligne (cas courant sur réseau mobile) → page d'erreur générique de Next.js **en anglais** ; la confirmation disparaît, rien n'est écrit. L'état 3d de la maquette n'est donc tenu que pour le « hors ligne connu ». Le site n'a aucun `error.tsx` ; les autres formulaires à action serveur ont sans doute le même défaut. Reproducteur désactivé dans `rendez-vous-pro.spec.ts` (`test.fixme("BUG-011 …")`, vérifié rouge une fois activé).
- **Annulation par le client à venir** (ticket qui écrira l'annulation côté client, C4) : elle devra verrouiller la même ligne (`SELECT … FOR UPDATE`) ou n'écrire que si le statut est encore actif ; sinon, le client et le professionnel qui annulent à la même milliseconde pourraient écrire tous les deux. Côté 018, la course est fermée (relecture sous verrou), et testée en séquence (statut changé pendant la confirmation) ; la course réelle client/professionnel ne pourra être testée qu'avec ce ticket.

Mineur :
- `proAppointment.cancelConfirm.languageName.{fr,ar}` (« français », « arabe », « الفرنسية », « العربية ») : **non fixées par le PO**, à confirmer. En arabe, le résultat est « بـالعربية » (avec un trait d'allongement après la lettre ب) : à faire trancher par le PO ou un locuteur natif (« بالعربية » ou « باللغة العربية » sont les formes usuelles).
- Titre de l'onglet `Rendez-vous · {client}` sans « · Rendo », alors que les autres écrans du professionnel finissent par « · Rendo ». Conforme à la maquette et au texte fixé ; uniformiser ou non : au PO.
- Fiche client provisoire : titre de l'onglet sans « · Rendo », et pas de page « introuvable » propre (page générique). Provisoire, remplacée par le 019 : sans gravité.
- Maquette, partie 5, « Mise à jour au retour sur l'onglet » : non fait (le statut peut changer si le client annule pendant que P6 est ouvert ; le refus à l'appui sur « Oui » couvre le risque). Utile surtout avec la carte « Messages » : à reprendre au 021-f.
- Variable `REMINDERS_VISIBLE` à ajouter à `.env.example` et `docs/deploiement.md` (devops), et liste de l'ADR 008, point 6, à compléter (architecte) : annoncé par le développeur.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `rendez-vous-pro.spec.ts`, `test.fixme("BUG-011 : coupure pendant l'envoi (en ligne) : …")` : reproducteur désactivé de BUG-011.

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- `FOR UPDATE` retiré du verrou → « deux envois, même en même temps : un seul effet, un seul message » échoue.
- Filtre `"professionalId"` retiré du verrou → « A ne peut pas annuler chez B » échoue.
- Filtre `...owned` retiré des lectures → « A ne voit rien de B » échoue.
- `canCancel` sans la condition « pas commencé » → « bouton présent 1 minute avant le début, absent à l'heure de début (CA2) » et « à l'heure de début ou après : refus » échouent.
- Aperçu montré interrupteur éteint (`showPreview: true`) → « éteint : « Pensez à prévenir… », ni aperçu ni avertissement d'échec » échoue.
- Reproducteur BUG-011 activé → échoue (« element(s) not found » sur l'alerte).

### Captures
Échantillon relu (à venir A fr ordinateur, confirmation autre langue et échec A fr téléphone, annulé B ar téléphone, confirmation C ar ordinateur, à venir A ar ordinateur) : elles montrent bien la maquette (dispositions, couleurs, textes, sens d'écriture), interrupteur éteint et allumé. Dans l'aperçu arabe, le nom latin du professionnel en fin de phrase place le point à sa gauche : c'est le bon placement en écriture de droite à gauche.

### Non vérifié
- Sur l'appareil du porteur (téléphone Android, appli), lecteur d'écran réel, mode sombre forcé du système.
- Arabe non relu par un locuteur natif.
- Course réelle entre annulation par le client et par le professionnel (le chemin client n'existe pas encore).
- Suite e2e complète (laissée à la CI).

## Recette PO (17/12/2026)

**Verdict : accepté avec réserves.** Recette faite **sur dossier** (fiche, textes `fr`/`ar` des JSON, revue + QA, maquette P6, captures de `docs/captures/018/` : confirmation `fr` téléphone avec autre langue et échec, confirmation `ar` téléphone interrupteur allumé, annulé `fr` téléphone interrupteur éteint, commencé `fr` téléphone). **Non faite sur appareil.**

### Textes et états
- Les 29 clés `proAppointment.*` et les 4 clés `whatsapp.*` sont celles fixées le 2026-12-16, en `fr` et en `ar` (espaces insécables du français en place).
- Chaque état dit la bonne chose : confirmation avec le message exact et l'avertissement d'échec seulement si l'interrupteur est allumé ; interrupteur éteint, « Rendez-vous annulé. Pensez à prévenir {client} vous-même. », sans promesse d'envoi (S-046 tenu) ; commencé : bandeau `started`, plus de bouton, numéro visible (S-023 tenu) ; annulé : « Annulé par vous le … » ; aucune mention de fuseau côté professionnel, « heure du Maroc, GMT » seulement dans l'aperçu du message au client (décision 26).
- Numéro et plage horaire de gauche à droite en arabe : conforme (captures et mesure de la QA).

### Décisions prises à la recette (corrigées directement dans les JSON)
- **`cancelConfirm.languageName`** fixé [P] : `fr` « français » / « arabe » ; `ar` « الفرنسية » / « العربية ». Le trait d'allongement venait du gabarit `previewOtherLanguage` (« بـ{langue} ») et non de la clé : gabarit arabe corrigé en « (ب{language}، لغة الزبون) », qui donne la forme usuelle « بالعربية » / « بالفرنسية ». Seule la valeur arabe de `previewOtherLanguage` a changé.
- **Titre de l'onglet** : uniformisé avec les autres écrans du professionnel [P] : `fr` « Rendez-vous · {client} · Rendo », `ar` « موعد · {client} · Rendo » (le nom latin, comme les autres titres de l'espace du professionnel, ajoutés par le code). Raison : le professionnel garde souvent plusieurs onglets ouverts sur son ordinateur ; le même suffixe partout l'aide à reconnaître ceux de Rendo. L'attente du test `rendez-vous-pro.spec.ts` (ligne du `toHaveTitle`) est alignée sur ce texte.

### Écarts à la maquette
- **Pas de squelette de chargement** : accepté. Une vraie page « introuvable » (404) compte plus qu'un squelette ; « Oui » montre son indicateur d'envoi.
- **Pas de carte « Messages WhatsApp » ni d'étiquette « Message en échec »** : accepté, c'est le 021-f. Interrupteur éteint, rien ne part : la carte n'aurait rien à dire.
- **Cartes « Rendez-vous » et « Client » côte à côte sur ordinateur** : accepté jusqu'au 021-f, qui reprendra la disposition de la maquette (colonne de gauche empilée, messages à droite) et la mise à jour au retour sur l'onglet. **Réserve** : à écrire dans la fiche du 021-f (chef de projet).

### BUG-011 (page d'erreur en anglais si le réseau coupe pendant « Oui »)
**Ne bloque pas le 018, traité à part.** Raisons : rien n'est écrit en base, aucun texte ne promet une annulation qui n'a pas eu lieu, et en rechargeant le professionnel voit le vrai statut ; le défaut touche tous les formulaires (P1, P2, P3, C2), il se corrige donc une fois pour tous. **Réserve** : gravité relevée à « moyenne » (réseau mobile instable = usage réel du professionnel hors du bureau, et une page en anglais casse la confiance) ; à corriger **avant l'ouverture du pilote** (au plus tard avec le 021-z), avec une page d'erreur traduite (`fr`, `ar`) en plus du message `cancelFailed`. Note datée ajoutée dans BUG-011.

### Réserves (suivies ailleurs, aucune nouvelle fiche)
1. 021-f : disposition de la maquette sur ordinateur et mise à jour au retour sur l'onglet (voir ci-dessus).
2. BUG-011 : gravité moyenne, avant le pilote.
3. Arabe (dont les deux valeurs fixées ici) à faire relire par un locuteur natif avant le pilote, comme le reste de l'arabe.
4. Captures à valider par le porteur ; essai sur son téléphone **non fait**.

## PR
