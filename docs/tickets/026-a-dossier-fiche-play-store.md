# Ticket 026-a — Dossier de la fiche Play Store

- **Statut** : en revue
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
- [ ] CA1 : longueurs maximales de chaque champ relevées dans l'aide officielle de Google Play, date et adresse notées ; chaque texte tient dedans (compte écrit à côté).
- [ ] CA2 : textes au vouvoiement, sans prix, chiffre inventé, promesse non tenue ni comparaison ; ils ne citent que les sept points du périmètre.
- [ ] CA3 : « sécurité des données » couvre chaque donnée de l'architecture, partie 9 (nom, numéro, adresse e-mail, rendez-vous, notifications, visio non enregistrée) et chaque destinataire ; **aucune contradiction** avec la page « Confidentialité ». Tout écart est signalé, pas masqué.
- [ ] CA4 : le cas de l'examen par Google est traité : l'appli demande une connexion par code. Proposer une solution sans affaiblir la connexion ni écrire d'identifiant dans le dépôt.
- [ ] CA5 : pas-à-pas vérifié dans l'aide officielle, dates notées : compte, fiche, test fermé, testeurs, règle des 12 testeurs pendant 14 jours, empreinte à **ajouter** à `ANDROID_CERT_SHA256`, désinstallation de l'appli installée à la main.
- [ ] CA6 : aucune donnée personnelle : nom du responsable et contact remplacés par « à saisir par le porteur ».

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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
