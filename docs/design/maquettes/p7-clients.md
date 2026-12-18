# Maquette — P7 Vos clients (ticket 019)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `p7-clients.html`. Sources : ticket 019 (CA1 à CA7, décisions du PO du 2026-12-14 sur les nombres et du 2026-12-15 sur `bookedName`) ; ticket 035 (message après suppression) ; `architecture.md` 5.2 (statistiques calculées à la volée), 7.2 (P7) ; `principes.md` 1 à 6 ; `themes.md` ; `elements-de-base.md` (menu, barre du bas, règle des 26 em) ; maquettes P5 et P6 (statuts, menu, dates).*

---

## 1. Problème
Le professionnel veut **retrouver un client** (pour revoir quand il est venu, combien de fois, son numéro) et **savoir où il en est** : combien de rendez-vous ce mois-ci, par rapport au mois dernier, depuis le début. Au bureau sur ordinateur, parfois dehors sur téléphone. Avec quelques clients au début, plusieurs centaines après un an.

## 2. Proposition
- **Titre « Vos clients »**, entrée « Clients » du menu (déjà prévue dans les éléments de base).
- **Bloc « Vos rendez-vous »** en haut : trois cases, **Ce mois-ci**, **Le mois dernier**, **Depuis le début**. Le grand nombre compte les rendez-vous **à venir et passés** (non annulés) de la période. Les annulés sont comptés **à part** (« 2 annulés en plus ») ; « à venir » est précisé pour les périodes qui en ont (« dont 7 à venir »). Sur téléphone, les annulés sont regroupés en une phrase sous les cases. C'est la décision du PO du 2026-12-14 (périodes et statuts à venir, passés, annulés).
- **Champ « Chercher un client »** (nom ou chiffres du numéro), qui filtre pendant la frappe. *Question 1 au porteur.*
- **La liste** : une ligne par client = **un seul lien** vers sa fiche (P8) : nom de la fiche (`Client.displayName`), nombre de rendez-vous (à venir + passés), et **« Prochain : {jour} à {heure} »** s'il a un rendez-vous à venir, sinon **« Dernier : {jour} »**. Un client qui n'a eu que des rendez-vous annulés affiche l'étiquette grise « 1 annulé » à la place du nombre.
- **Ordre** : les clients qui ont un rendez-vous à venir d'abord (le plus proche en premier), puis les autres, du dernier rendez-vous le plus récent au plus ancien. À date égale : nom, puis identifiant (tri stable, CA5).
- **Longue liste** : 50 clients, puis « Voir plus de clients » (50 de plus à la suite).
- **Aucun client** : un dessin, « Pas encore de client », et un seul bouton plein « Partager votre lien » (vers P4).

## 3. Justification
- **Les nombres sur P7 plutôt qu'un écran « Statistiques »** : le périmètre ne demande que trois nombres ; un écran de plus ajouterait une entrée au menu. Ils sont au-dessus de la liste, vus à chaque visite, sans graphique (hors périmètre, ticket 019).
- **Annulés à part** : « 18 rendez-vous » doit vouloir dire « 18 séances tenues ou prévues », la question que se pose un professionnel. Mêler les annulés gonflerait le nombre.
- **Prochain ou dernier rendez-vous sur la ligne** : c'est ce qui permet de reconnaître un client d'un coup d'œil (« ah, celui de demain »).
- **À venir d'abord** : ce sont les clients qu'on ouvre le plus souvent (vérifier un numéro avant une séance).
- **Recherche** : sans elle, 300 clients ne se parcourent pas sur un téléphone. Elle ne stocke rien de nouveau. Le numéro n'est pas affiché sur la liste (seulement sur la fiche) mais on peut le chercher.
- **« Voir plus » plutôt qu'un défilement infini** : utilisable au clavier et au lecteur d'écran, et le bas de page (menu) reste atteignable.
- **Pas de bouton plein** quand la liste existe : l'action de l'écran est d'ouvrir un client, portée par chaque ligne (règle « une action principale »).

## 4. Action principale (une seule)
**Ouvrir un client** (chaque ligne). Cas « aucun client » : **Partager votre lien** (bouton plein). Cas « erreur » : **Réessayer** (bouton plein).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Liste normale | Trois cases, recherche, nombre de clients, lignes | 1a (Argile fr), 1b (Encre ar), 2a, 2b (Nuit et safran ar) |
| Recherche avec résultat | Liste filtrée, « 1 résultat », « Effacer la recherche » | 1b |
| Recherche sans résultat | « Aucun client ne correspond à « Karim ». » et « Effacer la recherche » ; les cases du haut sont cachées pendant la recherche | 3b |
| Aucun client | Dessin, titre, phrase, « Partager votre lien » ; ni cases ni recherche | 3a |
| Chargement | ~~Squelette (cases et lignes)~~ *Remplacé le 2026-12-18 (ticket 046)* : l'écran d'avant reste affiché, fine barre du thème en haut ; aucun squelette, ni pendant une recherche ni pendant « Voir plus » (`indicateur-de-chargement.md`) | 3c |
| Erreur au chargement | Encadré d'erreur, « Réessayer » plein | 3d |
| Hors ligne | Encadré gris ; la liste déjà affichée reste visible | 3d |
| Après suppression d'un client (035) | Message vert « La fiche de {client} est supprimée. » qui reçoit le focus ; nombres recalculés | 2c (Encre fr) |
| Client sans rendez-vous tenu (que des annulés) | Étiquette grise « 1 annulé » | 1a (Rachid) |
| 1 000 clients ; client avec 200 rendez-vous | 50 par page, « Voir plus de clients », « 50 clients affichés sur 1 000 » | 3e |
| Zéro rendez-vous ce mois-ci | La case affiche « 0 » et « rendez-vous » (pas de case vide) | — |
| Date d'une autre année | L'année s'ajoute (« lundi 2 mars 2026 ») ; « aujourd'hui », « demain » quand c'est le cas | 3e, 2a |
| Police à 200 % | Cases l'une sous l'autre, lignes sans icônes, « Menu » en haut | 4a |
| 320 px, nom très long, nom latin en page arabe | Nom entier sur plusieurs lignes, isolé (`<bdi>`) | 4b, 2b |

## 6. Clavier et lecteur d'écran
- Ordre : menu → titre (`h1`) → « Vos rendez-vous » (`h2`, liste de trois cases) → champ de recherche → nombre de clients → lignes → « Voir plus de clients ».
- Chaque case est un élément de liste lu en entier : « Ce mois-ci, 18 rendez-vous, dont 7 à venir, 2 annulés en plus ».
- Chaque ligne est **un seul lien** lu en entier : « Youssef El Idrissi, 11 rendez-vous, prochain : mercredi 16 décembre à 16 h 00 ». Icônes décoratives.
- Le nombre de clients ou de résultats est dans une zone `aria-live="polite"`, mise à jour après la frappe (attente de 300 ms), sans bouger le focus.
- Le champ de recherche est un `type="search"` avec étiquette visible ; Échap l'efface.
- Après « Voir plus de clients », le focus va sur le premier client ajouté.
- Après une suppression (035), le message `role="status"` reçoit le focus.
- Titre de l'onglet : « Vos clients · Rendo ».

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 3a, 3b, 3e, 4a, 4b), **Encre** (1b, 2c, 3d), **Nuit et safran** (2b, 3c) : mêmes places. Les cases utilisent `--color-bg` sur la carte `--color-surface` (décor) ; textes en `--color-text` et `--color-text-muted` (contrastes de `themes.md` partie 3). Étiquette « annulé » : couleurs communes (6,9:1).
- **Logo** de Rendo dans le menu, en couleurs du produit, quel que soit le thème.
- **Mode sombre** : `color-scheme: light` (pas de thème sombre en V1) ; à vérifier sur l'appareil.
- **Police à 200 %** : cases en colonne ; menu du bas remplacé par « Menu » (moins de 26 em) ; icônes des lignes masquées.
- **320 px** : aucun défilement horizontal ; les noms passent à la ligne.

## 8. Critères d'acceptation (pour le développeur)
1. P7 n'affiche que les clients et les rendez-vous du professionnel connecté (test « A ne voit rien de B »).
2. Les trois nombres sont calculés par requête (sans table dédiée) sur le jeu de démonstration et égaux à un comptage fait à la main : grand nombre = rendez-vous non annulés dont le début tombe dans la période (mois civil, heure du Maroc) ; « à venir » = début après maintenant ; « annulés » = annulés par le client ou par le professionnel. Un rendez-vous passé non annulé compte comme passé ; `NO_SHOW` n'apparaît jamais (CA6).
3. Chaque ligne montre `displayName`, le nombre de rendez-vous non annulés du client, et `proClients.next` (prochain non annulé) ou `proClients.last` (dernier passé non annulé, sinon dernier annulé). Un client sans rendez-vous non annulé affiche `proClients.cancelledOnly`.
4. Ordre : clients avec un rendez-vous à venir (prochain le plus tôt d'abord), puis les autres (dernier le plus récent d'abord) ; à égalité, nom puis identifiant ; deux chargements successifs donnent le même ordre.
5. 50 clients par page ; « Voir plus de clients » ajoute les 50 suivants à la suite et place le focus sur le premier ajouté ; absent quand tout est affiché.
6. La recherche trouve sans tenir compte des majuscules ni des accents (« chraibi » → « Chraïbi »), en lettres arabes comme latines, et par chiffres du numéro (« 612345 ») ; le nombre de résultats est annoncé ; « Effacer la recherche » et Échap remettent la liste.
7. Aucun client : `proClients.empty.*` et le bouton « Partager votre lien » qui ouvre P4 ; ni cases ni recherche.
8. Erreur au chargement : `proClients.loadFailed` et « Réessayer » ; hors ligne : `common.offline`, la liste déjà affichée reste.
9. Les dates suivent P5 : « aujourd'hui », « demain », sinon le jour en toutes lettres, l'année ajoutée hors année en cours ; heures à l'heure du Maroc sans mention.
10. Pluriels par ICU en français et en arabe (0, 1, 2, 3 à 10, 11 et plus).
11. À 320 px et à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement horizontal ; les noms longs passent à la ligne en entier.
12. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, dans les états liste, vide et recherche sans résultat.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
Écrits ici avec des espaces ordinaires ; dans les fichiers JSON, les espaces insécables du français suivent `principes.md` 3.5.

| Clé | Français | Arabe |
|---|---|---|
| `proClients.pageTitle` *(onglet)* | Vos clients · Rendo | زبائنكم · روندو |
| `proClients.title` | Vos clients | زبائنكم |
| `proClients.totals.title` | Vos rendez-vous | مواعيدكم |
| `proClients.totals.thisMonth` | Ce mois-ci | هذا الشهر |
| `proClients.totals.lastMonth` | Le mois dernier | الشهر الماضي |
| `proClients.totals.allTime` | Depuis le début | منذ البداية |
| `proClients.totals.unit` (pluriel ICU) | rendez-vous | موعد / مواعيد / موعدًا (selon le nombre) |
| `proClients.totals.upcoming` | dont {n} à venir | منها {n} قادمة |
| `proClients.totals.cancelled` (pluriel ICU) | {n} annulés en plus | و{n} ملغاة |
| `proClients.totals.note` *(ordinateur)* | Les rendez-vous annulés ne sont pas comptés dans le grand nombre. | المواعيد الملغاة لا تُحسب في العدد الكبير. |
| `proClients.totals.cancelledSummary` *(téléphone)* | Annulés en plus : {month} ce mois-ci, {last} le mois dernier, {all} depuis le début. | الملغاة على حدة: {month} هذا الشهر، {last} الشهر الماضي، {all} منذ البداية. |
| `proClients.search.label` | Chercher un client | البحث عن زبون |
| `proClients.search.hint` | Son nom ou son numéro | اسمه أو رقمه |
| `proClients.count` (pluriel ICU) | {n} clients | {n} زبونًا |
| `proClients.resultCount` (pluriel ICU) | {n} résultats ; 0 : Aucun résultat | {n} نتيجة ; 0 : لا نتائج ; 1 : نتيجة واحدة |
| `proClients.noResult` | Aucun client ne correspond à « {query} ». | لا يوجد زبون يطابق «{query}». |
| `proClients.clearSearch` | Effacer la recherche | مسح البحث |
| `proClients.appointmentCount` (pluriel ICU) | {n} rendez-vous | {n} موعد (1 : موعد واحد ; 2 : موعدان ; 3-10 : مواعيد ; 11+ : موعدًا) |
| `proClients.cancelledOnly` (pluriel ICU) | {n} annulé(s) | {n} ملغى |
| `proClients.next` | Prochain : {day} à {time} | الموعد القادم: {day} على الساعة {time} |
| `proClients.last` | Dernier : {day} | آخر موعد: {day} |
| `proClients.lastToday` | Dernier : aujourd'hui à {time} | آخر موعد: اليوم على الساعة {time} |
| `proClients.shown` | {shown} clients affichés sur {total} | {shown} من أصل {total} زبونًا |
| `proClients.showMore` | Voir plus de clients | عرض المزيد من الزبائن |
| `proClients.empty.title` | Pas encore de client | لا زبائن بعد |
| `proClients.empty.text` | Vos clients apparaîtront ici dès leur première réservation. | سيظهر زبائنكم هنا بعد أول حجز لهم. |
| `proClients.empty.action` | Partager votre lien | مشاركة رابطكم |
| `proClients.loadFailed` | Vos clients n'ont pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض زبائنكم. أعيدوا المحاولة بعد قليل. |
| `proClient.deleted` *(ticket 035, affiché ici)* | La fiche de {client} est supprimée. | تم حذف بطاقة {client}. |
| `proNav.clients`, `common.retry`, `common.offline`, `common.loading` | *(existants)* | |

Mots « aujourd'hui », « demain » et format des jours : ceux de l'agenda (P5).

## 10. Questions et points pour l'équipe
- **Porteur — champ « Chercher un client »** (question 1 du `LISEZMOI.md`). *Par défaut : oui.*
- **Porteur — annulés comptés à part** dans « Vos rendez-vous » (question 5 du `LISEZMOI.md`). *Par défaut : oui.*
- **PO — les nombres** : grand nombre = à venir + passés, annulés à part ; mois civils à l'heure du Maroc ; « dernier » d'un client sans rendez-vous tenu = son dernier annulé. À confirmer en fixant le ticket.
- **PO — pluriels arabes** (ICU) des quatre clés marquées.
- **Architecte — recherche** sans accents et par chiffres du numéro : côté serveur (requête) pour rester rapide à 1 000 clients ; ordre de tri et pagination par curseur (stable).
- **Architecte — « nouveau » depuis la dernière visite** : pas utilisé ici (seulement dans l'agenda).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Polices des thèmes (non téléchargées dans la maquette : police du système à la place).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-18 — création (designer).
- 2026-12-18 — état « Chargement » remplacé par la barre commune du ticket 046 ; planche 3c refaite (designer).
