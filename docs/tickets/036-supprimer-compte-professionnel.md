# Ticket 036 — Supprimer son compte de professionnel (depuis l'appli et par un lien web)

- **Statut** : en revue
- **Taille** : M
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 018, 021-c (message d'annulation au client), 034 (écran P11) ; maquettes de la confirmation sur P11 et de la page `/suppression-compte` validées (2026-12-18, décision 50) ; pour publier la page publique seulement : adresse de contact (en attente, ticket 037) et durée des sauvegardes (CA8)
- **Besoins** : décision 20.3 (« le professionnel [...] supprime son compte ») ; exigence de Google Play (suppression depuis l'appli **et** depuis un lien web, avis du PO, S-013) ; loi 09-08, droit d'effacement ; architecture parties 5.5, 6.1, 7.0, 9.3
- **Recette PO** : requise (textes, règle pour les rendez-vous à venir, page web)
- **Branche** : `feature/036-supprimer-compte-professionnel`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). Google Play l'exige pour publier une appli où l'on crée un compte ; désactiver ou « geler » le compte ne suffit pas (avis du PO).

## Objectif
Depuis « Votre compte », le professionnel supprime son compte après une confirmation qui redit l'effet. Ses clients qui ont un rendez-vous à venir sont prévenus par le message WhatsApp d'annulation habituel, puis toutes ses données sont effacées. Une page web publique explique comment demander la suppression.

## Critères d'acceptation
- [ ] CA1 : action secondaire « Supprimer mon compte » en bas de P11 ; confirmation qui dit l'effet (nombre de rendez-vous à venir annulés, clients prévenus par WhatsApp, effacement définitif) ; jamais en un seul clic.
- [ ] CA2 : premier temps, dans une seule transaction : `Professional.deletionRequestedAt` posé ; rendez-vous à venir annulés par le professionnel (mêmes effets qu'au ticket 018 : rappels `SKIPPED`, message `CANCELLED_BY_PROFESSIONAL` planifié) ; toutes les sessions supprimées ; abonnements aux notifications supprimés.
- [ ] CA3 : pendant la suppression : connexion refusée avec un message clair ; `/{slug}` répond « introuvable » ; liens personnels des rendez-vous → « lien expiré ».
- [ ] CA4 : second temps, par la tâche planifiée : effacement de `User`, `Account`, `Session`, `Verification` liées, `Professional` et, en cascade, créneaux, clients, rendez-vous, messages, liens, compteurs ; dès que les messages d'annulation de ce professionnel ne sont plus `PLANNED`, et **au plus tard 1 heure** après la demande. Test avec horloge simulée.
- [ ] CA5 : après l'effacement, une nouvelle inscription avec la même adresse e-mail crée un compte neuf, sans aucune donnée ancienne.
- [ ] CA6 : page publique `/suppression-compte` (identité du produit, `fr` et `ar`) : comment supprimer son compte depuis l'appli, ce qui est effacé et quand, et comment demander l'aide du produit si l'on n'a plus accès à son compte (contact de la page de confidentialité, ticket 037) ; son adresse est notée dans `docs/deploiement.md` pour la fiche du Play Store (ticket 026).
- [ ] CA7 : seul le professionnel connecté peut demander la suppression de son propre compte ; double envoi → un seul effet.
- [ ] CA8 : journaux sans donnée personnelle ; aucune copie gardée hors des sauvegardes de l'hébergeur (durée de ces sauvegardes notée pour la page de confidentialité).
- [ ] CA9 : tests automatiques (deux temps, cascade, cloisonnement, Playwright `fr` et `ar`, axe dans les trois thèmes pour P11 et dans l'identité du produit pour la page web) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) pour P11 : 6 captures en matrice réduite, axe dans chaque thème ; bouton qui détruit bien distinct, en particulier dans le thème A
- [x] Identité du produit pour `/suppression-compte`
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande envoyée deux fois
- [x] États vide, chargement, erreur : aucun rendez-vous à venir ; message d'annulation en échec
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 50 rendez-vous à venir ; rendez-vous qui commence dans 5 minutes
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : depuis l'appli Android
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p11-votre-compte.md` et de `docs/design/maquettes/suppression-compte.md` (maquettes validées, décision 50). **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038 (dans les JSON). Pluriels en ICU, formes arabes comme `proAgenda.dayCount`. Nom du produit en arabe : روندو (décision 29), isolé (`<bdi>`).

Clés renommées par rapport à la fiche et aux maquettes : `proAccount.delete` → `proAccount.delete.action` (groupe `delete` avec `.title` et `.text`) ; `.effect` est découpée en lignes (`upcoming`, `soon`, `noUpcoming`, `message`, `noMessage`, `erase`) pour les cas sans rendez-vous et sans WhatsApp ; `accountDeletion.body` est découpée en blocs (`how`, `after`, `noAccess`, `clients`).

**Dans l'appli (bas de P11 et encadré de confirmation)**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proAccount.delete.title` | Supprimer votre compte | حذف حسابكم | ☑ 2026-12-18 |
| `proAccount.delete.text` | Votre page, votre lien, vos clients et leur historique seront effacés. | ستُحذف صفحتكم ورابطكم وزبائنكم وسجلهم. | ☑ 2026-12-18 |
| `proAccount.delete.action` (contour framboise, corbeille) | Supprimer mon compte | حذف حسابي | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.question` | Supprimer votre compte ? | حذف حسابكم؟ | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.upcoming` (n = rendez-vous à venir, si n > 0) | {n, plural, one {Votre rendez-vous à venir sera annulé.} other {Vos {n} rendez-vous à venir seront annulés.}} | {n, plural, one {سيُلغى موعدكم القادم.} two {سيُلغى موعداكم القادمان.} few {ستُلغى {n} مواعيد قادمة.} many {سيُلغى {n} موعدًا قادمًا.} other {سيُلغى {n} موعد قادم.}} | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.soon` (si l'un commence dans moins d'une heure ; même n) | {n, plural, one {Il commence dans moins d'une heure, à {time}.} other {L'un d'eux commence dans moins d'une heure, à {time}.}} | {n, plural, one {يبدأ بعد أقل من ساعة، على الساعة {time}.} two {أحدهما يبدأ بعد أقل من ساعة، على الساعة {time}.} other {أحدها يبدأ بعد أقل من ساعة، على الساعة {time}.}} | ☑ 2026-12-18 (phrase à part, pas une fin de phrase collée ; « dans moins d'une heure » plutôt qu'« aujourd'hui », faux autour de minuit) |
| `proAccount.deleteConfirm.noUpcoming` | Vous n'avez aucun rendez-vous à venir. | ليست لديكم أي مواعيد قادمة. | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.message` (rendez-vous à venir et WhatsApp branché) | Le message WhatsApp d'annulation habituel sera envoyé aux clients concernés. | ستُرسل رسالة الإلغاء المعتادة على واتساب إلى الزبائن المعنيين. | ☑ 2026-12-18 (on annonce l'envoi, jamais la réception : S-046) |
| `proAccount.deleteConfirm.noMessage` (rendez-vous à venir et WhatsApp pas branché) | Pensez à prévenir vous-même les clients concernés. | لا تنسوا إخبار الزبائن المعنيين بأنفسكم. | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.erase` (n = nombre de clients) | {n, plural, =0 {Dans l'heure, tout sera effacé : votre page, votre lien et vos créneaux.} one {Dans l'heure, tout sera effacé : votre page, votre lien, vos créneaux, votre client et son historique.} other {Dans l'heure, tout sera effacé : votre page, votre lien, vos créneaux, vos {n} clients et leur historique.}} | {n, plural, =0 {خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم.} one {خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم وزبونكم وسجله.} two {خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم وزبوناكم وسجلهما.} few {خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم و{n} زبائن وسجلهم.} many {خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم و{n} زبونًا وسجلهم.} other {خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم و{n} زبون وسجلهم.}} | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.final` | Cette suppression est définitive. | هذا الحذف نهائي. | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.yes` | Oui, supprimer mon compte | نعم، حذف حسابي | ☑ 2026-12-18 |
| `proAccount.deleteConfirm.no` | Non, garder mon compte | لا، الإبقاء على حسابي | ☑ 2026-12-18 |
| `proAccount.deleting` | Suppression… | جارٍ الحذف… | ☑ 2026-12-18 |
| `proAccount.error.deleteFailed` | Votre compte n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez. | تعذّر حذف حسابكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة. | ☑ 2026-12-18 |
| `proAccount.deletionInProgress` (sur P1, après la preuve du code ou de Google) | Ce compte est en cours de suppression. Il sera effacé dans l'heure. Vous pourrez ensuite créer un nouveau compte. | هذا الحساب قيد الحذف. سيُحذف خلال ساعة. يمكنكم بعد ذلك إنشاء حساب جديد. | ☑ 2026-12-18 |

Ordre des lignes de l'encadré : question ; `upcoming` (+ `soon`) ou `noUpcoming` ; `message` ou `noMessage` (seulement s'il y a des rendez-vous à venir) ; `erase` ; `final` ; les deux boutons.

**Page publique `/suppression-compte` (identité du produit)**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `accountDeletion.pageTitle` (onglet) | Supprimer votre compte · Rendo | حذف حسابكم · روندو | ☑ 2026-12-18 |
| `accountDeletion.title` | Supprimer votre compte Rendo | حذف حسابكم على روندو | ☑ 2026-12-18 |
| `accountDeletion.intro` | Vous êtes professionnel et vous voulez supprimer votre compte ? Voici comment faire, et ce qui est effacé. | أنتم مهنيون وتريدون حذف حسابكم؟ إليكم الطريقة، وما الذي يُحذف. | ☑ 2026-12-18 |
| `accountDeletion.how.title` | Depuis Rendo | من داخل روندو | ☑ 2026-12-18 |
| `accountDeletion.how.step1` | Connectez-vous à Rendo. | سجّلوا الدخول إلى روندو. | ☑ 2026-12-18 |
| `accountDeletion.how.step2` ({settings} = `proNav.settings`, {account} = `proSettings.account.label`) | Ouvrez « {settings} », puis « {account} ». | افتحوا «{settings}»، ثم «{account}». | ☑ 2026-12-18 |
| `accountDeletion.how.step3` ({delete} = `proAccount.delete.action`) | Choisissez « {delete} », puis confirmez. | اختاروا «{delete}»، ثم أكّدوا. | ☑ 2026-12-18 (« Choisissez » plutôt que « Touchez » : vaut aussi sur ordinateur) |
| `accountDeletion.how.action` (bouton plein, vers P1) | Se connecter | تسجيل الدخول | ☑ 2026-12-18 |
| `accountDeletion.after.title` | Ce qui se passe ensuite | ماذا يحدث بعد ذلك | ☑ 2026-12-18 |
| `accountDeletion.after.cancel` | Vos rendez-vous à venir sont annulés. | تُلغى مواعيدكم القادمة. | ☑ 2026-12-18 |
| `accountDeletion.after.message` (seulement quand WhatsApp est branché) | Un message WhatsApp d'annulation est envoyé aux clients concernés. | تُرسل رسالة إلغاء على واتساب إلى الزبائن المعنيين. | ☑ 2026-12-18 (S-046) |
| `accountDeletion.after.erase` | Dans l'heure, tout est effacé : votre compte, votre page, votre lien, vos créneaux, vos clients et leur historique. | خلال ساعة، يُحذف كل شيء: حسابكم وصفحتكم ورابطكم وأوقاتكم وزبائنكم وسجلهم. | ☑ 2026-12-18 |
| `accountDeletion.after.backups` | Les copies de secours de notre hébergeur sont effacées au bout de {duration}. | تُحذف النسخ الاحتياطية لدى مستضيفنا بعد {duration}. | ☑ 2026-12-18 ; **{duration} en attente** (durée des sauvegardes de Render, CA8, notée par l'architecte ; même source que la page « Confidentialité », 037) |
| `accountDeletion.noAccess.title` | Vous n'avez plus accès à votre compte ? | لم يعد بإمكانكم الدخول إلى حسابكم؟ | ☑ 2026-12-18 |
| `accountDeletion.noAccess.body` | Écrivez-nous à {contact} depuis l'adresse e-mail de votre compte. Nous le supprimerons dans les 10 jours. | راسلونا على {contact} من البريد الإلكتروني لحسابكم. سنحذفه خلال 10 أيام. | ☑ 2026-12-18 (délai écrit, décision 51 du porteur) ; **{contact} en attente** (adresse de contact de la page « Confidentialité », ticket 037, réponse du porteur attendue) |
| `accountDeletion.clients.title` | Vous êtes client d'un professionnel ? | أنتم زبائن لدى مهني؟ | ☑ 2026-12-18 |
| `accountDeletion.clients.body` | Demandez au professionnel d'effacer votre fiche depuis Rendo. | اطلبوا من المهني حذف بطاقتكم من داخل روندو. | ☑ 2026-12-18 (forme sans pronom, proposée par le designer) |

**Page « en cours de suppression » (après « Oui, supprimer mon compte » ; identité du produit)**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `accountDeleted.pageTitle` (onglet) | Compte en cours de suppression · Rendo | الحساب قيد الحذف · روندو | ☑ 2026-12-18 |
| `accountDeleted.done` (message vert) | Votre demande est enregistrée. | تم تسجيل طلبكم. | ☑ 2026-12-18 |
| `accountDeleted.title` | Votre compte est en cours de suppression | حسابكم قيد الحذف | ☑ 2026-12-18 |
| `accountDeleted.clients` (seulement s'il y avait des rendez-vous à venir **et** que WhatsApp est branché) | Le message d'annulation sera envoyé dans quelques minutes aux clients qui avaient un rendez-vous à venir. | ستُرسل رسالة الإلغاء خلال دقائق إلى الزبائن الذين كان لديهم موعد قادم. | ☑ 2026-12-18 (S-046 : l'envoi, pas la réception) |
| `accountDeleted.erase` | Tout sera effacé dans l'heure. Merci d'avoir utilisé Rendo. | سيُحذف كل شيء خلال ساعة. شكرًا لاستعمالكم روندو. | ☑ 2026-12-18 |
| `accountDeleted.action` (bouton plein, vers la page de présentation) | Aller à l'accueil | الذهاب إلى الصفحة الرئيسية | ☑ 2026-12-18 |

Clés existantes réutilisées : `common.privacy` (pied de la page publique), `common.language.*`, `common.offline`.

## Hors périmètre
- Export des données avant suppression (non prévu).
- Suppression du compte d'un client (ticket 027-c).
- Arrêt d'un abonnement payant (aucun encaissement en V1).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : suppression **en deux temps** (partie 5.5) pour que les clients ayant un rendez-vous à venir reçoivent le message d'annulation avant l'effacement ; délai maximal 1 heure. **Règle à confirmer par le PO** avant le développement ; l'autre possibilité, plus simple à coder mais plus lourde pour le professionnel, est de refuser la suppression tant qu'il reste des rendez-vous à venir.

- 2026-12-15, architecte (décision 33, ticket 040) : quand le professionnel a relié un numéro WhatsApp, son `User` peut aussi servir de compte client (même numéro). L'effacement du `User` (CA4) efface donc aussi ce compte client ; ses fiches chez les autres professionnels restent, avec `Client.userId` remis à vide (comme au ticket 027-c). La confirmation n'en parle pas (cas rare) ; à confirmer par le PO.
- 2026-12-15, PO : **confirmé** — la confirmation ne parle pas du compte client porté par le même numéro (cas rare) ; ses fiches chez les autres professionnels restent. Et, avec la décision 34 du porteur (numéro obligatoire), le CA5 vaut **aussi pour le numéro** : après l'effacement, une nouvelle inscription avec la même adresse ou le même numéro crée un compte neuf, sans donnée ancienne (S-027).
- 2026-12-15, architecte (ADR 005, complément 2) : l'adresse et le numéro (prouvé dans `User.phoneNumber` ou déclaré dans `Professional.declaredPhoneE164`) sont libérés **à l'effacement** du `User` (une heure au plus après la demande), pas à la demande : pendant cette heure, ils restent refusés comme « déjà utilisés ». Les connexions sont refusées dès la demande (CA existant). Test d'intégration : après l'effacement, la même adresse et le même numéro créent un compte neuf.
- 2026-12-18, porteur (décision 50, point 4) : maquettes validées (`docs/design/maquettes/p11-votre-compte.md`, partie appli ; `docs/design/maquettes/suppression-compte.md`, page publique, page d'après et message sur P1). **Supprimer son compte annule les rendez-vous à venir, les clients reçoivent le message WhatsApp d'annulation, puis tout est effacé dans l'heure.** La règle en deux temps de l'architecte est donc confirmée ; l'autre possibilité (refuser tant qu'il reste des rendez-vous) est écartée. Les critères 7 à 11 de la partie 8 de P11 et 1 à 7 de `suppression-compte.md` complètent CA1 à CA9.
- 2026-12-18, PO : règle [P] (S-059) — **rendez-vous concernés** : ceux qui n'ont pas commencé au moment de « Oui » (le nombre affiché est lu à l'ouverture de l'encadré ; une réservation faite entre-temps est annulée aussi). Un rendez-vous **qui commence dans moins d'une heure** est annulé comme les autres, et l'encadré le signale (`soon`) ; un rendez-vous **déjà commencé** n'est pas annulé (pas de message) et il est effacé avec le reste. Le message d'annulation n'est annoncé que s'il partira vraiment (WhatsApp branché, S-046) ; sinon `noMessage`.
- 2026-12-18, PO : **pas de mot à taper** (« SUPPRIMER ») : deux temps et un bouton framboise suffisent, comme pour P6 et P8. Bouton « Supprimer mon compte » à la première personne (voix de la personne qui agit, comme « Je confirme ») sous le titre « Supprimer votre compte » : accepté.
- 2026-12-18, PO : **page publique** — une ligne « message d'annulation » qui n'apparaît que si WhatsApp est branché (`accountDeletion.after.message`), pour que la page ne promette jamais un message qui ne part pas. Deux valeurs restent **en attente** : `{contact}` (ticket 037, réponse du porteur sur le nom et le contact) et `{duration}` (CA8, architecte). La page ne peut pas être publiée sans elles ; le reste du ticket peut avancer.
- 2026-12-18, PO : **demande sans accès au compte** (S-060) — traitée à la main par le porteur, seulement si l'e-mail vient de l'adresse du compte (on ne supprime pas le compte de quelqu'un sur la demande d'un inconnu), **dans les dix jours francs** (loi 09-08, art. 8, S-016). C'est une obligation du porteur, à rappeler dans `docs/deploiement.md` avec l'adresse de la page.
- 2026-12-18, porteur (décision 51) : « ok on ecrit le delai ». Le délai est écrit sur la page publique : `accountDeletion.noAccess.body` se termine par « Nous le supprimerons dans les 10 jours. » (ar « سنحذفه خلال 10 أيام. »). Remplace la proposition du PO de ne pas l'écrire.
- 2026-12-18, PO : le message `proAccount.deletionInProgress` ne s'affiche **qu'après** la preuve de l'adresse (code e-mail ou Google) : on ne révèle pas à un inconnu qu'un compte existe.
- 2026-12-18, architecte (CA8, `{duration}` de `accountDeletion.after.backups`) : **`{duration}` = « 7 jours » (fr) / « 7 أيام » (ar)**. Texte complet : « Les copies de secours de notre hébergeur sont effacées au bout de 7 jours. » / « تُحذف النسخ الاحتياطية لدى مستضيفنا بعد 7 أيام. ». La valeur peut être écrite directement dans les deux phrases (plus de paramètre) ; choix laissé au PO.
  - **Faits** [VÉRIFIÉ le 2026-12-18, [Render, sauvegardes PostgreSQL](https://render.com/docs/postgresql-backups) et [tarifs Render](https://render.com/pricing)] : 1) retour en arrière à un instant donné (PITR) : « Past 3 days » pour l'espace **Hobby**, « Past 7 days » pour **Pro ou plus** (Pro, Scale, Enterprise : 7 jours) ; 2) exports (sauvegardes logiques), créés seulement à la main depuis la page *Recovery* : « Render retains logical backups for seven days after creation, regardless of your workspace plan » ; 3) base **Free** : ni PITR ni export.
  - **Plan prévu au pilote** (partie 9 de l'architecture : espace Hobby à 0 USD, base payante à partir de 6 USD) : la copie continue disparaît au bout de **3 jours**, mais un export fait à la main (par exemple avant une migration délicate) garde les données **7 jours**. La durée juste pour « toutes les copies » est donc **7 jours**. Elle reste vraie si l'on passe à l'espace Pro (25 USD par mois en plus) ou au-delà (7 jours aussi) : **le texte ne change pas avec le plan**. Écrire « 3 jours » serait faux dès qu'un export existe.
  - **Ce qui changerait la valeur** (à revoir alors dans ce texte et sur la page « Confidentialité », ticket 037) : une copie hors de Render (par exemple une tâche `pg_dump` vers un stockage externe, que Render documente mais que nous ne prévoyons pas), ou un changement de durée chez Render. La recette sur base Free n'a aucune sauvegarde et ne contient que des données d'essai : sans effet sur le texte.
  - Le développeur garde cette durée dans une seule constante partagée avec la page « Confidentialité » (037), pour qu'elles ne divergent pas.

### Décision du porteur sur le contact
- 2026-12-18, porteur : **adresse de contact** = son e-mail actuel, pour l’instant (à remplacer par `contact@rendo.ma` quand le domaine sera pris). Elle n’est écrite dans **aucun fichier du dépôt** (dépôt public) : c’est un réglage du site, `CONTACT_EMAIL`, saisi par le porteur dans Render ; en local et dans les tests, une adresse fictive. Le code lit ce réglage pour remplir `{contact}`.

## Réalisation (développeur, 18/12/2026)

Suppression en deux temps, comme l'architecture (parties 5.5 et 9.3) :
1. **« Oui, supprimer mon compte »** (P11) : en une transaction, sous le verrou des réservations, la demande est posée (`Professional.deletionRequestedAt`), les rendez-vous non commencés sont annulés « par le professionnel » avec les mêmes effets qu'au ticket 018 (rappels sautés, message d'annulation planifié dans la langue du rendez-vous), puis toutes les sessions et les abonnements aux notifications sont supprimés. Un double envoi n'annule rien deux fois. Une réservation qui arrive après est refusée (« introuvable »).
2. **Tâche planifiée** (passage toutes les 5 minutes, nouvelle étape entre les rappels et la purge) : efface le compte (`User`, puis tout le reste par cascade ; les codes de connexion encore en attente) dès qu'aucun message d'annulation n'attend plus son envoi, et au plus tard 55 minutes après la demande (une heure moins un passage). Les fiches « client » liées au compte client gardent leurs rendez-vous chez les autres professionnels.

Écrans :
- **P11** : zone « Supprimer votre compte » en bas, encadré de confirmation sur le même écran (lignes selon les nombres lus à l'ouverture : à venir, « commence dans moins d'une heure », message ou « pensez à prévenir », ce qui est effacé), `?supprimer` l'ouvre sans JavaScript ; Échap et « Non » referment et rendent le focus ; hors ligne, rien ne part. Sur téléphone, la barre « Enregistrer » se cache tant que l'encadré est ouvert.
- **`/pro/compte-supprime`** : page « Votre compte est en cours de suppression » (identité du produit), phrase sur les clients seulement s'il y avait des rendez-vous à venir **et** que les messages WhatsApp sont branchés (`REMINDERS_VISIBLE`).
- **P1** : connexion refusée pendant l'effacement (code juste, encadré `proAccount.deletionInProgress`, aucune session). Code faux : erreur habituelle (rien n'est révélé).
- **`/suppression-compte` et `/ar/suppression-compte`** : page publique (sans session, identité du produit), quatre blocs, lien « Se connecter » vers P1 dans la langue de la page, lien de langue. `{contact}` = réglage `CONTACT_EMAIL` (phrase omise s'il manque) ; `{duration}` = clé `common.hostBackupDuration` (« 7 jours » / « 7 أيام »), seule source, avec la constante `HOST_BACKUP_RETENTION_DAYS` (un test vérifie qu'elles disent le même nombre) : la page « Confidentialité » (037) réutilise la clé.

### Fichiers modifiés
- Domaine : `packages/domain/src/professional/account-deletion.ts` (+ test), `index.ts`.
- Base : `packages/db/src/professional-scope.ts` (`getAccountDeletionSummary`, `requestAccountDeletion`, refus dans `bookAppointment`), `account-erasure.ts` (`eraseDueAccountsForJob`), `pro-account.ts` (`isAccountDeletionRequested`, `endSessionsOfDeletingAccount`), `index.ts` (+ `index.test.ts`), `account-deletion.int.test.ts` (base jetable propre au fichier).
- Tâche planifiée : `apps/jobs/src/erase-deleted-accounts.ts` (+ `.int.test.ts`), `scheduled-pass.ts` (+ test).
- Web : `apps/web/src/pro-account/delete-account-flow.ts` (+ test), `delete-account-controls.tsx` ; `app/(app)/pro/(espace)/reglages/compte/{page.tsx,account-form.tsx,actions.ts}` ; `app/(app)/(produit)/pro/compte-supprime/page.tsx` ; `components/focused-title.tsx` ; `account-deletion/account-deletion-page.tsx` (+ test des textes) ; `app/(landing)/suppression-compte/page.tsx`, `app/ar/suppression-compte/page.tsx` ; `seo/site.ts` (`ACCOUNT_DELETION_PATHS`) ; `server/contact-email.ts` (+ test) ; connexion : `auth/auth.ts` (crochet `session.create.before`, `isAuthCookieName`), `auth/login-flow.ts`, `auth/login-services.ts`, `connexion/{login-form.tsx,page.tsx}` (+ `auth.test.ts`, `auth.int.test.ts`) ; `server/pro-guard.ts` (filet : session restante d'un compte en suppression fermée, renvoi vers P1).
- Textes : `packages/i18n/src/messages/{fr,ar}/{proAccount,accountDeletion,accountDeleted,common}.json`, `messages/index.ts`.
- Réglages : `.env.example` (`CONTACT_EMAIL=` vide, commentaire avec l'exemple fictif), `render.yaml` (`CONTACT_EMAIL`, `sync: false`), `e2e/playwright.config.ts` (adresse fictive), `docs/deploiement.md` (réglage, adresse pour Google Play, engagement des 10 jours, durée des copies).
- E2E : `e2e/tests/supprimer-son-compte.spec.ts`, `e2e/tests/captures-036.spec.ts` ; commentaire mis à jour dans `votre-compte.spec.ts`.

### Comment tester
- `pnpm check` (vert le 18/12 : domain 534, i18n 173, integrations 130, db 282, web 727, jobs 44, racine 71 tests).
- `E2E_PORT=3591 pnpm --filter @rdv/e2e exec playwright test supprimer-son-compte` (86 réussis, 2 sautés : test « téléphone seulement » sur ordinateur) ; non-régression `votre-compte pro-connexion reglages presentation.spec` : 453 réussis.
- Captures : `CAPTURES_DIR=<dossier> pnpm --filter @rdv/e2e exec playwright test captures-036 --project=chromium-phone --project=chromium-desktop` (faites dans `docs/captures/036/`, non versionné : P11 avant et encadré ouvert, page d'après, page publique, fr et ar, téléphone, ordinateur, 320 px à 200 %).
- À la main : `pnpm dev`, P11 > « Supprimer mon compte » > « Oui » ; puis `/suppression-compte`, `/ar/suppression-compte`.

### Points d'attention pour la revue
- **Tâche planifiée pas encore en ligne** : le service `cron` est en commentaire dans `render.yaml`. En recette, un compte supprimé est fermé (connexion refusée, lien introuvable, rendez-vous annulés) mais **pas effacé** tant que la tâche ne tourne pas. À prévoir avant d'ouvrir la page publique.
- Refus de connexion par le crochet `databaseHooks.session.create.before` de Better Auth, qui lève une `APIError` (code `ACCOUNT_DELETION_IN_PROGRESS`) : rendre `false` ferait planter l'écriture du cookie. Le crochet passe après la vérification du code.
- Délai forcé : 55 minutes (60 − un passage de 5) pour tenir « dans l'heure » même si le message d'annulation n'est pas parti (WhatsApp indisponible) ; un message « échoué » ou « sauté » ne bloque pas.
- `.env.example` : `CONTACT_EMAIL=` laissé vide (le fichier n'a aucune valeur), l'adresse fictive n'est que dans le commentaire et dans la configuration Playwright.
- Phrase « Écrivez-nous à … » omise si `CONTACT_EMAIL` manque ou est mal écrit : la page reste publiable sans contact, mais Google Play attend un moyen de demande ; poser le réglage avant.
- Arabe : textes de la fiche repris tels quels ; à relire en recette PO (en particulier le duel « موعداكم القادمان » pour 2).
- **Non vérifié sur l'appareil de test** (téléphone Android du porteur) ; vérifié dans Chromium et WebKit (téléphone et ordinateur) par Playwright.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
