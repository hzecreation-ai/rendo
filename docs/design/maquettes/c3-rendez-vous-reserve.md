# Maquette — C3 Rendez-vous réservé (ticket 015)

*Version 1 du 2026-12-15, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `c3-rendez-vous-reserve.html`. Sources : ticket 015 (CA7 et décisions du PO : C3 est la seule confirmation du client) ; décisions 17.6 (deux rappels), 20.4, 25, 26 ; `architecture.md` 6.1 (rappels `SKIPPED`), 7.1 ; `principes.md`.*

---

## 1. Problème
Le client vient d'appuyer sur « Réserver ». Il doit être **sûr que c'est fait**, retenir **quand** et **comment** (visio ou sur place), et savoir qu'**un rappel arrivera sur WhatsApp**. Aucun message ne part à la réservation : cette page est sa seule confirmation (décision du PO, ticket 015).

## 2. Proposition
1. En-tête du professionnel, comme sur C1 et C2.
2. **Rond vert avec une coche**, puis le titre **« Votre rendez-vous est réservé »**.
3. **Carte du rendez-vous** : jour en entier (« Mercredi 16 décembre »), heure avec « (heure du Maroc, GMT) », mode en mot et icône, avec une phrase :
   - **Visio** : « Le lien de la visio sera dans votre rappel WhatsApp. »
   - **Sur place** : « À l'adresse convenue avec {nom}. »
4. **Encadré des rappels** (fond doux du thème, icône de bulle) : « Vous recevrez un rappel sur WhatsApp la veille, puis une heure avant, au {numéro}. Vous pourrez y confirmer ou annuler. » Si le rendez-vous est dans moins de 24 heures, seule la phrase « une heure avant » est dite.
5. **« Terminé »**, bouton principal : ramène à la page du professionnel (C1).

## 3. Justification
- **La coche verte et le titre** se lisent d'un coup d'œil, même en plein soleil : c'est fait.
- **Le jour en entier, jamais « demain »** : la page peut être relue ou capturée plus tard ; « demain » deviendrait faux.
- **La phrase sous le mode** répond à la question que se pose le client : « et maintenant, comment je rejoins ? » (visio) ou « où ? » (sur place). Le profil n'a pas d'adresse dans la première version : la phrase renvoie à ce qui a été convenu, sans rien inventer (question 3 au porteur, `LISEZMOI.md`).
- **Le numéro redit** : le client voit une faute de frappe. La première version n'a pas de fonction pour corriger un numéro après coup ; le client peut prévenir le professionnel, qu'il connaît.
- **« Vous pourrez y confirmer ou annuler »** : annonce les deux boutons du rappel (périmètre point 4) et rassure : rien d'autre à faire maintenant.
- **« Terminé »** : imposé par le ticket ; il faut une fin claire. Il ramène à la page du professionnel plutôt qu'à une page vide ; c'est aussi l'endroit d'où le client est venu.
- **Pas de « Ajouter à mon agenda »**, pas de partage, pas de compte : hors périmètre (le compte arrive au ticket 027-z).

## 4. Action principale (une seule)
**Terminé.** Aucune action secondaire dans cette version (la proposition de créer un compte viendra au ticket 027-z, en secondaire).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Visio, deux rappels | Phrase « lien dans votre rappel » ; « la veille, puis une heure avant » | 1a |
| Sur place, deux rappels | Phrase « à l'adresse convenue » | 1b, 2a |
| Réservé moins de 24 h avant | Seul le rappel « une heure avant » est annoncé | 1c |
| Numéro étranger | Redit tel quel, au format international avec espaces | 1c |
| Page rechargée | Même contenu ; rien n'est renvoyé (la réservation est déjà faite) | — |
| Page ouverte sans réservation valable (adresse tapée, ancien onglet après une autre réservation) | Retour à C1 sans message | — |
| Hors ligne | Sans objet : la page est déjà affichée ; « Terminé » est un simple lien | — |
| Nom très long | Passe à la ligne dans l'en-tête | 3b |
| Police à 200 % | Rond et icônes masqués sous 20 em ; bouton à la suite | 3a |
| 320 px, arabe | Rien ne déborde | 3b |

## 6. Clavier et lecteur d'écran
- À l'arrivée, le **focus va sur le titre** « Votre rendez-vous est réservé » (`tabindex="-1"`), qui est donc lu en premier : le client aveugle sait que c'est fait.
- Ordre : titre → carte (jour, heure, mode et sa phrase) → rappels → « Terminé ».
- Le rond vert est décoratif (`aria-hidden`) : le titre suffit.
- Le numéro est dans un `<bdi dir="ltr">`, lu chiffre par chiffre selon le lecteur d'écran.
- Titre de l'onglet : « Rendez-vous réservé · {nom} ».

## 7. Thèmes, mode sombre, police, petit écran
- **Thème du professionnel** : Argile (1a, 1b, 3), Encre (1c), Nuit et safran (2a). Le vert du rond est la couleur commune de réussite (`--color-success` sur `--color-success-bg`, 5,6:1), la même dans les trois thèmes.
- Encadré des rappels : texte normal sur le fond doux du thème (13:1 au moins), icône de la couleur de marque.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** et **320 px** : aucun débordement ; le bouton suit le texte quand l'écran fait moins de 30 em de haut.

## 8. Critères d'acceptation (pour le développeur)
1. Après une réservation réussie, C3 affiche le jour du Maroc en entier, l'heure avec `time.oneZone`, le mode en mot et icône, et la phrase du mode (`booking.done.modeVideo` ou `booking.done.modeInPerson` avec le nom du professionnel).
2. Rappel `DAY_BEFORE` en `PLANNED` → `booking.done.remindersInfo` ; en `SKIPPED` → `booking.done.remindersInfoHourOnly`. Le texte vient de l'état réel des rappels créés (ticket 015, CA6), pas d'un calcul à part.
3. Le numéro affiché est celui enregistré, au format international, groupé par des espaces, de gauche à droite aussi en arabe.
4. Le focus est sur le titre à l'arrivée ; le titre est annoncé par le lecteur d'écran.
5. Recharger C3 n'envoie rien et affiche le même contenu ; « Retour » du navigateur depuis C3 ne crée pas de second rendez-vous.
6. « Terminé » ouvre C1 du même professionnel.
7. Navigateur réglé sur `Europe/Paris` : même jour et même heure qu'au Maroc.
8. Aucun texte « aujourd'hui » ou « demain ».
9. À 320 px et police à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, « Terminé » atteignable.
10. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`.

## 9. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `booking.done.pageTitle` *(onglet)* | Rendez-vous réservé · {nom} | تم الحجز · {nom} |
| `booking.done.title` | Votre rendez-vous est réservé | تم حجز موعدكم |
| `booking.done.summaryLabel` *(lu seulement)* | Votre rendez-vous | موعدكم |
| `booking.done.modeVideo` | Le lien de la visio sera dans votre rappel WhatsApp. | سيكون رابط الفيديو في تذكير واتساب. |
| `booking.done.modeInPerson` | À l'adresse convenue avec {nom}. | في العنوان المتفق عليه مع {nom}. |
| `booking.done.remindersInfo` | Vous recevrez un rappel sur WhatsApp la veille, puis une heure avant, au {numéro}. Vous pourrez y confirmer ou annuler. | ستتوصلون بتذكير على واتساب في اليوم السابق، ثم قبل ساعة، على الرقم {numéro}. ويمكنكم تأكيد الموعد أو إلغاؤه من خلاله. |
| `booking.done.remindersInfoHourOnly` *(nouvelle)* | Vous recevrez un rappel sur WhatsApp une heure avant, au {numéro}. Vous pourrez y confirmer ou annuler. | ستتوصلون بتذكير على واتساب قبل ساعة، على الرقم {numéro}. ويمكنكم تأكيد الموعد أو إلغاؤه من خلاله. |
| `booking.done.finish` | Terminé | إنهاء |
| `booking.chooseSlot.mode.video` / `.inPerson` | Visio / Sur place | فيديو / حضوريًا |
| `time.oneZone` | *(existant)* | |

« إنهاء » pour « Terminé » : à confirmer par le relecteur natif (« تم » serait plus court mais se lit aussi « c'est fait »).

## 10. Points pour l'équipe
- **Phrase « sur place »** : dépend de la question 3 au porteur (pas d'adresse dans le profil en V1).
- **Lien de la visio** : la phrase suppose que le rappel WhatsApp contient le bouton « Rejoindre la visio » (règle 2, ticket 021-c). À vérifier avec les modèles de messages ; sinon, la phrase devient « Le lien de la visio arrivera sur WhatsApp. »
- **Identification de la réservation sur `/{slug}/merci`** : par un jeton de courte durée ou la session, à décider par l'architecte ; jamais par le numéro dans l'adresse.

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer).
