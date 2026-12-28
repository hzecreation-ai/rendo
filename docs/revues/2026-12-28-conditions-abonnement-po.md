# Page « Conditions de l'abonnement » : textes exacts et avis du PO

*2026-12-28, product-owner. Ticket : 059-p. Cadre : décisions 57 à 59 ; règles : `docs/besoins.md`, partie 10. **Statut : T1 à T6 tranchés par le porteur le 2026-12-28, avec les phrases proposées (décision 60).** Seule la phrase `terms` (nouvelles conditions à partir du paiement suivant) ne lui a pas été lue mot pour mot : à lui montrer avec la maquette.*

## 1. À savoir

- **Page** : `/conditions` et `/ar/conditions`, fichier `terms.json`. Mise en page de « Confidentialité », **sans sommaire** : la page est courte. Aucun bouton principal.
- **Repères** : **D** = règle déjà décidée ; **T1** à **T6** = phrase par défaut, à trancher. Ne pas publier la page tant qu'il reste un T sans réponse. Les repères ne s'affichent pas.
- **Aucun prix, aucune coordonnée bancaire, aucun lien ni bouton de paiement** : la page peut s'ouvrir dans l'appli Android (S-083, S-084).
- `{sellerName}` : réglage `PRIVACY_CONTROLLER_NAME`. `{contact}` : réglage `CONTACT_EMAIL`. Mêmes lectures que « Confidentialité » ; jamais dans le dépôt.
- `{date}` : jour de la mise en ligne, écrit comme dans « Confidentialité » (« 25 décembre 2026 », « 25 دجنبر 2026 »). À changer à chaque modification des textes.
- Espaces insécables à poser dans les fichiers JSON (S-038). **Arabe à faire relire** par une personne de langue maternelle avec le reste de l'abonnement ; en priorité « استرداد » (remboursement), « مبلغ تكميلي » (complément), « شروط » (conditions).
- Aucune relecture juridique (choix du porteur du 2026-12-14). Ces textes disent les règles simplement ; ils ne garantissent pas leur valeur en cas de litige.

## 2. Textes de la page

### En-tête et « En bref »

| Clé (`terms.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `pageTitle` | D | Conditions de l'abonnement · Rendo | شروط الاشتراك · روندو |
| `title` | D | Conditions de l'abonnement | شروط الاشتراك |
| `updatedAt` | D | Mise à jour le {date}. | آخر تحديث: {date}. |
| `intro` | D | Cette page s'adresse aux professionnels abonnés à Rendo. Leurs clients ne paient rien à Rendo. | هذه الصفحة موجهة إلى المهنيين المشتركين في Rendo. أما زبائنهم فلا يؤدون أي مبلغ لـ Rendo. |
| `backToSubscription` | D | Retour à votre abonnement | العودة إلى اشتراككم |
| `summary.title` | D | En bref | باختصار |
| `summary.trial` | D | 30 jours gratuits, sans carte bancaire. | 30 يومًا مجانًا، دون بطاقة بنكية. |
| `summary.noRenewal` | D | L'abonnement ne se renouvelle pas tout seul. | لا يتجدد الاشتراك تلقائيًا. |
| `summary.kept` | D | Sans paiement, seules les nouvelles réservations s'arrêtent. | دون أداء، تتوقف الحجوزات الجديدة فقط. |

### Qui vend l'abonnement

| Clé (`terms.section.seller.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | Qui vend l'abonnement | من يبيع الاشتراك |
| `name` | D | L'abonnement à Rendo est vendu par {sellerName}. | الاشتراك في Rendo يبيعه {sellerName}. |
| `contact` | D | Pour toute question, écrivez à {contact}. | لأي سؤال، راسلونا على {contact}. |

### L'essai gratuit

| Clé (`terms.section.trial.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | L'essai gratuit | التجربة المجانية |
| `duration` | D | L'essai dure 30 jours. Tout est ouvert, visio comprise. | تستمر التجربة 30 يومًا. كل شيء متاح، بما في ذلك الفيديو. |
| `start` | D | Il commence quand vous créez votre compte. Si votre compte existait avant l'ouverture de l'abonnement, il commence le jour de cette ouverture. | تبدأ عند إنشاء حسابكم. وإذا كان حسابكم موجودًا قبل إطلاق الاشتراك، فتبدأ يوم إطلاقه. |
| `payEarly` | D | Si vous payez pendant l'essai, vous gardez vos jours gratuits. La visio reste ouverte jusqu'au dernier jour de l'essai. | إذا أديتم خلال التجربة، تحتفظون بأيامكم المجانية. ويبقى الفيديو مفتوحًا إلى آخر يوم من التجربة. |

### Les formules et le paiement

| Clé (`terms.section.plans.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | Les formules et le paiement | الصيغ والأداء |
| `basic` | D | Sans visio : vos clients réservent des rendez-vous sur place. | بدون فيديو: يحجز زبائنكم مواعيد حضورية. |
| `video` | D | Avec visio : vos clients réservent sur place et en visio. | مع الفيديو: يحجز زبائنكم مواعيد حضورية وعبر الفيديو. |
| `duration` | D | Chaque formule se paie pour un mois ou pour un an. Vous dites votre choix en payant. | تُؤدى كل صيغة لشهر واحد أو لسنة كاملة. تخبروننا باختياركم عند الأداء. |
| `method` | D | L'abonnement se règle par virement ou en espèces, en dehors de l'appli. | يُؤدى الاشتراك بتحويل بنكي أو نقدًا، خارج التطبيق. |
| `prices` | D | Les prix et les consignes de paiement vous sont envoyés par e-mail avant la fin de l'essai, puis avant chaque échéance. | نرسل إليكم الأثمان وتعليمات الأداء عبر البريد الإلكتروني قبل نهاية التجربة، ثم قبل كل تاريخ انتهاء. |
| `receipt` | D | Un e-mail confirme chaque paiement noté. Il ne remplace pas une facture. | تؤكد رسالة إلكترونية كل أداء نسجّله. وهي لا تعوّض الفاتورة. |
| `acceptance` | **T6** | En payant, vous acceptez ces conditions. | بأدائكم الاشتراك، تقبلون هذه الشروط. |

### À la fin de votre période

| Clé (`terms.section.end.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | À la fin de votre période | عند نهاية فترتكم |
| `grace` | D | Après la fin de l'essai ou de la période payée, vous avez 7 jours pour payer. Pendant ces 7 jours, rien ne change. | بعد نهاية التجربة أو الفترة المؤداة، لديكم 7 أيام للأداء. خلال هذه الأيام السبعة، لا يتغير أي شيء. |
| `stopped` | D | Sans paiement après ces 7 jours, vos clients ne peuvent plus prendre de nouveau rendez-vous. | إذا لم نتوصل بالأداء بعد هذه الأيام السبعة، لا يعود بإمكان زبائنكم حجز مواعيد جديدة. |
| `kept` | D | Vos rendez-vous déjà pris, leurs rappels et leurs visios sont maintenus. Vous gardez votre agenda, vos clients et vos réglages. | تستمر المواعيد المحجوزة سابقًا وتذكيراتها ومكالمات الفيديو الخاصة بها. وتحتفظون بجدول مواعيدكم وزبائنكم وإعداداتكم. |
| `paidInTime` | D | Si vous payez en avance ou pendant ces 7 jours, la nouvelle période commence à la suite de l'ancienne. | إذا أديتم مسبقًا أو خلال هذه الأيام السبعة، تبدأ الفترة الجديدة مباشرة بعد السابقة. |
| `paidLate` | D | Si vous payez plus tard, elle commence le jour où nous notons votre paiement. Les réservations rouvrent ce jour-là. | إذا أديتم بعد ذلك، تبدأ يوم تسجيل أدائكم. وتُستأنف الحجوزات في اليوم نفسه. |

### Changer de formule

| Clé (`terms.section.change.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | Changer de formule | تغيير الصيغة |
| `next` | D | Vous changez de formule au paiement suivant. La période déjà payée garde la sienne. | تغيّرون الصيغة عند الأداء الموالي. وتحتفظ الفترة المؤداة بصيغتها. |
| `late` | D | Si vous passez à « Sans visio » une fois votre période finie, la visio ferme dès que nous notons votre paiement. | إذا انتقلتم إلى «بدون فيديو» بعد نهاية فترتكم، يُغلق الفيديو بمجرد تسجيل أدائكم. |
| `addVideo` | D | Pour ajouter la visio plus tôt, écrivez-nous. Elle ouvre le jour où nous l'activons, jusqu'à la fin de la période payée. | لإضافة الفيديو قبل ذلك، راسلونا. يُفتح يوم تفعيله، إلى غاية نهاية الفترة المؤداة. |
| `addVideoPrice` | **T3** | Un complément est à régler. Nous vous disons son montant avant d'activer la visio. | يجب أداء مبلغ تكميلي. نخبركم بقيمته قبل تفعيل الفيديو. |
| `ranges` | D | Sans visio, vos plages en visio sont fermées, pas effacées. | بدون فيديو، تُغلق فترات الفيديو دون حذفها. |
| `booked` | D | Les visios déjà réservées sont maintenues. | تبقى مواعيد الفيديو المحجوزة سابقًا قائمة. |
| `bookingDay` | **T1** | C'est le jour où votre client réserve qui compte, pas le jour du rendez-vous. | المعتبر هو اليوم الذي يحجز فيه زبونكم، وليس يوم الموعد. |

### Arrêter, et remboursement

| Clé (`terms.section.stop.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | Arrêter, et remboursement | التوقف واسترداد المبالغ |
| `byYou` | D | Pour arrêter, il suffit de ne plus payer. Vous n'avez rien à résilier. | للتوقف، يكفي عدم الأداء من جديد. لا حاجة إلى أي إجراء لإلغاء الاشتراك. |
| `noRefund` | **T2** | Si vous arrêtez ou supprimez votre compte avant la fin de la période payée, le temps restant n'est pas remboursé. | إذا توقفتم أو حذفتم حسابكم قبل نهاية الفترة المؤداة، لا يُسترد مقابل المدة المتبقية. |
| `mistake` | **T2** | Si vous avez payé deux fois ou par erreur, écrivez-nous : nous vous remboursons. | إذا أديتم مرتين أو عن طريق الخطأ، راسلونا: نعيد إليكم المبلغ. |
| `ourStop` | **T2** | Si nous arrêtons Rendo, nous vous remboursons les jours payés qui restent. | إذا أوقفنا Rendo، نعيد إليكم مقابل الأيام المؤداة المتبقية. |
| `byUs` | **T4** | Nous pouvons arrêter les nouvelles réservations d'un compte en cas d'usage abusif ou illégal. Nous prévenons alors le professionnel par e-mail. Ses rendez-vous déjà pris sont maintenus. | يمكننا إيقاف الحجوزات الجديدة لحساب ما في حالة استعمال مسيء أو غير قانوني. ونُعلم المهني بذلك عبر البريد الإلكتروني. وتبقى مواعيده المحجوزة سابقًا قائمة. |

### Supprimer votre compte

| Clé (`terms.section.delete.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | Supprimer votre compte | حذف حسابكم |
| `effect` | D | Vous pouvez supprimer votre compte à tout moment. Votre abonnement prend alors fin et vos rendez-vous à venir sont annulés. | يمكنكم حذف حسابكم في أي وقت. ينتهي حينها اشتراككم وتُلغى مواعيدكم القادمة. |
| `payments` | D | Nous gardons vos paiements sans votre nom : date, montant, durée, formule et moyen. | نحتفظ بأداءاتكم دون اسمكم: التاريخ والمبلغ والمدة والصيغة وطريقة الأداء. |
| `link` | D | Comment supprimer votre compte | كيف تحذفون حسابكم |

### Si les prix ou ces conditions changent

| Clé (`terms.section.updates.…`) | Repère | Français | Arabe |
|---|---|---|---|
| `title` | D | Si les prix ou ces conditions changent | إذا تغيرت الأثمان أو هذه الشروط |
| `price` | D | Un nouveau prix s'applique seulement aux paiements suivants. Une période déjà payée ne change pas de prix. | يُطبَّق الثمن الجديد على الأداءات الموالية فقط. ولا يتغير ثمن فترة سبق أداؤها. |
| `notice` | **T5** | Nous vous prévenons par e-mail au moins 30 jours avant un changement de prix ou de conditions. | نُعلمكم عبر البريد الإلكتروني قبل 30 يومًا على الأقل من أي تغيير في الأثمان أو الشروط. |
| `terms` | **T5** | Les nouvelles conditions s'appliquent à partir de votre paiement suivant. | تُطبَّق الشروط الجديدة ابتداءً من أدائكم الموالي. |
| `videoAddOn` *(ajouté le 2026-12-28, juste après `terms`)* | complément pour la visio | Régler le complément pour la visio ne change pas les conditions de votre période en cours. | أداء المبلغ التكميلي للفيديو لا يغيّر الشروط المطبقة على فترتكم الحالية. |

### Assemblage

- `plans.basic` et `plans.video` en liste à puces ; le reste en paragraphes d'une à deux phrases, dans l'ordre des tableaux.
- `delete.link` mène à la page existante de suppression de compte, dans la même langue.
- Pied de page : « Confidentialité » (`common.privacy`), « Accueil » (`privacy.footer.home`).
- Réglage du nom ou du contact absent : sa ligne est omise, comme sur « Confidentialité ». En production, les deux sont déjà obligatoires.

## 3. Liens vers la page (CA4)

Tous absents tant que les sept réglages ne sont pas complets (CA3).

| Endroit | Clé | Français | Arabe |
|---|---|---|---|
| Pied de la page de présentation, après « Confidentialité » | `common.terms` | Conditions de l'abonnement | شروط الاشتراك |
| « Votre abonnement », dernière ligne, dans tous les états | `common.terms` | Conditions de l'abonnement | شروط الاشتراك |
| E-mails « abonnement ouvert », relances, grâce, suspension pour impayé : ligne seule, avant la dernière ligne | `email.subscriptionTerms.line` | Avant de payer, lisez les conditions de l'abonnement : {termsUrl} | قبل الأداء، اطلعوا على شروط الاشتراك: {termsUrl} |

- **Depuis « Votre abonnement »** : la page montre `terms.backToSubscription` à la place du logo, comme « Retour aux réglages » sur « Confidentialité ». Destination fixe, jamais lue dans l'adresse. Le lien de langue garde ce retour.
- **Les e-mails sont le lien le plus utile** : c'est là que le professionnel lit les prix et décide de payer. Il s'ajoute au lien vers « Votre abonnement » et remplace, sur ce point, « un seul lien possible » de l'avis du 28/12 (partie 5). Le ticket 059-p doit donc aussi toucher les e-mails : **à ajouter à ses fichiers et à ses tests**.
- **Pas de lien** sur la connexion et l'inscription : le besoin veut la mention de l'essai « sans lien ni prix » (10.6, US-P1).
- **Pas de lien** sur les pages du client ni sur « Confidentialité », qu'il lit aussi : on ne lui parle pas d'abonnement.
- **Google Play** : les règles lues le 2026-12-28 admettent une information sans lien direct vers un paiement (S-083, S-084). Cette page n'en contient aucun. À relire avant la publication, l'accord de Google n'étant jamais garanti.

## 4. Vérifications pour la recette

1. Aucun montant, aucune devise, aucune coordonnée bancaire dans la page, dans les deux langues.
2. Aucun nom ni adresse du vendeur dans le dépôt, les tests ou les captures (valeurs fictives).
3. Les phrases retenues par le porteur remplacent les phrases T ; plus aucun T ouvert.
4. Mêmes règles que « Votre abonnement », les e-mails et `docs/besoins.md`, partie 10.

## 5. Points à trancher par le porteur

« Oui à tout » suffit : les phrases par défaut deviennent alors les textes définitifs.

| N° | Question | Proposition par défaut | Si non |
|---|---|---|---|
| **T1** | La visio se ferme-t-elle selon le jour où le client réserve ? *(question 1 de l'avis « deux formules », toujours ouverte)* | **Oui.** Ce qu'un client a pu réserver a lieu. | Retirer `change.bookingDay` et revoir la règle 6 de 10.3 bis, donc le code. `change.booked` reste vrai (décision 59.5). |
| **T2** | Que rembourses-tu ? | **Rien si le professionnel arrête ou supprime son compte** avant la fin. **Tout** pour un paiement en double ou par erreur. **Les jours restants** si Rendo s'arrête. | Autre choix : rembourser les mois entiers restants d'un abonnement à l'année. Plus rassurant pour vendre à l'année, mais chaque arrêt demande un calcul et un virement. |
| **T3** | Comment annoncer le complément quand tu actives la visio en cours de période ? | **Montant dit avant l'activation**, sans formule de calcul sur la page. | Écrire un calcul (par exemple au prorata des jours), à fixer avec les prix. |
| **T4** | Dans quels cas peux-tu suspendre un compte à la main ? | **Usage abusif ou illégal**, avec un e-mail. Le motif reste interne : l'e-mail existant ne le donne pas. | Préciser d'autres cas. À décider aussi : les jours restants sont-ils remboursés ? Par défaut, la page n'en dit rien et tu juges au cas par cas. |
| **T5** | Quel délai avant un changement de prix ou de conditions ? | **30 jours, par e-mail.** L'appli n'a pas cet e-mail : **tu l'enverrais toi-même**, à chaque professionnel. | Retirer `updates.notice` : les relances donnent le prix en vigueur 7 jours avant l'échéance. Ne pas promettre un délai que tu ne tiendrais pas. |
| **T6** | Payer vaut-il accord sur les conditions ? | **Oui**, dit sur la page, avec le lien dans les e-mails avant le paiement. Pas de case à cocher : rien ne se paie dans l'appli. | Retirer `plans.acceptance`. La page informe seulement, et règle moins bien un désaccord. |

**À savoir pour T2 et T6.** La loi 31-08 protège l'achat « non professionnel » ; à sa lecture, un professionnel abonné pour son activité n'est pas visé, mais le cas du petit indépendant n'a pas été vérifié (S-088). Si elle s'appliquait, elle demanderait un accord exprès et un délai de rétractation de 7 jours (S-089). L'essai gratuit de 30 jours réduit le risque sans le supprimer. Par prudence, je conseille d'accepter un remboursement demandé dans les 7 jours qui suivent un premier paiement, sans l'écrire comme une règle.

**Pas sur la page, volontairement** : comment obtenir une facture (dépend du statut du vendeur, S-086 et S-087), durée de conservation des paiements (à demander au comptable, décision 58.5), garantie de disponibilité du service, tribunal compétent.

Une fois les réponses données : les noter dans `docs/decisions.md`, puis les inscrire dans `docs/besoins.md` (10.8) et `docs/sources.md`.
