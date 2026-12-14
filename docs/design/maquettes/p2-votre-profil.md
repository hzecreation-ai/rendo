# Maquette — P2 Votre profil (ticket 009)

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p2-votre-profil.html`. Sources : ticket 009 ; `architecture.md` 7.2 ; `docs/sources.md` S-009 ; décisions 4, 19, 20 ; `themes.md`.*

---

## 1. Problème
Juste après la création de son compte, le professionnel doit dire **comment ses clients le verront** : son nom (dans sa page et dans les rappels WhatsApp) et, s'il le souhaite, son métier. Il ne doit pas perdre de temps, ni avoir l'impression qu'un métier est « attendu » plus qu'un autre (décision 4).

## 2. Proposition
- Écran **« Étape 1 sur 3 : votre profil »** de la mise en route, sans menu.
- Titre « Votre profil » et une phrase qui dit à quoi servent ces informations.
- **Deux champs** :
  - **Votre nom** (obligatoire), avec l'aide « Votre nom, ou celui de votre activité. » ; **déjà rempli** avec le nom donné par Google quand le professionnel est entré par Google ;
  - **Votre métier (facultatif)**, texte libre, avec trois exemples variés (piano, sport, traduction) : aucune liste, aucun métier mis en avant.
- **Une action : « Continuer »** (vers P3). Pas de bouton « Retour » : le compte existe déjà, il n'y a rien avant.
- **Sur ordinateur**, à côté du formulaire, un **aperçu « Ce que verront vos clients »** : pastille d'initiales, nom, métier, mis à jour en direct. Sur téléphone, pas d'aperçu (écran plus court).
- Le **lien de réservation** (`slug`) est créé à l'enregistrement, sans rien demander ; il s'affiche en P4.
- Le thème « Argile » est déjà en place, sans aucune mention.

## 3. Justification
- Le nom prérempli par Google évite le seul champ obligatoire : P2 devient un simple « Continuer ».
- « ou celui de votre activité » : un centre de soutien scolaire ou un studio peut aussi utiliser l'outil.
- Le métier facultatif suit l'avis du PO du 2026-12-14 (S-009) : ne bloquer personne. S'il est vide, la page du client et l'aperçu n'affichent que le nom.
- L'aperçu rassure sur l'usage de ces informations sans ajouter de fonction.

## 4. Action principale (une seule)
**Continuer** : enregistre le nom et le métier, crée le lien, puis ouvre P3. Sur téléphone, en bas, pleine largeur, visible même clavier ouvert ; sur ordinateur, à la fin du formulaire, aligné à la fin de la ligne (à droite en français, à gauche en arabe).

## 5. Règles des champs (proposition, à confirmer par le PO)

| Champ | Obligatoire | Longueur | Règles |
|---|---|---|---|
| Votre nom | Oui | 2 à 60 caractères | Espaces en trop retirés au début et à la fin ; un nom fait d'espaces = vide ; lettres arabes, latines, chiffres, tirets, apostrophes, emoji acceptés ; `dir="auto"` ; `autocomplete="name"` |
| Votre métier | Non | 0 à 80 caractères | Mêmes règles ; aucune règle ne dépend de sa valeur |

Le compteur « {n} caractères sur 60 » n'apparaît qu'à partir de 50 caractères (80 : à partir de 70). Au-delà de la limite, la saisie s'arrête (le compteur l'explique).

Initiales de la pastille : première lettre des deux premiers mots (« Nadia Tazi » → NT ; « نادية التازي » → ن ت) ; un emoji n'est jamais pris comme initiale ; un seul mot → sa première lettre.

## 6. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée par Google | Nom prérempli, métier vide | 1a |
| Arrivée par code e-mail (« vide ») | Les deux champs vides | 2a |
| Chargement | Aucun à l'arrivée (écran rendu avec la page) ; à l'envoi, « Enregistrement… » | 3b |
| Nom oublié | Message sous le champ, focus remis dans le champ | 3a, 3g |
| Échec de l'enregistrement | Encadré d'erreur ; saisie gardée ; « Continuer » pour réessayer | 3c |
| Hors ligne | Encadré gris ; saisie gardée | 3d |
| Valeurs très longues, alphabets mêlés | Compteur ; aperçu qui passe à la ligne ; nom latin dans l'interface arabe (et l'inverse) bien orienté | 3e, 2d |
| Professionnel qui a déjà un profil | Redirigé vers l'agenda (ticket 009, CA6) | — |
| Police à 200 % | Une colonne ; « Continuer » à la fin du formulaire | 3f |
| 320 px, arabe | Rien ne déborde | 3g |

**Règle de la barre du bas** (P2, P3, P4) : elle reste fixée en bas de l'écran **seulement si l'écran fait au moins 30 em de haut** ; sinon (grande police, téléphone en paysage), elle se place à la fin du contenu, pour ne pas cacher la moitié de l'écran.

## 7. Clavier et lecteur d'écran
- Ordre : nom du produit → étape → titre → champ nom → champ métier → « Continuer ». L'aperçu (ordinateur) est après le bouton dans l'ordre du code, pour ne pas couper le formulaire ; il est dans un `<aside>` avec son titre.
- À l'arrivée, le focus est sur le titre « Votre profil » (pas dans un champ : le clavier du téléphone ne doit pas cacher l'écran d'emblée).
- L'étape se lit « Étape 1 sur 3 : votre profil » ; la barre de progression est décorative.
- « (facultatif) » fait partie de l'étiquette ; les aides sont reliées par `aria-describedby`.
- Entrée dans un champ envoie le formulaire.
- L'aperçu ne s'annonce pas à chaque frappe (pas de `aria-live`).

## 8. Thèmes, mode sombre, police, petit écran
- Montré en **Argile** (thème d'un nouveau compte), **Nuit et safran** (2c) et **Encre** (2d) : mêmes places ; contrastes de `themes.md`.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : l'aperçu (ordinateur) passe sous le formulaire ; barre du bas non fixée (règle ci-dessus).
- **320 px** : aucun défilement horizontal.

## 9. Critères d'acceptation (pour le développeur)
1. P2 porte `data-theme` du professionnel (`clay` pour un nouveau compte) ; aucun texte ne parle de thème.
2. Après une connexion Google, le champ « Votre nom » contient le nom donné par Google ; après un code e-mail, il est vide.
3. « Continuer » avec un nom vide (ou seulement des espaces) : message `proProfile.error.nameRequired` sous le champ, `aria-invalid="true"`, focus dans le champ, aucune requête envoyée.
4. Le métier vide est accepté ; la page du client et l'aperçu n'affichent alors que le nom.
5. Un nom de 60 caractères et un métier de 80 caractères s'enregistrent et s'affichent en entier dans l'aperçu (aucun « … »).
6. « نادية التازي » tapé dans l'interface française et « Studio Atlas » tapé dans l'interface arabe s'affichent dans le bon sens (`dir="auto"`).
7. Pendant l'envoi : « Enregistrement… », `aria-busy="true"`, double appui sans effet.
8. Échec réseau ou serveur : `proProfile.error.saveFailed`, saisie gardée ; hors ligne : `common.offline`.
9. Réussite : le lien est créé (règles du ticket 009, CA4) et P3 s'ouvre avec le focus sur son titre.
10. Sur ordinateur, l'aperçu suit la saisie sans délai visible.
11. À 360 px et police à 200 % : aucun texte coupé, aucun défilement horizontal ; « Continuer » atteignable (barre non fixée quand l'écran fait moins de 30 em de haut).
12. Au clavier seul : nom → métier → Continuer, focus visible ; axe sans violation critique ou sérieuse dans les trois thèmes, `fr` et `ar`.

## 10. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `proSetup.step` + `proSetup.step.profile` | Étape 1 sur 3 : votre profil | الخطوة 1 من 3: ملفكم |
| `proProfile.title` | Votre profil | ملفكم |
| `proProfile.intro` *(nouvelle)* | Vos clients verront ces informations sur votre page et dans leurs rappels. | سيرى زبائنكم هذه المعلومات في صفحتكم وفي تذكيراتهم. |
| `proProfile.nameLabel` | Votre nom | اسمكم |
| `proProfile.nameHint` *(nouvelle)* | Votre nom, ou celui de votre activité. | اسمكم أو اسم نشاطكم. |
| `proProfile.professionLabel` | Votre métier | مهنتكم |
| `common.optional` | (facultatif) | (اختياري) |
| `proProfile.professionHint` | Par exemple : professeure de piano, coach sportif, traductrice. | مثال: أستاذة بيانو، مدرب رياضي، مترجمة. |
| `proProfile.counter` *(nouvelle)* | {n} caractères sur {max} | {n} من {max} حرفًا |
| `proProfile.preview.title` *(nouvelle)* | Ce que verront vos clients | ما سيراه زبائنكم |
| `proProfile.preview.note` *(nouvelle)* | L'aperçu suit ce que vous tapez. | تتغير المعاينة حسب ما تكتبونه. |
| `proProfile.continue` | Continuer | متابعة |
| `common.saving` | Enregistrement… | جارٍ الحفظ… |
| `proProfile.error.nameRequired` *(nouvelle)* | Indiquez le nom que verront vos clients. | أدخلوا الاسم الذي سيراه زبائنكم. |
| `proProfile.error.saveFailed` *(nouvelle)* | Votre profil n'a pas pu être enregistré. Réessayez dans un instant. | تعذّر حفظ ملفكم. أعيدوا المحاولة بعد قليل. |
| `common.offline` | Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. | يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. |

Note pour le PO : `proProfile.counter` en arabe demande la règle des pluriels (ICU) selon le nombre ; la forme donnée vaut pour 11 à 99.

## 11. Points pour l'équipe
- **Longueurs** (60 et 80) : proposition du designer, à fixer par le PO dans le ticket 009 (CA3).
- **Aperçu sur ordinateur** : simple affichage, aucune donnée nouvelle ; si le PO le juge superflu, il peut être retiré sans toucher au reste.
- **Barre du bas non fixée sous 30 em de haut** : règle nouvelle, valable pour tous les écrans à barre d'action.

## 12. Ce qui n'a pas pu être vérifié
- Nom réellement transmis par Google (prénom + nom, ou nom d'affichage) : à vérifier au ticket 013.
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple par `rendo.ma` dans la maquette (décision 28).
