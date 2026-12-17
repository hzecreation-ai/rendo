# Ticket 021-e — Le client ouvre son rendez-vous depuis le rappel (écran C4)

- **Statut** : en revue
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 004, 007, 021-b ; identité visuelle validée ; maquette de l'écran C4 validée
- **Besoins** : périmètre points 4 et 5 ; règle de conception 3 ; architecture parties 6.1, 7.1 (C4) ; ADR 005, 006
- **Recette PO** : requise (textes, place du lien dans le rappel)
- **Branche** : `feature/021-e-votre-rendez-vous`

## Besoin (porteur)
« Être prévenu avant le rendez-vous ; rejoindre la visio sans rien installer » (`docs/besoins.md`, partie 2, le client).

## Objectif
Depuis le lien personnel du rappel (`/rdv/{jeton}`), le client voit son rendez-vous (professionnel, jour et heure du Maroc, mode, statut) et peut l'annuler, sans se connecter. Le bouton « Rejoindre la visio » s'ajoutera au ticket 022-d.

## Critères d'acceptation
- [x] CA1 : écran C4 conforme à la maquette ; action principale « Annuler » (avec confirmation) tant que le rendez-vous n'a pas commencé ; rendez-vous annulé ou passé : information seulement.
- [x] CA2 : jeton `MANAGE` vérifié (021-b) ; jeton expiré ou inconnu → page claire, sans détail technique.
- [x] CA3 : annulation par le client : mêmes effets que « J'annule » dans WhatsApp (statut, rappels `SKIPPED`, créneau libre) ; une seule fonction serveur « annulation par le client », partagée avec 021-d (créée par le premier des deux tickets fusionné, reprise par l'autre).
- [x] CA4 : jour et heure du Maroc, avec le texte `time.oneZone` du ticket 003 (« 17 h 00 (heure du Maroc, GMT) »), quel que soit le réglage du téléphone du client (décision 25) ; test : navigateur réglé sur `Europe/Paris`, même affichage.
- [x] CA5 : place du lien dans le rappel décidée et notée dans « Décisions » : texte du message ou bouton lien (au plus 2 boutons lien par modèle, partie 8.1).
- [ ] CA6 : page non indexée ; tests (jeton valide, expiré, annulation, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C), thème du professionnel du rendez-vous : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007) ; jeton expiré ou inconnu : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, ouvert depuis WhatsApp
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-16 (`docs/revues/2026-12-16-maquettes-etape-5-po.md`), d'après la partie 9 de `docs/design/maquettes/c4-votre-rendez-vous.md`. **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038. Les lignes marquées (1) ou (2) dépendent des choix 1 (« Je confirme ») et 2 (« Choisir un autre créneau ») du porteur.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAppointment.pageTitle` (onglet) | Votre rendez-vous · {nom} | موعدكم · {nom} | ☑ 2026-12-16 |
| `clientAppointment.title` | Votre rendez-vous | موعدكم | ☑ 2026-12-16 |
| `clientAppointment.status.booked` | Réservé | محجوز | ☑ 2026-12-16 |
| `clientAppointment.status.confirmed` | Confirmé | مؤكَّد | ☑ 2026-12-16 |
| `clientAppointment.status.cancelled` | Annulé | ملغى | ☑ 2026-12-16 |
| `clientAppointment.status.past` | Passé | انتهى | ☑ 2026-12-16 |
| `clientAppointment.question` (1) | Confirmez ce rendez-vous, ou annulez-le si vous n'êtes plus disponible. | أكّدوا هذا الموعد، أو ألغوه إن لم تعودوا متاحين. | ☑ 2026-12-16 |
| `clientAppointment.confirm` (1) | Je confirme | أؤكد الموعد | ☑ 2026-12-16 |
| `clientAppointment.confirmed` (1) | Merci, votre rendez-vous est confirmé. | شكرًا، تم تأكيد موعدكم. | ☑ 2026-12-16 |
| `clientAppointment.cancel` | Annuler le rendez-vous | إلغاء الموعد | ☑ 2026-12-16 |
| `clientAppointment.cancelConfirm.question` | Annuler ce rendez-vous ? | إلغاء هذا الموعد؟ | ☑ 2026-12-16 |
| `clientAppointment.cancelConfirm.text` | Le créneau sera libéré. L'annulation s'affichera dans l'agenda de {nom}. | سيصبح هذا الوقت متاحًا. وسيظهر الإلغاء في جدول مواعيد {nom}. | ☑ 2026-12-16 |
| `clientAppointment.cancelConfirm.yes` | Oui, annuler | نعم، إلغاء الموعد | ☑ 2026-12-16 |
| `clientAppointment.cancelConfirm.no` | Non, garder le rendez-vous | لا، الإبقاء على الموعد | ☑ 2026-12-16 |
| `clientAppointment.cancelled` | Votre rendez-vous est annulé. L'annulation s'affiche dans l'agenda de {nom}. | تم إلغاء موعدكم. ويظهر الإلغاء في جدول مواعيد {nom}. | ☑ 2026-12-16 |
| `clientAppointment.cancelledByPro` | Ce rendez-vous a été annulé par {nom}. | تم إلغاء هذا الموعد من طرف {nom}. | ☑ 2026-12-16 |
| `clientAppointment.started` | Votre rendez-vous a commencé. Il ne peut plus être annulé ici : prévenez directement {nom}. | بدأ موعدكم. لم يعد ممكنًا إلغاؤه هنا: أخبروا {nom} مباشرة. | ☑ 2026-12-16 |
| `clientAppointment.rebook` (2) | Choisir un autre créneau | اختيار موعد آخر | ☑ 2026-12-16 |
| `clientAppointment.sending` | Envoi… | جارٍ الإرسال… | ☑ 2026-12-16 |
| `clientAppointment.error.actionFailed` | Votre demande n'a pas pu être envoyée. Vérifiez votre connexion, puis réessayez. | تعذّر إرسال طلبكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة. | ☑ 2026-12-16 |
| `clientAppointment.error.alreadyCancelledByPro` | Ce rendez-vous a déjà été annulé par {nom}. | سبق أن أُلغي هذا الموعد من طرف {nom}. | ☑ 2026-12-16 |
| `clientAppointment.error.started` | Ce rendez-vous a commencé : il ne peut plus être annulé ici. | بدأ هذا الموعد: لم يعد ممكنًا إلغاؤه هنا. | ☑ 2026-12-16 |
| `clientAppointment.linkExpired.pageTitle` (onglet) | Lien plus valable · Rendo | رابط غير صالح · روندو | ☑ 2026-12-16 |
| `clientAppointment.linkExpired.title` | Ce lien n'est plus valable | هذا الرابط لم يعد صالحًا | ☑ 2026-12-16 |
| `clientAppointment.linkExpired.text` | Les liens des rappels ne marchent plus après le rendez-vous. Pour un nouveau rendez-vous, utilisez le lien de réservation de votre professionnel. | لا تعمل روابط التذكيرات بعد انتهاء الموعد. لحجز موعد جديد، استعملوا رابط الحجز الخاص بمن حجزتم عنده. | ☑ 2026-12-16 (arabe changé par le PO) |
| Existants repris | `time.oneZone`, `booking.done.modeInPerson`, `booking.chooseSlot.mode.video` / `.inPerson` | idem | — |

Si le porteur refuse le choix 1 : pas de `confirm` ni `confirmed` ; `clientAppointment.question` devient « Pour confirmer, utilisez le bouton du rappel WhatsApp. » / « للتأكيد، استعملوا زر التذكير على واتساب. » (à fixer alors définitivement).

## Hors périmètre
- Déplacer le rendez-vous (non prévu).
- Rejoindre la visio (022-d).
- Heure du client à l'étranger (décision 25).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, architecte (faisabilité de l'ordre de langue de C4, S-044) : **ordre confirmé** : 1. cookie de langue `NEXT_LOCALE` (choix fait par le lien de langue) ; 2. sinon langue du rendez-vous ; 3. sinon langue du navigateur (`Accept-Language`) ; 4. sinon français. Rien n'est écrit dans le cookie à l'arrivée sur C4 : seul le lien de langue l'écrit, comme sur C1.
  - **Où est la langue du rendez-vous** : déjà en base, **aucune migration**. C'est la `locale` des rappels, posée à la réservation (ticket 015 : langue de la page C2) ; les rappels `DAY_BEFORE` et `HOUR_BEFORE` sont toujours créés avec le rendez-vous (`SKIPPED` s'ils sont trop tard), la ligne `DAY_BEFORE` existe donc toujours (unique par rendez-vous et type). Une seule fonction de lecture dans `packages/db` (par ex. `getAppointmentLocale`), sur la ligne `DAY_BEFORE`, partagée par 018 (aperçu sur P6, et `locale` du `Reminder` d'annulation qu'il recopie) et 021-e ; écrite par le premier des deux tickets fusionné. Pas de colonne `Appointment.locale` : elle doublerait une valeur existante.
  - **Comment** : la mise en page racine lit la langue par `getLocale()` (attributs `lang` et `dir`) avant que la page ne connaisse le rendez-vous ; la page seule ne suffit donc pas. Le relais `apps/web/src/proxy.ts` ajoute `/rdv/:path*` à son `matcher` : **s'il n'y a pas de cookie de langue**, il retrouve le rendez-vous par le hash du jeton (lien `MANAGE` non expiré), lit sa langue et la passe à la requête dans un en-tête interne (par ex. `x-appointment-locale`, via `NextResponse.next({ request: { headers } })`) ; il **efface toujours** cet en-tête s'il arrive du navigateur. `apps/web/src/i18n/request.ts` le lit entre le cookie et `Accept-Language` : `resolveLocale` (`@rdv/i18n`) reçoit un paramètre facultatif de plus, avec ses tests unitaires (quatre cas de l'ordre ci-dessus, valeur inconnue ignorée). Jeton inconnu ou expiré, base injoignable : pas d'en-tête, la page suit le navigateur (« lien plus valable » aux couleurs du produit). Coût : une petite requête de plus par ouverture de C4, sans importance. Test Playwright : navigateur en français, rendez-vous réservé en arabe → C4 en arabe, de droite à gauche ; avec le cookie `fr` → français.
- 2026-12-16, PO (`docs/revues/2026-12-16-maquettes-etape-5-po.md`) : textes **fixés** (section « Textes exacts ») ; seul changement : l'arabe de `linkExpired.text` (« من حجزتم عنده » au lieu de « صاحب الموعد », qui pouvait désigner le client). **Langue de C4** [P] (S-044) : 1. cookie de langue s'il existe ; 2. sinon **langue du rendez-vous** ; 3. sinon langue du navigateur (le client arrive d'un message lu dans la langue du rendez-vous) ; C4 garde le lien de langue de l'en-tête, comme C1. À confirmer par l'architecte (faisabilité). Lien de C4 dans le rappel : **avant-dernière ligne** du message, et non la dernière (Meta refuse un corps qui finit par une variable, R14 ; détail au 021-c). Les propositions « Je confirme » et « Choisir un autre créneau » restent dans le périmètre (points 4 et 3) : choix du porteur, recommandés.
- 2026-12-14, architecte : la partie 7.1 de l'architecture place C4 « derrière un bouton du rappel », mais le rappel visio a déjà trois boutons (ADR 004). Le PO et le designer choisissent entre un lien dans le texte du message et un second bouton lien ; à noter ici avant le développement de 021-c.
- 2026-12-14, PO : **lien dans le texte du message**, pas un second bouton lien (CA5 tranché). Raison [F] : un modèle de plus de trois boutons n'en montre que deux et cache les autres derrière « Voir toutes les options » ; « Rejoindre la visio » doit rester visible en un geste (S-007). Détail dans le ticket 021-c.
- 2026-12-14, PO (recette du ticket 003) : l'heure de C4 (CA4) est écrite avec les textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` du ticket 003 (le Maroc toujours en clair, aucun nom de fuseau d'`Intl`) ; la date est celle du calendrier du client [P] (S-019).
- 2026-12-16, designer (maquette `docs/design/maquettes/c4-votre-rendez-vous.md`, **à valider par le porteur**, ne change pas les CA tant qu'elle ne l'est pas) : précisions proposées : **CA1** : à l'état « réservé », bouton plein **« Je confirme »** (même effet que le bouton du rappel, fonction serveur partagée avec 021-d, comme l'annulation au CA3) et « Annuler le rendez-vous » à contour framboise ; confirmé : seulement « Annuler » ; annulé ou passé : « Choisir un autre créneau » vers `/{slug}` (pas de report) ; commencé : aucun bouton (question 1 et 2 au porteur dans `docs/design/maquettes/LISEZMOI.md`) ; confirmation d'annulation sur le même écran, aussi sans JavaScript (`?annuler`). **CA2** : page « lien plus valable » aux couleurs du produit, sans bouton vers l'accueil. Place réservée pour « Rejoindre la visio » (022-d). Clés : `.past` devient `.status.past`, `.linkExpired` devient `.linkExpired.title` et `.text` ; liste complète en partie 9 de la fiche. Textes des rappels : `docs/design/maquettes/messages-whatsapp.md`.
- 2026-12-14, PO : décision 25 du porteur appliquée ; elle remplace la ligne précédente. C4 montre le jour et l'heure du Maroc avec `time.oneZone`, la date du Maroc ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » (CA4 et objectif réécrits) [P] (S-026).

## Réalisation (développeur, 17/12/2026)

Écran C4 réalisé selon la maquette validée (décision 45 : « Je confirme » et « Choisir un autre créneau » retenus). CA1 à CA5 faits ; CA6 : tests et suite verts, **captures à valider par le porteur**.

- **Langue de C4** (S-044, décision de l'architecte) : `resolveLocale` (`@rdv/i18n`) reçoit `appointmentLocale` (cookie → langue du rendez-vous → navigateur → français). Le relais `proxy.ts` couvre `/rdv/:path*` : il **efface toujours** l'en-tête interne `x-appointment-locale` venu du navigateur et, sans cookie de langue valide, le pose d'après la langue du rendez-vous (lien `MANAGE` valide). `getAppointmentLocale(db, appointmentId)` est seule dans `packages/db/src/appointment-locale.ts` (rappel `DAY_BEFORE`), avec ses tests d'intégration (fichier attendu aussi par 018).
- **Fonction serveur partagée avec 021-d** (CA3) : `applyClientReply(db, appointmentId, reply, now)` dans `packages/db/src/client-appointment.ts` (règles de `handleReminderReply` : `CONFIRMED` + `confirmedAt`, ou `CANCELLED` par le client + rappels `PLANNED` → `SKIPPED` ; écriture conditionnée au statut lu, reprise si un autre envoi l'a changé). Exportée par `@rdv/db` sous la forme `applyClientReplyByAccessLink` (jeton) ; **021-d importera `applyClientReply` et l'ajoutera aux exports** (nom au choix, par ex. réservé aux webhooks). Lecture de l'écran : `findManagedAppointment` (rien du client, ni numéro du professionnel ; professionnel en cours de suppression → lien plus valable).
- **Écran** : `app/(app)/rdv/[token]/page.tsx` et `actions.ts` ; logique pure `client-appointment/client-appointment-view.ts` (états, messages de retour `?fait=confirme|annule`, `?erreur=commence|annule-par-pro|echec`, montrés seulement s'ils correspondent à l'état lu) ; actions `client-appointment-actions.tsx` (confirmation d'annulation sur le même écran, aussi sans JavaScript par `?annuler` ; focus sur la question, Échap et « Non » rendent le focus à « Annuler » ; « Envoi… » ; hors ligne → `error.actionFailed`) ; page « lien plus valable » `link-expired-view.tsx` (identité du produit, sans bouton d'accueil, une langue ou fr puis ar si la langue est inconnue).
- **CA5** : déjà tranché (lien dans le texte du message, avant-dernière ligne) ; rien à coder ici.

### Fichiers modifiés
- `packages/i18n/src/locales.ts` (+ `findBrowserLocale`), `locales.test.ts`, `index.ts`, `messages/index.ts`, `messages/fr|ar/clientAppointment.json` (nouveaux)
- `packages/db/src/appointment-locale.ts` et `.int.test.ts` (nouveaux), `client-appointment.ts` et `.int.test.ts` (nouveaux), `index.ts`, `index.test.ts`
- `apps/web/src/proxy.ts`, `i18n/request.ts`, `i18n/appointment-locale-header.ts` et `.test.ts` (nouveaux)
- `apps/web/src/app/(app)/rdv/[token]/page.tsx`, `actions.ts` (nouveaux), `layout.tsx` (commentaire)
- `apps/web/src/client-appointment/` (nouveau dossier : vue, test, actions, étiquette de statut, message d'arrivée, page lien plus valable), `server/managed-appointment.ts` (nouveau)
- Composants partagés, modifications facultatives sans effet sur l'existant : `components/ui/button.tsx` (variantes `cancel` et `danger`), `booking/booking-header.tsx` (emplacement `aside` pour le lien de langue), `booking/appointment-summary.tsx` (`isStruckThrough`), `components/not-found-view.tsx` (export de `EmptyDaySymbol`)
- `e2e/tests/votre-rendez-vous.spec.ts`, `e2e/tests/captures-021e.spec.ts` (nouveaux), `e2e/tests/helpers/database.ts` (`createManagedAppointment`, `readManagedAppointment`)

### Comment tester
- `pnpm check` : vert (après fusion de develop : domain 419, db 174, web 363, i18n 117, integrations 112, jobs 2, racine 71 ; build OK).
- e2e liés (décision 43) : `votre-rendez-vous` 64/64, puis 128/128 en double passage après fusion de develop (Chromium et WebKit, téléphone et ordinateur : réservé, Europe/Paris et Toronto, « Je confirme », annulation en deux temps, hors ligne, sans JavaScript, commencé, passé, annulé par le pro, lien expiré/inconnu/visio/mal formé, langue inconnue → fr puis ar, rendez-vous en arabe avec navigateur français, cookie prioritaire et lien de langue, en-tête forgé ignoré, 320 px à 200 % fr et ar, axe). Écrans voisins rejoués (C1, C2/C3, lien de langue, thème du pro, adresse inconnue, session glissante, éléments de base) : 521 réussis, 0 échec.
- Captures : `CAPTURES_DIR=… pnpm exec playwright test captures-021e --project=chromium-phone --project=chromium-desktop` depuis `e2e/`. **38 captures** dans `docs/captures/021-e/` (non versionné) : réservé dans les 3 thèmes fr et ar, téléphone 375 px et ordinateur ; états 1c à 1i ; lien plus valable (fr, ar, fr+ar) ; police 200 % ; 320 px nom long, et 320 px à 200 %.
- À la main : `pnpm dev`, créer un rendez-vous et un lien (pas encore d'écran : aide e2e `createManagedAppointment`), ouvrir `/rdv/{jeton}`.

### Points d'attention pour la revue
- **Coordination 018** : même fichier `appointment-locale.ts` ; le second fusionné règle le conflit. 018 pourrait aussi ajouter des variantes de bouton dans `button.tsx` (conflit simple).
- L'en-tête `x-appointment-locale` n'est effacé que sur `/rdv/…` (où passe le relais) ; ailleurs, un navigateur qui l'enverrait ne changerait que la langue de sa propre page (équivalent à `Accept-Language`).
- Le jeton est dans l'adresse `/langue?retour=/rdv/{jeton}` du lien de langue (même site ; aucun journal ne l'écrit ; `Referrer-Policy` empêche sa sortie vers un autre site).
- Écarts mineurs à la maquette : l'erreur « demande non envoyée » s'affiche au-dessus des boutons (dans la barre) et non en haut de la page ; à 375 px, les icônes de la carte sont masquées (règle « sous 20 em » déjà appliquée sur C3, même composant) ; sur ordinateur, la barre est en bas de la colonne comme sur C3 ; la carte garde l'étiquette pendant la confirmation d'annulation (la phrase « Confirmez… » est masquée).
- Repère `data-hydrated` sur la barre d'actions : sert aux tests (attendre que React ait pris la main).
- **Non vérifié** : appareil réel (Android, navigateur intégré de WhatsApp), iPhone, lecteur d'écran à la main ; arabe non relu par un locuteur natif.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
