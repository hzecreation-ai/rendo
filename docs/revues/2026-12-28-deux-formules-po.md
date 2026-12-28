# Deux formules d'abonnement : textes exacts et avis du PO

*2026-12-28, product-owner. Cadre : décision 59. Règles et exemples : `docs/besoins.md`, 10.3 bis. Complète `docs/revues/2026-12-28-admin-abonnement-po.md` (« l'avis précédent ») et l'emporte là où ils diffèrent. Tout ce qui n'est pas cité ici ne change pas.*

## 1. À savoir

- **Noms** : « Sans visio » et « Avec visio », rien d'autre (ni « Essentiel », ni « Premium »). Arabe : « بدون فيديو » et « مع الفيديو ».
- **Aucun prix** hors des e-mails. Quatre valeurs, montant et devise compris : `{basicMonthlyPrice}`, `{basicYearlyPrice}` (sans visio), `{videoMonthlyPrice}`, `{videoYearlyPrice}` (avec visio). Elles remplacent `{monthlyPrice}` et `{yearlyPrice}`. Maquettes et tests : « [prix] ».
- `{videoEnd}` : dernier jour, compris, où la visio est ouverte. `{videoStart}` : premier jour où elle l'est. `{basicEnd}` : dernier jour sans visio. Dates en entier, avec l'année.
- **Le client ne lit jamais** « formule », « abonnement » ni « la visio est fermée ».
- Espaces insécables et relecture de l'arabe par une personne de langue maternelle : comme dans l'avis précédent. À vérifier en priorité : « صيغة » (formule), « مغلقة » (plage fermée).

## 2. E-mails : ce qui change pour le 059-d (en cours de code)

| E-mail | Change ? | Quoi |
|---|---|---|
| `email.subscriptionOpened` | oui | corps : « visio comprise », prix remplacés par `{plans}` |
| `email.subscriptionReminder` | oui | corps : la ligne des prix devient `{plans}` puis `{plansNote}` |
| `email.subscriptionGrace` | oui | idem |
| `email.subscriptionSuspended` | oui | idem |
| `email.subscriptionPaid` | oui | corps : une ligne `{planLine}` après l'échéance |
| `email.subscriptionSuspendedManually` | **non** | — |
| Tous les objets, toutes les introductions, `.methodTransfer`, `.methodCash`, `.stillClosed` | **non** | — |

Paramètres : les fonctions reçoivent **quatre prix** au lieu de deux ; « paiement reçu » reçoit en plus la phrase de formule à choisir (partie 2.3) et sa date. Aucun e-mail nouveau, aucun changement dans les genres, les jours d'envoi, `eventKey`, la réservation de l'envoi ni l'idempotence.

### 2.1 Bloc commun des prix (nouveau)

| Clé | Français | Arabe |
|---|---|---|
| `email.subscriptionPlans.prices` = `{plans}` | Sans visio (rendez-vous sur place seulement) : {basicMonthlyPrice} pour un mois, ou {basicYearlyPrice} pour un an.<br>Avec visio (sur place et en visio) : {videoMonthlyPrice} pour un mois, ou {videoYearlyPrice} pour un an. | بدون فيديو (مواعيد حضورية فقط): {basicMonthlyPrice} لشهر واحد، أو {basicYearlyPrice} لسنة كاملة.<br>مع الفيديو (حضوريًا وعبر الفيديو): {videoMonthlyPrice} لشهر واحد، أو {videoYearlyPrice} لسنة كاملة. |
| `email.subscriptionPlans.note` = `{plansNote}` | Dites-nous la formule choisie en payant.<br>Sans visio, vos plages en visio seront fermées aux nouvelles réservations. Vos visios déjà réservées auront lieu. | أخبرونا بالصيغة التي اخترتموها عند الأداء.<br>بدون فيديو، ستُغلق فترات الفيديو أمام الحجوزات الجديدة. أما مواعيد الفيديو المحجوزة سابقًا فستتم. |

Une ligne vide avant et après `{plans}`, pour que les quatre prix se lisent d'un coup d'œil. Pas de tableau : l'e-mail est en texte simple.

### 2.2 Corps modifiés

| Clé | Français | Arabe |
|---|---|---|
| `email.subscriptionOpened.body` | Bonjour,<br>{product} passe à l'abonnement.<br>Vous avez 30 jours gratuits, visio comprise, jusqu'au {date}. Rien ne change d'ici là.<br>Ensuite, vous choisirez l'une des deux formules :<br>{plans}<br>Nous vous enverrons les consignes de paiement 7 jours avant cette date.<br>Une question ? Écrivez-nous à {contact}. | مرحبًا،<br>يصبح {product} باشتراك.<br>لديكم 30 يومًا مجانًا، بما فيها الفيديو، إلى غاية {date}. لا يتغير أي شيء قبل ذلك.<br>بعد ذلك، ستختارون إحدى الصيغتين:<br>{plans}<br>سنرسل إليكم تعليمات الأداء قبل 7 أيام من هذا التاريخ.<br>لديكم سؤال؟ راسلونا على {contact}. |
| `email.subscriptionReminder.body` | Bonjour,<br>{intro}<br>Pour continuer, choisissez votre formule :<br>{plans}<br>{plansNote}<br>{instructions}<br>Payer en avance ne vous fait perdre aucun jour.<br>Si vous avez déjà payé, ignorez ce message : nous noterons votre paiement.<br>Une question ? Écrivez-nous à {contact}. | مرحبًا،<br>{intro}<br>للاستمرار، اختاروا صيغتكم:<br>{plans}<br>{plansNote}<br>{instructions}<br>الأداء المسبق لا يُفقدكم أي يوم.<br>إذا سبق لكم الأداء، تجاهلوا هذه الرسالة: سنسجّل أداءكم.<br>لديكم سؤال؟ راسلونا على {contact}. |
| `email.subscriptionGrace.body` | Bonjour,<br>{intro}<br>Nous n'avons pas encore noté de paiement. Vos clients peuvent réserver jusqu'au {graceEnd}.<br>Ensuite, les nouvelles réservations s'arrêteront. Vos rendez-vous déjà pris et leurs rappels seront maintenus.<br>Pour continuer, choisissez votre formule :<br>{plans}<br>{plansNote}<br>{instructions}<br>Si vous avez déjà payé, écrivez-nous à {contact}. | مرحبًا،<br>{intro}<br>لم نسجّل أي أداء بعد. يمكن لزبائنكم الحجز إلى غاية {graceEnd}.<br>بعد ذلك، ستتوقف الحجوزات الجديدة. وستستمر المواعيد المحجوزة سابقًا وتذكيراتها.<br>للاستمرار، اختاروا صيغتكم:<br>{plans}<br>{plansNote}<br>{instructions}<br>إذا سبق لكم الأداء، راسلونا على {contact}. |
| `email.subscriptionSuspended.body` | Bonjour,<br>Nous n'avons pas noté de paiement pour votre abonnement à {product}.<br>Vos clients ne peuvent plus prendre de nouveau rendez-vous. Votre page ne leur dit pas pourquoi.<br>Vos rendez-vous déjà pris et leurs rappels sont maintenus.<br>Pour rouvrir les réservations, choisissez votre formule :<br>{plans}<br>{plansNote}<br>{instructions}<br>Si vous avez déjà payé, écrivez-nous à {contact}. | مرحبًا،<br>لم نسجّل أي أداء لاشتراككم في {product}.<br>لم يعد بإمكان زبائنكم حجز مواعيد جديدة. لا تذكر صفحتكم السبب.<br>المواعيد المحجوزة سابقًا وتذكيراتها مستمرة.<br>لاستئناف الحجوزات، اختاروا صيغتكم:<br>{plans}<br>{plansNote}<br>{instructions}<br>إذا سبق لكم الأداء، راسلونا على {contact}. |
| `email.subscriptionPaid.body` | Bonjour,<br>Nous avons reçu votre paiement : {amount}, {method}, le {receivedDate}.<br>Votre abonnement à {product} est valable jusqu'au {date}.<br>{planLine}<br>Ce message confirme votre paiement. Il ne remplace pas une facture.<br>Une erreur ? Écrivez-nous à {contact}. | مرحبًا،<br>توصلنا بأدائكم: {amount}، {method}، في {receivedDate}.<br>اشتراككم في {product} صالح إلى غاية {date}.<br>{planLine}<br>تؤكد هذه الرسالة أداءكم، ولا تعوّض الفاتورة.<br>هل هناك خطأ؟ راسلونا على {contact}. |

Compte suspendu à la main : `.stillClosed` vient après `{planLine}`.

### 2.3 `{planLine}` de « paiement reçu » : une phrase sur quatre

| Clé (`email.subscriptionPaid.…`) | Quand | Français | Arabe |
|---|---|---|---|
| `.planVideo` | payé avec visio, sauf cas suivant | Formule : avec visio. | الصيغة: مع الفيديو. |
| `.planVideoLater` | payé avec visio, à la suite d'une période sans visio pas encore finie | Formule : avec visio, à partir du {videoStart}. | الصيغة: مع الفيديو، ابتداءً من {videoStart}. |
| `.planBasicLater` | payé sans visio, visio encore ouverte aujourd'hui après l'enregistrement | Formule : sans visio. La visio reste ouverte jusqu'au {videoEnd}. Ensuite, vos plages en visio seront fermées : pensez à vérifier « Vos créneaux ». Vos visios déjà réservées auront lieu. | الصيغة: بدون فيديو. يبقى الفيديو مفتوحًا إلى غاية {videoEnd}. بعد ذلك، ستُغلق فترات الفيديو: يُرجى مراجعة «أوقاتكم المتاحة». أما مواعيد الفيديو المحجوزة سابقًا فستتم. |
| `.planBasicNow` | payé sans visio, visio fermée aujourd'hui | Formule : sans visio. Vos plages en visio sont fermées : pensez à vérifier « Vos créneaux ». Vos visios déjà réservées auront lieu. | الصيغة: بدون فيديو. فترات الفيديو مغلقة: يُرجى مراجعة «أوقاتكم المتاحة». أما مواعيد الفيديو المحجوزة سابقًا فستتم. |

Le choix se calcule comme le reste, après l'enregistrement. L'e-mail ne lit pas les créneaux du professionnel.

## 3. « Votre abonnement »

| Clé | Français | Arabe |
|---|---|---|
| `proSubscription.plan.trial` | La visio est comprise pendant l'essai. | الفيديو مشمول خلال التجربة. |
| `proSubscription.plan.video` | Formule : avec visio. | الصيغة: مع الفيديو. |
| `proSubscription.plan.basic` | Formule : sans visio. Vos clients réservent seulement sur place. | الصيغة: بدون فيديو. يحجز زبائنكم مواعيد حضورية فقط. |
| `proSubscription.plan.videoThenBasic` | Formule : avec visio jusqu'au {videoEnd}, puis sans visio. | الصيغة: مع الفيديو إلى غاية {videoEnd}، ثم بدون فيديو. |
| `proSubscription.plan.basicThenVideo` | Formule : sans visio jusqu'au {basicEnd}, puis avec visio. | الصيغة: بدون فيديو إلى غاية {basicEnd}، ثم مع الفيديو. |
| `proSubscription.plan.addVideo` | Pour ajouter la visio, écrivez-nous à {contact}. | لإضافة الفيديو، راسلونا على {contact}. |
| `proSubscription.howToPay.plans` | Il existe deux formules : sans visio et avec visio. Dites-nous votre choix en payant. | هناك صيغتان: بدون فيديو ومع الفيديو. أخبرونا باختياركم عند الأداء. |

Assemblage, en plus de l'avis précédent :

| État | Ajout |
|---|---|
| Essai, sans paiement | `plan.trial` après `trial.until` |
| Actif | après `active.until` : `plan.video`, `.basic`, `.videoThenBasic` ou `.basicThenVideo`. Seul le **prochain** changement est montré. Pendant l'essai, un paiement sans visio donne `.videoThenBasic` |
| Actif, formule du jour sans visio, aucun retour de la visio déjà payé | `plan.addVideo` juste après `plan.basic` |
| Grâce après un paiement | `plan.video` ou `plan.basic` après `grace.ended` |
| Grâce après l'essai, suspendu | aucune ligne de formule |
| Partout où « Comment payer » s'affiche | `howToPay.plans` après `howToPay.text` |

Toujours ni prix, ni lien, ni bouton. `plan.addVideo` et `howToPay.plans` informent sans mener à un paiement, comme `howToPay.text` (S-083, S-084) ; à relire avec le reste avant la publication sur le Play Store.

## 4. « Vos créneaux » (P3), Réglages, agenda, « Votre lien »

| Clé | Français | Arabe |
|---|---|---|
| `proSlots.week.helpInPerson` *(remplace `.help` sans visio)* | Changez les heures jour par jour. | غيّروا الساعات يومًا بيوم. |
| `proSlots.video.endsOn` *(visio encore ouverte, fin déjà connue)* | Vos clients peuvent réserver en visio jusqu'au {videoEnd}. Ensuite, vos plages en visio seront fermées, pas effacées. | يمكن لزبائنكم الحجز عبر الفيديو إلى غاية {videoEnd}. بعد ذلك، ستُغلق فترات الفيديو دون حذفها. |
| `proSlots.video.closed` *(sans visio, au moins une plage en visio)* | Votre formule est sans visio : vos plages en visio sont fermées. Elles sont gardées et rouvriront si la visio revient. | صيغتكم بدون فيديو: فترات الفيديو مغلقة. نحتفظ بها وستُفتح من جديد إذا عاد الفيديو. |
| `proSlots.video.noInPerson` *(sans visio, aucune plage sur place)* | Vous n'avez aucune plage sur place : vos clients ne peuvent pas réserver pour le moment. | ليست لديكم أي فترة حضورية: لا يمكن لزبائنكم الحجز حاليًا. |
| `proSlots.video.closedTag` *(sur la plage)* | Visio · fermée | فيديو · مغلقة |
| `proSlots.video.toInPerson` *(bouton de la plage)* | Passer sur place | تحويل إلى حضوري |
| `proSlots.video.toInPersonLabel` *(nom lu)* | Passer sur place la plage du {day}, {hours} | تحويل إلى حضوري، فترة {day}، {hours} |
| `proSlots.error.videoClosed` *(059-r, CA3 : page ouverte avant le changement de formule)* | Votre formule est maintenant sans visio. Vos créneaux n'ont pas été enregistrés. Passez sur place, ou retirez, les plages en visio ajoutées ou modifiées, puis enregistrez. | صيغتكم الآن بدون فيديو. لم تُحفظ أوقاتكم. حوّلوا فترات الفيديو التي أضفتموها أو غيّرتموها إلى حضورية، أو احذفوها، ثم احفظوا. |
| `proSettings.slots.hintInPerson` *(remplace `.hint` sans visio)* | Jours et heures | الأيام والساعات |
| `proAgenda.subscriptionBanner.videoEnds` | Vos clients peuvent réserver en visio jusqu'au {videoEnd}. | يمكن لزبائنكم الحجز عبر الفيديو إلى غاية {videoEnd}. |
| `proAgenda.subscriptionBanner.noInPerson` | Vos clients ne peuvent pas réserver : vous n'avez aucune plage sur place. | لا يمكن لزبائنكم الحجز: ليست لديكم أي فترة حضورية. |
| `proAgenda.subscriptionBanner.slotsLink` *(lien de ces deux bandeaux)* | Voir vos créneaux | عرض أوقاتكم المتاحة |

- **P3 sans visio** : pas de choix de mode sur une plage sur place ; « Ajouter une plage » et les propositions rapides créent des plages sur place. « Tout en visio » disparaît ; « Tout sur place » (existant) reste tant qu'il y a une plage en visio fermée. « Retirer » reste.
- `.noInPerson` prend la place de `.closed` ou s'y ajoute si des plages en visio existent : `.closed` d'abord, `.noInPerson` ensuite. Enregistrer reste possible.
- `proSlots.error.videoClosed` s'affiche en haut, saisie gardée ; la page passe alors en « sans visio », et chaque plage en cause est signalée, avec « Passer sur place » et « Retirer ».
- Aucune plage du tout : l'erreur existante `proSlots.error.noRange`.
- **Fin connue** : la visio est ouverte aujourd'hui et une période sans visio déjà payée la suit. Une échéance sans paiement derrière n'annonce rien ici : on ne connaît pas encore son choix.
- « Votre lien », sans visio ni plage sur place : `proLink.bookingsClosed`, existant.
- Compte suspendu : les bandeaux et textes de suspension l'emportent.

## 5. Le client

Aucun texte nouveau.

| Situation | Texte existant |
|---|---|
| Professionnel sans visio, avec des plages sur place | C1 ordinaire, « Sur place » à côté de chaque heure |
| Aucun créneau sur place libre, mais des plages sur place existent | `booking.chooseSlot.noSlot` |
| Aucune plage sur place | page fermée : `booking.closed.*` |
| La visio ferme pendant la réservation | `booking.error.slotUnavailable`, retour au choix du créneau |
| Idem, sans aucune plage sur place | page fermée avec `booking.error.closed` |
| Visio déjà réservée | rien ne change |

## 6. Administration (français seulement)

| Clé | Texte |
|---|---|
| `admin.plan.basic` / `.video` *(liste, choix, fiche)* | Sans visio / Avec visio |
| `admin.record.plan` | Formule : {plan} |
| `admin.record.planThen` | Formule : {plan} jusqu'au {date}, puis {nextPlan} |
| `admin.record.planTrial` *(essai sans paiement)* | Visio comprise pendant l'essai |
| `admin.payment.plan` | Formule |
| `admin.payment.error.plan` | Choisissez la formule. |
| `admin.payment.error.duration` | Choisissez la durée. |
| `admin.payment.error.method` | Choisissez le moyen de paiement. |
| `admin.error.textTooLong` *(note et tous les motifs ; `{max}` = 500 ; sous le champ, saisie gardée)* | Raccourcissez ce texte : {max} caractères au plus. |
| `admin.payment.videoCloses` *(la visio ferme dès l'enregistrement)* | Dès l'enregistrement, ses clients ne pourront plus réserver en visio. Les visios déjà réservées auront lieu. |
| `admin.video.action` | Activer la visio |
| `admin.video.effect` | La visio s'ouvre dès aujourd'hui, jusqu'au {date}. L'échéance ne change pas. Aucun e-mail ne part au professionnel. |
| `admin.video.reasonHelp` | Par exemple : complément réglé en espèces, avec le montant et la date. N'écrivez pas de coordonnées bancaires ici. |
| `admin.video.submit` | Activer la visio jusqu'au {date} |
| `admin.cancelEntry.dueUnchanged` *(annuler une activation, à la place de `.preview`)* | L'échéance ne change pas. État : {status}. |
| `admin.cancelEntry.videoCloses` | Dès l'annulation, ses clients ne pourront plus réserver en visio. Les visios déjà réservées auront lieu. |
| `admin.cancelEntry.emailMayFollow` *(après l'annulation, compte en grâce, suspendu pour impayé ou à 7 jours ou moins de l'échéance)* | Un e-mail sur cette situation peut partir au professionnel dans les minutes qui suivent. Pour corriger une erreur, notez tout de suite la bonne ligne. |

Textes de l'avis précédent **remplacés** :

| Clé | Nouveau texte |
|---|---|
| `admin.entry.payment` | Paiement · 1 mois · sans visio *(ou « 1 an », « avec visio »)* |
| `admin.entry.videoActivated` *(nouvelle, historique et journal)* | Visio activée |
| `admin.opening.field.*` | la date d'ouverture / le prix au mois sans visio / le prix à l'année sans visio / le prix au mois avec visio / le prix à l'année avec visio / les consignes en français / les consignes en arabe |

Textes ajoutés après le découpage (059-k, CA11 et CA12 ; 059-m, CA15) :

| Clé | Texte |
|---|---|
| `admin.opening.suspendedByDate` *(059-k, CA11 ; sous `admin.opening.openSince`)* | {count} comptes sont suspendus pour impayé. Si ce nombre vous surprend, vérifiez la date d'ouverture dans les réglages de l'hébergeur. *(au singulier : « 1 compte est suspendu pour impayé. », même suite)* |
| `admin.opening.prices.title` *(059-k, CA12)* | Prix lus dans les réglages |
| `admin.opening.prices.basic` / `.video` | Sans visio : {monthly} par mois, {yearly} par an / Avec visio : {monthly} par mois, {yearly} par an |
| `admin.opening.prices.missing` *(à la place d'un prix absent ou illisible)* | [à corriger] |
| `admin.payment.error.amountTooHigh` *(059-m, CA15)* | Indiquez un montant de 100 000 DH au plus. |

- `admin.opening.suspendedByDate` reste affiché tant qu'un compte est suspendu pour impayé, même longtemps après l'ouverture : c'est une information, pas une erreur (ni rouge, ni `role="alert"`).
- Prix toujours avec deux décimales et « DH » : un prix saisi en dirhams au lieu de centimes se voit alors cent fois trop petit. Avec un prix « [à corriger] », `admin.opening.missing` le nomme aussi.

- Aperçu d'un paiement, d'une prolongation ou d'une annulation : sous la ligne de l'échéance, `admin.record.plan` ou `.planThen`, calculé **après** l'action. Prolongation pendant l'essai, sans paiement : `admin.record.planTrial`.
- Journal et historique d'une activation : « Visio activée », puis « Sans visio → Avec visio » (noms de `admin.plan.*`). Son annulation : « Ligne annulée », puis « Avec visio → Sans visio ».
- Situation changée depuis l'affichage : `admin.error.changed` (avis précédent, 7.1), le même texte pour un paiement, une prolongation, une activation de la visio et une annulation. L'écran montre alors la nouvelle situation.
- L'écran « Noter un paiement » demande la formule en premier ; ni formule, ni durée, ni moyen n'est coché d'avance ; le montant reste vide tant que formule et durée ne sont pas choisies.

## 7. Page « Confidentialité » et conditions

| Clé | Français | Arabe |
|---|---|---|
| `privacy.section.data.pro.subscription` | Votre abonnement : ses dates, votre formule, vos paiements (date, montant, virement ou espèces). Rendo ne garde pas vos coordonnées bancaires. | اشتراككم: تواريخه، وصيغته، وأداءاتكم (التاريخ والمبلغ، بتحويل بنكي أو نقدًا). لا يحتفظ Rendo ببياناتكم البنكية. |
| `privacy.section.retention.subscription` | Les paiements d'abonnement : après la suppression du compte, nous gardons seulement leur date, leur montant, leur durée, leur formule et leur moyen, sans votre nom. | أداءات الاشتراك: بعد حذف الحساب، نحتفظ فقط بتاريخها ومبلغها ومدتها وصيغتها وطريقتها، دون اسمكم. |

La page « Conditions de l'abonnement » (059-p) dira : les deux formules, la visio comprise pendant l'essai, le changement au paiement suivant, les visios réservées maintenues.

## 8. Maquettes à compléter par le designer
- P3 sans visio : plage fermée, « Passer sur place », aucune plage sur place, fin annoncée. **Écran nouveau dans ses états, à valider par le porteur avant le code.**
- A2 à A4 : formule dans la liste et la fiche, choix dans « Noter un paiement », écran « Activer la visio ».
- P12 et agenda : lignes et bandeaux ajoutés.

## 9. Questions pour le porteur

1. **La visio se ferme-t-elle selon le jour où le client réserve, ou le jour du rendez-vous ?** *Proposition : le jour où il réserve.* Un client qui a pu réserver a toujours sa visio. En contrepartie, des visios peuvent avoir lieu jusqu'à 30 jours après le passage à « Sans visio ».
2. **Où noter le complément payé quand tu actives la visio en cours de période ?** *Proposition : dans le motif, avec le montant.* L'écran reste simple, mais ce montant n'entre pas dans les paiements enregistrés, et le motif s'efface avec le compte : la trace comptable est ta facture ou ton reçu.
