# Maquette — C3 complétée : proposer un compte après la réservation (ticket 027-a, CA6)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 54)**, puis retouchée d'après l'avis du PO (`docs/revues/2026-12-19-maquettes-etape-9-po.md`, parties 1.6 et 3.1) : ligne « autre numéro » (planche 1d), clés renommées. Textes exacts : **fiche 027-z** (elle fait foi) ; arabe à faire relire.*
*Planche : `c3-proposition-compte.html`. Base validée : `c3-rendez-vous-reserve.md` (étape 4). Sources : tickets 027 (« C3 : proposition facultative et discrète »), 027-a (CA6), 027-z ; décisions 17.7, 33, 35 ; avis du PO R9 ; `architecture.md` 7.1 (C3, C6) ; `principes.md` 1, 7 ter.*

---

## 1. Problème
Le client vient de réserver sans compte. C'est le bon moment pour lui dire qu'il peut **retrouver tous ses rendez-vous** en un seul endroit. Mais C3 a déjà son action principale (« Terminé ») et sa promesse (« Vous recevrez un rappel sur WhatsApp ») : la proposition ne doit ni la cacher, ni faire croire qu'un compte est obligatoire.

## 2. Proposition
- C3 **inchangée** (titre, résumé, rappel, ajout au calendrier, « Terminé » seul bouton plein).
- **Sous** le bloc du rappel et **au-dessus** de « Terminé » sur téléphone (après « Terminé » sur ordinateur, où il n'y a pas de barre fixe) : un encadré discret, fond blanc, bord fin :
  - titre **« Retrouvez tous vos rendez-vous »** ;
  - phrase **« Facultatif : créez votre compte avec un code reçu sur WhatsApp, sans mot de passe. »** ;
  - bouton **à contour** **« Créer mon compte »**.
- Le bouton ouvre **C6** (identité du produit) avec le **numéro de la réservation déjà écrit** dans le champ ; le client appuie lui-même sur « Recevoir un code sur WhatsApp » (`authCode.sendWhatsApp`). Aucun code ne part sans son geste.
- **Client déjà connecté** avec le même numéro vérifié : pas de proposition, mais une ligne « Ce rendez-vous est aussi dans votre compte. » et le lien **« Voir tous mes rendez-vous »**.
- **Client connecté qui a réservé avec un autre numéro** (par exemple pour sa fille, avec le numéro de celle-ci) : ni encadré ni lien, mais **une seule ligne d'information, sans bouton** : « Ce rendez-vous n'apparaîtra pas dans votre compte : il a été pris avec un autre numéro. » Le numéro n'y est pas répété (il est écrit juste au-dessus, dans la phrase des rappels). Décision du PO (S-070) : sans elle, le client chercherait ce rendez-vous dans son compte et croirait à une panne.
- Interrupteur `CLIENT_ACCOUNT_VISIBLE` faux : l'encadré n'existe pas, C3 est exactement celle de l'étape 4.

Liens « Mes rendez-vous » ailleurs (même lot, 027-z) : pied de C1 (« Mes rendez-vous », à côté de « Confidentialité ») et bas de C4 (« Voir tous mes rendez-vous ») ; planche, section 4.

## 3. Justification
- **Contour et non plein** : une seule action principale par écran (règle 3) ; le compte est facultatif (principe « sans compte la première fois »).
- **Le mot « Facultatif » en tête** : le client qui vient de réserver ne doit pas croire qu'il lui manque une étape.
- **Numéro prérempli, sans envoi automatique** : on gagne une saisie, mais un code ne part (et ne coûte) que si le client le veut ; il garde aussi la main pour choisir l'e-mail.
- **« sans mot de passe »** : c'est la crainte habituelle devant « créer un compte ».
- **WhatsApp nommé** : c'est par le numéro que ses rendez-vous seront retrouvés (R9).

## 4. Action principale
**Terminé** (inchangée). « Créer mon compte » est secondaire.

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Sans compte, français / arabe | C3 + encadré | 1a, 1b |
| Client connecté, même numéro | Ligne + lien « Voir tous mes rendez-vous » | 1c |
| Client connecté, autre numéro | C3 sans encadré ni lien ; une ligne d'information grise | 1d |
| Ordinateur | Encadré sous « Terminé » | 2a |
| Police à 200 % | Encadré après « Terminé », barre non fixée | 3a |
| 320 px, arabe | Rien ne déborde | 3b |
| Interrupteur faux | C3 de l'étape 4 | — |
| Hors ligne, erreurs | Ceux de C3 et C6, inchangés | — |

## 6. Clavier et lecteur d'écran
- L'encadré est une `section` titrée (`h2` « Retrouvez tous vos rendez-vous ») ; le bouton est un lien vers `/connexion?retour=…` (pas de numéro dans l'adresse : il est passé par la session ou un cookie de courte durée, à confirmer par l'architecte).
- **L'ordre du clavier et du lecteur d'écran suit l'ordre visible** (confirmé le 2026-12-24, ticket 027-x) :
  - téléphone : … rappel → encadré (titre, phrase, « Créer mon compte ») → « Terminé » ;
  - ordinateur, et police à 200 % : … rappel → « Terminé » → encadré (titre, phrase, « Créer mon compte »).
- Un seul encadré est présent pour le clavier et le lecteur d'écran, quelle que soit la largeur (un seul `h2`, un seul bouton).
- Client connecté (planches 1c et 1d) : la ligne, et son lien s'il y en a un, restent avant « Terminé » sur tous les écrans.

## 7. Thème, mode sombre, police, petit écran
- L'encadré est dans le **thème du professionnel** (C3 l'est) ; seul C6, où il mène, est aux couleurs de Rendo.
- `color-scheme: light` ; à 200 % la barre du bas n'est plus fixe et l'encadré suit « Terminé ».

## 8. Critères d'acceptation (pour le développeur)
1. Avec `CLIENT_ACCOUNT_VISIBLE` faux : C3 identique à l'étape 4 (test de capture ou de contenu).
2. Sans session client : l'encadré `booking.done.createAccount*` est affiché, bouton à contour ; « Terminé » reste le seul bouton plein.
3. « Créer mon compte » ouvre C6 avec le numéro de la réservation dans le champ ; **aucun code n'est envoyé** sans appui sur `authCode.sendWhatsApp` (test) ; le numéro n'apparaît pas dans l'adresse.
4. Session client avec le même numéro vérifié : pas d'encadré ; `booking.done.inAccount` et le lien `booking.done.myAppointments` vers C7.
5. Session client avec un autre numéro : ni encadré, ni lien, ni bouton ; seulement la ligne `booking.done.otherNumber` (texte simple, sans le numéro) ; « Terminé » reste la seule action.
6. À 320 px et 200 %, `fr` et `ar` : rien de coupé ; axe sans violation critique ou sérieuse.

## 9. Textes (fixés par le PO le 2026-12-19 ; **fiche 027-z**, qui fait foi ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `booking.done.createAccountTitle` | Retrouvez tous vos rendez-vous | اطّلعوا على جميع مواعيدكم |
| `booking.done.createAccountHint` | Facultatif : créez votre compte avec un code reçu sur WhatsApp, sans mot de passe. | اختياري: أنشئوا حسابكم برمز يصلكم على واتساب، دون كلمة مرور. |
| `booking.done.createAccount` | Créer mon compte | إنشاء حسابي |
| `booking.done.inAccount` | Ce rendez-vous est aussi dans votre compte. | هذا الموعد موجود أيضًا في حسابكم. |
| `booking.done.myAppointments` *(C3, même numéro)* | Voir tous mes rendez-vous | عرض جميع مواعيدي |
| `booking.done.otherNumber` *(C3, autre numéro ; ni encadré ni lien)* | Ce rendez-vous n'apparaîtra pas dans votre compte : il a été pris avec un autre numéro. | لن يظهر هذا الموعد في حسابكم، لأنه حُجز برقم آخر. |
| `clientAppointment.myAppointments` *(bas de C4)* | Voir tous mes rendez-vous | عرض جميع مواعيدي |
| `booking.footer.myAppointments` *(pied de C1)* | Mes rendez-vous | مواعيدي |

Les clés `client.myAppointments.linkAll` et `client.myAppointments.link` de la version 1 sont remplacées par les trois clés `…myAppointments` ci-dessus (l'espace `client.*` n'existe pas).

## 10. Points pour l'équipe
- **PO (tranché le 2026-12-19)** : réservé avec un autre numéro → la ligne `booking.done.otherNumber`, sans action (S-070).
- **Architecte (tranché le 2026-12-19)** : formulaire POST sans champ et témoin signé `rdv_login_prefill` (`Path=/connexion`, 10 minutes) pour passer le numéro à C6 ; session client lue sur C3 par `getSessionUser()` (avis de l'architecte, partie 3).

## 11. Non vérifié
Rendu sur un vrai téléphone ; arabe non relu.

## Historique
- 2026-12-19 — création (designer), étape 9.
- 2026-12-19 — version 2 (designer), après la validation du porteur (décision 54) et l'avis du PO : planche 1d « réservé avec un autre numéro » (une ligne, sans bouton) ; clés `client.myAppointments.*` remplacées par `booking.done.myAppointments`, `clientAppointment.myAppointments` et `booking.footer.myAppointments`.
- 2026-12-24 — ticket 027-x (designer) : partie 6, ordre du clavier par type d'écran ; planche 3a corrigée (elle montrait l'encadré avant « Terminé » à 200 %, à l'inverse des parties 5 et 7 et du CA2).
