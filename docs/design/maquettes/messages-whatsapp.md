# Textes des messages WhatsApp : deux rappels et message d'annulation (tickets 021-c, 021-z, 022-d)

*Version 2 du 2026-12-16, rédigée par le designer. Statut : **textes fixés par le product-owner le 2026-12-16** (`docs/revues/2026-12-16-maquettes-etape-5-po.md`, registre S-040 à S-046), à montrer au porteur avec les maquettes P6 et C4. **L'arabe est à faire relire par un locuteur natif.** Aperçu visuel : section 5 de `c4-votre-rendez-vous.html` et confirmation d'annulation de `p6-rendez-vous.html`.*
*Sources : tickets 021 (décisions communes), 021-c (décisions du PO du 2026-12-14 : lien de C4 dans le texte, numéro qui ne lit pas les messages, jamais « demain », heure du Maroc), 021-e (CA5), 004 (CA6 : `rappel_sur_place` tant que la visio est cachée) ; `architecture.md` 5.2, 6.1, 8.1 ; ADR 004 ; décisions 17.6, 17.12, 25, 26 du porteur ; `principes.md` 3.1, 3.2, 3.5 ; sources S-007, S-008, S-018, S-026.*

---

## 1. Ce qu'il faut savoir des modèles de Meta (contraintes qui ont guidé les textes)

Un message qu'une entreprise envoie la première (sans que le client ait écrit) doit être un **modèle** déposé et accepté par Meta, avec des **variables** à la place de ce qui change. Les contraintes ci-dessous viennent de la documentation de Meta (lien dans `architecture.md` 8.1, vérifié le 2026-12-14) et de guides d'intégrateurs consultés le 2026-12-16 ([Meta, composants](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components), [Bird, règles des modèles](https://docs.bird.com/applications/content/message-templates/concepts/whatsapp-message-templates/whatsapp-business-template-guidelines-and-restrictions)). **À revérifier au ticket 021-z, avec la date.**

| Contrainte | Conséquence dans les textes |
|---|---|
| Catégorie **« utilitaire »** : liée à un rendez-vous précis, **aucun contenu promotionnel** | Pas de « découvrez Rendo », pas de lien vers la page de présentation, pas d'incitation à réserver ailleurs. |
| Le corps du message **ne commence ni ne finit par une variable** ; deux variables ne se touchent pas | Chaque message commence par « Bonjour, » et finit par une phrase fixe. Le lien de C4 (qui finit par une variable) est donc **avant-dernier**, sur sa ligne, suivi de la phrase « Pour toute question… » (accepté par le PO le 2026-12-16, S-040). |
| Corps : 1 024 caractères au plus | Les textes font environ 300 caractères. |
| Pied de message : **60 caractères au plus, sans variable** | « Ce numéro ne lit pas les messages. » (34 caractères) va dans le pied (petit texte gris sous le message). |
| Bouton « réponse rapide » et bouton « lien » : **25 caractères au plus**, sans variable dans le libellé | « Je confirme » (11), « J'annule » (8), « Rejoindre la visio » (18) ; en arabe 11, 12 et 20. |
| Au plus **3 boutons visibles** ; au-delà, WhatsApp les cache (S-007) | Rappel sur place : 2 boutons ; rappel visio : 3. Le lien de C4 est dans le texte. |
| Un bouton « lien » accepte **une** variable, en fin d'adresse | `https://rendo.ma/visio/{{1}}` (jeton `JOIN_VIDEO`). |
| Mise en forme permise : `*gras*` ; pas d'émoji (choix du produit, pas de Meta) | La date et l'heure sont en gras : on les lit d'un coup d'œil dans la liste des discussions. |
| Les **valeurs** des variables n'ont ni retour à la ligne, ni tabulation, ni plus de 4 espaces de suite | Le nom du professionnel est nettoyé avant l'envoi (espaces multiples réduits). |
| Une même version par langue (`fr`, `ar`) sous un même nom de modèle | Six versions à déposer : 3 modèles × 2 langues. |
| Le message n'est pas habillé par le thème (`themes.md`, partie 5) ; le nom affiché de l'expéditeur est « Rendo » | Le nom du professionnel est dans le texte. |

**Règles du produit** (déjà décidées) : vouvoiement ; date **et** heure du Maroc écrites, jamais « demain », « ce soir » ni « dans une heure » (S-018) ; heure avec `time.oneZone` (« 16 h 00 (heure du Maroc, GMT) » / « 16:00 (بتوقيت المغرب، GMT) ») ; le texte de `rappel_sur_place` ne parle jamais du lieu (il sert aussi aux rendez-vous en visio tant que la visio est cachée) ; le numéro ne lit pas les messages et renvoie vers le professionnel (S-008) ; pas de lien dans le message d'annulation.

**Espaces insécables (principes 3.5)** : les textes français ci-dessous contiennent une espace insécable U+00A0 avant « : » et à l'intérieur des guillemets « », et une espace fine U+202F avant « ? ! ; » (il n'y en a pas ici). Ils sont écrits ici avec des espaces ordinaires pour la lecture ; **le texte déposé chez Meta porte les vraies espaces insécables**, à l'identique des clés `whatsapp.*` (S-043). Vérifier au ticket 021-z, sur un vrai téléphone, que Meta les garde. **Si Meta les retire ou refuse le modèle**, on change le texte au lieu de garder des espaces ordinaires : « Voir votre rendez-vous : » devient « Pour voir votre rendez-vous, ouvrez ce lien. » et « « Rejoindre la visio » » devient « *Rejoindre la visio* » (gras) ; les clés `whatsapp.*` suivent.

## 2. Variables

Noms de variables « nommées » (Meta accepte `{{pro_name}}` au lieu de `{{1}}` ; si l'intégration choisit les numéros, l'ordre est celui du tableau).

| Variable | Contenu | Exemple fr | Exemple ar |
|---|---|---|---|
| `pro_name` | Nom affiché du professionnel (`Professional.displayName`, tel qu'au moment de l'envoi) | Nadia Tazi | نادية التازي |
| `date` | Jour et date **au Maroc**, en minuscules, sans année, formatés par la langue du rendez-vous | mercredi 16 décembre | الأربعاء 16 دجنبر |
| `time` | Heure de début avec `time.oneZone` | 16 h 00 (heure du Maroc, GMT) | 16:00 (بتوقيت المغرب، GMT) |
| `manage_token` | Jeton du lien personnel `MANAGE` (écran C4) | `Zr4…` (22 caractères) | idem |
| bouton : jeton `JOIN_VIDEO` | Jeton du lien de la visio (modèle visio seulement) | `Qp9…` | idem |

**Langue du message** : celle du rendez-vous (`Reminder.locale`, la langue de la page quand le client a réservé), pas celle du professionnel.

**Nom du client** : volontairement **absent** (accepté par le PO, S-041).

## 3. Les textes fixés

### 3.1 `rappel_sur_place` — rappel de la veille et rappel une heure avant (sans visio)

Utilisé pour **les deux rappels** (même texte : il n'y a ni « demain » ni « dans une heure »), et pour tous les rendez-vous tant que la visio est cachée (ticket 004, CA6).

**Français (`fr`)**

```
Bonjour,
Rappel de votre rendez-vous avec {{pro_name}} le *{{date}} à {{time}}*.

Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous.

Voir votre rendez-vous :
https://rendo.ma/rdv/{{manage_token}}

Pour toute question, contactez directement votre professionnel.
```
Pied : `Ce numéro ne lit pas les messages.`
Boutons (réponse rapide) : `Je confirme` · `J'annule`

**Arabe (`ar`)**

```
مرحبًا،
تذكير بموعدكم مع {{pro_name}} يوم *{{date}} على الساعة {{time}}*.

يمكنكم تأكيده أو إلغاؤه بالزرين أسفله.

لرؤية موعدكم:
https://rendo.ma/rdv/{{manage_token}}

للاستفسار، تواصلوا مباشرة مع من حجزتم عنده.
```
Pied : `هذا الرقم لا يقرأ الرسائل.`
Boutons : `أؤكد الموعد` · `أُلغي الموعد` (voyelle sur la première lettre : S-042)

Rendu avec les exemples :
> Bonjour,
> Rappel de votre rendez-vous avec Nadia Tazi le **mercredi 16 décembre à 16 h 00 (heure du Maroc, GMT)**.
>
> Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous.
>
> Voir votre rendez-vous :
> https://rendo.ma/rdv/Zr4…
>
> Pour toute question, contactez directement votre professionnel.
> *Ce numéro ne lit pas les messages.*
> [Je confirme] [J'annule]

### 3.2 `rappel_visio` — les deux rappels d'un rendez-vous en visio (étape 6, ticket 022-d)

Même texte que `rappel_sur_place`, avec **une phrase de plus** et le troisième bouton. À **déposer en même temps** que les autres (l'accord de Meta peut prendre du temps), mais utilisé seulement quand la visio sera rendue visible (ticket 022-z).

**Français** : après « Vous pouvez le confirmer… », ajouter la ligne :
```
Au moment du rendez-vous, appuyez sur « Rejoindre la visio » : rien à installer.
```
Boutons : `Je confirme` · `J'annule` (réponse rapide) · `Rejoindre la visio` (lien `https://rendo.ma/visio/{{1}}`)

**Arabe** : ajouter la ligne :
```
عند حلول الموعد، اضغطوا على «الانضمام إلى الفيديو» دون تثبيت أي شيء.
```
Boutons : `أؤكد الموعد` · `أُلغي الموعد` · `الانضمام إلى الفيديو` (lien)

Remarque de Meta (architecture 8.1) : un modèle qui mêle boutons « réponse rapide » et bouton « lien » ne s'affiche pas sur WhatsApp ordinateur. Accepté (le client est sur téléphone).

### 3.3 `annulation_par_le_professionnel` — sans bouton, sans lien

**Français**
```
Bonjour,
{{pro_name}} a annulé votre rendez-vous du {{date}} à {{time}}.
Pour un autre rendez-vous, contactez directement votre professionnel.
```
Pied : `Ce numéro ne lit pas les messages.`

**Arabe**
```
مرحبًا،
تم إلغاء موعدكم المقرر يوم {{date}} على الساعة {{time}} من طرف {{pro_name}}.
لموعد آخر، تواصلوا مباشرة مع من حجزتم عنده.
```
Pied : `هذا الرقم لا يقرأ الرسائل.`

Rendu : « Bonjour, Nadia Tazi a annulé votre rendez-vous du mardi 15 décembre à 18 h 00 (heure du Maroc, GMT). Pour un autre rendez-vous, contactez directement votre professionnel. »

**Ce même texte est montré au professionnel avant qu'il annule** (P6, confirmation) : le code le construit avec les mêmes variables, à partir d'une copie des textes dans les fichiers de traduction (clés ci-dessous), à tenir identique au modèle déposé (un test compare les deux). **Seulement si le message partira vraiment** (S-046) : tant que WhatsApp n'est pas branché pour de vrai (interrupteur `REMINDERS_VISIBLE` éteint), P6 ne montre ni l'aperçu ni de phrase d'envoi et dit « Pensez à prévenir {client} vous-même. » (voir `p6-rendez-vous.md`, partie 2.3).

## 4. Pourquoi ces choix

- **« Bonjour, » au début** : poli, et imposé (le message ne peut pas commencer par le nom du professionnel).
- **Le nom du professionnel tôt dans la phrase** : le message vient du numéro « Rendo », que le client ne connaît pas ; il doit reconnaître tout de suite de quel rendez-vous il s'agit.
- **La date et l'heure en gras**, l'heure avec « heure du Maroc, GMT » (décision 26) : un client à l'étranger sait à quelle heure se connecter.
- **« Vous pouvez le confirmer ou l'annuler »** plutôt que « Merci de confirmer » : le rappel d'une heure avant part aussi quand le client a déjà confirmé.
- **« Voir votre rendez-vous » sur une ligne à part, l'adresse seule sur la ligne suivante** : l'adresse reste lisible et cliquable, et en arabe elle ne se mélange pas au texte de droite à gauche.
- **« Contactez directement votre professionnel »** sans redire le nom : Meta refuse parfois une même variable répétée, et le message reste court. En arabe, « من حجزتم عنده » (« celui ou celle chez qui vous avez réservé ») évite de choisir entre masculin et féminin.
- **Annulation en arabe à la forme passive** (« تم إلغاء… من طرف ») : le verbe actif (« ألغى / ألغت ») obligerait à connaître le genre du professionnel.
- **Boutons à la première personne** (« Je confirme ») : c'est le client qui parle, comme l'a voulu le porteur (« je confirme / j'annule », décision 13.9). En arabe : « أؤكد الموعد », « أُلغي الموعد » ; la damma sur la première lettre empêche de lire « ألغي » comme un ordre adressé à une femme (« annule ! ») (avis du PO, S-042). Si la relecture native trouve la forme peu naturelle, repli : « تأكيد الموعد » / « إلغاء الموعد », appliqué aux deux boutons et au bouton « Je confirme » de C4.

## 5. Clés de traduction (copie pour l'aperçu de P6 et pour les tests)

Les modèles eux-mêmes vivent chez Meta ; ces clés servent à l'aperçu montré au professionnel (P6) et au test qui vérifie que le texte envoyé au faux WhatsApp est le bon. Variables entre accolades, comme ailleurs dans le produit.

| Clé | Français | Arabe |
|---|---|---|
| `whatsapp.greeting` | Bonjour, | مرحبًا، |
| `whatsapp.reminder.body` | Rappel de votre rendez-vous avec {proName} le {date} à {time}. | تذكير بموعدكم مع {proName} يوم {date} على الساعة {time}. |
| `whatsapp.reminder.actions` | Vous pouvez le confirmer ou l'annuler avec les boutons ci-dessous. | يمكنكم تأكيده أو إلغاؤه بالزرين أسفله. |
| `whatsapp.reminder.videoHint` | Au moment du rendez-vous, appuyez sur « Rejoindre la visio » : rien à installer. | عند حلول الموعد، اضغطوا على «الانضمام إلى الفيديو» دون تثبيت أي شيء. |
| `whatsapp.reminder.manageLink` | Voir votre rendez-vous : | لرؤية موعدكم: |
| `whatsapp.contactPro` | Pour toute question, contactez directement votre professionnel. | للاستفسار، تواصلوا مباشرة مع من حجزتم عنده. |
| `whatsapp.footer` | Ce numéro ne lit pas les messages. | هذا الرقم لا يقرأ الرسائل. |
| `whatsapp.button.confirm` | Je confirme | أؤكد الموعد |
| `whatsapp.button.cancel` | J'annule | أُلغي الموعد |
| `whatsapp.button.joinVideo` | Rejoindre la visio | الانضمام إلى الفيديو |
| `whatsapp.cancelledByPro.body` | {proName} a annulé votre rendez-vous du {date} à {time}. | تم إلغاء موعدكم المقرر يوم {date} على الساعة {time} من طرف {proName}. |
| `whatsapp.cancelledByPro.next` | Pour un autre rendez-vous, contactez directement votre professionnel. | لموعد آخر، تواصلوا مباشرة مع من حجزتم عنده. |

## 6. Réponses du product-owner (2026-12-16) et question restante

1. **Lien de C4 avant-dernier** : accepté (S-040). L'adresse entière en variable suivie d'un point est écartée (un point collé à l'adresse est souvent pris dans le lien).
2. **Un seul modèle pour les deux rappels** : accepté (S-040).
3. **Pas le nom du client** : accepté (S-041).
4. **Le domaine `rendo.ma` écrit dans le modèle** : **choix du porteur** (question 5 de la section « Étape 5 » du `LISEZMOI.md`). Recommandation : l'acheter maintenant, avant le ticket 021-z ; par défaut, on écrit `rendo.ma` et on attend l'achat pour déposer chez Meta.
5. **Langue du message = langue du rendez-vous** : acceptée, vaut aussi pour le message d'annulation (S-025).
6. **Bouton arabe** : **changé en « أُلغي الموعد »** (S-042), sous réserve de la relecture native ; repli prévu (partie 4).
7. **Espaces insécables** : déposées telles quelles, à vérifier au 021-z ; texte de repli prévu (partie 1, S-043).

## 7. Ce qui n'a pas pu être vérifié

- Le rendu réel dans WhatsApp (Android, iPhone), l'ordre de l'adresse dans un message arabe, la conservation des espaces insécables par Meta : au ticket 021-z, avec le numéro de test de Meta.
- La réaction de l'examen de Meta (catégorie « utilitaire » acceptée ou reclassée en « marketing ») : au dépôt.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-16 — création (designer), avec les maquettes P6 et C4 de l'étape 5.
- 2026-12-16 — version 2 : avis du PO reporté (bouton arabe « أُلغي الموعد », espaces insécables et texte de repli, aperçu de P6 seulement si le message part, réponses aux questions).
