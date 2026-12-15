# Maquette — C2 Vos coordonnées (ticket 015)

*Version 1 du 2026-12-15, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner (dont la mention d'information, qui suit le guide de la CNDP) ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `c2-vos-coordonnees.html`. Sources : ticket 015 (CA1 à CA10 et décisions) ; décisions 8, 16.3, 20.2, 25, 26, 34 (le numéro de C2 n'est pas un identifiant de compte) ; `architecture.md` 6.1, 7.1, 9, 10 ; `principes.md`.*

---

## 1. Problème
Le client vient de choisir une heure. Il doit réserver **sans compte**, d'une main, sur son téléphone, en donnant le moins possible. Le professionnel doit savoir qui vient, et les rappels doivent partir vers le bon numéro WhatsApp. Le client doit aussi savoir, sans long texte, à quoi serviront son nom et son numéro (obligation d'information de la loi 09-08).

## 2. Proposition
1. En-tête : le professionnel (initiales, nom, métier), comme sur C1. **Pas de lien de langue** ici : changer de langue rechargerait la page et ferait perdre la saisie (même règle que P2) ; la langue reste celle choisie sur C1.
2. Titre **« Vos coordonnées »**.
3. **Carte « Votre créneau »** : jour, heure avec « (heure du Maroc, GMT) » (texte `time.oneZone`), mode en mot et icône ; lien **« Changer »** qui revient à C1 sur le même jour.
4. **Deux champs, et rien d'autre** :
   - **« Votre nom »** : lettres arabes ou latines ; aide « {nom du professionnel} le verra dans son agenda. »
   - **« Votre numéro WhatsApp »** : « +212 » déjà écrit, suivi d'une espace ; clavier de téléphone ; aide « Vous y recevrez les rappels de ce rendez-vous. Numéro étranger : remplacez +212 par l'indicatif de votre pays. »
5. **Mention d'information**, courte, en petit, au-dessus du bouton, avec le lien « Confidentialité » (page du ticket 037).
6. **« Réserver »**, bouton principal : en bas de l'écran sur téléphone, à la fin du formulaire sur ordinateur.

## 3. Justification
- **Deux champs** : le strict nécessaire pour le professionnel (qui vient) et les rappels (où les envoyer). Pas d'e-mail, pas de motif (jamais gardé, architecture 9.1), pas de case « créer un compte » (ticket 027-z).
- **Le créneau rappelé en haut** : le client vérifie avant de s'engager ; « Changer » répare un appui trop rapide sur C1 (C1 n'a pas de bouton « Continuer »).
- **« +212 » déjà écrit mais modifiable** : la plupart des clients ont un numéro marocain (un geste de moins) ; les clients à l'étranger effacent et tapent leur indicatif (CA1 : numéros étrangers acceptés). Un « 06… » ou « 0612… » tapé après avoir effacé « +212 » est compris comme marocain ; « 00212… » aussi.
- **« le verra dans son agenda »** : dit simplement à qui va le nom ; le client choisit comment se présenter (prénom seul, nom de l'enfant…).
- **Mention courte plutôt qu'une case à cocher** : la réservation est demandée par le client, les rappels font partie du service qu'il demande ; une case de plus ralentirait tout le monde. La mention dit qui reçoit les données (le professionnel, WhatsApp de Meta) et les droits du client ; le détail (responsable, durée, numéro de récépissé CNDP) est sur la page « Confidentialité ». **Choix à trancher par le PO dans le ticket 015, puis à présenter au porteur** (question 2 du `LISEZMOI.md`).
- **Pas de lien de langue** : un client qui veut l'arabe l'a choisi sur C1.

## 4. Action principale (une seule)
**Réserver.** Secondaires : « Changer » (lien), « Confidentialité » (lien).

## 5. Règles des champs
| Champ | Règle |
|---|---|
| Nom | Obligatoire ; 1 à 80 caractères après suppression des espaces au début et à la fin (limite à confirmer par l'architecte, comme le nom du professionnel) ; `dir="auto"` ; `autocomplete="name"`. Aucune contrainte d'alphabet. |
| Numéro | Obligatoire ; `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"` ; valeur de départ « +212  » ; vérifié par libphonenumber-js (numéro mobile valide pour son pays ; un fixe marocain est refusé avec le même message, car WhatsApp n'y arrive pas) ; enregistré au format international ; espaces, tirets et points tolérés à la saisie. Jamais refusé parce qu'un compte le porte déjà (décision 34 et fiche 015). |
| Vérification | Au moment de « Réserver » seulement (sur le serveur, et dans le navigateur si le JavaScript est chargé) ; jamais pendant la frappe. Le focus va au premier champ en erreur. |
| Saisie gardée | Après une erreur, un retour « créneau pris » ou « Changer », le nom et le numéro sont remis dans les champs (durée de la visite seulement ; rien n'est gardé côté serveur avant la réservation). |
| Formulaire sans JavaScript | Formulaire HTML ordinaire envoyé au serveur ; le serveur renvoie la page avec les erreurs ou va à C3. |

## 6. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée | « +212  » écrit, nom vide | 1b |
| Rempli, sur place | | 1a |
| Rempli, visio, numéro étranger | | 1c, 2a |
| Champs en erreur | Bord framboise de 2 px, message sous le champ avec icône ; focus sur le premier | 3a, 4b |
| En cours | « Réservation… » avec rond ; second appui sans effet | 3b |
| Hors ligne | Encadré gris ; saisie gardée ; « Réserver » renvoie la même demande | 3c |
| Erreur du serveur, trop d'essais | Encadré d'erreur en haut du formulaire | 3d |
| Créneau pris / trop proche | Retour à C1, même jour, encadré d'erreur | 3e |
| Nom très long, deux écritures | Défile dans le champ ; 80 caractères au plus | 3f |
| Police à 200 % | Bouton à la suite du formulaire | 4a |
| 320 px, arabe | Rien ne déborde | 4b |
| Lien de réservation ouvert sans créneau (adresse tapée à la main, créneau absent ou faux) | Retour à C1, sans message | — |

## 7. Clavier et lecteur d'écran
- Ordre : titre → carte du créneau (titre « Votre créneau », lignes, « Changer ») → « Votre nom » → « Votre numéro WhatsApp » → mention et « Confidentialité » → « Réserver ».
- Sur téléphone, « Réserver » est visuellement en bas mais **suit la mention dans l'ordre du code**.
- « Changer » a un nom complet : « Changer de créneau ».
- Champs : `<label for>` ; aide et erreur reliées par `aria-describedby` ; `aria-invalid="true"` en erreur.
- Erreur générale et hors ligne : `role="alert"` et `role="status"`.
- Bouton en cours : `aria-busy="true"`, libellé « Réservation… » lu.
- Touche Entrée dans un champ = « Réserver ».

## 8. Thèmes, mode sombre, police, petit écran
- **Thème du professionnel** : Argile (1a, 1b, 3, 4), Encre (1c), Nuit et safran (2a). Mêmes places.
- Bords des champs `--color-border-input` (3:1 au moins) ; en erreur, framboise commun (6,9:1 sur blanc).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : la barre du bas n'est plus fixée sous 30 em de haut ; icônes de la carte masquées sous 20 em de large.
- **320 px** : rien ne déborde ; le numéro le plus long (« +212 6 12 34 56 78 », « +1 514 555 0199 ») tient dans le champ.

## 9. Critères d'acceptation (pour le développeur)
1. C2 affiche le créneau choisi (jour du Maroc en entier, heure avec `time.oneZone`, mode en mot et icône), deux champs et « Réserver » ; rien d'autre n'est demandé.
2. « Changer » ramène à C1 sur le jour du créneau ; revenir ensuite à C2 remet le nom et le numéro déjà tapés.
3. Le champ du numéro contient « +212  » à l'arrivée ; `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"`.
4. Numéros acceptés et enregistrés : « +212 6 12 34 56 78 » → `+212612345678` ; « 0612345678 » → `+212612345678` ; « 00212 612345678 » → `+212612345678` ; « +33 6 45 12 98 70 » → `+33645129870` ; « +1 514 555 0199 » accepté. Refusés avec `booking.error.invalidPhone` : « +212 6 12 34 », « +212 5 22 12 34 56 » (fixe), « abc ».
5. Nom vide → `booking.error.nameRequired` ; focus sur le champ du nom ; la saisie du numéro est gardée.
6. Deux réservations simultanées du même créneau : la seconde ramène à C1, même jour, `booking.error.slotTaken` (test d'intégration du ticket 015, CA2). Créneau devenu trop proche : `booking.error.slotUnavailable`.
7. Double appui sur « Réserver » ou renvoi après une coupure réseau : un seul rendez-vous créé.
8. Le formulaire fonctionne JavaScript coupé (envoi, erreurs, passage à C3).
9. La mention `booking.details.remindersNotice` contient le nom du professionnel et un lien vers `/confidentialite` (lien ajouté par le ticket 037 ; avant, texte sans lien).
10. À 320 px et police à 200 %, `fr` et `ar`, trois thèmes : aucun défilement horizontal, aucun texte coupé, « Réserver » atteignable.
11. Au clavier seul : tout le parcours C1 → C2 → C3 se fait sans souris ; focus visible.
12. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, y compris avec les deux champs en erreur.

## 10. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `booking.details.title` | Vos coordonnées | معلوماتكم |
| `booking.details.slotHeading` | Votre créneau | موعدكم |
| `booking.details.change` | Changer | تغيير |
| `booking.details.changeLabel` *(lu seulement)* | Changer de créneau | تغيير الموعد |
| `booking.details.nameLabel` | Votre nom | اسمكم |
| `booking.details.nameHelp` | {nom} le verra dans son agenda. | سيظهر في جدول مواعيد {nom}. |
| `booking.details.phoneLabel` | Votre numéro WhatsApp | رقم واتساب الخاص بكم |
| `booking.details.phoneHelp` | Vous y recevrez les rappels de ce rendez-vous. Numéro étranger : remplacez +212 par l'indicatif de votre pays. | ستصلكم تذكيرات هذا الموعد على هذا الرقم. رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. |
| `booking.details.remindersNotice` | Votre nom et votre numéro sont transmis à {nom}. Ils servent aussi à vous envoyer les rappels par WhatsApp (Meta). Vous pouvez les consulter, les corriger ou les faire effacer. | يُرسَل اسمكم ورقمكم إلى {nom}. ويُستعملان أيضًا لإرسال التذكيرات عبر واتساب (Meta). يمكنكم الاطلاع عليهما أو تصحيحهما أو طلب حذفهما. |
| `booking.details.submit` | Réserver | حجز |
| `booking.details.submitting` | Réservation… | جارٍ الحجز… |
| `booking.error.nameRequired` | Indiquez votre nom. | اكتبوا اسمكم. |
| `booking.error.invalidPhone` | Ce numéro semble incomplet. Vérifiez-le, avec l'indicatif du pays. | يبدو أن هذا الرقم غير مكتمل. تحققوا منه مع رمز البلد. |
| `booking.error.slotTaken` | Ce créneau vient d'être pris. Choisissez-en un autre. | تم حجز هذا الموعد للتو. اختاروا موعدًا آخر. |
| `booking.error.slotUnavailable` *(nouvelle)* | Ce créneau n'est plus disponible. Choisissez-en un autre. | هذا الموعد لم يعد متاحًا. اختاروا موعدًا آخر. |
| `booking.error.failed` *(nouvelle)* | La réservation n'a pas abouti. Réessayez dans un instant. | لم يتم الحجز. أعيدوا المحاولة بعد قليل. |
| `booking.error.tooManyAttempts` *(nouvelle)* | La réservation n'a pas abouti. Réessayez dans quelques minutes. | لم يتم الحجز. أعيدوا المحاولة بعد بضع دقائق. |
| `time.oneZone` | *(existant, ticket 003)* {time} (heure du Maroc, GMT) | {time} (بتوقيت المغرب، GMT) |
| `common.privacy`, `common.offline` | *(existants)* | |

Le message « incomplet » sert aussi pour un fixe ou un numéro impossible : un seul message, simple, qui dit quoi faire. La mention ne cite pas encore le numéro de récépissé de la CNDP : il ira sur la page « Confidentialité » une fois obtenu (fiche 015, décision du PO).

## 11. Points pour l'équipe
- **Case à cocher de la CNDP** : proposition « pas de case, une mention » (partie 3) ; à trancher par le PO dans le ticket 015, puis au porteur.
- **Longueur du nom** : 80 caractères proposé ; à confirmer par l'architecte.
- **Fixe marocain refusé** : WhatsApp n'arrive pas sur un fixe ; même message que « incomplet ». À confirmer par le PO.
- Le **lien de langue absent** sur C2 et C3 : la langue est celle de C1 (cohérent avec P2 et P3).

## 12. Ce qui n'a pas pu être vérifié
- Clavier numérique réel du téléphone (avec « + ») dans les navigateurs intégrés de WhatsApp et d'Instagram.
- Remplissage automatique du nom et du numéro par Chrome sur Android.
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer).
