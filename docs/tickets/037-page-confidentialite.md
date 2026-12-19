# Ticket 037 — Page « confidentialité »

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #89)
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 032-b (identité du produit sur les pages communes) ; 036 (page `/suppression-compte`, à laquelle elle renvoie) ; textes fixés par le PO d'après la partie 9 de l'architecture ; **nom du responsable et adresse de contact choisis par le porteur** (voir `docs/tickets/LISEZMOI.md`) ; maquette validée
- **Besoins** : décision 20.2 (« Page "confidentialité" : Oui ») ; Google Play, règle « User Data » (S-015) ; CNDP, information des personnes dans un formulaire (S-014) ; architecture parties 7.0, 9
- **Recette PO** : requise (tous les textes)
- **Maquette** : `docs/design/maquettes/confidentialite.html` et `.md` (designer, 2026-12-19 ; structure, places des textes et des réglages, textes proposés à réécrire par le PO) — à valider par le porteur
- **Branche** : `feature/037-page-confidentialite`

## Besoin (porteur)
« Oui » (décision 20.2). Google Play l'exige pour publier une appli : lien dans la fiche du Play Store **et** dans l'appli ; la CNDP demande d'informer les personnes qui laissent leurs coordonnées dans un formulaire (avis du PO).

## Objectif
Une page publique, simple, en français et en arabe, au vouvoiement, dit qui édite le produit et comment le joindre, quelles données sont gardées, pourquoi, où elles vont, combien de temps, et comment les corriger ou les supprimer. Elle est accessible depuis les endroits où l'on donne ses données.

## Critères d'acceptation
- [ ] CA1 : page `/confidentialite` (identité du produit), en `fr` et `ar`, en HTML (pas un PDF), accessible sans compte ; texte fixé par le PO.
- [ ] CA2 : contenu minimal : responsable (nom choisi par le porteur) et moyen de contact ; données gardées (partie 9.1) ; finalités ; destinataires et pays (partie 9.2 : hébergeur en Europe, Meta, LiveKit, Resend, Google) ; durées de conservation (dont celle des sauvegardes, notée au ticket 036) ; droits d'accès, de rectification, d'opposition et d'effacement, et comment les exercer (P11, fiche client chez le professionnel, `/suppression-compte`, contact) ; emplacement du numéro de récépissé de la CNDP, à compléter quand le porteur l'aura.
- [ ] CA3 : liens vers cette page depuis C2 (mention d'information, ticket 015), P1, les Réglages (P9), la page de présentation (033) et `/suppression-compte` (036) ; dans l'appli Android, accessible depuis les Réglages.
- [ ] CA4 : adresse de la page notée dans `docs/deploiement.md` pour la fiche du Play Store (026) et l'écran d'autorisation Google (028).
- [ ] CA5 : page indexable en production ; date de dernière mise à jour affichée.
- [ ] CA6 : tests automatiques (page servie, liens présents depuis chaque écran cité, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (pas de thème de professionnel), avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : texte long en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client qui ouvre le lien depuis le formulaire, sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (`docs/revues/2026-12-19-maquettes-etape-8-po.md`). Ils **remplacent** la partie 9 de la maquette `confidentialite.md`. Arabe : **relecture par une personne de langue maternelle arabe à faire avant la fusion**. Dans l'arabe, « Rendo », les noms des services, l'adresse e-mail et `cndp.ma` sont isolés (`<bdi>`). Les listes ont **une clé par élément** (`.1`, `.2`…), dans l'ordre du tableau. Phrases au vouvoiement, 15 mots au plus sauf les listes de destinataires.

**En-tête, sommaire, introduction**
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.pageTitle` | Confidentialité · Rendo | الخصوصية · روندو | ☑ 2026-12-19 |
| `privacy.title` | Confidentialité | الخصوصية | ☑ 2026-12-19 |
| `privacy.updatedAt` | Mise à jour le {date}. | آخر تحديث: {date}. | ☑ 2026-12-19 ; `{date}` = date écrite dans les fichiers de traduction (jour de la fusion du 037), changée par le PO à chaque changement du texte, jamais la date de fabrication |
| `privacy.intro` | Cette page dit quelles données Rendo garde, pourquoi, où elles vont, combien de temps, et comment les faire corriger ou effacer. | تبيّن هذه الصفحة البيانات التي يحتفظ بها Rendo، ولماذا، وإلى أين تذهب، وإلى متى، وكيف يمكنكم تصحيحها أو حذفها. | ☑ 2026-12-19 |
| `privacy.backToSettings` | Retour aux réglages | العودة إلى الإعدادات | ☑ 2026-12-19 |
| `privacy.toc.title` | Sur cette page | في هذه الصفحة | ☑ 2026-12-19 |
| `privacy.skipToContent` (reprendre la clé commune si elle existe) | Aller au contenu | الانتقال إلى المحتوى | ☑ 2026-12-19 |

**En bref**
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.summary.title` | En bref | باختصار | ☑ 2026-12-19 |
| `privacy.summary.minimum` | Nous gardons seulement ce qu'il faut pour vos rendez-vous. | نحتفظ فقط بما يلزم لمواعيدكم. | ☑ 2026-12-19 |
| `privacy.summary.noSale` | Vos données ne sont ni vendues ni utilisées pour de la publicité. | لا تُباع بياناتكم ولا تُستعمل للإشهار. | ☑ 2026-12-19 |
| `privacy.summary.noRecording` | La visio n'est jamais enregistrée. | مكالمة الفيديو لا تُسجَّل أبدًا. | ☑ 2026-12-19 (S-050) |
| `privacy.summary.rights` | Vous pouvez faire corriger ou effacer vos données. | يمكنكم طلب تصحيح بياناتكم أو حذفها. | ☑ 2026-12-19 |

**1. Qui est responsable** (`id` `responsable`)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.controller.title` | Qui est responsable | من المسؤول | ☑ 2026-12-19 |
| `privacy.section.controller.editor` | Rendo est édité par {controllerName}, responsable de ce service. | Rendo من إصدار {controllerName}، المسؤول عن هذه الخدمة. | ☑ 2026-12-19 |
| `privacy.section.controller.contact` | Pour toute question sur vos données, écrivez à {contact}. | لأي سؤال عن بياناتكم، راسلونا على {contact}. | ☑ 2026-12-19 |
| `privacy.section.controller.cndp` (ligne absente si `CNDP_RECEIPT` est vide) | Déclaration auprès de la CNDP : récépissé n° {cndpReceipt}. | التصريح لدى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي: وصل رقم {cndpReceipt}. | ☑ 2026-12-19 |
| `privacy.section.controller.proRole.1` | Le professionnel chez qui vous prenez rendez-vous voit vos données et peut effacer votre fiche. | المهني الذي تحجزون عنده يرى بياناتكم ويمكنه حذف بطاقتكم. | ☑ 2026-12-19 (S-064) |
| `privacy.section.controller.proRole.2` | Rendo les garde pour lui et ne s'en sert que pour le service décrit ici. | يحتفظ بها Rendo لحسابه ولا يستعملها إلا للخدمة الموصوفة هنا. | ☑ 2026-12-19 (S-064) |

**2. Les données que nous gardons** (`id` `donnees`)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.data.title` | Les données que nous gardons | البيانات التي نحتفظ بها | ☑ 2026-12-19 |
| `privacy.section.data.client.title` | Si vous prenez rendez-vous | إذا كنتم تحجزون موعدًا | ☑ 2026-12-19 |
| `privacy.section.data.client.1` | Le nom que vous donnez et votre numéro WhatsApp. | الاسم الذي تقدّمونه ورقم واتساب الخاص بكم. | ☑ 2026-12-19 |
| `privacy.section.data.client.2` | Vos rendez-vous : jour, heure, visio ou sur place, et leur état (réservé, confirmé, annulé). | مواعيدكم: اليوم والساعة، بالفيديو أو حضوريًا، وحالتها (محجوز، مؤكَّد، ملغى). | ☑ 2026-12-19 |
| `privacy.section.data.client.3` | Votre réponse au rappel, et si nos messages WhatsApp ont été envoyés, reçus ou lus. « Lu » dépend de votre réglage de confirmation de lecture dans WhatsApp. | جوابكم على التذكير، وهل أُرسلت رسائلنا على واتساب أو وصلت أو قُرئت. تتوقف «قُرئت» على إعداد تأكيد القراءة لديكم في واتساب. | ☑ 2026-12-19 (S-045) |
| `privacy.section.data.client.4` | Le fuseau horaire de votre téléphone. Il n'est jamais affiché. | المنطقة الزمنية لهاتفكم. لا تُعرض أبدًا. | ☑ 2026-12-19 (S-026) |
| `privacy.section.data.client.5` | Si vous écrivez au numéro WhatsApp de Rendo : l'heure de votre message, jamais son texte. | إذا راسلتم رقم واتساب الخاص بـ Rendo: وقت رسالتكم فقط، وليس نصّها أبدًا. | ☑ 2026-12-19 (S-008) |
| `privacy.section.data.client.required` | Le nom et le numéro sont nécessaires : sans eux, pas de rendez-vous ni de rappel. | الاسم والرقم ضروريان: بدونهما لا موعد ولا تذكير. | ☑ 2026-12-19 (loi 09-08, art. 5 : caractère obligatoire des réponses) |
| `privacy.section.data.pro.title` | Si vous êtes professionnel | إذا كنتم مهنيين | ☑ 2026-12-19 |
| `privacy.section.data.pro.1` | Votre nom affiché, votre métier, votre adresse e-mail et votre numéro WhatsApp. | اسمكم المعروض ومهنتكم وبريدكم الإلكتروني ورقم واتساب الخاص بكم. | ☑ 2026-12-19 |
| `privacy.section.data.pro.2` | Ce numéro sert seulement à vous connecter ; vos clients ne le voient jamais. | يُستعمل هذا الرقم فقط لتسجيل دخولكم، ولا يراه زبائنكم أبدًا. | ☑ 2026-12-19 (S-027) |
| `privacy.section.data.pro.3` | Votre langue, vos créneaux et votre thème. | لغتكم وأوقاتكم المتاحة ومظهركم. | ☑ 2026-12-19 (« المظهر » comme `proSettings.theme`) |
| `privacy.section.data.pro.4` | Le nombre de vos messages WhatsApp et les minutes de vos visios. | عدد رسائلكم على واتساب ودقائق مكالمات الفيديو. | ☑ 2026-12-19 (S-054) |
| `privacy.section.data.pro.5` | Les appareils où vous avez activé les notifications. | الأجهزة التي فعّلتم عليها الإشعارات. | ☑ 2026-12-19 |
| `privacy.section.data.never.title` | Ce que nous ne gardons pas | ما لا نحتفظ به | ☑ 2026-12-19 |
| `privacy.section.data.never.1` | Le contenu des visios : ni image ni son. | محتوى مكالمات الفيديو: لا صورة ولا صوت. | ☑ 2026-12-19 |
| `privacy.section.data.never.2` | Le motif du rendez-vous ou des notes de séance : Rendo ne les demande pas. | سبب الموعد أو ملاحظات الحصص: لا يطلبها Rendo. | ☑ 2026-12-19 (dit « ne les demande pas » : un client peut toujours écrire autre chose dans le champ du nom) |
| `privacy.section.data.never.3` | Un mot de passe ou une adresse postale : Rendo ne les demande pas. | كلمة مرور أو عنوان بريدي: لا يطلبهما Rendo. | ☑ 2026-12-19 |

**3. Pourquoi nous les gardons** (`id` `pourquoi`)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.purposes.title` | Pourquoi nous les gardons | لماذا نحتفظ بها | ☑ 2026-12-19 |
| `privacy.section.purposes.1` | Réserver un créneau et l'afficher dans l'agenda du professionnel. | حجز موعد وإظهاره في جدول مواعيد المهني. | ☑ 2026-12-19 |
| `privacy.section.purposes.2` | Envoyer les rappels et les messages d'annulation sur WhatsApp. | إرسال التذكيرات ورسائل الإلغاء عبر واتساب. | ☑ 2026-12-19 |
| `privacy.section.purposes.3` | Ouvrir la visio du rendez-vous. | فتح مكالمة الفيديو الخاصة بالموعد. | ☑ 2026-12-19 |
| `privacy.section.purposes.4` | Vous connecter avec un code. | تسجيل دخولكم برمز. | ☑ 2026-12-19 |
| `privacy.section.purposes.5` | Prévenir le professionnel quand un client réserve, confirme ou annule. | تنبيه المهني عندما يحجز زبون أو يؤكد أو يلغي. | ☑ 2026-12-19 |
| `privacy.section.purposes.6` | Compter les messages et les minutes de visio de chaque professionnel. | احتساب الرسائل ودقائق الفيديو لكل مهني. | ☑ 2026-12-19 (ne parle pas d'abonnement : aucun prix fixé) |
| `privacy.section.purposes.7` | Protéger le service contre les abus. | حماية الخدمة من الاستعمال المسيء. | ☑ 2026-12-19 |

**4. Où vont vos données** (`id` `destinataires`) — trois clés par service : `.name`, `.data`, `.where` (colonnes « Service », « Ce qu'il reçoit », « Où »)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.recipients.title` | Où vont vos données | إلى أين تذهب بياناتكم | ☑ 2026-12-19 |
| `privacy.section.recipients.col.service` / `.col.data` / `.col.where` | Service / Ce qu'il reçoit / Où | الخدمة / ما تتلقاه / أين | ☑ 2026-12-19 |
| `privacy.section.recipients.pro.*` | Le professionnel / Le nom, le numéro et les rendez-vous de ses clients, et l'état des messages. / Dans son espace Rendo | المهني / اسم زبائنه ورقمهم ومواعيدهم، وحالة الرسائل. / في فضائه على Rendo | ☑ 2026-12-19 (S-033 : le professionnel est destinataire) |
| `privacy.section.recipients.render.*` | Render (hébergeur) / Le site et la base de données : tout ce qui est décrit plus haut. / Allemagne (Francfort, Union européenne) | Render (المستضيف) / الموقع وقاعدة البيانات: كل ما سبق وصفه. / ألمانيا (فرانكفورت، الاتحاد الأوروبي) | ☑ 2026-12-19 |
| `privacy.section.recipients.meta.*` | Meta (WhatsApp) / Le numéro, le nom du professionnel, le jour et l'heure, pour les rappels et les messages d'annulation. Meta les garde 30 jours au plus. / Société américaine ; serveurs aux États-Unis et dans d'autres pays | Meta (واتساب) / الرقم واسم المهني واليوم والساعة، من أجل التذكيرات ورسائل الإلغاء. تحتفظ بها Meta مدة أقصاها 30 يومًا. / شركة أمريكية؛ خوادم في الولايات المتحدة وفي بلدان أخرى | ☑ 2026-12-19 (S-064, [F] R16) |
| `privacy.section.recipients.livekit.*` | LiveKit (visio) / L'image et le son de la visio, seulement pendant qu'elle a lieu, et sa durée. / Société américaine ; la visio passe par le serveur le plus proche | LiveKit (الفيديو) / صورة مكالمة الفيديو وصوتها، أثناء إجرائها فقط، ومدتها. / شركة أمريكية؛ تمرّ مكالمة الفيديو عبر أقرب خادم | ☑ 2026-12-19 |
| `privacy.section.recipients.resend.*` | Resend (e-mails) / L'adresse e-mail du professionnel, pour lui envoyer un code de connexion. / États-Unis | Resend (البريد الإلكتروني) / البريد الإلكتروني للمهني، لإرسال رمز الدخول إليه. / الولايات المتحدة | ☑ 2026-12-19 ; **pays à confirmer par l'architecte** (si la région d'envoi choisie est en Europe : « Irlande (Union européenne) » / « أيرلندا (الاتحاد الأوروبي) ») |
| `privacy.section.recipients.google.*` | Google / Seulement si le professionnel choisit « Continuer avec Google » : son nom et son adresse e-mail. / États-Unis | Google / فقط إذا اختار المهني «المتابعة باستخدام Google»: اسمه وبريده الإلكتروني. / الولايات المتحدة | ☑ 2026-12-19 |
| `privacy.section.recipients.push.*` | Service de notification du téléphone ou du navigateur (Google, Apple, Microsoft ou Mozilla) / Les notifications du professionnel, chiffrées : ce service ne peut pas les lire. / États-Unis | خدمة الإشعارات في الهاتف أو المتصفح (Google أو Apple أو Microsoft أو Mozilla) / إشعارات المهني، مشفّرة: لا تستطيع هذه الخدمة قراءتها. / الولايات المتحدة | ☑ 2026-12-19 ; **liste des services à confirmer par l'architecte** (ticket 024) |
| `privacy.section.recipients.video.title` | La visio | مكالمة الفيديو | ☑ 2026-12-19 |
| `privacy.section.recipients.video.1` | La visio n'est jamais enregistrée, ni l'image ni le son. | مكالمة الفيديو لا تُسجَّل أبدًا، لا الصورة ولا الصوت. | ☑ 2026-12-19 (S-050) |
| `privacy.section.recipients.video.2` | Rendo compte seulement sa durée. | يحتسب Rendo مدتها فقط. | ☑ 2026-12-19 |
| `privacy.section.recipients.video.3` | Rendo ne peut pas empêcher l'autre personne de filmer son propre écran. | لا يستطيع Rendo منع الطرف الآخر من تصوير شاشته. | ☑ 2026-12-19 (S-050) |
| `privacy.section.recipients.whatsappStatus` | Le professionnel voit l'état des messages WhatsApp envoyés à son client (envoyé, reçu, lu) et sa réponse au rappel. | يرى المهني حالة رسائل واتساب المرسلة إلى زبونه (أُرسلت، وصلت، قُرئت) وجوابه على التذكير. | ☑ 2026-12-19 (décision PO du 2026-12-16) |

**5. Combien de temps** (`id` `duree`)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.retention.title` | Combien de temps | إلى متى | ☑ 2026-12-19 |
| `privacy.section.retention.1` | Les rendez-vous et les fiches des clients : tant que le professionnel garde son compte, ou jusqu'à ce qu'il efface la fiche. | المواعيد وبطاقات الزبائن: ما دام المهني يحتفظ بحسابه، أو إلى أن يحذف البطاقة. | ☑ 2026-12-19 |
| `privacy.section.retention.2` | Le compte d'un professionnel : jusqu'à sa suppression. Tout est alors effacé dans l'heure qui suit. | حساب المهني: إلى حين حذفه. يُحذف حينها كل شيء خلال الساعة الموالية. | ☑ 2026-12-19 (S-059) |
| `privacy.section.retention.3` | Les liens personnels des rappels : ils ne marchent plus après le rendez-vous. | الروابط الشخصية في التذكيرات: تتوقف بعد الموعد. | ☑ 2026-12-19 |
| `privacy.section.retention.4` | Les codes de connexion : valables 5 minutes, puis effacés dans les 24 heures. | رموز الدخول: صالحة لمدة 5 دقائق، ثم تُحذف خلال 24 ساعة. | ☑ 2026-12-19, recette (valeurs de l'architecte : codes 5 minutes, purge quotidienne ; « empreinte » retiré, mot technique) |
| `privacy.section.retention.5` | Les journaux techniques, sans numéro complet : effacés au bout de 7 jours. | السجلات التقنية، بدون رقم كامل: تُحذف بعد 7 أيام. | ☑ 2026-12-19, recette (texte du développeur gardé ; Render, espace Hobby) |
| `privacy.section.retention.6` | Les copies de secours de notre hébergeur : effacées au bout de {duration}. | النسخ الاحتياطية لدى مستضيفنا: تُحذف بعد {duration}. | ☑ 2026-12-19 (ticket 036, CA8 ; `{duration}` = `common.hostBackupDuration`, « 7 jours ») |

**6. Vos droits** (`id` `droits`)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.rights.title` | Vos droits | حقوقكم | ☑ 2026-12-19 |
| `privacy.section.rights.intro` | Vous pouvez demander à voir vos données, à les faire corriger ou effacer, et vous opposer à leur usage. C'est gratuit. | يمكنكم طلب الاطلاع على بياناتكم أو تصحيحها أو حذفها، والاعتراض على استعمالها. هذا مجاني. | ☑ 2026-12-19 (S-016) |
| `privacy.section.rights.client.title` | Vous êtes client | إذا كنتم زبائن | ☑ 2026-12-19 |
| `privacy.section.rights.client.text` | Le professionnel peut effacer votre fiche dans Rendo : demandez-le-lui. Pour voir ou corriger vos données, écrivez-nous. | يمكن للمهني حذف بطاقتكم في Rendo: اطلبوا منه ذلك. للاطلاع على بياناتكم أو تصحيحها، راسلونا. | ☑ 2026-12-19 (le professionnel ne peut pas corriger le nom d'un client en V1) |
| `privacy.section.rights.pro.title` | Vous êtes professionnel | إذا كنتم مهنيين | ☑ 2026-12-19 |
| `privacy.section.rights.pro.text` | Corrigez votre nom et votre métier dans Réglages, puis « Votre compte ». Vous pouvez aussi y supprimer votre compte. | صحّحوا اسمكم ومهنتكم في «الإعدادات» ثم «حسابكم». ويمكنكم أيضًا حذف حسابكم من هناك. | ☑ 2026-12-19 (libellés à aligner sur ceux de P9 et P11 au moment du code) |
| `privacy.section.rights.deletionLink` | Comment supprimer votre compte | كيف تحذفون حسابكم | ☑ 2026-12-19 |
| `privacy.section.rights.contact` | Écrivez-nous à {contact}. Nous répondons dans les 10 jours. | راسلونا على {contact}. نجيب خلال 10 أيام. | ☑ 2026-12-19 (S-016, S-060, décision 51) |
| `privacy.section.rights.cndp` | Si notre réponse ne vous convient pas, vous pouvez vous adresser à la CNDP, sur cndp.ma. | إذا لم يُرضِكم جوابنا، يمكنكم التوجه إلى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي عبر cndp.ma. | ☑ 2026-12-19 (S-064, [F] R17) ; `cndp.ma` en lien vers `https://www.cndp.ma` |

**7. Cookies** (`id` `cookies`)
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.cookies.title` | Cookies | ملفات تعريف الارتباط | ☑ 2026-12-19 |
| `privacy.section.cookies.intro` | Rendo n'utilise que les cookies nécessaires à son fonctionnement. Aucun cookie de publicité ni de mesure d'audience. | لا يستعمل Rendo إلا ملفات تعريف الارتباط الضرورية لعمله. لا شيء للإشهار ولا لقياس عدد الزوار. | ☑ 2026-12-19 |
| `privacy.section.cookies.1` | Votre session, pour garder votre connexion ouverte. | جلستكم، لإبقاء دخولكم مفتوحًا. | ☑ 2026-12-19 |
| `privacy.section.cookies.2` | La langue choisie. | اللغة المختارة. | ☑ 2026-12-19 |
| `privacy.section.cookies.3` | Votre réservation, gardée une heure au plus pour afficher sa confirmation. | حجزكم، يُحتفظ به ساعة على الأكثر لعرض تأكيده. | ☑ 2026-12-19 |
| `privacy.section.cookies.4` | Pour le professionnel : l'affichage de l'agenda choisi sur cet appareil, gardé un an. | للمهني: طريقة عرض جدول المواعيد المختارة على هذا الجهاز، يُحتفظ بها سنة. | ☑ 2026-12-19 (`agendaView`) |
| `privacy.section.cookies.5` | Pour le professionnel : le nom du client qu'il vient de supprimer, gardé une minute au plus, puis effacé. | للمهني: اسم الزبون الذي حذفه للتو، يُحتفظ به دقيقة على الأكثر، ثم يُحذف. | ☑ 2026-12-19 (`rdv_client_deleted`) |

Liste des cookies à confirmer par l'architecte avant le code (noms et durées réels, dont un éventuel témoin de la connexion Google) ; tout cookie de plus ajoute une ligne, relue par le PO.

**Pied, liens des autres écrans, Réglages**
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.footer.deleteAccount` / `privacy.footer.home` | Supprimer votre compte / Accueil | حذف حسابكم / الصفحة الرئيسية | ☑ 2026-12-19 |
| `common.privacy` (existant ; remplace `common.privacyLink` prévu au découpage) | Confidentialité | الخصوصية | ☑ 2026-12-19 |
| `proSettings.privacy.label` / `proSettings.privacy.hint` (ligne de P9 ; `.label` remplace `proSettings.privacy`, recette du 2026-12-19) | Confidentialité / Les données que Rendo garde | الخصوصية / البيانات التي يحتفظ بها Rendo | ☑ 2026-12-19 |
| `privacy.updatedOn` (valeur de `{date}` de `privacy.updatedAt`, ajoutée à la recette du 2026-12-19) | 19 décembre 2026 | 19 دجنبر 2026 | ☑ 2026-12-19 ; à changer si la fusion a lieu un autre jour, et à chaque changement du texte |

**Étape 9 (compte client, tickets 027)** : places réservées de la maquette ; textes écrits par le PO avec ces tickets (e-mail facultatif du client, codes envoyés par WhatsApp à Meta et par e-mail à Resend, durée du compte client, suppression depuis « Mes rendez-vous »).

## Hors périmètre
- Bandeau de consentement aux cookies : seuls des cookies nécessaires (session, langue) sont prévus ; à revoir si un outil de mesure d'audience est ajouté (non prévu).
- Conditions générales d'utilisation (non demandées).
- La formalité auprès de la CNDP : action du porteur.

## Questions au porteur
- Le nom affiché comme responsable et l'adresse de contact sont publics : voir la question dans `docs/tickets/LISEZMOI.md`.

## Décisions
- 2026-12-19, architecte (bloquants 1 et 2 de la revue + QA) : **on corrige le code, pas le texte** (le moins de données possible, l'écran ne perd rien). Les deux phrases de la page restent telles quelles.
  - **Bloquant 1, LiveKit ne reçoit plus aucun nom.** Raison : les écrans de visio (C5 client, visio du pro depuis P6 ; ticket 022) ont déjà le nom de l'autre personne par notre serveur : `otherName` est passé par `app/(app)/visio/[token]/page.tsx` (nom affiché du pro) et par `app/(app)/pro/(espace)/rendez-vous/[id]/visio/page.tsx` (`detail.displayName`, le nom du client tel qu'il apparaît dans P6), et l'aperçu avant d'entrer ne lit que lui. Seule la salle lisait `other?.name || otherName`. L'identité dans la salle reste neutre (`client` / `professional`). Petit effet visible, voulu : le pro voit dans la salle le même nom que dans P6 (au lieu du nom tapé à la réservation), comme dans l'aperçu.
    À changer :
    - `packages/integrations/src/video/video-service.ts` : retirer `displayName` de `VideoAccessRequest` ;
    - `packages/integrations/src/video/livekit-video-service.ts` : ne plus passer `name` à `AccessToken` (identité seule) ;
    - `packages/integrations/src/video/fake-video-service.ts` : retirer `displayName` du jeton factice ;
    - `apps/web/src/server/video/video-entry.ts` : retirer la ligne `displayName` (l. 125) ;
    - `apps/web/src/video/video-room.tsx` (l. 339) : `const name = otherName;` (ne plus lire `other?.name`) ;
    - `packages/db/src/video-room.ts` : retirer `bookedName` et `professionalDisplayName` de `VideoRoomAppointment` et de la sélection s'ils ne servent plus ailleurs ;
    - tests : `video-entry.int.test.ts`, `livekit-video-service.test.ts` (ajouter : le jeton décodé n'a **pas** de champ `name`), `fake-video-service.test.ts`, `video-room.int.test.ts` ;
    - le commentaire « Nom affiché à l'autre personne » disparaît avec le champ.
  - **Bloquant 2, plus d'adresse IP ni de navigateur dans `Session`.** Raison : ces deux champs ne servent à rien chez nous. La limitation de débit de Better Auth est coupée (`rateLimit: { enabled: false }`) ; la nôtre lit l'adresse IP de la requête et ne garde qu'une empreinte à durée courte (`server/rate-limit.ts`), sans rien lire dans `Session` ; aucun écran ne liste les sessions ni les appareils ; aucun code ne lit `session.ipAddress` ni `session.userAgent` (recherche dans le dépôt). Vérifié dans Better Auth 1.7.30 (code installé et documentation officielle `better-auth.com/docs/reference/options`, consultée le 2026-12-19) : `advanced.ipAddress.disableIpTracking: true` fait rendre `null` à `getIP` (`@better-auth/core/utils/ip.mjs`), donc `ipAddress` = `""` à la création de session (`db/internal-adapter.mjs:333`) ; la documentation précise que l'option coupe aussi le limiteur intégré, déjà coupé chez nous. `userAgent` n'a pas d'option : il n'est écrit qu'à la création de la session (`internal-adapter.mjs:334`, jamais à la prolongation), donc un crochet `databaseHooks.session.create.before` qui rend `{ data: { ...session, ipAddress: null, userAgent: null } }` suffit (forme `{ data }` documentée pour les crochets `before`).
    À changer :
    - `apps/web/src/auth/auth.ts` : ajouter `ipAddress: { disableIpTracking: true }` dans `advanced` ; dans le crochet `session.create.before` existant (ticket 036), après le contrôle de suppression, rendre `{ data: { ...session, ipAddress: null, userAgent: null } }` ; commentaire : « Ni adresse IP ni navigateur gardés (page « confidentialité », ticket 037) » ;
    - **migration Prisma de données** (nouvelle, dans `packages/db/prisma/migrations/`) : `UPDATE "Session" SET "ipAddress" = NULL, "userAgent" = NULL;` pour vider les sessions déjà ouvertes (recette). On **garde les colonnes** (schéma attendu par Better Auth, champs facultatifs) ;
    - test d'intégration (à côté de `auth.ts` ou dans le test de connexion existant) : après une connexion par code avec en-têtes `x-forwarded-for` et `user-agent`, la ligne `Session` a `ipAddress` et `userAgent` vides ou nuls ; même contrôle pour le chemin Google si son test existe.
  - **Texte de la page** : rien à ajouter pour ces deux points une fois le code changé. Suggestion non bloquante au PO : LiveKit, comme tout service en ligne, voit techniquement l'adresse IP des appareils pendant la visio ; il peut l'écrire s'il le juge utile (« l'adresse de connexion de votre appareil, le temps de la visio »), sinon rien.
  - Suite : le développeur fait ces changements sur la branche du ticket, puis nouvelle passe courte de revue + QA (contre-épreuve : remettre `name` dans le jeton → le test échoue ; retirer le crochet → le test de session échoue).
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 1) : réglages `CONTACT_EMAIL`, `PRIVACY_CONTROLLER_NAME`, `CNDP_RECEIPT` confirmés, validés dans `apps/web/src/server/privacy-settings.ts`, sans valeur par défaut dans le code ; en production (`SEARCH_INDEXING=1`), `next.config.ts` refuse la fabrication et le démarrage sans nom du responsable ni contact (l'ancienne version reste en ligne) ; **deux adresses** `/confidentialite` et `/ar/confidentialite` avec `hreflang`, comme `/suppression-compte` ; `?depuis=reglages` (valeur unique, lien fixe) ; durées : codes 5 minutes, empreinte effacée dans les 24 h (purge `Verification` à ajouter à la purge quotidienne), journaux 7 jours (Render, espace Hobby) ; destinataires : notifications = Google, Apple, Microsoft ou Mozilla selon l'appareil, contenu chiffré ; Resend = société américaine, envoi depuis l'Irlande si le domaine d'envoi y est créé (ticket 028) ; liste exacte des cookies dans l'avis.
- 2026-12-19, PO (`docs/revues/2026-12-19-maquettes-etape-8-po.md`) : texte final fixé (« Textes exacts »). Points tranchés : (1) **rôle du professionnel** dit en mots simples, sans les mots juridiques « responsable » ou « sous-traitant » pour lui : il voit les données de ses clients et peut effacer une fiche ; Rendo les garde pour lui et ne s'en sert que pour le service [P] (S-064) ; (2) **Meta** : société américaine, serveurs aux États-Unis et dans d'autres pays, messages gardés 30 jours au plus [F] (R16) ; (3) **CNDP** : on dit qu'on peut s'adresser à elle, sur `cndp.ma` [F] (R17) ; (4) **« Nous répondons dans les 10 jours »** vaut pour toutes les demandes (S-016, S-060) ; (5) « l'usage compris dans l'abonnement » devient « compter les messages et les minutes de visio » (aucun prix fixé) ; (6) **le professionnel ajouté aux destinataires** (S-033) ; (7) « ce que nous ne gardons jamais » devient « ce que nous ne gardons pas », avec « Rendo ne les demande pas » pour le motif et les notes (un client peut écrire n'importe quoi dans le champ du nom) ; (8) le client ne peut pas obtenir du professionnel une **correction** de sa fiche en V1 : la page renvoie au contact pour voir ou corriger. En attente de l'architecte : pays de Resend, services de notification, durées des codes et des journaux, liste des cookies. Rappel au porteur : la formalité auprès de la CNDP est à faire avant d'ouvrir le pilote (fait légal, `CLAUDE.md`) ; la page ne bloque pas dessus (ligne du récépissé absente tant qu'il manque).
- 2026-12-18, PO (recette du ticket 035) : ajouter le cookie `rdv_client_deleted` à la liste des cookies nécessaires (espace du professionnel seulement). Texte proposé : « le nom du client que vous venez de supprimer, gardé une minute au plus pour afficher la confirmation, puis effacé ». Texte exact (fr, ar) à fixer avec le reste de la page.
- 2026-12-17, PO (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, S-050) : la page dit que la visio n'est jamais enregistrée (ni image ni son) ; qu'elle passe par le service LiveKit (destinataire, pays à préciser) ; que le service compte seulement la durée de la visio par professionnel ; et qu'il ne peut pas empêcher l'autre personne de filmer son propre écran. Texte exact à écrire avec le reste de la page.
- 2026-12-16, PO (`docs/revues/2026-12-16-maquettes-etape-5-po.md`, ticket 021-f) : la page dit aussi que le professionnel voit l'état des messages WhatsApp envoyés au client (envoyé, reçu, lu) et sa réponse au rappel ; « lu » dépend du réglage de confirmation de lecture du client dans WhatsApp. Texte exact à écrire avec le reste de la page.
- 2026-12-15, chef de projet (ticket 016-a, architecte) : ajouter le cookie `agendaView` à la liste des cookies de la page « confidentialité ». Texte proposé : « l’affichage de l’agenda choisi sur cet appareil, gardé un an ».
- 2026-12-14, PO (avis) : page simple, `fr` et `ar`, vouvoiement, textes écrits par le PO d'après la partie 9 de l'architecture ; ticket placé à l'étape 8, avant 026 ; liens depuis C2, P1 et les Réglages.
- 2026-12-15, PO (décision 34 du porteur) : la page cite, pour le professionnel, l'adresse e-mail **et le numéro WhatsApp, tous deux obligatoires**, gardés pour la connexion ; le numéro n'est jamais montré à ses clients ; il est transmis à Meta quand un code est envoyé sur WhatsApp (à partir de l'étape 9). Pour le client qui crée un compte : son numéro ou son adresse e-mail (au choix), transmis à Meta ou au service d'envoi des e-mails pour le code. Texte final écrit par le PO au moment du ticket.

### Décision du porteur sur le contact
- 2026-12-18, porteur : **adresse de contact** = son e-mail actuel, pour l’instant (à remplacer par `contact@rendo.ma` quand le domaine sera pris). Elle n’est écrite dans **aucun fichier du dépôt** (dépôt public) : c’est un réglage du site, `CONTACT_EMAIL`, saisi par le porteur dans Render ; en local et dans les tests, une adresse fictive. Le code lit ce réglage pour remplir `{contact}`.

## Réalisation (développeur, 19/12/2026)

Page publique `/confidentialite` et `/ar/confidentialite` (groupe `(landing)` et mise en page `ar/`, identité du produit, rendue à chaque requête), d'après la maquette validée et les textes exacts du PO. En-tête : logo (ou « Retour aux réglages » avec `?depuis=reglages`, seule valeur lue, lien fixe `/pro/reglages`) et lien de langue ; titre, date, introduction, « En bref », sommaire (à côté et collant sur ordinateur ≥ 56 em, sous « En bref » sur téléphone ; partie en cours marquée `aria-current`, focus sur le titre choisi), sept parties `h2` aux ancres de la maquette ; destinataires en tableau sur ordinateur, en cartes `dl` sur téléphone, le professionnel en premier ; pied « Supprimer votre compte », « Accueil », « Rendo ». En arabe, les mots latins (Rendo, noms des services), l'adresse et `cndp.ma` sont isolés (`<bdi>`).

Réglages (avis de l'architecte, partie 1.1) : `apps/web/src/server/privacy-settings.ts` lit `PRIVACY_CONTROLLER_NAME` (2 à 120 caractères, sans caractère de contrôle), `CONTACT_EMAIL` (réutilise `readContactEmail`) et `CNDP_RECEIPT` (facultatif ; invalide → un avertissement au journal, nom du réglage seul) ; aucune valeur par défaut ; valeur absente → ligne omise. **Garde de production** dans `next.config.ts` : avec `SEARCH_INDEXING=1`, la fabrication et le démarrage échouent si le nom ou le contact manque (vérifié à la main : `next build` s'arrête avec « Réglage PRIVACY_CONTROLLER_NAME manquant ou invalide… »). Elle couvre aussi `/suppression-compte`.

Purge des codes : **faite dans ce ticket** (demandée par l'architecte pour tenir « effacée dans les 24 heures ») : `deleteExpiredVerifications` (`@rdv/db`) appelée par la purge quotidienne de `apps/jobs` (03:00), avec un test d'intégration.

Liens (CA3) : C1 (pied), C2 (fin de la mention, avant « Réserver »), P1 (nouveau pied, sous le formulaire), page de présentation (pied), `/suppression-compte` (pied), P9 (dernière ligne de « Préférences », icône bouclier, vers la langue du professionnel avec `?depuis=reglages`). Libellé `common.privacy` partout. Plan du site : les deux adresses avec `hreflang` (production seulement). CA4 : adresses notées dans `docs/deploiement.md` (Play Store et écran d'autorisation de Google), avec les deux nouveaux réglages.

**Correction après la revue + QA rouge (19/12/2026, décision de l'architecte : on réduit les données, les phrases de la page ne changent pas)** :
- *Bloquant 1, LiveKit ne reçoit plus aucun nom* : `displayName` retiré de `VideoAccessRequest` (`video-service.ts`), du jeton LiveKit (`livekit-video-service.ts` : identité neutre seule, plus de `name`), du faux (`fake-video-service.ts`) et de `video-entry.ts` ; `video-room.tsx` affiche `otherName` (nom donné par notre serveur) ; `packages/db/src/video-room.ts` ne lit plus `bookedName` ni le nom du professionnel. Tests : le jeton décodé n'a pas de champ `name` ; le faux jeton et l'entrée dans la salle ne contiennent aucun nom ; la lecture du rendez-vous de la salle ne rend aucun nom. Effet visible voulu : dans la salle, le professionnel voit le nom de la fiche (comme dans P6 et l'aperçu), plus le nom tapé à la réservation.
- *Bloquant 2, sessions sans adresse IP ni navigateur* : `auth.ts` pose `advanced.ipAddress.disableIpTracking: true`, et le crochet `session.create.before` (ticket 036) rend `{ data: { ...session, ipAddress: null, userAgent: null } }` après le contrôle de suppression. Migration `20261219090000_session_without_ip_and_browser` : vide les deux champs des sessions existantes (colonnes gardées). Tests d'intégration (`auth.int.test.ts`) : connexion par code avec `x-forwarded-for` et `user-agent` → champs vides ; la migration vide une session remplie. Contre-épreuve faite : sans le `return` du crochet, le test échoue. Pas de test du chemin Google (aucun test de ce chemin dans le projet).
- *Vérifications* : `pnpm check` vert (79 + 177 + 537 + 130 + 286 + 761 + 48 tests). E2E de la visio (site reconstruit, `E2E_PORT=3641`) : 130 réussis, 48 en échec, tous sur une coupure de la base partagée (`P1001` ou « Connection terminated due to connection timeout » : le port 5433 ne répond plus depuis le poste à partir de 11:17 UTC, alors que le conteneur répond en interne ; les tests d’intégration échouent aussi depuis). **Non rejoués** : les 48 tests de visio, ni les e2e de la connexion et de la confidentialité. À relancer dès que la base répond.

### Fichiers modifiés
- Nouveaux : `apps/web/src/privacy/privacy-page.tsx`, `privacy-toc.tsx`, `privacy-links.ts` (+ tests `privacy-links.test.ts`, `privacy-texts.test.ts`) ; `apps/web/src/server/privacy-settings.ts` (+ test) ; `apps/web/src/app/(landing)/confidentialite/page.tsx`, `apps/web/src/app/ar/confidentialite/page.tsx` ; `packages/i18n/src/messages/{fr,ar}/privacy.json` ; `packages/db/src/login-code-purge.ts` (+ test d'intégration) ; `tests/privacy-settings-not-in-repo.test.ts` ; `e2e/tests/confidentialite.spec.ts`, `e2e/tests/captures-037.spec.ts`.
- Modifiés : `apps/web/next.config.ts` (garde), `apps/web/src/seo/site.ts` (+ test : `PRIVACY_PATHS`, plan du site), `account-deletion-page.tsx`, `landing-page.tsx`, `app/(app)/[slug]/page.tsx`, `app/(app)/[slug]/reserver/page.tsx`, `app/(app)/(produit)/pro/connexion/page.tsx`, `app/(app)/pro/(espace)/reglages/page.tsx`, `components/ui/icons.tsx` (`ShieldIcon`) ; `packages/i18n/src/messages/index.ts`, `{fr,ar}/proSettings.json` ; `packages/db/src/index.ts` (+ test des exports) ; `apps/jobs/src/daily-purge.ts` (+ tests) ; `.env.example`, `render.yaml` (valeurs vides, `sync: false`), `e2e/playwright.config.ts` (« Exemple SARL ») ; e2e mis à jour pour les nouveaux arrêts du clavier et le lien de C1 (`choisir-un-creneau`, `reserver-sans-compte`, `reglages`) ; `docs/deploiement.md`.

### Comment tester
- `pnpm check` (vert : 75 + 177 + 537 + 130 + 286 + 759 + 48 tests) ; e2e liés : `E2E_PORT=3641 pnpm test:e2e tests/confidentialite.spec.ts tests/choisir-un-creneau.spec.ts tests/supprimer-son-compte.spec.ts tests/presentation.spec.ts tests/pro-connexion.spec.ts tests/reglages.spec.ts tests/reserver-sans-compte.spec.ts` (4 navigateurs ; axe, 320 px à 200 %, liens depuis chaque écran, retour par « précédent » sur C2 avec la saisie gardée, identité du produit pour un professionnel connecté).
- À la main : `pnpm dev`, poser en local `PRIVACY_CONTROLLER_NAME` et `CONTACT_EMAIL` fictifs, ouvrir `/confidentialite`, `/ar/confidentialite`, puis Réglages > Confidentialité.
- Captures (non versionnées) : `docs/captures/037/` (page fr/ar téléphone et ordinateur, page entière et haut, ouverte depuis les Réglages, 320 px à 200 %, C2 et P9 fr/ar). Pas de captures « avant ».

### Points d'attention pour la revue
- **Textes à valider par le PO (recette)** : les deux durées en attente de l'architecte ont été écrites sans paramètre, d'après ses valeurs : `retention.4` « Les codes de connexion : valables 5 minutes ; seule une empreinte est gardée, effacée dans les 24 heures. » / « رموز الدخول: صالحة لمدة 5 دقائق؛ لا يُحتفظ إلا ببصمتها، وتُحذف خلال 24 ساعة. » ; `retention.5` « … : effacés au bout de 7 jours. » / « السجلات التقنية، بدون رقم كامل: تُحذف بعد 7 أيام. ». **L'arabe de ces deux phrases est de moi** (relecture native à faire, comme le reste).
- Clés ajoutées ou déplacées : `privacy.updatedOn` (« 19 décembre 2026 » / « 19 دجنبر 2026 », la date de `{date}` écrite dans les traductions ; **à changer au jour de la fusion** si elle n'a pas lieu le 19) ; `proSettings.privacy.label` / `.hint` au lieu de `proSettings.privacy` / `proSettings.privacy.hint` (une clé ne peut pas être à la fois un texte et un groupe) ; « Aller au contenu » reprend `landing.skipLink` (même texte, pas de clé commune) ; `retention.6` prend `{duration}` = `common.hostBackupDuration`.
- Sommaire : libellés = titres des parties (la maquette montre des titres raccourcis, « Les données gardées », « Pourquoi »…, sans clé dans la fiche).
- P1 : seul « Confidentialité » est ajouté au pied ; « Retour à l'accueil » de la maquette P1 n'a pas de clé et sort du périmètre.
- Resend « États-Unis » (domaine d'envoi pas encore créé en Irlande, ticket 028) ; Render Hobby 7 jours de journaux.
- La garde de production arrêtera la prochaine mise en ligne de production tant que le porteur n'a pas saisi `PRIVACY_CONTROLLER_NAME` et `CONTACT_EMAIL` (voulu). La recette (sans `SEARCH_INDEXING`) n'est pas touchée.
- Non vérifié : téléphone Android réel, appli Android, mode sombre forcé, iPhone ; lecteur d'écran réel (seulement axe et tests clavier).

## Revue + QA (19/12/2026)

**Verdict : rouge**. Le code, les liens, la garde de production et la purge sont justes et bien testés ; mais deux phrases de la page ne disent pas tout ce que le code fait vraiment des données (LiveKit reçoit les noms ; la connexion garde l'adresse IP et le navigateur). Correction de texte (PO) ou de code (architecte), puis nouvelle passe courte.

### Suite complète
- `pnpm check` : vert (75 + 177 + 537 + 130 + 286 + 759 + 48 tests, 0 échec), plus le test QA (4 cas).
- e2e liés (`E2E_PORT=3671`, `confidentialite`, `choisir-un-creneau`, `supprimer-son-compte`, `presentation`, `pro-connexion`, `reglages`, `reserver-sans-compte`) : **708 réussis**, 132 sautés (projets « affichages éteints »), 0 échec.

### Critères d'acceptation
- CA1 : ✅ e2e (`/confidentialite` et `/ar/confidentialite` sans compte, HTML, identité du produit, aussi pour un pro connecté) ; textes fr et ar comparés **clé par clé** à « Textes exacts » (190 valeurs) : seuls écarts, ceux annoncés dans la réalisation (`retention.4`, `.5`, `.6`, clés regroupées, `skipToContent` → `landing.skipLink`).
- CA2 : ⚠️ tout le contenu demandé est là, mais voir les bloquants 1 et 2 (destinataires et données gardées incomplets par rapport au code). Récépissé : ligne absente sans `CNDP_RECEIPT` ✅.
- CA3 : ✅ e2e (présentation, `/suppression-compte`, P1, C1, C2 avant « Réserver », P9 avec retour) ; appli Android : sans objet tant que 025 n'existe pas (la ligne de P9 y sera).
- CA4 : ✅ lecture de `docs/deploiement.md`.
- CA5 : ✅ `noindex` hors production, plan du site avec `hreflang` (unitaire) ; date affichée.
- CA6 : ✅ côté tests ; captures à valider par le porteur.

### Vérités de la page contrôlées dans le code
- Cookies : la liste de la page correspond exactement à ce que le code écrit (`rendo.*` de la connexion, `NEXT_LOCALE`, `rdv_booking`, `agendaView`, `rdv_client_deleted`) ; figée par le test QA.
- Meta reçoit le numéro, le nom du pro, le jour, l'heure (et les liens personnels) : conforme (`send-due-reminders.ts`). Message libre : seule la trace est gardée (`whatsapp-webhook.ts`) ✅. Fuseau du client gardé, jamais affiché ✅. Codes 5 minutes, empreinte seule ✅ ; purge quotidienne ✅.
- Recette non touchée par la garde : `render.yaml` ne pose pas `SEARCH_INDEXING` ✅.

### Conditions de vérification
- Identité du produit : ✅ e2e ; police agrandie et 320 px : ✅ (e2e 320 px à 200 %, capture) ; fr et ar (RTL, `<bdi>`) : ✅ ; téléphone et ordinateur : ✅ (tableau / cartes) ; clavier : sommaire et focus ✅, lien d'évitement ✅ ; axe ✅. Hors ligne : sans objet (page sans état ; pas encore de service worker, ticket 023). États vide/erreur : réglage absent → ligne omise ✅.

### Revue de code
Bloquant :
1. `privacy.section.recipients.livekit.data` (fr et ar) — la page dit que LiveKit reçoit « l'image et le son … et sa durée » ; or `apps/web/src/server/video/video-entry.ts:125` envoie aussi à LiveKit le **nom** de chaque personne (`displayName` : `bookedName` du client, nom affiché du pro). Proposition : le PO ajoute « le nom affiché des deux personnes » (fr et ar), ou l'architecte décide de ne plus envoyer de nom (la salle n'en a peut-être pas besoin).
2. `privacy.section.data.pro.*` — Better Auth (1.7.30, `db/internal-adapter.mjs:333`) garde dans `Session` l'**adresse IP et le navigateur** (`ipAddress`, `userAgent`) de chaque connexion, pendant la vie de la session (60 jours glissants). La page n'en dit rien. Proposition : soit une ligne de plus (PO, avec la durée), soit l'architecte coupe cet enregistrement (`advanced.ipAddress.disableIpTracking` et un crochet qui vide `userAgent`), puis la page reste telle quelle.
Important :
- (aucun)
Mineur :
- Cookies posés par Better Auth lui-même pendant « Continuer avec Google » (témoin `rendo.state`, 5 minutes, `state.mjs`) : couverts en gros par « Votre session » ; le PO peut préciser « votre connexion » si besoin.
- `data.pro.5` et le destinataire « Service de notification » décrivent le ticket 024, pas encore fait : juste quand 024 sera fusionné (même étape) ; à ne pas publier en production avant.
- Durée de la session (« 60 jours, prolongée quand vous revenez », avis de l'architecte 1.2) non reprise dans « Cookies » : au PO de dire s'il la veut.
- `privacy.updatedOn` = « 19 décembre 2026 » : à changer si la fusion a lieu un autre jour (et après la correction des bloquants, puisque le texte change).

### À la recette PO
- `retention.4` et `retention.5` écrits par le développeur (fr et ar, arabe non relu) : « Les codes de connexion : valables 5 minutes ; seule une empreinte est gardée, effacée dans les 24 heures. » / « Les journaux techniques, sans numéro complet : effacés au bout de 7 jours. » Valeurs conformes au code et à l'avis de l'architecte.
- Relecture native de l'arabe de toute la page (déjà prévue).

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `tests/privacy-cookies-listed.test.ts` (commit `test(037) : liste des cookies…`) : chaque écriture de cookie du site correspond à une ligne de la partie « Cookies », aucun `document.cookie`, une ligne par cookie en fr et en ar (proposé par l'architecte, partie 1.4).

### Contre-épreuves
- Fichier temporaire qui écrit un cookie `rdv_espion` → `privacy-cookies-listed` échoue ; retiré.
- `login-code-purge.ts` : seuil `lte: now` décalé d'une heure → le test d'intégration échoue (le code encore valable est effacé) ; annulé.
- `privacy-settings.ts` : marqueur `SEARCH_INDEXING !== "1"` → `"2"` → 3 tests de la garde en échec ; annulé.
- C2 : lien « Confidentialité » vers `/` → e2e « C1 et C2 » en échec (fr et ar) ; annulé.
- Garde réelle : `SEARCH_INDEXING=1 next build` sans nom ni contact → arrêt avec les deux messages ; sans contact seul → un message. `git diff` vide après chaque essai.

### Non vérifié
- Téléphone Android du porteur, appli Android, iPhone ; lecteur d'écran réel ; mode sombre forcé.
- Relecture native de l'arabe.
- Mise en ligne réelle en production avec la garde (seulement `next build` en local).

### Contre-vérification des deux bloquants (19/12/2026, après `674d62f`) — **inachevée, statut inchangé**
- Lecture : LiveKit ne reçoit plus de nom (`displayName` retiré de l'interface, du faux, du vrai service et de `video-entry.ts` ; jeton = identité neutre `client`/`professional`) ; la salle affiche `otherName` donné par notre serveur. Sessions : `disableIpTracking` et crochet `session.create.before` qui met `ipAddress`/`userAgent` à `null` ; Better Auth 1.7.30 n'écrit ces champs que dans `createSession` (`db/internal-adapter.mjs:333`), chemin commun au code e-mail et à Google (`oauth2/link-account.mjs:373`), donc le crochet couvre les deux. Migration `20261219090000_session_without_ip_and_browser` : un seul `UPDATE … SET NULL`, aucune colonne ni session supprimée ✅.
- Format, lint, types : verts. Tests sans base : `@rdv/web` 684, `@rdv/integrations` 130, dépôt 79, 0 échec.
- Contre-épreuve : `name: "Salma"` remis dans le jeton LiveKit → `livekit-video-service.test.ts` échoue ; annulé.
- **Non fait** : base partagée (port 5433) injoignable depuis le poste pendant toute la passe (conteneur sain, connexion TCP acceptée mais aucune réponse, plus de 6 minutes d'essais). Donc pas de `pnpm check` complet, pas de tests d'intégration (dont les deux nouveaux de `auth.int.test.ts` et leur contre-épreuve), pas d'e2e visio, connexion, confidentialité. À relancer quand la base répond.

**Clôture (chef de projet, 19/12/2026)** : les vérifications restées en attente faute de base locale (`pnpm check` complet, tests d’intégration dont `auth.int.test.ts`, e2e visio, connexion et confidentialité) passent toutes dans la CI de la PR #89 sur `a6406dc` (9 vérifications vertes). Verdict : **revue + QA verte (19/12/2026)**.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : fiche, textes `fr` et `ar` de `packages/i18n/src/messages/{fr,ar}/privacy.json`, décision de l'architecte du 2026-12-19 et captures de `docs/captures/037/` (validées par le porteur). **Non vérifié sur l'appareil de test.** Réserve générale : relecture de l'arabe de toute la page par une personne de langue maternelle arabe (déjà prévue, ne bloque pas la fusion dans `develop`).

**Une seule correction de texte avant la fusion** (fr et ar, rien d'autre) :
- `privacy.section.retention.4`
  - fr : « Les codes de connexion\u00A0: valables 5 minutes, puis effacés dans les 24 heures. » (espace insécable avant « : », comme le reste du fichier)
  - ar : « رموز الدخول: صالحة لمدة 5 دقائق، ثم تُحذف خلال 24 ساعة. »
  - Raison : « empreinte » est un mot technique (ton : pas de jargon). La phrase reste vraie : ce qui est gardé du code est effacé par la purge quotidienne. Pas de nouvelles captures nécessaires (une ligne de liste, même longueur).

**1. Durées écrites par le développeur**
- `retention.4` : valeurs justes (5 minutes, purge quotidienne testée) ; reformulée, voir ci-dessus.
- `retention.5` : **validée telle quelle** (fr et ar). 7 jours = rétention des journaux de Render sur l'espace Hobby (avis de l'architecte). Si l'espace Render change, la durée change avec lui.

**2. Écarts annoncés : tous acceptés**
- `privacy.updatedOn` = « 19 décembre 2026 » / « 19 دجنبر 2026 » : accepté, ajouté au tableau. Le mois en arabe suit l'usage marocain (دجنبر), cohérent avec le reste du produit. À changer seulement si la fusion n'a pas lieu le 19/12/2026 (la correction de `retention.4` se fait le même jour, la date reste bonne).
- `proSettings.privacy.label` / `.hint` : accepté (contrainte technique, textes inchangés) ; tableau mis à jour.
- Sommaire avec les titres entiers des parties : accepté, et même préféré (un seul libellé par partie, rien à traduire en plus ; le sommaire reste lisible sur les captures téléphone et 320 px à 200 %).
- Pied de P1 avec seulement « Confidentialité » : accepté (« Retour à l'accueil » sort du périmètre du ticket).
- « Aller au contenu » = `landing.skipLink` et `retention.6` avec `{duration}` = `common.hostBackupDuration` : acceptés (mêmes textes).

**3. Mineurs de la QA**
- `data.pro.5` et destinataire « Service de notification » (ticket 024, pas encore fait) : **gardés**. Le Play Store (026) dépend de 024 et de 037 ; la page sera donc juste au moment de la publication. Aujourd'hui ces deux lignes n'affirment rien de faux (aucun appareil enregistré, aucune notification envoyée), elles annoncent un usage prochain. Réserve : **pas de mise en ligne publique de production (`SEARCH_INDEXING=1`) avant la fusion de 024** ; si 024 est abandonné ou repoussé après la publication, retirer ces deux lignes (fr et ar) avant.
- Durée de session (60 jours, prolongée à chaque visite) absente de « Cookies » : **pas ajoutée**. Ni la CNDP ni Google Play n'exigent la durée de chaque cookie ; « Votre session, pour garder votre connexion ouverte » est vrai. À reprendre au ticket 027 (compte client) si une durée de session y est fixée.
- Cookie `rendo.state` (5 minutes, pendant « Continuer avec Google ») : couvert par « Votre session, pour garder votre connexion ouverte » (il sert à ouvrir cette connexion). Pas de ligne de plus.

**4. Suggestion de l'architecte (LiveKit voit l'adresse de connexion de l'appareil)** : **pas de texte ajouté.** Raisons : tous les services en ligne de la liste (Render, Meta, Google, LiveKit) voient cette adresse pour transporter les données ; la citer pour LiveKit seul ferait croire qu'il en reçoit plus que les autres ; la page dit ce que chaque service reçoit pour rendre le service. Aucune phrase de la page n'affirme que l'adresse n'est vue par personne.
- Réserve (question à l'architecte, avant la mise en ligne publique, pas avant la fusion) : nos journaux Render ou notre limiteur de débit gardent-ils l'adresse IP en clair plus de quelques minutes ? Si oui, `retention.5` devient « Les journaux techniques, avec l'adresse de connexion mais sans numéro complet\u00A0: effacés au bout de 7 jours. » / « السجلات التقنية، مع عنوان الاتصال وبدون رقم كامل: تُحذف بعد 7 أيام. » (texte prêt, à appliquer seulement sur sa réponse).

**Vérité de la page après la décision de l'architecte du 2026-12-19** (phrase par phrase, sur les parties touchées) :
- `recipients.livekit.data` (« l'image et le son…, et sa durée ») : vrai, LiveKit ne reçoit plus de nom (identité neutre `client` / `professional`).
- `recipients.video.2` (« Rendo compte seulement sa durée ») et `never.1` : vrais.
- `data.pro.*`, `data.client.*` : vrais ; ni adresse IP ni navigateur gardés dans les sessions (crochet + migration), donc rien à ajouter.
- `purposes.7` (« Protéger le service contre les abus ») : vrai (limiteur sur empreinte à durée courte).
- `recipients.pro.data` : vrai ; dans la salle, le pro voit le nom de la fiche (comme dans P6), qui est bien une donnée qu'il a déjà.
- Cookies : liste conforme au code (test QA `privacy-cookies-listed`).

**Réserves (aucun nouveau ticket : elles tiennent dans des fiches existantes)**
- Relecture native de l'arabe de toute la page (dont `retention.4` et `.5`).
- Pas de production publique avant la fusion de 024 (noté aussi pour 026).
- Question à l'architecte sur l'adresse IP dans les journaux (texte de repli prêt ci-dessus).
- Rappel au porteur (fait légal, `CLAUDE.md`) : formalité CNDP avant d'ouvrir le pilote ; la ligne du récépissé apparaîtra quand `CNDP_RECEIPT` sera saisi.

## PR
