# Maquette — C4 Votre rendez-vous, ouvert depuis le rappel (ticket 021-e)

*Version 2 du 2026-12-16, rédigée par le designer. Statut : **à valider par le porteur**. Textes : relus et fixés par le product-owner le 2026-12-16 (avis reporté) ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `c4-votre-rendez-vous.html`. Textes des messages WhatsApp : `messages-whatsapp.md`. Sources : ticket 021-e (CA1 à CA6 et décisions : lien dans le texte du rappel, `time.oneZone`, décision 25) ; 021 (fiche parent) ; 021-b (jeton `MANAGE`, expiration) ; 021-d (mêmes effets que les boutons du rappel) ; 018 (le client est prévenu quand le professionnel annule) ; `architecture.md` 6.1 (fenêtre de la visio), 7.1 (C4 : « selon le moment : Rejoindre la visio, sinon Annuler »), 9.3 ; décisions 25 et 26 ; `principes.md` 1, 3, 4, 7, 7 ter ; `themes.md` 4 (annulation) ; maquette C3 (même en-tête, même carte).*

---

## 1. Problème
Le client a reçu un rappel WhatsApp. Il touche « Voir votre rendez-vous » pour **vérifier quand c'est**, et parfois pour **confirmer ou annuler** sans passer par les boutons du message (il a effacé le message, les boutons ne s'affichent pas sur son appareil, il a changé d'avis après avoir répondu). Il est sur téléphone, souvent dans le navigateur intégré de WhatsApp, sans compte ni mot de passe. Certains vivent à l'étranger : l'heure doit dire clairement que c'est l'heure du Maroc.

## 2. Proposition
1. **En-tête du professionnel** (initiales, nom, métier), aux couleurs de son thème, comme C1 à C3, avec au bout le **lien de langue** (« العربية » ou « Français »), comme C1.
2. Titre **« Votre rendez-vous »**.
3. **Carte du rendez-vous** (même carte que C3) : l'étiquette de statut en haut (« Réservé », « Confirmé », « Annulé », « Passé »), le jour en entier, l'heure avec « (heure du Maroc, GMT) », le mode en mot et icône (« Sur place » avec « À l'adresse convenue avec {nom}. »).
4. **Selon l'état**, une phrase et des boutons en bas (barre fixe sur téléphone) :

| État | Phrase | Bouton plein | Bouton à contour |
|---|---|---|---|
| Réservé, pas commencé | « Confirmez ce rendez-vous, ou annulez-le si vous n'êtes plus disponible. » | **Je confirme** | Annuler le rendez-vous (framboise, croix) |
| Confirmé, pas commencé | — | aucun | Annuler le rendez-vous |
| Confirmation d'annulation ouverte | « Annuler ce rendez-vous ? Le créneau sera libéré. L'annulation s'affichera dans l'agenda de {nom}. » | **Oui, annuler** (framboise plein) | Non, garder le rendez-vous |
| Annulé par le client | message vert juste après l'annulation | **Choisir un autre créneau** (vers C1) | — |
| Annulé par le professionnel | « Ce rendez-vous a été annulé par {nom}. » | **Choisir un autre créneau** | — |
| Commencé (heure de début atteinte, pas annulé) | « Votre rendez-vous a commencé. Il ne peut plus être annulé ici : prévenez directement {nom}. » | aucun à l'étape 5 (« Rejoindre la visio » à l'étape 6 pour la visio) | — |
| Passé (après l'heure de fin, lien encore valable) | — | **Choisir un autre créneau** | — |
| Lien expiré ou inconnu | page à part, couleurs du produit (planche 3a) | aucun | — |

5. **Place de la visio (étape 6, ticket 022-d)** : pour un rendez-vous en visio, la phrase sur la visio viendra **sous la carte**, et « Rejoindre la visio » prendra **la place du bouton plein en haut de la barre** pendant la fenêtre de la visio (15 min avant le début à 30 min après la fin, `architecture.md` 6.1). À l'étape 5, rien : la visio est cachée et un rendez-vous en visio affiche seulement « Visio » sur la carte. La maquette de 022-d fixera le reste (ce qui arrive à « Je confirme » dans la fenêtre).
6. **Lien discret « Voir tous mes rendez-vous »** (principes 7 ter) : sous les actions, **seulement quand** l'écran « Mes rendez-vous » existera (ticket 027-z). Pas à l'étape 5.

## 3. Justification
- **Même carte que C3** : le client reconnaît ce qu'il a vu en réservant ; un seul composant à construire.
- **« Je confirme » sur C4 (proposition, question 1 au porteur)** : le ticket 021-e ne prévoit que l'annulation. Je propose d'ajouter la confirmation, **même effet que le bouton du rappel** (statut `CONFIRMED`, fonction serveur partagée avec 021-d) : un client qui ouvre la page pour vérifier l'heure peut confirmer sur place, sans revenir au message. Ce n'est pas une fonction nouvelle (« je confirme / j'annule » est le point 4 du périmètre), seulement un deuxième endroit. Sans elle, l'écran à l'état « Réservé » n'aurait comme seule action que l'annulation, à contour : la page pousserait vers l'annulation.
- **L'annulation n'est jamais pleine** (`themes.md`, partie 4) : la seule action pleine de la page est positive (confirmer, choisir un autre créneau) ; « Oui, annuler » n'est plein qu'à l'étape de confirmation, seul.
- **Confirmation sur le même écran** (principes 1) : pas de fenêtre par-dessus (difficile dans le navigateur intégré de WhatsApp et au lecteur d'écran). Elle marche aussi sans JavaScript : « Annuler le rendez-vous » est un lien vers la même page avec `?annuler`, « Oui, annuler » envoie un formulaire.
- **« Choisir un autre créneau » après une annulation** : c'est la page du lien du professionnel (C1), qui existe déjà. Aucune fonction de « report » : le client refait une réservation normale (le report reste hors périmètre, 021-e).
- **Pas de numéro du professionnel** : il ne le montre jamais aux clients (décisions 34 et 35) ; on dit « prévenez directement {nom} », le client le connaît.
- **Lien plus valable : couleurs du produit** (`architecture.md` 7, `themes.md` 5) : on ne sait plus à quel professionnel il menait ; même mise en page que la page « introuvable » (validée, décision 36), **sans bouton « Aller à l'accueil »** : la page de présentation parle aux professionnels, elle perdrait le client.
- **Heure toujours en heure du Maroc** (décision 25), avec `time.oneZone` ; aucun « aujourd'hui » ni « demain ».

## 4. Action principale (une seule par état)
Voir le tableau de la partie 2. « Je confirme » (réservé) ; aucune (confirmé : l'annulation, à contour, est la seule action) ; « Oui, annuler » (confirmation) ; « Choisir un autre créneau » (annulé ou passé) ; aucune (commencé, à l'étape 5).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Réservé | Étiquette « Réservé », phrase, « Je confirme » + « Annuler le rendez-vous » | 1a (Argile fr), 1b (Argile ar), 2a (ordinateur, Nuit et safran) |
| Juste après « Je confirme » | Message vert `role="status"`, étiquette « Confirmé », seul « Annuler » reste | 1c (Nuit et safran) |
| Confirmé (depuis WhatsApp ou C4, page rouverte) | Comme 1c, sans le message vert | — |
| Confirmation d'annulation | Encadré framboise à la place de la barre, focus sur la question | 1d (Encre) |
| Annulé par le client | Message vert, jour et heure barrés, « Choisir un autre créneau » | 1e |
| Annulé par le professionnel | Message d'information, « Choisir un autre créneau » | 1f (Encre ar) |
| Commencé | Message d'information, aucun bouton | 1g |
| Passé | Étiquette « Passé », « Choisir un autre créneau » | 1h |
| Erreur d'envoi (réseau) | Encadré d'erreur `role="alert"`, carte et boutons inchangés | 1i |
| Annulé par le professionnel entre-temps (le client appuie sur un bouton) | `clientAppointment.error.alreadyCancelledByPro`, l'écran passe à l'état 1f | (texte de 1i) |
| Commencé entre-temps (appui sur « Annuler » à l'heure de début) | `clientAppointment.error.started`, l'écran passe à l'état 1g | (texte de 1i) |
| « Je confirme » après une annulation (autre onglet) | L'écran montre l'état annulé ; rien n'est confirmé | — |
| Lien expiré ou inconnu | Page aux couleurs du produit, fr puis ar si la langue n'est pas connue | 3a |
| Professionnel qui a supprimé son compte | Ses rendez-vous à venir sont annulés (`architecture.md` 5.5) ; ensuite les données et le lien sont effacés → page 3a | — |
| Chargement | Sans objet : la page est rendue par le serveur, en entier ; un envoi (confirmer, annuler) désactive le bouton appuyé et y affiche « Envoi… » jusqu'à la réponse | — |
| Hors ligne | La page déjà affichée reste ; un appui affiche l'erreur 1i | 1i |
| Nom très long | Passe à la ligne dans l'en-tête, jamais de « … » | 4b |
| Police à 200 % | Icônes masquées sous 20 em, boutons à la suite du texte | 4a |
| 320 px, arabe | Rien ne déborde | 4b |

**Langue de la page** (avis du PO du 2026-12-16, Q8 ; S-044) : 1. le cookie de langue s'il existe (choix exprès du client sur cet appareil) ; 2. sinon **la langue du rendez-vous** (`Reminder.locale`, celle de la page quand il a réservé) ; 3. sinon la langue du navigateur. Raison : le client arrive depuis un message qu'il vient de lire dans la langue du rendez-vous ; beaucoup de téléphones marocains sont réglés en français par des personnes qui lisent l'arabe. Différent de C1, où l'on ne sait rien du client. Le lien de langue de l'en-tête permet de changer (il pose le cookie). Page « lien plus valable » : le rendez-vous n'est pas connu, donc cookie, sinon navigateur, sinon français puis arabe (3a).

## 6. Clavier et lecteur d'écran
- Ordre : en-tête du professionnel → lien de langue (`lang` et `hreflang` de la langue visée) → titre `h1` « Votre rendez-vous » → carte (statut, jour, heure, mode) → phrase → « Je confirme » → « Annuler le rendez-vous ».
- La carte est une `section` nommée « Votre rendez-vous » ; l'étiquette de statut est lue comme du texte (« Réservé »).
- Après « Je confirme » ou « Oui, annuler » : le message de réussite est dans `role="status"` et reçoit le focus (`tabindex="-1"`), pour que le client sache que c'est fait.
- Ouverture de la confirmation : le focus va sur la question (`h2`, `tabindex="-1"`) ; « Non, garder le rendez-vous » ou Échap referment et rendent le focus à « Annuler le rendez-vous ».
- Erreur : `role="alert"`, focus inchangé.
- Titre de l'onglet : « Votre rendez-vous · {nom} ».
- Page non indexée (`noindex`), sans le jeton dans les journaux (021-b, CA5).

## 7. Thèmes, mode sombre, police, petit écran
- **Thème du professionnel** : Argile (1a, 1b, 1e, 1g à 1i, 4), Nuit et safran (1c, 2a), Encre (1d, 1f). Mêmes places dans les trois. Couleurs communes pour « Confirmé » (vert), « Réservé » (ambre), « Annulé » et « Passé » (gris), l'annulation (framboise) : contrastes déjà vérifiés dans `themes.md` (4,5:1 au moins pour le texte, 3:1 pour les bords).
- **Lien plus valable** : identité du produit (crème et prune, titre en Fraunces / Noto Naskh Arabic), comme la page « introuvable ».
- **Mode sombre** : `color-scheme: light` comme le reste (pas de thème sombre en V1, décision 22) ; à vérifier sur l'appareil quand le téléphone assombrit lui-même les pages.
- **Police à 200 %** : sous 20 em de large, icônes masquées ; la barre du bas n'est plus fixe sous 30 em de haut (règle de C3), les boutons suivent le texte.
- **320 px** : la barre garde deux boutons pleine largeur l'un sous l'autre.

## 8. Critères d'acceptation (pour le développeur)
1. `/rdv/{jeton}` avec un jeton `MANAGE` valable affiche le rendez-vous de ce jeton, aux couleurs du thème du professionnel ; un jeton `JOIN_VIDEO`, expiré, inconnu ou mal formé affiche la page « lien plus valable » (identité du produit), sans dire lequel des cas (021-b, CA3).
2. Le jour est celui du Maroc, en entier (« Mercredi 16 décembre ») ; l'heure utilise `time.oneZone` ; navigateur réglé sur `Europe/Paris` : même affichage ; aucun « aujourd'hui » ni « demain ».
3. Réservé et pas commencé : « Je confirme » (plein) et « Annuler le rendez-vous » (contour framboise, croix). Confirmé : seulement « Annuler le rendez-vous ». Annulé, commencé ou passé : aucun bouton « Annuler ». *(« Je confirme » : sous réserve de la question 1 au porteur.)*
4. « Je confirme » a exactement l'effet du bouton du rappel (`CONFIRMED`, `confirmedAt`), par la même fonction serveur que 021-d ; deux envois ne confirment qu'une fois ; sans effet sur un rendez-vous annulé ou commencé.
5. « Annuler le rendez-vous » ouvre une confirmation sur la même page (aussi sans JavaScript, par `?annuler`) ; seul « Oui, annuler » annule. Effets : ceux de « J'annule » dans WhatsApp (statut `CANCELLED` par le client, rappels restants `SKIPPED`, créneau de nouveau libre sur C1), par la même fonction serveur (021-e, CA3) ; aucun message WhatsApp envoyé au client.
6. Test : bouton « Annuler » présent 1 minute avant le début, absent à l'heure de début ; un envoi d'annulation reçu après l'heure de début est refusé avec `clientAppointment.error.started`.
7. Annulé ou passé : « Choisir un autre créneau » mène à `/{slug}` du professionnel.
8. Le nom du professionnel est entier et isolé (`<bdi>`) dans les phrases ; le numéro du professionnel n'apparaît nulle part.
9. Focus : sur la question à l'ouverture de la confirmation ; sur le message de réussite après confirmation ou annulation ; erreurs annoncées (`role="alert"`).
10. À 320 px et police à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement horizontal, boutons atteignables.
11. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, dans les états réservé, confirmé, confirmation ouverte, annulé ; page « lien plus valable » dans l'identité du produit.
12. Page `noindex`, `Cache-Control: private, no-store` ; le jeton n'apparaît dans aucun journal.
13. Rien de la visio à l'étape 5 (ni bouton, ni phrase « lien de la visio »).
14. Langue (S-044) : sans cookie, un rendez-vous pris en arabe s'ouvre en arabe même avec un navigateur réglé en français, et inversement ; avec un cookie de langue, le cookie l'emporte ; le lien de langue de l'en-tête change la langue de la page et pose le cookie. Page « lien plus valable » : cookie, sinon navigateur, sinon les deux langues.

## 9. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

Écrits ici avec des espaces ordinaires ; dans les fichiers JSON, les espaces insécables du français suivent `principes.md` 3.5 (par ex. avant « ? » et « : »).

| Clé | Français | Arabe |
|---|---|---|
| `clientAppointment.pageTitle` *(onglet)* | Votre rendez-vous · {nom} | موعدكم · {nom} |
| `clientAppointment.title` | Votre rendez-vous | موعدكم |
| `clientAppointment.status.booked` | Réservé | محجوز |
| `clientAppointment.status.confirmed` | Confirmé | مؤكَّد |
| `clientAppointment.status.cancelled` | Annulé | ملغى |
| `clientAppointment.status.past` | Passé | انتهى |
| `clientAppointment.question` | Confirmez ce rendez-vous, ou annulez-le si vous n'êtes plus disponible. | أكّدوا هذا الموعد، أو ألغوه إن لم تعودوا متاحين. |
| `clientAppointment.confirm` | Je confirme | أؤكد الموعد |
| `clientAppointment.confirmed` | Merci, votre rendez-vous est confirmé. | شكرًا، تم تأكيد موعدكم. |
| `clientAppointment.cancel` | Annuler le rendez-vous | إلغاء الموعد |
| `clientAppointment.cancelConfirm.question` | Annuler ce rendez-vous ? | إلغاء هذا الموعد؟ |
| `clientAppointment.cancelConfirm.text` | Le créneau sera libéré. L'annulation s'affichera dans l'agenda de {nom}. | سيصبح هذا الوقت متاحًا. وسيظهر الإلغاء في جدول مواعيد {nom}. |
| `clientAppointment.cancelConfirm.yes` | Oui, annuler | نعم، إلغاء الموعد |
| `clientAppointment.cancelConfirm.no` | Non, garder le rendez-vous | لا، الإبقاء على الموعد |
| `clientAppointment.cancelled` | Votre rendez-vous est annulé. L'annulation s'affiche dans l'agenda de {nom}. | تم إلغاء موعدكم. ويظهر الإلغاء في جدول مواعيد {nom}. |
| `clientAppointment.cancelledByPro` | Ce rendez-vous a été annulé par {nom}. | تم إلغاء هذا الموعد من طرف {nom}. |
| `clientAppointment.started` | Votre rendez-vous a commencé. Il ne peut plus être annulé ici : prévenez directement {nom}. | بدأ موعدكم. لم يعد ممكنًا إلغاؤه هنا: أخبروا {nom} مباشرة. |
| `clientAppointment.rebook` | Choisir un autre créneau | اختيار موعد آخر |
| `clientAppointment.sending` | Envoi… | جارٍ الإرسال… |
| `clientAppointment.error.actionFailed` | Votre demande n'a pas pu être envoyée. Vérifiez votre connexion, puis réessayez. | تعذّر إرسال طلبكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة. |
| `clientAppointment.error.alreadyCancelledByPro` | Ce rendez-vous a déjà été annulé par {nom}. | سبق أن أُلغي هذا الموعد من طرف {nom}. |
| `clientAppointment.error.started` | Ce rendez-vous a commencé : il ne peut plus être annulé ici. | بدأ هذا الموعد: لم يعد ممكنًا إلغاؤه هنا. |
| `clientAppointment.linkExpired.pageTitle` *(onglet)* | Lien plus valable · Rendo | رابط غير صالح · روندو |
| `clientAppointment.linkExpired.title` | Ce lien n'est plus valable | هذا الرابط لم يعد صالحًا |
| `clientAppointment.linkExpired.text` | Les liens des rappels ne marchent plus après le rendez-vous. Pour un nouveau rendez-vous, utilisez le lien de réservation de votre professionnel. | لا تعمل روابط التذكيرات بعد انتهاء الموعد. لحجز موعد جديد، استعملوا رابط الحجز الخاص بمن حجزتم عنده. |
| `booking.done.modeInPerson` | *(existant, C3)* À l'adresse convenue avec {nom}. | |
| `booking.chooseSlot.mode.video` / `.inPerson` | *(existants)* Visio / Sur place | |
| `time.oneZone` | *(existant)* {time} (heure du Maroc, GMT) | {time} (بتوقيت المغرب، GMT) |
| lien de langue | *(existant, C1)* العربية / Français | |
| `clientAppointment.myAppointments` *(clé renommée par le PO le 2026-12-19, fiche 027-z)* | *(principes 7 ter, avec le ticket 027-z)* Voir tous mes rendez-vous | عرض جميع مواعيدي |

Correspondance avec les clés prévues par le ticket 021-e : `clientAppointment.title`, `.cancel`, `.cancelConfirm.*`, `.cancelled` repris tels quels ; `.past` devient `.status.past` ; `.linkExpired` devient `.linkExpired.title` et `.text`.

## 10. Questions et points pour l'équipe
- **Porteur — « Je confirme » sur C4** (question 1) : voir la partie 3. *Par défaut : oui*, recommandé par le PO. Si non : on retire le bouton, l'état « Réservé » n'a que « Annuler le rendez-vous » et la phrase devient « Pour confirmer, utilisez le bouton du rappel WhatsApp. »
- **Porteur — « Choisir un autre créneau » après une annulation** (question 2). *Par défaut : oui*, recommandé par le PO (lien vers la page de réservation existante du même professionnel, pas de report).
- ~~PO — textes~~ : **fixés** par le PO le 2026-12-16 ; seul changement, la phrase arabe de la page « lien plus valable » (« من حجزتم عنده » au lieu de « صاحب الموعد », qui pouvait désigner le client lui-même). À faire relire par un locuteur natif.
- ~~PO — langue de la page~~ : **tranché** par le PO le 2026-12-16 (S-044) : cookie, sinon langue du rendez-vous, sinon navigateur (partie 5). **Architecte** : confirmer que la page connaît le rendez-vous avant d'être rendue.
- **Architecte** : la fonction serveur « confirmation par le client » est partagée avec 021-d, comme l'annulation (021-e, CA3).
- **022-d** : la place de « Rejoindre la visio » est réservée (partie 2, point 5) ; le reste se décide dans sa maquette.

## 11. Ce qui n'a pas pu être vérifié
- Rendu dans le navigateur intégré de WhatsApp (Android et iPhone), police système au maximum, mode sombre forcé.
- Contrastes de l'encadré de confirmation dans les trois thèmes (repris des valeurs vérifiées de `themes.md`, non remesurés).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-16 — création (designer).
- 2026-12-16 — version 2 : avis du PO reporté (`docs/revues/2026-12-16-maquettes-etape-5-po.md`) : ordre des langues (S-044) et lien de langue dans l'en-tête des planches ; phrase arabe de la page « lien plus valable » ; bouton arabe « أُلغي الموعد » dans le dessin du rappel (S-042).
