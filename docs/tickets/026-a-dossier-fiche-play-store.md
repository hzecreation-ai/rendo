# Ticket 026-a — Dossier de la fiche Play Store

- **Statut** : terminé, PR #125
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : 026
- **Dépendances** : aucune
- **Besoins** : périmètre point 7 ; architecture parties 8.3 (Google Play), 9 ; ADR 001
- **Recette PO** : requise (le PO écrit les textes et relit les réponses)
- **Branche** : `feature/026-a-dossier-fiche-play-store`

## Besoin (porteur)
« Une appli web et mobile » (décision 3). Le jour où le compte Google Play est ouvert, le porteur n'a plus qu'à copier.

## Objectif
Tous les textes et toutes les réponses demandés par la console Google Play sont prêts dans le dépôt. Réalisé par le `devops` et le `product-owner`.

## Périmètre
1. Textes de la fiche, `fr` et `ar` : titre, description courte, description longue.
2. Questionnaire « sécurité des données », réponse par réponse, avec la source de chacune.
3. Classification du contenu, public visé, présence de publicité (aucune), accès pour l'examen de Google.
4. Adresses à déclarer : `/confidentialite` et `/suppression-compte`.
5. Pas-à-pas de la console, jusqu'à la piste de test fermé.

## Fichiers concernés
- `docs/play-store/` (nouveau dossier) : `fiche.md`, `securite-des-donnees.md`, `pas-a-pas.md`
- À lire : `docs/architecture.md` partie 9, `packages/i18n/src/messages/fr/privacy.json`, `apps/android/LISEZMOI.md`, décisions de la fiche 026
- `docs/deploiement.md` : un seul lien vers ce dossier

## Critères d'acceptation
- [x] CA1 : longueurs maximales de chaque champ relevées dans l'aide officielle de Google Play, date et adresse notées ; chaque texte tient dedans (compte écrit à côté).
- [x] CA2 : textes au vouvoiement, sans prix, chiffre inventé, promesse non tenue ni comparaison ; ils ne citent que les sept points du périmètre.
- [x] CA3 : « sécurité des données » couvre chaque donnée de l'architecture, partie 9 (nom, numéro, adresse e-mail, rendez-vous, notifications, visio non enregistrée) et chaque destinataire ; **aucune contradiction** avec la page « Confidentialité ». Tout écart est signalé, pas masqué.
- [x] CA4 : le cas de l'examen par Google est traité : l'appli demande une connexion par code. Proposer une solution sans affaiblir la connexion ni écrire d'identifiant dans le dépôt.
- [x] CA5 : pas-à-pas vérifié dans l'aide officielle, dates notées : compte, fiche, test fermé, testeurs, règle des 12 testeurs pendant 14 jours, empreinte à **ajouter** à `ANDROID_CERT_SHA256`, désinstallation de l'appli installée à la main.
- [x] CA6 : aucune donnée personnelle : nom du responsable et contact remplacés par « à saisir par le porteur ».

## Tests attendus
Aucun test automatique. La revue recoupe CA3 ligne à ligne avec la page « Confidentialité ».

## Sécurité
Une réponse fausse au questionnaire peut faire retirer l'appli. Le CA4 ne doit créer ni code fixe ni porte dérobée : si une telle solution paraît nécessaire, s'arrêter et poser la question à l'architecte.

## Changement visible
Pas dans le produit. Les textes de la fiche seront publics : montrés au porteur avant le 026.

## Travail en parallèle
Aucun fichier commun, sauf un lien dans `docs/deploiement.md` (028-c). Compatible avec 026-b.

## Conditions de vérification
- [x] Français et arabe (droite à gauche)
- Autres : sans objet (documentation)

## Textes exacts
Fixés par le PO le 2026-12-24, d'après l'accroche au « vous » du 2026-12-14 et `landing.json`. **Ces textes seront montrés au porteur avant toute publication** : rien n'est saisi dans la console sans son accord. Arabe à faire relire par une personne de langue maternelle avant la publication ; cela ne bloque pas la fusion.

| Texte | Maximum | fr | ar | Relu PO |
|---|---|---|---|---|
| Titre | 30 | 27 | 21 | ☑ 2026-12-24 |
| Description courte | 80 | 75 | 60 | ☑ 2026-12-24 |
| Description longue | 4 000 | 1 628 | 1 172 | ☑ 2026-12-24 |

Nombre de caractères, espaces et retours à la ligne compris. Dans `fiche.md`, le français prend ses espaces insécables (S-038), à la place des espaces ordinaires écrites ici : le compte ne change pas.

### Titre
```text
Rendo : rendez-vous clients
```
```text
Rendo: مواعيد زبائنكم
```

### Description courte
```text
Vos rendez-vous clients en un seul endroit : réservation, rappels et visio.
```
```text
مواعيد زبائنكم في مكان واحد: الحجز والتذكير ومكالمة الفيديو.
```

### Description longue, français
```text
Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit.

Rendo est fait pour les professionnels au Maroc qui reçoivent sur rendez-vous. Vous partagez votre lien, vos clients choisissent leur créneau, et le rendez-vous arrive dans votre agenda.

Comment ça marche
1. Créez votre compte. Aucun mot de passe à retenir.
2. Indiquez vos créneaux. Pour chaque plage : visio ou sur place.
3. Partagez votre lien, par exemple sur WhatsApp.

Pour vous
- Votre agenda par jour, par semaine ou par mois, sur téléphone et sur ordinateur.
- Si vous activez les notifications, une alerte signale chaque réservation, confirmation ou annulation d'un client.
- L'historique de chaque client et le nombre de vos rendez-vous.
- Quand vous annulez un rendez-vous, un message WhatsApp est envoyé à votre client.

Pour vos clients
- Rien à installer : votre page de réservation s'ouvre dans leur navigateur.
- Pas de compte à créer pour réserver la première fois : un nom et un numéro WhatsApp suffisent.
- Un rappel sur WhatsApp la veille et une heure avant, pour confirmer ou annuler.
- La visio s'ouvre depuis le rappel, en un geste. Elle n'est jamais enregistrée.

En français et en arabe
L'appli, la page de réservation et les rappels existent dans les deux langues. Les heures affichées sont celles du Maroc.

Vos données
Rendo garde seulement ce qu'il faut pour vos rendez-vous. Vos données ne sont ni vendues ni utilisées pour de la publicité. Vous pouvez supprimer votre compte depuis l'appli.

Rendo a besoin d'une connexion internet. WhatsApp est une marque de Meta ; Rendo n'est pas un produit de Meta.
```

### Description longue, arabe
```text
سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد.

تطبيق Rendo (روندو) موجّه للمهنيين في المغرب الذين يعملون بالمواعيد. تشاركون رابطكم، فيختار زبائنكم الموعد الذي يناسبهم، ويظهر الموعد في جدول مواعيدكم.

كيف يعمل؟
1. أنشئوا حسابكم. لا كلمة مرور لتتذكروها.
2. حدّدوا أوقاتكم. لكل فترة: فيديو أو حضوريًا.
3. شاركوا رابطكم، عبر واتساب مثلًا.

لكم
- جدول مواعيدكم حسب اليوم أو الأسبوع أو الشهر، على الهاتف وعلى الحاسوب.
- إذا فعّلتم الإشعارات، يصدر تنبيه عند كل حجز أو تأكيد أو إلغاء من زبون.
- سجل كل زبون وعدد مواعيدكم.
- عندما تلغون موعدًا، تُرسَل رسالة عبر واتساب إلى زبونكم.

لزبائنكم
- لا شيء للتثبيت: تُفتح صفحة الحجز في المتصفح.
- لا حاجة لإنشاء حساب للحجز أول مرة: يكفي الاسم ورقم واتساب.
- تذكير عبر واتساب في اليوم السابق وقبل ساعة، للتأكيد أو الإلغاء.
- تُفتح مكالمة الفيديو من التذكير بلمسة واحدة، ولا تُسجَّل أبدًا.

بالعربية وبالفرنسية
التطبيق وصفحة الحجز والتذكيرات متوفرة باللغتين. الساعات المعروضة هي بتوقيت المغرب.

بياناتكم
لا يحتفظ Rendo إلا بما يلزم لمواعيدكم. بياناتكم لا تُباع ولا تُستعمل للإعلانات. يمكنكم حذف حسابكم من التطبيق.

يحتاج Rendo إلى اتصال بالإنترنت. واتساب علامة تجارية لشركة Meta، وRendo ليس من منتجات Meta.
```

## Hors périmètre
- Captures, icône et image (026-b) ; compte, envoi de l'appli, test fermé (026).

## Questions au porteur
Aucune nouvelle.

## Décisions
- 2026-12-24, architecte : reprend le CA3, la partie « textes » du CA2 et la partie écrite du CA1 du 026.
- 2026-12-24, PO : textes de la fiche fixés ci-dessus.
  1. **Longueurs** [F] : 30, 80 et 4 000 caractères (aide de Google Play, « Create and set up your app », `https://support.google.com/googleplay/android-developer/answer/9859152?hl=en`, lue le 2026-12-24). Le CA1 garde le relevé dans `fiche.md`.
  2. **Nom** : « Rendo » en lettres latines dans les deux titres (décision 29 : sur le Play Store, le nom reste « Rendo ») ; « روندو » écrit une fois dans la description arabe.
  3. **WhatsApp** : absent du titre et de la description courte ; dans la description longue, il décrit seulement les messages, avec une phrase qui écarte tout lien avec Meta [P].
  4. **Volontairement absents** : prix et abonnement, thèmes (décision 21), « en deux minutes » (pas de promesse chiffrée), compte client, connexion avec Google, iPhone.
  5. **Vrai au moment de publier** : les rappels, les messages d'annulation et la visio doivent être ouverts dans la version à laquelle l'appli mène (021-z, 022-z). Sinon, la fiche attend.
- 2026-12-24, architecte, **accès de l'examinateur** (CA4) : proposition A **validée** : compte professionnel fictif ouvert par « Continuer avec Google », identifiants saisis par le porteur dans la console seulement. Aucun code fixe, aucun compte qui saute la vérification, aucun changement de code. Trois précisions à reporter dans `docs/play-store/pas-a-pas.md` :
  1. **Une boîte réservée, hors de Gmail.** Le compte Google de l'examen est créé avec l'adresse d'une boîte neuve chez un autre fournisseur, sans validation en deux étapes sur l'une ni l'autre. Raison : dans la proposition B telle qu'elle est écrite, la boîte Gmail s'ouvre avec le même compte Google ; si Google bloque la connexion, le secours tombe aussi. Avec une boîte à part, les deux chemins mènent au même compte Rendo (même adresse), et l'examinateur peut lire un message de confirmation envoyé à cette boîte. Les accès au compte Google **et** à la boîte vont dans la console, avec le texte anglais adapté. Le secours par e-mail suppose l'envoi réel à toute adresse (012 et domaine vérifié, 028).
  2. **Si Google demande une confirmation** : le porteur essaie avant l'envoi depuis un navigateur neuf et un autre réseau. Si l'examen échoue quand même, il lit le motif du refus, vérifie les deux chemins, puis renvoie en mettant le code par e-mail en premier dans les instructions. Il ne donne jamais son propre téléphone ni son adresse personnelle comme moyen de confirmation.
  3. **Si Google refuse encore** : s'arrêter et revenir à l'architecte. Tout accès permanent dans le code serait une porte dérobée : il demanderait un ADR et l'accord du porteur.
  - Risque restant : l'aide de Google demande des accès réutilisables qui se passent du code à usage unique (https://support.google.com/googleplay/android-developer/answer/15748846?hl=en, lue le 2026-12-24). Le chemin Google y répond ; le secours par e-mail, seul, peut être refusé.
  - Le second numéro marocain et l'entretien du compte avant chaque envoi sont confirmés.
- 2026-12-24, architecte, **LiveKit** (E1) : **« partagée » confirmé** pour *Diagnostics*. Ce n'est pas seulement de la prudence : pour les *Telemetry Data*, le contrat (2.3) place LiveKit en responsable du traitement, pour ses propres besoins ; l'exception « prestataire » de Google ne s'applique donc pas. Le son et l'image restent « non partagés ».
  - Dans le questionnaire, ajouter aux buts de cette ligne *Analytics* et *Fraud prevention, security, and compliance* : le contrat cite l'amélioration du service et la sécurité.
  - **Oui, la page « Confidentialité » doit le dire.** Faits à donner au PO pour son texte : LiveKit reçoit aussi des mesures techniques de la visio (qualité de la connexion, durée), les utilise aussi pour améliorer et protéger son propre service, et les garde 60 jours au plus par défaut ; jamais l'image ni le son. Clé à compléter : `privacy.section.recipients.livekit.data`, `fr` et `ar`, à livrer au plus tard avec le 022-z.
  - Source : https://livekit.com/legal/data-processing-addendum (2.3 et annexe 1), lue le 2026-12-24.
- 2026-12-24, architecte, **fuseau du client** (E4) : **retirer**. Ticket **058** (S, deux PR à cause de la base de recette). Jusqu'à sa mise en ligne, la réponse *Other info* actuelle reste juste.
- 2026-12-24, architecte, **ordre** : test interne possible sur la recette, test fermé après la production (028) : reporté dans la fiche 026.

## Réalisation (devops, 24/12/2026)

- **CA1** : limites 30, 80 et 4 000 relevées dans l'aide de Google Play le 2026-12-24 ; compte écrit à côté de chaque texte (27, 75, 1 628 en français ; 21, 60, 1 172 en arabe).
- **CA2** : textes recopiés du ticket par un script, puis relus depuis le fichier écrit : identiques. En français, seules 6 espaces ordinaires deviennent insécables (S-038).
- **CA3** : questionnaire tiré du schéma de la base, de la connexion, des envois (Meta, LiveKit, notifications) et des tâches planifiées, puis comparé à la page « Confidentialité ». Cinq écarts signalés (E1 à E5), aucun corrigé ici.
- **CA4** : proposition écrite, sans code fixe ni changement de code (compte de démonstration ouvert par « Continuer avec Google »). **Décision de l'architecte attendue.**
- **CA5** : pas-à-pas d'après l'aide lue le 2026-12-24 ; la console elle-même n'a pas été ouverte.
- **CA6** : aucune donnée personnelle ; contacts remplacés par « à saisir par le porteur ».

### Fichiers modifiés
- Nouveaux : `docs/play-store/fiche.md`, `docs/play-store/securite-des-donnees.md`, `docs/play-store/pas-a-pas.md`
- `docs/deploiement.md` : un lien

### Comment tester
Documentation seule, aucun test ajouté. Tests du dépôt (`vitest run`, sans base) verts. `pnpm format:check` vert (il ne lit pas `docs/`).

### Points d'attention pour la revue
1. **Trois empreintes de Google, pas une** : une nouvelle appli est signée avec trois clés (Android 17). `ANDROID_CERT_SHA256` les accepte déjà. `docs/deploiement.md` parle encore de « celle de la clé du Play Store » : à corriger au 028-c ou au 026.
2. **Question à l'architecte, accès de l'examinateur** (CA4) : Google exige un accès réutilisable qui se passe du code à usage unique. Valider la proposition A, le secours B, et le second numéro marocain qu'elle demande quand `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé.
3. **Question à l'architecte et au PO, LiveKit** (E1) : son contrat dit qu'il traite des mesures techniques pour ses propres besoins ; la page « Confidentialité » ne le dit pas. Déclaré « partagé » par prudence.
4. **Question au PO, page « Confidentialité »** (E2) : les codes WhatsApp du professionnel ne sont cités que sous la condition du compte client (027-x) ; à couvrir aussi au 040-z.
5. **Question à l'architecte, fuseau du client** (E4) : enregistré mais lu par aucun écran. Le garder ?
6. **À confirmer par le PO** : catégorie *Business*, public 18 ans et plus, « aucune fonction de santé ».
7. **Ordre des tickets** : test fermé recommandé sur la production, or 026 ne dépend pas de 028. Le test interne, lui, peut se faire sur la recette.
8. **Non vérifié** : libellés des questions sur la création de compte et la suppression partielle, questions de l'IARC (absents de l'aide).

## Revue + QA (24/12/2026)

**Verdict : verte.** Le questionnaire correspond au code ; un écart manquait avec la page « Confidentialité » (E6), ajouté ici. Il reste à régler **avant l'envoi à Google**, pas avant la fusion.

### Suite complète
Non lancée : documentation seule, base locale éteinte. `pnpm format:check` : vert (il ne lit pas `docs/`).

### Critères d'acceptation
- CA1 : ✅ limites relues dans l'aide de Google ; longueurs recomptées depuis `fiche.md` : 27, 75, 1 628 et 21, 60, 1 172.
- CA2 : ✅ les six textes de `fiche.md` sont identiques à cette fiche, aux 6 espaces insécables près ; ni prix, ni promesse chiffrée, ni comparaison.
- CA3 : ✅ après correction (E6). Comparé au schéma, à la connexion, aux envois (Meta, LiveKit, notifications), aux tâches, aux journaux, aux cookies et à `privacy.json`.
- CA4 : ✅ ni code fixe, ni accès permanent, ni identifiant écrit. Libellés et durée du code (6 chiffres, 5 minutes) conformes à l'appli.
- CA5 : ✅ relus dans l'aide : trois clés de signature, 12 testeurs pendant 14 jours, accès réutilisable. Le reste du pas-à-pas : lecture seule.
- CA6 : ✅ ni donnée personnelle, ni secret, ni chemin du poste, ni mention d'IA dans le diff et les commits.

### Revue
Bloquant :
- (aucun)

Important :
- **E6** — la langue du client est gardée (`Reminder.locale`) et envoyée à Meta, sans que la page « Confidentialité » le dise. **Au PO** : fixer le texte et désigner le ticket (le 058 modifie déjà cette liste).
- **BUG-031** (hors périmètre) — l'identifiant d'un message WhatsApp contient un numéro ; `ProcessedWebhook` le garde sans limite, même après suppression du compte. À corriger avant le 021-z.
- **Journaux de Render** — avec un espace Pro, Render journalise l'adresse IP et l'adresse de chaque requête, donc le nom cherché sur P7 (`?q=`) et les jetons des liens personnels. À trancher par l'architecte avant le 028 ; la page « Confidentialité » (`retention.5`) serait à revoir.

Mineur :
- Resend n'est pas encore dans le code : sa ligne est à revérifier au 012-b.

### Petites corrections faites par la QA (commit séparé)
- `securite-des-donnees.md` : langue du client, écart E6, réserves sur les journaux, Resend et l'identifiant WhatsApp.
- `pas-a-pas.md` : E3, E5 et E6 ajoutés aux conditions avant l'envoi du questionnaire.
- Les réponses à cocher dans la console ne changent pas.

### Contre-épreuves
Sans objet : aucun test.

### Non vérifié
- La console Google Play (libellés, questions de l'IARC).
- L'arabe par une personne de langue maternelle.
- Les contrats de Render, Meta et Resend, non relus ; celui de LiveKit l'a été (2.3 et annexe 1).
- BUG-031 sur un vrai message ; l'espace Render de production.

## Recette PO (24/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : cette fiche et les trois fichiers de `docs/play-store/`, comparés à la page « Confidentialité ». Console non ouverte. Faite avant que la revue + QA soit écrite : si elle change une réponse ou un texte, le PO relit ce point.

### Textes de `fiche.md`
Conformes en `fr` et `ar`. Longueurs revérifiées : 27, 75 et 1 628 en français ; 1 172 pour la description longue arabe. Les six espaces insécables du français sont en place.

### Les trois réponses à confirmer
1. **Catégorie : *Business*, confirmée** [P]. Google illustre *Productivity* par « calendar » et *Business* par des outils de travail ; les deux sont admises. Rendo s'adresse à un professionnel qui gère ses clients, pas à quelqu'un qui cherche un agenda personnel. La catégorie peut changer plus tard.
2. **Public : 18 ans et plus, confirmé** [P]. L'appli est l'outil du professionnel. Un client mineur (l'élève d'un prof) réserve dans son navigateur, sans l'appli. Ne pas cocher *Restrict Minor Access*. Les visuels du 026-b ne doivent rien montrer qui s'adresse à des enfants.
3. **Santé : « My app doesn't provide any health features », confirmé** [P], sous condition. Google classe dans la santé la prise de rendez-vous **médicaux** et la téléconsultation [F]. Rendo est un outil général : aucune fonction propre à un métier, aucune donnée de santé demandée, aucun soignant visé par la fiche. Un médecin peut toutefois s'en servir : Google pourrait juger autrement. Dans ce cas, déclarer *Healthcare Services and Management*, sans contester. **La réponse est à revoir avant de démarcher psychologues et thérapeutes**, ou si un texte ou un visuel parle de santé.

Règle S-079 du registre.

### Réserves
1. **E1, LiveKit** : texte fixé ; livré par le 027-x (CA12).
2. **E2, codes WhatsApp du professionnel** : textes fixés ; livrés par le 027-x (CA12).
3. **E4, fuseau du client** : la description dit « seulement ce qu'il faut ». La première PR du 058 doit être en ligne avant la publication de la fiche.
4. **`docs/play-store/`** : trois confirmations et décisions de l'architecte reportées. Fait, relu le 24/12/2026.
5. **Arabe** : relecture par une personne de langue maternelle avant la publication.
6. **Porteur** : il valide les textes avant toute saisie dans la console.

Aucun ticket nouveau.

### Relecture après la revue + QA (24/12/2026)
**Verdict inchangé.** Ajouts de la QA relus et confirmés ; les réponses à cocher dans la console ne changent pas.
- **E6** : textes fixés (langue du client, langue et lien du rendez-vous transmis à Meta, durée des rendez-vous du professionnel) ; livrés par le 027-x (CA12), avec E1 et E2.
- **Journaux de Render** : si l'adresse des requêtes y est gardée, un nom de client cherché sur P7 l'est aussi. La réponse *In-app search history* et le texte `retention.5` seraient alors à revoir : le PO attend la décision de l'architecte (028).
- **BUG-031** : à corriger avant le 021-z, comme le demande la QA. La page « Confidentialité » promet « l'heure de votre message, jamais son texte », et l'effacement des données.
- Deux retouches du PO : réserve sur *In-app search history* dans `securite-des-donnees.md` ; dans `pas-a-pas.md`, l'aide de Google ne dit pas que les organisations échappent à la règle des 12 testeurs.

## PR

PR #125 vers `develop`, ouverte le 2026-12-24 (documentation seulement). Fusion quand la CI est verte (décision 48). Les textes de la fiche Play Store restent à valider par le porteur avant toute publication.
