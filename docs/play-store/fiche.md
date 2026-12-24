# Fiche du Play Store : textes

Textes fixés par le PO le 2026-12-24 (ticket `026-a`, « Textes exacts »), recopiés au caractère près. Ne rien changer ici sans passer par lui. **Rien n'est saisi dans la console sans l'accord du porteur.** Arabe à faire relire par une personne de langue maternelle avant la publication.

## Longueurs
Limites relevées le **2026-12-24** dans l'aide de Google Play, « Create and set up your app », tableau « Add product details » : https://support.google.com/googleplay/android-developer/answer/9859152?hl=en

| Champ de la console | Maximum | Français | Arabe |
|---|---|---|---|
| *App name* (titre) | 30 | 27 | 21 |
| *Short description* (description courte) | 80 | 75 | 60 |
| *Full description* (description longue) | 4 000 | 1 628 | 1 172 |

Nombre de caractères, espaces et retours à la ligne compris.

**Copier** : bouton de copie du cadre sur GitHub. En français, les espaces avant « : » et « ; » sont insécables (S-038) : elles ne se voient pas, et un éditeur de texte peut les remplacer. Coller directement du cadre à la console.

**Avant de publier** (décision 5 du PO) : les rappels, les messages d'annulation et la visio doivent être ouverts dans la version à laquelle l'appli mène (021-z, 022-z). La première PR du ticket 058 (ne plus garder le fuseau du client) doit aussi être en ligne, car la description dit « seulement ce qu'il faut ». Sinon, la fiche attend.

## Français (langue par défaut, `fr-FR`)
### Titre
```text
Rendo : rendez-vous clients
```

### Description courte
```text
Vos rendez-vous clients en un seul endroit : réservation, rappels et visio.
```

### Description longue
```text
Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit.

Rendo est fait pour les professionnels au Maroc qui reçoivent sur rendez-vous. Vous partagez votre lien, vos clients choisissent leur créneau, et le rendez-vous arrive dans votre agenda.

Comment ça marche
1. Créez votre compte. Aucun mot de passe à retenir.
2. Indiquez vos créneaux. Pour chaque plage : visio ou sur place.
3. Partagez votre lien, par exemple sur WhatsApp.

Pour vous
- Votre agenda par jour, par semaine ou par mois, sur téléphone et sur ordinateur.
- Si vous activez les notifications, une alerte signale chaque réservation, confirmation ou annulation d'un client.
- L'historique de chaque client et le nombre de vos rendez-vous.
- Quand vous annulez un rendez-vous, un message WhatsApp est envoyé à votre client.

Pour vos clients
- Rien à installer : votre page de réservation s'ouvre dans leur navigateur.
- Pas de compte à créer pour réserver la première fois : un nom et un numéro WhatsApp suffisent.
- Un rappel sur WhatsApp la veille et une heure avant, pour confirmer ou annuler.
- La visio s'ouvre depuis le rappel, en un geste. Elle n'est jamais enregistrée.

En français et en arabe
L'appli, la page de réservation et les rappels existent dans les deux langues. Les heures affichées sont celles du Maroc.

Vos données
Rendo garde seulement ce qu'il faut pour vos rendez-vous. Vos données ne sont ni vendues ni utilisées pour de la publicité. Vous pouvez supprimer votre compte depuis l'appli.

Rendo a besoin d'une connexion internet. WhatsApp est une marque de Meta ; Rendo n'est pas un produit de Meta.
```

## Arabe (`ar`)
### Titre
```text
Rendo: مواعيد زبائنكم
```

### Description courte
```text
مواعيد زبائنكم في مكان واحد: الحجز والتذكير ومكالمة الفيديو.
```

### Description longue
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

## Réglages de la fiche
| Champ | Valeur |
|---|---|
| Type | Application (*App*), gratuite (*Free*) |
| Catégorie | *Business* (confirmée par le PO le 2026-12-24 ; elle peut changer plus tard) |
| Étiquettes (*tags*, 5 au plus) | à choisir dans la liste de la console : seulement celles qui décrivent la prise de rendez-vous ou l'agenda |
| Adresse e-mail de contact (obligatoire, **publique**) | à saisir par le porteur |
| Téléphone de contact (facultatif, **public**) | laisser vide, ou à saisir par le porteur |
| Site web (facultatif, conseillé) | adresse du site ouvert par l'appli |
| Captures, icône, image de présentation | ticket `026-b` |

Catégories et étiquettes : https://support.google.com/googleplay/android-developer/answer/9859673?hl=en (lu le 2026-12-24).
