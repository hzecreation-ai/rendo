# Administration et abonnement : textes exacts et avis du PO

*2026-12-28, product-owner. **Statut : à valider par le porteur.** Cadre : décision 57. Besoin et règles : `docs/besoins.md`, partie 10. Sources : `docs/sources.md`, S-083 à S-091.*

## 1. À savoir pour le designer et le développeur

- **Administration : français seulement**, le porteur en est le seul utilisateur. Ses textes ne passent pas par une traduction arabe (partie 7).
- **Arabe : à faire relire par une personne de langue maternelle** avant l'ouverture de l'abonnement (même règle que la décision 55). Mots à vérifier en priorité : « اشتراك » (abonnement), « الأداء » (paiement, usage marocain), « تحويل بنكي » (virement), « نقدًا » (espèces).
- Les espaces insécables du français (S-038) sont à poser dans les fichiers JSON ; ici, espaces ordinaires.
- **Dates** : jour, mois et année en entier (« 4 février 2027 », « 4 فبراير 2027 »). Jamais « dans 3 jours » ni « demain » : un e-mail se lit parfois tard (même raison que S-018).
- **Aucun prix inventé** : `{monthlyPrice}` et `{yearlyPrice}` viennent des réglages, montant et devise compris (« … DH », « … درهم »). Dans les maquettes : « [prix] ».
- `{instructions}` : texte saisi par le porteur, dans la langue de l'e-mail. Dans les maquettes et captures : « [consignes de paiement] », jamais de coordonnées bancaires, même fausses.
- `{contact}` : adresse de contact déjà utilisée par la page « Confidentialité ». Sur « Votre abonnement », elle est écrite en texte, sans lien.
- `{graceEnd}` = échéance + 7 jours, dernier jour où un client peut réserver.
- « Votre abonnement », et non « Mon abonnement » : même forme que « Votre compte » et « Votre lien ».

## 2. Page « Votre abonnement » et Réglages

| Clé | Français | Arabe |
|---|---|---|
| `proSettings.subscription.label` | Votre abonnement | اشتراككم |
| `proSubscription.pageTitle` | Votre abonnement · Rendo | اشتراككم · روندو |
| `proSubscription.title` | Votre abonnement | اشتراككم |
| `proSubscription.status.trial` | Essai gratuit | تجربة مجانية |
| `proSubscription.status.active` | Actif | مفعّل |
| `proSubscription.status.grace` | Paiement attendu | في انتظار الأداء |
| `proSubscription.status.suspended` | Réservations arrêtées | الحجوزات متوقفة |
| `proSubscription.trial.until` | Votre essai gratuit dure jusqu'au {date}. | تستمر تجربتكم المجانية إلى غاية {date}. |
| `proSubscription.trial.next` | Pour continuer ensuite, il faudra régler votre abonnement. | للاستمرار بعد ذلك، يجب أداء اشتراككم. |
| `proSubscription.active.until` | Votre abonnement est valable jusqu'au {date}. | اشتراككم صالح إلى غاية {date}. |
| `proSubscription.active.next` | Il ne se renouvelle pas tout seul. | لا يتجدد تلقائيًا. |
| `proSubscription.grace.trialEnded` | Votre essai gratuit a pris fin le {date}. | انتهت تجربتكم المجانية في {date}. |
| `proSubscription.grace.ended` | Votre abonnement a pris fin le {date}. | انتهى اشتراككم في {date}. |
| `proSubscription.grace.next` | Vos clients peuvent encore réserver jusqu'au {graceEnd}. Sans paiement d'ici là, les nouvelles réservations s'arrêteront. | يمكن لزبائنكم الحجز إلى غاية {graceEnd}. إذا لم نتوصل بالأداء قبل ذلك، ستتوقف الحجوزات الجديدة. |
| `proSubscription.suspended.text` | Vos clients ne peuvent plus prendre de nouveau rendez-vous. | لم يعد بإمكان زبائنكم حجز مواعيد جديدة. |
| `proSubscription.suspended.kept` | Vos rendez-vous déjà pris et leurs rappels sont maintenus. Vous gardez votre agenda et vos clients. | المواعيد المحجوزة سابقًا وتذكيراتها مستمرة. وتحتفظون بجدول مواعيدكم وزبائنكم. |
| `proSubscription.suspended.reopen` | Les réservations reprendront dès que nous aurons noté votre paiement. | ستُستأنف الحجوزات بمجرد تسجيل أدائكم. |
| `proSubscription.suspended.manual` | Pour en parler avec nous, écrivez à {contact}. | للتواصل معنا بهذا الشأن، راسلونا على {contact}. |
| `proSubscription.howToPay.title` | Comment payer | كيفية الأداء |
| `proSubscription.howToPay.text` | L'abonnement se règle par virement ou en espèces, en dehors de l'appli. | يُؤدى الاشتراك بتحويل بنكي أو نقدًا، خارج التطبيق. |
| `proSubscription.howToPay.before` | Vous recevrez les consignes par e-mail, à {email}, 7 jours avant cette date. | ستتوصلون بالتعليمات عبر البريد الإلكتروني، على {email}، قبل 7 أيام من هذا التاريخ. |
| `proSubscription.howToPay.sent` | Les consignes sont dans l'e-mail envoyé à {email}. | التعليمات موجودة في الرسالة المرسلة إلى {email}. |
| `proSubscription.howToPay.contact` | Une question ? Écrivez-nous à {contact}. | لديكم سؤال؟ راسلونا على {contact}. |
| `proSubscription.error.loadFailed` | Votre abonnement n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض اشتراككم. أعيدوا المحاولة بعد قليل. |

Assemblage :

| État | Textes, dans l'ordre |
|---|---|
| Essai | `trial.until`, `trial.next`, `howToPay.title`, `.text`, `.before` (ou `.sent` dès l'échéance − 7 jours), `.contact` |
| Actif | `active.until`, `active.next`, puis « Comment payer » comme en essai |
| Grâce | `grace.trialEnded` ou `grace.ended`, `grace.next`, `howToPay.title`, `.text`, `.sent`, `.contact` |
| Suspendu, impayé | `suspended.text`, `suspended.kept`, `suspended.reopen`, `howToPay.title`, `.text`, `.sent`, `.contact` |
| Suspendu à la main | `suspended.text`, `suspended.kept`, `suspended.manual`, **sans** « Comment payer » |

`howToPay.sent` ne s'affiche que si un e-mail avec les consignes est bien parti pour cette échéance ; sinon, seul `howToPay.contact` reste (on n'annonce pas un envoi qui n'a pas eu lieu, S-046).

## 3. Agenda, lien, inscription, suppression du compte

| Clé | Français | Arabe |
|---|---|---|
| `proAgenda.subscriptionBanner.trial` | Votre essai gratuit dure jusqu'au {date}. | تستمر تجربتكم المجانية إلى غاية {date}. |
| `proAgenda.subscriptionBanner.active` | Votre abonnement est valable jusqu'au {date}. | اشتراككم صالح إلى غاية {date}. |
| `proAgenda.subscriptionBanner.grace` | Paiement attendu : vos clients peuvent réserver jusqu'au {graceEnd}. | في انتظار الأداء: يمكن لزبائنكم الحجز إلى غاية {graceEnd}. |
| `proAgenda.subscriptionBanner.suspended` | Vos clients ne peuvent plus prendre de nouveau rendez-vous. | لم يعد بإمكان زبائنكم حجز مواعيد جديدة. |
| `proAgenda.subscriptionBanner.link` | Voir votre abonnement | عرض اشتراككم |
| `proLink.bookingsClosed` | Vos clients ne peuvent pas réserver avec ce lien pour le moment. | لا يمكن لزبائنكم الحجز بهذا الرابط حاليًا. |
| `proLogin.trialNotice` | 30 jours gratuits, sans carte bancaire. Ensuite, Rendo est sur abonnement. | 30 يومًا مجانًا، دون بطاقة بنكية. بعد ذلك، يصبح Rendo باشتراك. |
| `proAccount.deleteConfirm.subscription` | Votre abonnement, valable jusqu'au {date}, prendra fin. | سينتهي اشتراككم الصالح إلى غاية {date}. |

`proAccount.deleteConfirm.subscription` : seulement si l'abonnement est actif. `proLogin.trialNotice` : seulement une fois l'abonnement ouvert.

## 4. Le client, chez un professionnel suspendu

| Clé | Français | Arabe |
|---|---|---|
| `booking.closed.pageTitle` | {name} · Prendre rendez-vous | {name} · حجز موعد |
| `booking.closed.title` | Pas de nouveau rendez-vous en ligne | لا مواعيد جديدة عبر الإنترنت |
| `booking.closed.text` | {name} ne prend pas de nouveau rendez-vous en ligne pour le moment. | لا يمكن حاليًا حجز موعد جديد عبر الإنترنت مع {name}. |
| `booking.closed.existing` | Vous avez déjà un rendez-vous ? Il ne change pas. | لديكم موعد محجوز؟ لم يتغير شيء. |
| `booking.error.closed` | {name} ne prend plus de nouveau rendez-vous en ligne pour le moment. Votre réservation n'a pas été enregistrée. | لم يعد من الممكن حاليًا حجز موعد جديد مع {name} عبر الإنترنت. لم يُسجَّل حجزكم. |

- Pas de « Revenez plus tard » : on ne sait pas si les réservations rouvriront.
- Pas de bouton principal. Le lien discret « Mes rendez-vous » du bas de page reste, comme sur C1.
- L'aperçu du lien partagé ne change pas : il ne doit rien révéler.

## 5. E-mails au professionnel

Texte simple, comme les codes de connexion. `{product}` = nom du produit. Un seul lien possible, vers « Votre abonnement » ; aucun lien de paiement.

### `email.subscriptionOpened` (comptes existants, jour de l'ouverture)
| Clé | Français | Arabe |
|---|---|---|
| `.subject` | {product} : votre essai gratuit jusqu'au {date} | {product}: تجربتكم المجانية إلى غاية {date} |
| `.body` | Bonjour,<br>{product} passe à l'abonnement.<br>Vous avez 30 jours gratuits, jusqu'au {date}. Rien ne change d'ici là.<br>Ensuite, l'abonnement coûte {monthlyPrice} par mois ou {yearlyPrice} par an.<br>Nous vous enverrons les consignes de paiement 7 jours avant cette date.<br>Une question ? Écrivez-nous à {contact}. | مرحبًا،<br>يصبح {product} باشتراك.<br>لديكم 30 يومًا مجانًا، إلى غاية {date}. لا يتغير أي شيء قبل ذلك.<br>بعد ذلك، ثمن الاشتراك هو {monthlyPrice} في الشهر أو {yearlyPrice} في السنة.<br>سنرسل إليكم تعليمات الأداء قبل 7 أيام من هذا التاريخ.<br>لديكم سؤال؟ راسلونا على {contact}. |

### `email.subscriptionReminder` (échéance − 7 jours et échéance − 1 jour)
| Clé | Français | Arabe |
|---|---|---|
| `.subjectTrial` | Votre essai gratuit prend fin le {date} | تنتهي تجربتكم المجانية في {date} |
| `.subjectActive` | Votre abonnement prend fin le {date} | ينتهي اشتراككم في {date} |
| `.introTrial` | Votre essai gratuit de {product} prend fin le {date}. | تنتهي تجربتكم المجانية في {product} في {date}. |
| `.introActive` | Votre abonnement à {product} prend fin le {date}. | ينتهي اشتراككم في {product} في {date}. |
| `.body` | Bonjour,<br>{intro}<br>Pour continuer : {monthlyPrice} pour un mois, ou {yearlyPrice} pour un an.<br>{instructions}<br>Payer en avance ne vous fait perdre aucun jour.<br>Si vous avez déjà payé, ignorez ce message : nous noterons votre paiement.<br>Une question ? Écrivez-nous à {contact}. | مرحبًا،<br>{intro}<br>للاستمرار: {monthlyPrice} لشهر واحد، أو {yearlyPrice} لسنة كاملة.<br>{instructions}<br>الأداء المسبق لا يُفقدكم أي يوم.<br>إذا سبق لكم الأداء، تجاهلوا هذه الرسالة: سنسجّل أداءكم.<br>لديكم سؤال؟ راسلونا على {contact}. |

### `email.subscriptionGrace` (échéance + 1 jour)
| Clé | Français | Arabe |
|---|---|---|
| `.subject` | Vos clients peuvent réserver jusqu'au {graceEnd} | يمكن لزبائنكم الحجز إلى غاية {graceEnd} |
| `.introTrial` | Votre essai gratuit de {product} a pris fin le {date}. | انتهت تجربتكم المجانية في {product} في {date}. |
| `.introActive` | Votre abonnement à {product} a pris fin le {date}. | انتهى اشتراككم في {product} في {date}. |
| `.body` | Bonjour,<br>{intro}<br>Nous n'avons pas encore noté de paiement. Vos clients peuvent réserver jusqu'au {graceEnd}.<br>Ensuite, les nouvelles réservations s'arrêteront. Vos rendez-vous déjà pris et leurs rappels seront maintenus.<br>Pour continuer : {monthlyPrice} pour un mois, ou {yearlyPrice} pour un an.<br>{instructions}<br>Si vous avez déjà payé, écrivez-nous à {contact}. | مرحبًا،<br>{intro}<br>لم نسجّل أي أداء بعد. يمكن لزبائنكم الحجز إلى غاية {graceEnd}.<br>بعد ذلك، ستتوقف الحجوزات الجديدة. وستستمر المواعيد المحجوزة سابقًا وتذكيراتها.<br>للاستمرار: {monthlyPrice} لشهر واحد، أو {yearlyPrice} لسنة كاملة.<br>{instructions}<br>إذا سبق لكم الأداء، راسلونا على {contact}. |

### `email.subscriptionSuspended` (échéance + 8 jours)
| Clé | Français | Arabe |
|---|---|---|
| `.subject` | Les nouvelles réservations sont arrêtées | توقفت الحجوزات الجديدة |
| `.body` | Bonjour,<br>Nous n'avons pas noté de paiement pour votre abonnement à {product}.<br>Vos clients ne peuvent plus prendre de nouveau rendez-vous. Votre page ne leur dit pas pourquoi.<br>Vos rendez-vous déjà pris et leurs rappels sont maintenus.<br>Pour rouvrir les réservations : {monthlyPrice} pour un mois, ou {yearlyPrice} pour un an.<br>{instructions}<br>Si vous avez déjà payé, écrivez-nous à {contact}. | مرحبًا،<br>لم نسجّل أي أداء لاشتراككم في {product}.<br>لم يعد بإمكان زبائنكم حجز مواعيد جديدة. لا تذكر صفحتكم السبب.<br>المواعيد المحجوزة سابقًا وتذكيراتها مستمرة.<br>لاستئناف الحجوزات: {monthlyPrice} لشهر واحد، أو {yearlyPrice} لسنة كاملة.<br>{instructions}<br>إذا سبق لكم الأداء، راسلونا على {contact}. |

### `email.subscriptionSuspendedManually`
| Clé | Français | Arabe |
|---|---|---|
| `.subject` | Les nouvelles réservations sont arrêtées | توقفت الحجوزات الجديدة |
| `.body` | Bonjour,<br>Nous avons arrêté les nouvelles réservations sur votre page {product}.<br>Vos rendez-vous déjà pris et leurs rappels sont maintenus.<br>Pour en parler avec nous, écrivez à {contact}. | مرحبًا،<br>أوقفنا الحجوزات الجديدة على صفحتكم في {product}.<br>المواعيد المحجوزة سابقًا وتذكيراتها مستمرة.<br>للتواصل معنا بهذا الشأن، راسلونا على {contact}. |

### `email.subscriptionPaid`
| Clé | Français | Arabe |
|---|---|---|
| `.subject` | Paiement reçu : votre abonnement jusqu'au {date} | توصلنا بأدائكم: اشتراككم صالح إلى غاية {date} |
| `.methodTransfer` | par virement | بتحويل بنكي |
| `.methodCash` | en espèces | نقدًا |
| `.body` | Bonjour,<br>Nous avons reçu votre paiement : {amount}, {method}, le {receivedDate}.<br>Votre abonnement à {product} est valable jusqu'au {date}.<br>Ce message confirme votre paiement. Il ne remplace pas une facture.<br>Une erreur ? Écrivez-nous à {contact}. | مرحبًا،<br>توصلنا بأدائكم: {amount}، {method}، في {receivedDate}.<br>اشتراككم في {product} صالح إلى غاية {date}.<br>تؤكد هذه الرسالة أداءكم، ولا تعوّض الفاتورة.<br>هل هناك خطأ؟ راسلونا على {contact}. |

Si le compte est suspendu à la main au moment du paiement, la ligne « Votre abonnement… » est suivie de `.stillClosed` : « Les nouvelles réservations restent arrêtées : écrivez-nous à {contact}. » / « تبقى الحجوزات الجديدة متوقفة: راسلونا على {contact}. »

## 6. Page « Confidentialité » (à publier avec l'ouverture)

| Clé | Français | Arabe |
|---|---|---|
| `privacy.section.data.pro.subscription` | Votre abonnement : ses dates, vos paiements (date, montant, virement ou espèces). Rendo ne garde pas vos coordonnées bancaires. | اشتراككم: تواريخه، وأداءاتكم (التاريخ والمبلغ، بتحويل بنكي أو نقدًا). لا يحتفظ Rendo ببياناتكم البنكية. |
| `privacy.section.purposes.subscription` | Suivre l'abonnement du professionnel et lui écrire à ce sujet. | تتبع اشتراك المهني ومراسلته بشأنه. |
| `privacy.section.data.pro.admin` | Pour suivre votre abonnement, nous utilisons un écran qui montre vos coordonnées, le nombre de vos messages et vos minutes de visio. Il ne montre ni vos clients ni vos rendez-vous. | لتتبع اشتراككم، نستعمل شاشة تُظهر معلومات الاتصال بكم وعدد رسائلكم ودقائق الفيديو. ولا تُظهر زبائنكم ولا مواعيدكم. |
| `privacy.section.recipients.resend.dataWithSubscription` | L'adresse e-mail, pour envoyer un code de connexion et, au professionnel, les messages sur son abonnement. | البريد الإلكتروني، لإرسال رمز الدخول، وكذلك الرسائل المتعلقة بالاشتراك إلى المهني. |
| `privacy.section.retention.subscription` | Les paiements d'abonnement : après la suppression du compte, nous gardons seulement leur date, leur montant, leur durée et leur moyen, sans votre nom. | أداءات الاشتراك: بعد حذف الحساب، نحتفظ فقط بتاريخها ومبلغها ومدتها وطريقتها، دون اسمكم. |

`privacy.section.retention.2` (« Tout est alors effacé dans l'heure ») et `proAccount.deleteConfirm.erase` restent vrais avec ce choix : plus rien ne se rattache à la personne. Si le porteur choisit de garder les paiements avec le nom, ces deux textes sont à réécrire. La fiche « Sécurité des données » du Play Store (`docs/play-store/securite-des-donnees.md`) est à revoir aussi : elle dit qu'aucune information financière n'est demandée.

## 7. Administration (français seulement)

| Clé | Texte |
|---|---|
| `admin.list.title` | Professionnels |
| `admin.list.search` | Nom, e-mail ou numéro |
| `admin.list.empty` | Aucun professionnel pour le moment. |
| `admin.list.noResult` | Aucun professionnel ne correspond. |
| `admin.status.notOpen` / `.trial` / `.active` / `.grace` / `.suspendedUnpaid` / `.suspendedManual` / `.deleting` | Pas encore ouvert / Essai / Actif / En grâce / Suspendu (impayé) / Suspendu à la main / En suppression |
| `admin.record.dueDate` | Échéance : {date} |
| `admin.record.suspendsOn` | Suspension le {date} à 0 h |
| `admin.record.counters` | Messages WhatsApp, minutes de visio (par participant) |
| `admin.record.emailFailed` | E-mail non envoyé : {email}, le {date} |
| `admin.payment.action` | Noter un paiement |
| `admin.payment.duration` | Durée : 1 mois / 1 an |
| `admin.payment.amount` | Montant reçu (DH) |
| `admin.payment.method` | Moyen : Virement / Espèces |
| `admin.payment.receivedOn` | Reçu le |
| `admin.payment.note` | Note (facultatif) |
| `admin.payment.noteHelp` | N'écrivez pas de coordonnées bancaires ici. |
| `admin.payment.preview` | Échéance : {before} → {after}. État : {status}. |
| `admin.payment.manualWarning` | Ce compte est suspendu à la main. Le paiement ne rouvrira pas les réservations. |
| `admin.payment.submit` | Enregistrer le paiement |
| `admin.payment.error.amount` | Indiquez un montant supérieur à 0. |
| `admin.payment.error.future` | La date de réception ne peut pas être dans le futur. |
| `admin.payment.error.tooEarly` | La date de réception est antérieure à la création du compte. |
| `admin.cancelEntry.action` | Annuler cette ligne |
| `admin.cancelEntry.preview` | L'échéance reviendra au {date}. État : {status}. |
| `admin.cancelEntry.suspends` | Ce compte sera suspendu aussitôt. |
| `admin.cancelEntry.submit` | Oui, annuler la ligne |
| `admin.extend.action` / `.days` / `.submit` | Prolonger / Nombre de jours (1 à 365) / Prolonger jusqu'au {date} |
| `admin.suspend.action` | Suspendre |
| `admin.suspend.effect` | Plus de nouvelles réservations. Les rendez-vous déjà pris et leurs rappels sont maintenus. Le professionnel est prévenu par e-mail, sans le motif. |
| `admin.suspend.submit` | Oui, suspendre |
| `admin.reactivate.action` | Réactiver |
| `admin.reactivate.stillUnpaid` | Ce compte restera suspendu pour impayé. Notez un paiement ou prolongez-le. |
| `admin.reason` / `admin.reason.required` | Motif (visible ici seulement) / Indiquez un motif. |
| `admin.opening.notOpen` | L'abonnement n'est pas encore ouvert : aucun essai ne court. |
| `admin.opening.missing` | Pour l'ouvrir, il manque : {fields}. |
| `admin.opening.openSince` | Abonnement ouvert depuis le {date}. |
| `admin.record.deleting` | Compte en cours de suppression : aucune action possible. |

## 8. Points à accorder avec l'ADR 010

Lue le 2026-12-28 dans sa version proposée. Le besoin suit déjà l'ADR sur les compteurs et sur les réglages chez l'hébergeur. Restent, côté architecte :

1. **Prolonger, suspendre à la main et réactiver** ne sont pas dans le modèle de données.
2. **Paiement reçu pendant la grâce mais noté après** : la période suit l'ancienne échéance (`receivedOn` départage), et non le jour de la saisie.
3. **Jour de référence** pour les mois courts : 31 janvier, 28 février, puis 31 mars, et non 28 mars.
4. **Annulation** limitée à la dernière ligne non annulée.
5. **Client chez un professionnel suspendu** : textes propres (partie 4), et non « aucun créneau libre pour le moment. Revenez un peu plus tard », qui ferait revenir pour rien.
6. **Appli Android** : l'ADR prévoit une page plus complète dans le navigateur ; le PO propose une page unique (question 1).
7. **Consignes de paiement** : un réglage par langue.

## 9. Questions pour le porteur

Chaque question a une proposition par défaut ; « oui à tout » suffit.

1. **La page « Votre abonnement » est-elle la même partout, sans prix ni coordonnées bancaires ?** Google interdit de mener vers un autre paiement depuis l'appli Android. Il admet une information sans lien. *Proposition : oui. Prix et consignes partent par e-mail.* L'autre choix, une page complète dans le navigateur et réduite dans l'appli, fait deux versions à tenir et risque un refus si la détection échoue.
2. **Qui fait les factures ?** Leurs mentions et la TVA dépendent du statut de ta structure, que l'équipe ne connaît pas. *Proposition : hors de l'appli au début, avec ton comptable ; l'appli confirme seulement le paiement.*
3. **Quand démarre l'essai des comptes existants ?** *Proposition : le jour où tu ouvres l'abonnement, une fois les prix saisis. Avant, tout reste gratuit et sans compte à rebours.*
4. **Faut-il une page « Conditions de l'abonnement » avant d'ouvrir ?** Elle ne figure pas dans la décision 57. La loi 31-08 ne semble pas viser un achat professionnel, mais sans texte écrit, rien ne règle un désaccord (remboursement, arrêt en cours d'année). *Proposition : oui, une page courte, dans un ticket à part, sans bloquer le reste.*
5. **Que garde-t-on des paiements d'un compte supprimé ?** *Proposition : date, montant, durée et moyen, sans le nom. La promesse « tout est effacé dans l'heure » reste vraie ; les factures gardent le nom de leur côté.*
