# Maquette — P8 Fiche d'un client (ticket 019) et suppression d'un client (ticket 035)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `p8-fiche-client.html`. Sources : ticket 019 (CA3 à CA7 ; décisions du PO du 2026-12-14 sur les statuts et du 2026-12-15 sur `bookedName`) ; ticket 035 (CA1 à CA7 ; proposition de l'architecte « sans message », à confirmer par le PO) ; `architecture.md` 5.5, 7.2 (P8), 9.3 ; `principes.md` 1 (confirmation sur le même écran) ; `themes.md` 4 (framboise, bouton à contour) ; maquette P6 (étiquettes, confirmation, introuvable).*

---

## 1. Problème
Le professionnel ouvre un client pour **revoir son historique** (quand est-il venu, combien de fois, a-t-il annulé), **retrouver son numéro**, ou **voir son prochain rendez-vous**. Plus rarement, un client lui demande **d'effacer ses données** (loi 09-08) : il doit pouvoir le faire, sans risque de le faire par erreur, et en sachant ce qui disparaît.

## 2. Proposition
### 2.1 La fiche (019)
- **Titre** : le nom de la fiche (`Client.displayName`), qui ne change pas si le client réserve ensuite sous un autre nom.
- **Numéro WhatsApp** en entier, de gauche à droite, isolé (comme sur P6).
- **Trois nombres** : **À venir**, **Passés**, **Annulés** (par le client ou par vous). Mêmes statuts que P7 (décision du PO du 2026-12-14).
- **« À venir »** : les rendez-vous non annulés à venir, le plus proche d'abord, tous affichés.
- **« Historique »** : les rendez-vous passés et tous les annulés, du plus récent au plus ancien, par 20, avec « Voir les rendez-vous plus anciens ».
- **Chaque rendez-vous** est un lien vers P6 : jour et heures, étiquettes de l'agenda (« Réservé », « Confirmé », « Annulé par le client », « Annulé par vous », « Passé »), « Visio » ou « Sur place ». Si le nom tapé à la réservation (`bookedName`) diffère du nom de la fiche, la ligne ajoute **« Nom donné : Adam »** (forme demandée au designer par la décision du PO du 2026-12-15).
- **Ordinateur** : deux colonnes, la carte du client à gauche (numéro, nombres, suppression), les rendez-vous à droite. **Téléphone** : écran secondaire comme P6 (flèche retour, pas de menu du bas), une colonne.

### 2.2 Supprimer ce client (035)
- **« Supprimer ce client »** : bouton **à contour framboise avec une corbeille**, tout en bas de la carte (ordinateur) ou de la page (téléphone), avec la phrase « Efface sa fiche et tout son historique. ». Jamais fixé en bas de l'écran.
- Un appui **remplace le bouton par un encadré** (même principe que l'annulation sur P6) :
  - « Supprimer la fiche de {client} ? »
  - « Sa fiche, son numéro et ses {n} rendez-vous seront effacés. » (tous, annulés compris)
  - s'il y en a : « Ses {n} rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres. » et « {client} ne recevra aucun message. Pensez à prévenir ce client vous-même. »
  - « Cette suppression est définitive. »
  - « Oui, supprimer ce client » (framboise plein, seul bouton plein) et « Non, garder ce client ».
- Après « Oui » : retour à « Vos clients » (P7) avec « La fiche de {client} est supprimée. », annoncé au lecteur d'écran ; nombres recalculés.

## 3. Justification
- **Le nom de la fiche en titre, « Nom donné » sur la ligne** : le professionnel reconnaît la famille (« Yasmine ») et voit pour qui était la séance (« Adam »), sans deux fiches pour le même numéro.
- **Annulés dans l'historique, pas dans « À venir »** : « À venir » répond à « quand est-ce que je le revois ? » ; un rendez-vous annulé n'y a pas sa place.
- **Corbeille et non croix** : la croix à contour framboise veut déjà dire « annuler un rendez-vous » (`themes.md` 4). Supprimer une fiche est une autre action, plus grave ; elle a son icône.
- **En bas, loin des rendez-vous** : c'est une action rare ; elle ne doit pas être touchée en voulant ouvrir un rendez-vous.
- **Encadré qui donne les vrais nombres** : « 200 rendez-vous seront effacés » fait réfléchir plus qu'un « Êtes-vous sûr ? ».
- **« Ne recevra aucun message » écrit noir sur blanc** : avec la règle proposée par l'architecte (supprimés sans message), le professionnel ne doit pas croire que le client est prévenu. Même logique que S-046 sur P6 : jamais de promesse fausse.
- **Pas de bouton « Prendre un rendez-vous pour ce client »**, ni « Appeler », ni « Écrire sur WhatsApp », ni notes : hors périmètre (le client réserve par le lien ; notes jamais gardées, architecture 9.1).

## 4. Action principale (une seule)
**Voir un rendez-vous** (chaque ligne, vers P6). À l'étape de confirmation : **Oui, supprimer ce client** (framboise plein). Introuvable : **Retour à vos clients**.

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Fiche normale | Numéro, trois nombres, à venir, historique, suppression | 1a (Argile fr), 2a |
| Rendez-vous sous un autre nom | « Nom donné : Adam » sur ces lignes seulement | 2b (Encre ar) |
| Aucun rendez-vous à venir | « Aucun rendez-vous à venir. » ; case « 0 » | 2c (Nuit et safran fr) |
| Zéro annulé | Case « 0 » (jamais cachée) | 2b |
| Confirmation, avec rendez-vous à venir | Encadré framboise, trois lignes, « définitive » | 3a, 3d (ordinateur) |
| Confirmation, sans rendez-vous à venir | Pas de ligne sur les messages | 3b (Nuit et safran ar) |
| Pendant l'envoi | « Suppression… », `aria-busy`, double appui sans effet | 3c |
| Échec de la suppression | Encadré d'erreur dans la confirmation, qui reste ouverte | 3c |
| Après la suppression | Retour à P7, message vert | P7, 2c |
| Long historique (200) | 20 par 20, « Voir les rendez-vous plus anciens » | 4c |
| Chargement | ~~Squelette~~ *Remplacé le 2026-12-18 (ticket 046)* : l'écran d'avant reste affiché, fine barre du thème en haut ; aucun squelette pendant « Voir les rendez-vous plus anciens » (`indicateur-de-chargement.md`) | 4a |
| Introuvable (supprimé, autre professionnel, adresse fausse) | Titre, phrase, « Retour à vos clients » | 4b |
| Erreur au chargement | `proClient.loadFailed` et « Réessayer » | — |
| Hors ligne | `common.offline` ; la fiche déjà affichée reste | — |
| Police à 200 % | Une colonne ; nombres l'un sous l'autre ; étiquettes sous la date | 4d |
| 320 px, nom très long, numéro étranger | Nom entier, numéro tel quel | 4e, 2c |

## 6. Clavier et lecteur d'écran
- Ordre (ordinateur) : menu → « Vos clients » → nom (`h1`) → numéro → nombres → « Supprimer ce client » → « À venir » (`h2`) et ses liens → « Historique » (`h2`) et ses liens → « Voir les rendez-vous plus anciens ». Sur téléphone : flèche retour → nom → numéro → nombres → à venir → historique → « Voir plus » → « Supprimer ce client ». *L'ordre du code suit l'ordre du téléphone ; sur ordinateur la carte est à gauche par la mise en page, le bouton de suppression restant après les rendez-vous dans l'ordre du clavier.*
- Flèche retour nommée « Retour à vos clients ».
- Numéro précédé de « Numéro WhatsApp : » (texte caché), `dir="ltr"`.
- Chaque ligne de rendez-vous est un lien lu en entier : « Mercredi 16 décembre, 16 h 00 – 17 h 00, confirmé, visio ». « Nom donné : Adam » en fait partie.
- Confirmation : le focus va sur la question (`h2`, `tabindex="-1"`) ; Échap ou « Non » referment et rendent le focus au bouton ; l'erreur est en `role="alert"`.
- Titre de l'onglet : « Client · {client} ».

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 3a, 3d, 4a, 4c, 4d), **Encre** (2b, 3c, 4b), **Nuit et safran** (2c, 3b, 4e) : mêmes places. Framboise et gris communs aux trois thèmes (`themes.md` 4) ; le bouton de suppression (contour framboise, 6,9:1 sur blanc) se distingue nettement de la terre cuite d'Argile par sa forme (contour), son icône (corbeille) et sa teinte.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** et contenu sous 48 em : une colonne ; nombres en colonne ; icônes des lignes masquées.
- **320 px** : aucun défilement horizontal.

## 8. Critères d'acceptation (pour le développeur)
**Fiche (019)**
1. Seul le professionnel du client peut ouvrir la fiche ; sinon la page « introuvable » (test « A ne voit rien de B »).
2. Le titre est `Client.displayName` ; une ligne dont `Appointment.bookedName` diffère de `displayName` affiche `proClient.bookedName` ; une ligne où ils sont égaux n'affiche rien (test : fiche « Yasmine », rendez-vous « Adam » → mention ; rendez-vous « Yasmine » → aucune).
3. Les trois nombres sont justes sur le jeu de démonstration : à venir (non annulés, début après maintenant), passés (non annulés, début avant maintenant ; `COMPLETED` calculé, `NO_SHOW` jamais montré), annulés (client et professionnel).
4. « À venir » trié du plus proche au plus lointain, complet ; « Historique » du plus récent au plus ancien, 20 par 20, « Voir les rendez-vous plus anciens » absent quand tout est affiché, focus sur le premier ajouté.
5. Chaque ligne ouvre P6 ; le retour de P6 ramène à la fiche (« Votre agenda » de P6 devient « Retour » vers la page d'origine : point pour l'architecte).
6. Heures du Maroc, sans mention ; année ajoutée hors année en cours.

**Suppression (035)**
7. « Supprimer ce client » : contour framboise, corbeille, jamais plein ; un appui ouvre l'encadré (aussi sans JavaScript, `?supprimer`) ; seul « Oui, supprimer ce client » supprime.
8. L'encadré affiche le nombre total de rendez-vous (annulés compris) et, s'il y en a, le nombre à venir avec `deleteConfirm.upcoming` et `deleteConfirm.noMessage` ; sans rendez-vous à venir, ces deux lignes sont absentes.
9. Effet en une transaction (035 CA2, CA3) ; deux envois = un seul effet ; pendant l'envoi, `proClient.deleting` et `aria-busy="true"`.
10. Après succès : P7 avec `proClient.deleted` dans `role="status"`, focus dessus ; nombres de P7 recalculés ; un ancien lien vers la fiche mène à « introuvable ».
11. Échec réseau : `proClient.error.deleteFailed` dans l'encadré resté ouvert.
12. À 320 px et à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement horizontal.
13. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, fiche et encadré ouvert.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `proClient.pageTitle` *(onglet)* | Client · {client} | زبون · {client} |
| `proClient.title` *(barre du téléphone)* | Client | الزبون |
| `proClient.back` | Vos clients | زبائنكم |
| `proClient.backLabel` *(flèche)* | Retour à vos clients | العودة إلى زبائنكم |
| `proClient.phoneLabel` *(lu seulement)* | Numéro WhatsApp : | رقم واتساب: |
| `proClient.counts.title` | Nombre de rendez-vous | عدد المواعيد |
| `proClient.counts.upcoming` | À venir | القادمة |
| `proClient.counts.past` | Passés | المنتهية |
| `proClient.counts.cancelled` | Annulés | الملغاة |
| `proClient.upcoming` | À venir | القادمة |
| `proClient.past` | Historique | السجل |
| `proClient.upcoming.empty` | Aucun rendez-vous à venir. | لا مواعيد قادمة. |
| `proClient.past.empty` | Aucun rendez-vous passé. | لا مواعيد سابقة. |
| `proClient.bookedName` | Nom donné : {name} | الاسم المُدخل: {name} |
| `proClient.shown` | {shown} rendez-vous affichés sur {total} | {shown} من أصل {total} موعدًا |
| `proClient.showMore` | Voir les rendez-vous plus anciens | عرض المواعيد الأقدم |
| `proClient.notFound.title` | Ce client est introuvable | هذا الزبون غير موجود |
| `proClient.notFound.text` | Cette fiche a peut-être été supprimée. | ربما حُذفت هذه البطاقة. |
| `proClient.notFound.action` | Retour à vos clients | العودة إلى زبائنكم |
| `proClient.loadFailed` | Cette fiche n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض هذه البطاقة. أعيدوا المحاولة بعد قليل. |
| `proClient.delete` *(035)* | Supprimer ce client | حذف هذا الزبون |
| `proClient.deleteHelp` *(035)* | Efface sa fiche et tout son historique. | يحذف البطاقة وكل السجل. |
| `proClient.deleteConfirm.question` | Supprimer la fiche de {client} ? | حذف بطاقة {client}؟ |
| `proClient.deleteConfirm.effect` (pluriel ICU) | Sa fiche, son numéro et ses {n} rendez-vous seront effacés. | سيتم حذف البطاقة والرقم و{n} موعدًا. |
| `proClient.deleteConfirm.upcoming` (pluriel ICU) | Ses {n} rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres. | سيتم حذف {n} من المواعيد القادمة، وستصبح أوقاتها متاحة من جديد. |
| `proClient.deleteConfirm.noUpcoming` *(arabe seulement visible, voir note)* | — | لا مواعيد قادمة. |
| `proClient.deleteConfirm.noMessage` | {client} ne recevra aucun message. Pensez à prévenir ce client vous-même. | لن يتلقى {client} أي رسالة. لا تنسوا إخبار هذا الزبون بأنفسكم. |
| `proClient.deleteConfirm.final` | Cette suppression est définitive. | هذا الحذف نهائي. |
| `proClient.deleteConfirm.yes` | Oui, supprimer ce client | نعم، حذف هذا الزبون |
| `proClient.deleteConfirm.no` | Non, garder ce client | لا، الإبقاء على هذا الزبون |
| `proClient.deleting` | Suppression… | جارٍ الحذف… |
| `proClient.error.deleteFailed` | La fiche n'a pas pu être supprimée. Vérifiez votre connexion, puis réessayez. | تعذّر حذف البطاقة. تحقّقوا من الاتصال ثم أعيدوا المحاولة. |
| `proClient.deleted` *(affiché sur P7)* | La fiche de {client} est supprimée. | تم حذف بطاقة {client}. |
| `proAgenda.status.*`, `proAgenda.past`, `common.retry`, `common.offline` | *(existants)* | |

Note : la planche 3b montre « لا مواعيد قادمة. » dans l'encadré ; en français, l'encadré n'a simplement pas de ligne. Au PO de choisir une seule règle (proposition : pas de ligne, dans les deux langues).

## 10. Questions et points pour l'équipe
- **Porteur — ce que dit la confirmation de suppression**, et en particulier « ne recevra aucun message » (question 2 du `LISEZMOI.md`). *Par défaut : oui, rendez-vous à venir supprimés sans message, et l'encadré le dit.*
- **PO — règle des rendez-vous à venir** d'un client supprimé (035, « Décisions ») : la maquette suit la proposition de l'architecte (sans message). Si le PO choisit « annuler d'abord avec le message habituel », seule la troisième ligne de l'encadré change (« {client} recevra le message WhatsApp d'annulation. »), avec la même règle que P6 tant que WhatsApp n'est pas branché.
- **PO — « Nom donné »** : forme et mot à fixer (le ticket proposait « Pour : Adam »).
- **Architecte — retour de P6** : quand P6 est ouvert depuis une fiche, son lien de retour doit ramener à la fiche (et non à l'agenda) ; proposition : paramètre `?depuis=client` ou historique du navigateur.
- **Architecte — adresse** `/pro/clients/{id}` proposée ; pagination de l'historique par curseur.

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Polices des thèmes (police du système dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-18 — création (designer).
- 2026-12-18 — état « Chargement » remplacé par la barre commune du ticket 046 ; planche 4a refaite, en arabe (designer).
