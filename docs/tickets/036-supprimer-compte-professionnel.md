# Ticket 036 — Supprimer son compte de professionnel (depuis l'appli et par un lien web)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #85)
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

**Correction après la revue + QA (18/12/2026)** : un compte en erreur n'arrête plus le passage. `eraseDueAccountsForJob` traite chaque compte dans son propre `try` et rend `{ erasedCount, failedCount }` ; le compte en échec garde sa demande et est repris au passage suivant. La tâche planifiée écrit « Suppression de comptes : N compte(s) en échec, repris au passage suivant. » (aucune donnée personnelle, ni texte d'erreur de la base) et le passage se termine en échec (code de sortie 1). Tests : `account-deletion.int.test.ts` et `erase-deleted-accounts.int.test.ts` (panne simulée par un déclencheur de base, `refuseUserDeletion` dans `@rdv/db/testing`) ; le mineur est corrigé aussi : un test de la tâche passe vraiment par le délai forcé (rien à 50 minutes, effacé à 55).

### Fichiers modifiés
- Domaine : `packages/domain/src/professional/account-deletion.ts` (+ test), `index.ts`.
- Base : `packages/db/src/professional-scope.ts` (`getAccountDeletionSummary`, `requestAccountDeletion`, refus dans `bookAppointment`), `account-erasure.ts` (`eraseDueAccountsForJob`), `pro-account.ts` (`isAccountDeletionRequested`, `endSessionsOfDeletingAccount`), `index.ts` (+ `index.test.ts`), `account-deletion.int.test.ts` (base jetable propre au fichier).
- Tâche planifiée : `apps/jobs/src/erase-deleted-accounts.ts` (+ `.int.test.ts`), `scheduled-pass.ts` (+ test) ; aide de test `packages/db/src/testing.ts` (`refuseUserDeletion`, `allowUserDeletion`).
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
- **CI de la PR #85, e2e partie 3/4 (18/12/2026)** : `indicateur-de-chargement.spec.ts` (ticket 046), « ar, P7 → P8 par une ligne », échouait sur webkit-desktop à `page.goBack()` (« Navigation canceled by policy check »). **Cause : une course du test, pas le 036.** Le 036 ne touche ni P7, ni P8, ni `ProgressLink` ; pour un compte normal, `pro-guard` ne fait aucune requête de plus (`deletionRequestedAt` est lu avec le compte). Rejoué seul sur la branche : 1 échec sur 10. WebKit annule parfois le retour du navigateur quand la navigation en attente de Next.js se termine au même moment, et `goBack` lève alors une erreur, quel que soit l'état de la barre. Correction dans le test : `history.back()` au lieu de `page.goBack()`, puis la même vérification (la barre disparaît) ; 30 passages sur 30 ensuite. Pas de comparaison sur `develop` : elle demandait un worktree avec `.env.local`, que je ne copie pas.

## Revue + QA (18/12/2026)

**Verdict : vert.** Les deux temps, le cloisonnement, le verrou et la connexion refusée sont justes et prouvés par des tests qui savent échouer ; aucun bloquant.

### Suite complète
- `pnpm check` : vert (racine 71, i18n 173, domain 534, integrations 130, db 282, web 727, jobs 44 ; 0 échec). Puis test ajouté par la QA : db `account-deletion.int.test.ts` 14/14.
- E2E liés (`E2E_PORT=3601`, après `build:e2e`) : `supprimer-son-compte votre-compte pro-connexion adresse-inconnue session-glissante` → **400 réussis, 24 sautés** (tests « téléphone seulement » ou « WhatsApp branché » hors de leur projet), 0 échec. Les traces « Invalid Server Actions request » du journal viennent du test d'origine étrangère de `votre-compte` (refus voulu).

### Critères d'acceptation
- CA1 : ✅ encadré, lignes et ordre (unitaire + e2e fr/ar), jamais en un clic ; textes fr/ar relus clé par clé contre la fiche : identiques.
- CA2 : ✅ une transaction, verrou des réservations puis du professionnel, rendez-vous verrouillés ; rappels `SKIPPED`, message planifié dans la langue du rendez-vous ; sessions et abonnements supprimés (intégration, 50 rendez-vous compris).
- CA3 : ✅ connexion refusée après la preuve du code (code faux : erreur habituelle), `/{slug}`, aperçu, `merci`, réservation et liens personnels filtrés par `deletionRequestedAt` (lecture du code + tests) ; webhook WhatsApp aussi.
- CA4 : ✅ effacement par le `User` en cascade (schéma relu : `Session`, `Account`, `PushSubscription`, `Professional` → plages, clients, rendez-vous, rappels, liens, compteurs) ; `Verification` effacées à la main (formats d'identifiant vérifiés dans le code de Better Auth 1.7.30) ; horloge simulée ; 55 min au plus.
- CA5 : ✅ intégration (adresse et numéro) + e2e.
- CA6 : ✅ page publique fr/ar, adresse notée dans `docs/deploiement.md`.
- CA7 : ✅ professionnel lu de la session seulement ; double envoi et envois simultanés = un effet ; origine contrôlée par Next pour toutes les actions serveur.
- CA8 : ✅ journaux sans donnée (testés) ; 7 jours dans une seule clé + constante vérifiées ensemble.
- CA9 : ✅ sauf captures à valider par le porteur et essai sur appareil.

### Conditions de vérification
- Trois thèmes (axe) : ✅ ; identité du produit : ✅ ; police 200 % et 320 px : ✅ (e2e + captures relues) ; hors ligne / double envoi : ✅ ; aucun rendez-vous, message en échec, 50 rendez-vous, rendez-vous dans 5 min : ✅ ; fr/ar : ✅ ; téléphone/ordinateur : ✅ (Chromium, WebKit) ; clavier : ✅ (focus à la question, retour au bouton, Échap) ; sans JavaScript : ✅.

### Revue de code
Bloquant :
- (aucun)

Important :
- `packages/db/src/account-erasure.ts`, boucle de `eraseDueAccountsForJob` : une erreur sur un compte arrête le passage pour **tous** les comptes suivants ; une erreur qui se répète sur un même compte empêcherait les autres d'être effacés « dans l'heure ». Proposition : `try/catch` par compte, compter les échecs, lever à la fin (le passage reste en erreur, journal sans donnée). Pas bloquant (toutes les clés étrangères sont en cascade, erreur persistante peu probable) ; ticket de suite ou correction avant l'ouverture publique.
- **Tâche planifiée pas en ligne** (`cron` en commentaire dans `render.yaml`, état hérité du 021-c) : **pas bloquant pour la fusion** (en recette le compte est fermé : connexion refusée, lien introuvable, rendez-vous annulés) ; **bloquant pour l'ouverture publique et pour donner l'adresse `/suppression-compte` à Google Play**, qui promettent « dans l'heure » (et sans elle les messages d'annulation ne partent pas non plus).

Mineur :
- `apps/jobs/src/erase-deleted-accounts.int.test.ts`, « WhatsApp indisponible à chaque passage » : le message passe `FAILED` à la fin de la fenêtre des nouveaux essais (30 min), donc le **délai forcé n'est jamais atteint** dans ce test (il passe encore avec un délai forcé à 65 min). La garde réelle est le test du domaine (« marge d'un passage »), qui, lui, échoue. Renommer ou garder le message `PLANNED` (faux WhatsApp « en cours ») pour prouver le chemin forcé de bout en bout.
- Avec JavaScript, les nombres de l'encadré sont ceux du chargement de P11, pas de l'ouverture de l'encadré (règle S-059 : « lus à l'ouverture »). Sans effet sur ce qui est annulé (tout ce qui n'a pas commencé au « Oui ») ; écart de texte possible si une réservation arrive entre les deux.
- Un rendez-vous déjà commencé au « Oui » garde ses rappels `PLANNED` ; si un rappel « une heure avant » était en retard, il pourrait encore partir pendant l'heure d'effacement. Cas marginal.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `packages/db/src/account-deletion.int.test.ts`, « QA : le compte client relié à une fiche du professionnel effacé reste, avec ses sessions et ses fiches ailleurs » : cloisonnement côté comptes clients (rien ne le prouvait).

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- `professional-scope.ts`, refus de réservation pendant la suppression retiré → « refuse ensuite toute réservation » échoue.
- `auth.ts`, crochet `session.create.before` neutralisé → « compte en cours de suppression : code juste, aucune session » échoue.
- `account-deletion.ts` (domaine), délai forcé 60 + 5 au lieu de 60 − 5 → « garde une marge d'un passage » échoue (le test des jobs, lui, passe : voir mineur).
- `account-form.tsx`, classe qui cache la barre « Enregistrer » retirée (rebuild) → e2e « téléphone : la barre disparaît » échoue (`toBeHidden`).
- `account-erasure.ts`, effacement étendu aux comptes clients liés → test QA échoue.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur, appli Android) ; TalkBack/VoiceOver réels.
- Effacement réel en recette (tâche planifiée pas en ligne).
- Arabe : relecture native toujours à faire (duel « موعداكم القادمان » notamment) ; à la recette PO.
- `.env.example` non relu (consigne : fichier à ne pas ouvrir) ; l'adresse fictive est seulement dans `playwright.config.ts`, aucune adresse réelle trouvée dans le reste du diff.
- Captures à valider par le porteur.

### Contre-vérification (18/12/2026, commits `74066b6` et `aba54cb`)
- Défaut important corrigé : chaque compte est effacé dans sa propre transaction avec `try/catch` ; échec compté, journal en nombres seulement (testé : ni adresse, ni numéro, ni identifiant, ni texte de l'erreur), erreur sans détail, donc passage en échec et code de sortie 1 (`run-job.mjs`) ; compte repris et effacé au passage suivant (testé). Mineur du test des jobs corrigé : nouveau test où le message reste `PLANNED`, effacé à 55 min et pas avant.
- Contre-épreuve : `catch` remplacé par un nouveau `throw` → « un compte en erreur n'empêche pas l'effacement d'un autre » échoue ; annulée, `git diff` vide. (Le test du délai forcé suit la constante ; la valeur de 55 min reste gardée par le test du domaine.)
- `pnpm check` vert : racine 71, i18n 173, domain 534, integrations 130, db 284, web 727, jobs 46. Verdict inchangé : **vert**.

## Recette PO (18/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** (fiche, revue + QA et contre-vérification, 22 captures de `docs/captures/036/` : P11 avant et encadré ouvert, page d'après, page publique ; fr et ar ; téléphone, ordinateur, 320 px à 200 %). **Non vérifié sur l'appareil de test** (téléphone Android du porteur, appli Android).

### Textes exacts
- P11 (encadré), `/pro/compte-supprime`, `/suppression-compte` et `/ar/suppression-compte` : textes fr et ar lus sur les captures, identiques à la fiche ; ordre des lignes de l'encadré conforme (question, `upcoming` + `soon`, `noMessage`, `erase`, `final`, boutons). Pluriels justes sur les captures (fr « Vos 2 rendez-vous… », « vos 2 clients » ; ar duel « سيُلغى موعداكم القادمان », « أحدهما », « وزبوناكم وسجلهما »). Heure « 19 h 49 » / « 19:49 », sans mention GMT : juste pour un écran du professionnel (décision 26).
- `{duration}` = « 7 jours » / « 7 أيام » (avis de l'architecte du 18/12, Render, vrai quel que soit le plan) : accepté ; une seule source partagée avec la page « Confidentialité » (037) : bien.
- `{contact}` : lu dans le réglage `CONTACT_EMAIL` (décision du porteur du 18/12), adresse fictive sur les captures, aucune adresse réelle dans le dépôt : conforme.
- Arabe : **relecture par un locuteur natif toujours à faire avant l'ouverture publique** (ne bloque pas la fusion) ; le duel « موعداكم القادمان » me paraît correct (nûn tombé devant le pronom), à confirmer.

### Règle des rendez-vous à venir (S-059)
- Conforme : rendez-vous non commencés au « Oui » annulés comme au 018, rendez-vous dans moins d'une heure annulé et signalé (`soon`, vérifié sur 5 min), déjà commencé non annulé ; `message` / `noMessage` selon que WhatsApp est branché (capture : « Pensez à prévenir vous-même… », juste tant que WhatsApp n'est pas branché) ; jamais en un clic ; double envoi = un effet.
- **Mineur QA 1 (nombres lus au chargement de P11 et non à l'ouverture de l'encadré) : accepté tel quel, règle précisée dans S-059.** Ce qui est annulé reste juste (tout ce qui n'a pas commencé au « Oui ») et le message d'annulation part pour chacun quand WhatsApp est branché ; seul le nombre affiché peut avoir un rendez-vous de retard si une réservation arrive pendant que la page est ouverte. Le cas gênant (« aucun rendez-vous » affiché, un client réservé entre-temps et WhatsApp pas branché) n'existe qu'avant le 021-z. Pas de ticket.
- **Mineur QA 2 (rappels d'un rendez-vous déjà commencé encore prévus) : réserve, ticket 054** (XS, avant l'ouverture publique) : à la demande, tous les rappels prévus du professionnel passent à `SKIPPED` et la tâche des rappels ignore un compte en suppression. Un rappel venant d'une page déjà « introuvable » serait incohérent pour le client.

### Page publique et promesses
- « Dans l'heure » : tenu par le délai forcé de 55 min (une heure moins un passage), testé avec horloge simulée, et un compte en erreur n'arrête plus les autres (contre-vérification) : la promesse est juste **dès que la tâche planifiée tourne**.
- Message d'annulation : la ligne `accountDeletion.after.message` n'apparaît que si WhatsApp est branché (absente des captures, comme attendu) ; page d'après : `accountDeleted.clients` absente aussi. Aucune promesse d'un message qui ne part pas (S-046) : conforme.
- « Nous le supprimerons dans les 10 jours » : délai légal (S-060, décision 51) ; c'est un engagement **du porteur**, traité à la main, seulement si l'e-mail vient de l'adresse du compte ; rappelé dans `docs/deploiement.md` (CA6).
- Exigence Google Play (S-013) : suppression depuis l'appli (P11) et depuis un lien web public, sans session, qui nomme l'appli (« Supprimer votre compte Rendo »), donne les étapes, dit ce qui est effacé et ce qui est gardé et combien de temps (copies de secours 7 jours), et offre un moyen de demande sans accès à l'appli : **conforme**, à condition que `CONTACT_EMAIL` soit saisi (sinon la phrase disparaît et le lien web ne permet plus de demander quoi que ce soit).

### Ce qui doit être fait avant de donner l'adresse à Google Play et avant l'ouverture publique
1. **Tâche planifiée en ligne** (service `cron` de `render.yaml`) : sans elle, un compte supprimé est fermé mais jamais effacé, et aucun message d'annulation ne part. Écrit dans le ticket 021-z (décision du 18/12) avec un essai réel de suppression.
2. **`CONTACT_EMAIL` saisi** par le porteur dans Render (puis `contact@rendo.ma` quand le domaine sera pris).
3. **Ticket 054** fait.
4. **Arabe relu** par un locuteur natif (encadré et page publique).
5. Essai sur le téléphone Android du porteur (P11 > supprimer > page d'après ; page publique fr et ar).

### Remarque sans ticket (designer)
- Sur les captures, le titre « Supprimer votre compte ? » porte un cadre de focus épais à l'ouverture de l'encadré (focus placé sur la question, voulu pour le clavier et le lecteur d'écran). À la souris ou au doigt, il peut se lire comme une erreur ; à regarder par le designer à l'occasion (cadre seulement au clavier), sans bloquer.

## PR
