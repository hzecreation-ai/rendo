# ADR 010 — Administration et abonnement : état calculé depuis les dates, administration dans le même site

- **Statut** : accepté par le porteur le 2026-12-28 (décision 58) ; complété le même jour par les deux formules (décision 59 : parties 1, 2 ter, 7 et 8)
- **Besoins** : décision 57 du 2026-12-28 (`docs/decisions.md`) ; `docs/besoins.md`, partie 10 ; textes dans `docs/revues/2026-12-28-admin-abonnement-po.md`. ADR liées : 002, 005, 006, 009.
- **Ticket** : 059 (fiche parent, sous-tickets 059-a à 059-z)

## Contexte
Le professionnel s'abonne : essai de 30 jours, puis abonnement au mois ou à l'année, encaissé en virement ou en espèces et **noté à la main** par le porteur. En cas d'impayé : 7 jours de grâce, puis plus de nouvelles réservations ; les rendez-vous pris et leurs rappels sont maintenus. Il faut une administration réservée au porteur, qui ne montre jamais un client ni un rendez-vous, une page « Votre abonnement » et des e-mails.

Contraintes de l'existant :
- la tâche planifiée (`apps/jobs`) ne tourne pas en recette gratuite : aucun état ne doit dépendre d'elle ;
- la connexion est sans mot de passe (e-mail, Google, WhatsApp), avec des sessions de 60 jours : trop longues pour une administration ;
- toute réservation d'un client passe par une seule fonction, `bookAppointment` de `forProfessional` (`@rdv/db`), sous un verrou par professionnel ;
- la ligne `Professional` est créée à l'enregistrement du profil (P2) : `Professional.createdAt` est donc la date de départ voulue par le besoin ;
- la suppression d'un compte efface tout ce qui dépend du `Professional`, en cascade ;
- le dépôt est public.

Documentation et code vérifiés le 2026-12-28 :
- Better Auth, [double vérification](https://www.better-auth.com/docs/plugins/2fa), et code de la version installée (**1.7.30**, `dist/plugins/two-factor`) : code à usage unique d'une application d'authentification (TOTP) et codes de secours. Les comptes sans mot de passe demandent `allowPasswordless: true`. Le second facteur n'est exigé **qu'aux connexions par mot de passe** : une connexion par code e-mail ou Google n'est jamais arrêtée. Une personne déjà connectée peut en revanche faire vérifier un code. Le greffon ajoute une table `twoFactor` et un champ `User.twoFactorEnabled`.
- Better Auth, [sessions](https://www.better-auth.com/docs/concepts/session-management) : la « fraîcheur » d'une session se mesure depuis sa création, pour toute l'application.
- Better Auth, [clés d'accès](https://www.better-auth.com/docs/plugins/passkey) : paquet npm à part et table à part.
- Resend, [clés d'idempotence](https://resend.com/docs/dashboard/emails/idempotency-keys) : gardées 24 heures ; un même envoi répété ne part qu'une fois.
- Google Play, [règles de paiement](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en) et [questions fréquentes](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en) : les abonnements à un logiciel en ligne font partie des achats soumis à la facturation Google Play ; une appli ne doit pas mener vers un autre moyen de paiement, même par un lien vers une page web. Une appli où l'on se sert seulement d'un service payé ailleurs est admise, et l'e-mail reste libre.

## Options

**État de l'abonnement**
1. Colonne d'état mise à jour par la tâche planifiée. Rejetée : fausse dès que la tâche s'arrête, et deux vérités à tenir d'accord.
2. Échéance écrite sur chaque ligne. Rejetée : elle resterait figée alors que la fin d'essai dépend de la date d'ouverture.
3. **État calculé à chaque lecture**, en appliquant les lignes valables l'une après l'autre. **Retenue.** Comme seule la dernière ligne s'annule, il suffit de les prendre **dans l'ordre où elles ont été notées** : aucune ligne ne s'insère ni ne se replace au milieu.

**Paiements et jours offerts**
4. Deux tables. Rejetée après le besoin du PO : « la dernière ligne » porte sur les deux à la fois, il faudrait les fusionner à chaque lecture et départager deux ordres.
5. Jours offerts notés comme un paiement de 0 DH. Rejetée : cela fausserait les paiements gardés.
6. **Un seul registre `SubscriptionEntry`**, avec un genre (`PAYMENT`, `EXTENSION`) et un numéro d'ordre. **Retenue.**

**Correction**
7. Modifier ou effacer la ligne. Rejetée : plus de trace.
8. **Annuler la dernière ligne non annulée (date et motif), puis en noter une autre.** **Retenue** (PO).

**Suspension à la main**
9. Case à cocher sur le professionnel. Rejetée : sans historique. **Une ligne par suspension, avec début et fin, retenue.**

**Administration : où et qui**
10. Application séparée. Meilleure isolation, mais un service de plus à héberger (environ 7 USD par mois), une seconde connexion et un second déploiement. Rejetée à ce stade. **Même application, sous `/admin`, retenue.**
11. Greffon « admin » de Better Auth (rôles, prise d'identité). Rejetée : la prise d'identité ouvrirait l'agenda et les clients d'un professionnel, contre la décision 57.6.
12. Rôle en base. Rejetée : il faudrait un accès à la base de production pour le poser. **Adresse du compte dans un réglage de l'hébergeur, retenue** (même principe que `CONTACT_EMAIL`).

**Second facteur**
13. Code WhatsApp (payant, dépend des comptes Meta), clé d'accès (une dépendance et une table de plus, à rouvrir plus tard), TOTP écrit par nous (chiffrement et codes de secours à réinventer) : rejetées.
14. **TOTP du greffon « double vérification » de Better Auth**, déjà dans le paquet installé. **Retenue**, avec notre propre garde, puisque le greffon n'arrête pas les connexions sans mot de passe.

## Décision

### 1. Modèle de données
- **`SubscriptionEntry`** (registre) : `id`, `number` (numéro d'ordre, unique, donné par la base), `professionalId?` (remis à vide à l'effacement du compte), `kind` (`PAYMENT`, `EXTENSION`, `VIDEO_ACTIVATED`), `submissionKey` (UUID unique : un double envoi ne note qu'une ligne), `recordedAt`, `voidedAt?`, `voidReason?`.
  - Paiement : `plan` (`WITHOUT_VIDEO`, `WITH_VIDEO` ; obligatoire, sans valeur par défaut), `months` (1 ou 12), `amountCentimes` (entier positif), `currency` (`MAD`), `method` (`CASH`, `BANK_TRANSFER`), `receivedOn` (date civile), `note?`.
  - Prolongation : `days` (1 à 365), `reason`. Pas de `plan` : elle prolonge la formule en cours.
  - Activation de la visio en cours de période : `reason` (obligatoire) seulement. Ni montant (le complément se règle hors de l'appli et se note dans le motif), ni durée, ni `plan`.
  - Des contraintes de la base imposent les champs de chaque genre. Aucune fonction de modification : noter ou annuler.
- **`SubscriptionSuspension`** (à la main) : `id`, `professionalId` (cascade), `suspendedAt`, `reason` (obligatoire, vu du porteur seul), `liftedAt?`. Une seule ouverte par professionnel (index unique partiel). Réactiver pose `liftedAt`.
- **`AdminAction`** (journal) : `id`, `occurredAt`, `kind` (liste fermée : accès ouvert, code refusé, second facteur posé, paiement noté, prolongation, visio activée, ligne annulée, suspension, réactivation), `actorUserId`, `professionalId?`, `targetId?`, `dueBefore?`, `dueAfter?`, `statusBefore?`, `statusAfter?`. La formule se lit sur la ligne visée : pas de colonne de plus. Écrit dans la **même transaction** que l'action ; ajout et lecture seulement. Le motif n'y est pas recopié : il se lit sur la ligne visée. Les valeurs « avant » et « après » sont une trace, **jamais relues par le calcul**.
- **`SubscriptionNotice`** (e-mails) : `id`, `professionalId` (cascade), `kind`, `eventKey` (l'échéance, la date d'ouverture, ou l'identifiant du paiement ou de la suspension), `status` (`PLANNED`, `SENT`, `FAILED`), `attempts`, `lastAttemptAt?`, `sentAt?`. Unique (`professionalId`, `kind`, `eventKey`).
- **`TwoFactor`** et `User.twoFactorEnabled` : tables du greffon. **`Session.adminVerifiedAt?`** : dernier second facteur réussi sur cette session.
- **Pas de table « abonnement »** : elle ne contiendrait que des valeurs calculées. La formule du jour non plus n'est stockée nulle part (partie 2 ter).

**Formules : à mettre dans la migration du 059-b, avant sa fusion** (2026-12-28, décision 59). Après la fusion, il faudrait une seconde migration et une valeur inventée pour les paiements déjà notés. Changement exact :

| Objet | Changement |
|---|---|
| `SubscriptionPlan` | nouvelle énumération : `WITHOUT_VIDEO`, `WITH_VIDEO` |
| `SubscriptionEntryKind` | + `VIDEO_ACTIVATED` |
| `AdminActionKind` | + `VIDEO_ACTIVATED` |
| `SubscriptionEntry.plan` | nouvelle colonne, vide permise par la colonne, imposée par les contraintes |
| contrainte « paiement » | + `plan` présent |
| contrainte « prolongation » | + `plan` vide |
| nouvelle contrainte « visio activée » | `reason` non vide ; `plan`, `months`, `amountCentimes`, `currency`, `method`, `receivedOn`, `note` et `days` vides |
| contrainte « compte effacé » | inchangée : seuls des paiements restent, avec leur formule |
| effacement d'un compte | supprime tout ce qui n'est pas un paiement, donc aussi les lignes `VIDEO_ACTIVATED` |

### 2. Règle de l'état (`packages/domain`, fonctions pures, « aujourd'hui » fourni par l'appelant)
Jours civils au fuseau `Africa/Casablanca`, calculés sur le serveur (ADR 006). Le calcul tient deux valeurs : l'**échéance** E (dernier jour couvert, compris) et le **jour de référence** R (1 à 31).

1. **Départ** : D = le plus tardif du jour d'enregistrement du profil et du jour d'ouverture. E = D + 30 jours ; R = le jour du mois de E.
2. **Chaque ligne non annulée, par `number` croissant** (N = jour où elle est notée) :

| Ligne | Condition | Nouvelle échéance | Jour de référence |
|---|---|---|---|
| Paiement de *m* mois | `receivedOn` ≤ E + 7 | E + *m* mois | inchangé |
| Paiement de *m* mois | `receivedOn` > E + 7 | N + *m* mois | jour du mois de N |
| Prolongation de *j* jours | N ≤ E + 7 | E + *j* jours | jour du mois de la nouvelle E |
| Prolongation de *j* jours | N > E + 7 | N + *j* jours | jour du mois de la nouvelle E |

3. **« + *m* mois »** : *m* mois plus tard, au jour R, ou au dernier jour du mois si R n'y existe pas.
4. **État**, dans cet ordre : `DELETING` (suppression demandée) ; `SUSPENDED_MANUALLY` (suspension ouverte) ; `NOT_OPEN` ; `TRIAL` (jour ≤ E, aucun paiement valable) ou `ACTIVE` (jour ≤ E, au moins un) ; `GRACE` (jour ≤ E + 7) ; `SUSPENDED_UNPAID` (ensuite). L'échéance est rendue avec l'état dès que l'abonnement est ouvert.

Précision ajoutée par l'architecte : après une suspension, le jour de référence est celui de **N**, pas celui de la nouvelle échéance. Un mois noté le 31 janvier va au 28 février, le suivant au 31 mars.

**Vérification sur les 13 exemples du besoin** (partie 10.3) : le calcul, déroulé à la main, les donne tous. Ils deviennent des cas de test du 059-a, avec l'exemple de correction de US-A5.

| # | Cas | Calcul | Résultat |
|---|---|---|---|
| 1 | Essai | D = 05/01/2027 ; + 30 jours | 04/02/2027, R = 4 |
| 2 | Impayé | E = 04/02 ; E + 7 = 11/02 | grâce du 05 au 11/02, suspendu le 12/02 à 0 h |
| 3 | Pendant l'essai | reçu 20/01 ≤ 11/02 : 04/02 + 1 mois | 04/03/2027 |
| 4 | En avance | E = 04/03 ; reçu 01/03 ≤ 11/03 : + 1 mois | 04/04/2027 |
| 5 | En retard, pendant la grâce | reçu 09/02 ≤ 11/02 : 04/02 + 1 mois | 04/03/2027 |
| 6 | Reçu à temps, noté tard | reçu 10/02 ≤ 11/02 (noté le 14) : 04/02 + 1 mois | 04/03/2027 ; le 14/02 est avant E : `ACTIVE`, réservations rouvertes |
| 7 | Après suspension | reçu 20/02 > 11/02 : N = 20/02 + 1 mois, R = 20 | 20/03/2027 |
| 8 | À l'année | reçu 01/02 ≤ 11/02 : 04/02 + 12 mois | 04/02/2028 |
| 9 | Mois courts | D = 01/01, E = 31/01, R = 31 ; + 1 mois, trois fois | 28/02, 31/03, 30/04/2027 |
| 10 | Année bissextile | E = 29/02/2028, R = 31 ; + 12 mois | 28/02/2029 |
| 11 | Prolongation | N ≤ 11/02 : 04/02 + 10 jours | 14/02/2027, R = 14, toujours `TRIAL` |
| 12 | Prolongation après suspension | N = 20/02 > 11/02 : 20/02 + 10 jours | 02/03/2027, R = 2 |
| 13 | Minuit | D = 05/01 (23 h 59) ou 06/01 (0 h) ; + 30 jours | 04/02 ou 05/02/2027 |
| US-A5 | « 1 an » par erreur, annulé, « 1 mois » | 04/02 + 12 mois, puis la ligne sort du calcul, puis 04/02 + 1 mois | 04/02/2028, 04/02/2027, 04/03/2027 |

### 2 bis. Annuler, prolonger, suspendre, réactiver
- **Annuler** : seulement la ligne valable de plus grand `number`, motif obligatoire. L'écran envoie l'identifiant qu'il montrait ; si une autre ligne est devenue la dernière, l'action est refusée. Permis aussi pendant une suspension à la main.
- **Prolonger** : refusé avant l'ouverture, pendant une suspension à la main et pour un compte en suppression.
- **Suspendre** : possible dans tout état sauf `DELETING`, y compris avant l'ouverture. L'emporte sur les dates ; l'échéance continue de courir.
- **Réactiver** : lève la suspension sans ajouter de jour ; l'état redevient celui des dates. Grâce finie : réservations toujours fermées, l'écran prévient avant.
- **Noter un paiement** : permis pendant une suspension à la main ; il avance l'échéance sans rouvrir. Refusé avant l'ouverture. Date de réception ni future, ni antérieure à la création du compte.
- Chaque action se fait sous le **même verrou par professionnel que les réservations**, relit l'état, écrit la ligne et le journal. Un double envoi n'a qu'un effet.
- L'écran d'administration montre l'échéance et l'état **avant et après** avec la même fonction que celle qui enregistre.

### 2 ter. Formule du jour (ajouté le 2026-12-28, décision 59)
**Toujours calculée, jamais stockée**, par la même fonction que l'échéance. En appliquant les lignes non annulées dans l'ordre de `number`, le calcul tient aussi la **suite des formules**, chacune avec son premier jour. E et N ont le sens de la partie 2.

| Ligne | Effet sur la formule |
|---|---|
| Départ (essai) | visio comprise, à partir de D |
| Paiement reçu à temps (`receivedOn` ≤ E + 7) | sa formule vaut à partir de **E + 1**, E étant l'échéance d'avant ce paiement |
| Paiement reçu après | sa formule vaut à partir de **N** |
| Prolongation | aucun : la formule en cours continue |
| Activation de la visio | tout ce qui est sans visio, de **N** à l'échéance atteinte, passe avec visio, périodes déjà payées d'avance comprises ; le paiement suivant fixe de nouveau la formule |

La formule du jour est la dernière commencée. Pendant la grâce, c'est celle de la période finie. Abonnement pas ouvert : **tout est ouvert**, quelle que soit la formule.

Le calcul rend, avec l'état : la formule du jour (aucune pendant l'essai et avant l'ouverture), si la visio est comprise aujourd'hui, et le **prochain changement** déjà connu (jour, visio comprise ou non), qui sert à prévenir avant.

Un compte qui a payé pendant son essai est `ACTIVE` mais garde la visio jusqu'à la fin de l'essai : ne jamais déduire la visio de l'état seul.

**Vérification sur les 15 exemples du besoin** (partie 10.3 bis) : le calcul, déroulé à la main, les donne tous. Ils deviennent des cas de test du 059-q, avec trois cas de plus (« sans visio » jusqu'au 04/03/2027, visio activée le 15/02) :

| Cas | Visio |
|---|---|
| puis 1 mois « sans visio » reçu le 01/03 | ouverte du 15/02 au 04/03, fermée le 05/03 |
| puis aucun paiement | ouverte aussi pendant la grâce (du 05 au 11/03), puis tout est fermé |
| puis + 10 jours | ouverte jusqu'au 14/03 |

**Activer la visio** (US-A6 bis) : permis seulement si l'état est `ACTIVE` et s'il reste au moins un jour sans visio d'aujourd'hui à l'échéance. En grâce ou suspendu, on note un paiement « Avec visio ». Mêmes verrou, double envoi, journal et annulation que les autres lignes ; l'échéance ne bouge pas. Pour la retirer en cours de période : annuler la ligne, si elle est encore la dernière.

**Un point de décision** : `isVideoBookingOpen(état calculé)`, à côté d'`isBookingOpen` : vrai si les réservations sont ouvertes **et** si la visio est comprise ce jour. **Un point de blocage** : `bookAppointment`, juste après le contrôle de la suspension, sous le même verrou, quand le mode du rendez-vous est `VIDEO`. Erreur nommée `VideoBookingClosedError`, présentée au client comme un créneau plus disponible, sans raison.

La règle porte sur le **jour où le client réserve**, pas sur le jour du rendez-vous, comme pour la suspension : une visio prise la veille du changement, pour une date plus lointaine, a lieu.

| Endroit | Effet de « Sans visio » |
|---|---|
| Créneaux du client (C1) | les plages en visio sont écartées avant le calcul des créneaux ; aucune plage sur place : la page « réservations fermées » (US-C3) |
| P3 « Vos créneaux » | plus de choix « visio » ; toute plage nouvelle ou cochée est sur place ; les plages en visio déjà enregistrées restent, marquées fermées, à passer sur place ou à supprimer ; le serveur refuse une plage en visio qui n'était pas déjà enregistrée |
| Plages en visio gardées | jamais modifiées d'office : elles rouvrent d'elles-mêmes si la visio revient |
| Lien et aperçu du lien | inchangés |
| Visios déjà réservées, rappels, « Rejoindre », salle, annulation, rendez-vous de l'agenda, statistiques | **ne lisent jamais la formule** |

**Prévenir avant** : « paiement reçu » dit la formule et la date où la visio s'arrête ; P12 et P3 l'annoncent dès que le changement est connu ; un bandeau de l'agenda le redit les 7 derniers jours ; les relances disent l'effet de « Sans visio » avant le choix. Aucun genre d'e-mail de plus. Limite : un paiement « sans » noté pendant la grâce ferme les plages tout de suite, l'e-mail part au même moment.

### 3. Suspension
- **Un point de décision** : `isBookingOpen`, dans `domain` ; faux pour `SUSPENDED_UNPAID`, `SUSPENDED_MANUALLY` et `DELETING`.
- **Un point de blocage** : `bookAppointment`, sous le verrou existant, à côté du refus d'un compte en cours de suppression. Erreur nommée `BookingClosedError`.
- **La page du client suit la même décision**, avec ses textes propres (avis PO, partie 4) : aucun créneau, ni raison ; à l'envoi de C2, retour sur cette page avec `booking.error.closed` (décision 58.10). L'aperçu du lien ne change pas.
- **Rien d'autre ne lit l'abonnement** : rendez-vous pris, rappels, réponses, annulation, liens personnels, visio, « Mes rendez-vous ». Le double envoi d'une réservation déjà enregistrée rend toujours sa confirmation.
- **Le professionnel suspendu garde tout son espace.** Bandeau dans l'agenda, avertissement sur « Votre lien », page « Votre abonnement ».

### 4. Accès à l'administration
- `ADMIN_EMAIL` désigne **un seul** compte, comparé à l'adresse **prouvée** de la session. Absent : `/admin` n'existe pas.
- Premier facteur : la connexion actuelle (P1). Second facteur : code TOTP, avec codes de secours.
- **Garde unique `requireAdmin`**, appelée par chaque page **et** chaque action : compte désigné, puis second facteur récent. L'accès vaut **2 heures** après un code ; une action qui écrit redemande un code s'il date de plus de **15 minutes**.
- **Tous les autres**, connectés ou non : « introuvable » (404), la même page que toute adresse inconnue. Aucun lien vers l'administration dans le site ; pages `noindex` et `private, no-store`.
- Limitation de débit propre à l'administration sur chaque essai de code, par compte et par adresse IP, en plus de celle du greffon. Les échecs vont au journal.
- **Mise en place** du second facteur : possible seulement quand `ADMIN_SETUP_ALLOWED` vaut `true`, posé par le porteur le temps de l'opération. Même chemin en cas de perte du téléphone et des codes de secours. Le secret s'affiche en lien `otpauth://` et en clé à recopier : pas de bibliothèque de QR code.
- Les routes du greffon restent fermées au navigateur : tout passe par nos actions serveur.
- **Textes en français seulement**, dans un fichier propre à l'administration : ils n'entrent pas dans `packages/i18n`, dont chaque clé existe en français et en arabe.

### 5. Vie privée
- **Une porte d'entrée `forAdmin(db)`** dans `@rdv/db`, quatrième exception au cloisonnement. Elle ne lit que `Professional`, l'adresse et le numéro de son `User`, les quatre tables de l'abonnement et des **sommes** de `UsageEvent` par professionnel, type et période (ce mois-ci, depuis le début).
- `UsageEvent.refId`, qui désigne un message ou un rendez-vous, ne sort jamais.
- Compteurs : messages WhatsApp et minutes de visio **par participant**.
- La recherche se fait dans la liste déjà chargée (nom, e-mail, numéro du professionnel) : rien dans l'adresse de la page, donc rien dans les journaux de l'hébergeur. À revoir si la liste devient longue à charger.
- Aucune prise d'identité, aucun lien vers l'espace du professionnel.

### 6. E-mails
| Genre | Envoyé par | Moment | `eventKey` |
|---|---|---|---|
| `OPENED` | tâche | comptes d'avant l'ouverture, de l'ouverture à E − 8 | date d'ouverture |
| `REMINDER_7` | tâche | de E − 7 à E − 2 | E |
| `REMINDER_1` | tâche | E − 1 ou E | E |
| `GRACE` | tâche | de E + 1 à E + 7 | E |
| `SUSPENDED_UNPAID` | tâche | à partir de E + 8 | E |
| `SUSPENDED_MANUALLY` | site | à la suspension | id de la suspension |
| `PAYMENT_RECEIVED` | site | paiement noté | id de la ligne |

- **Tâche** : partie ajoutée au passage planifié, **après** les rappels et l'effacement des comptes, à partir de 9 h, heure du Maroc. `domain` rend **au plus un** e-mail, celui de la situation du jour : après une panne, pas de rattrapage. État relu juste avant l'envoi. Rien pendant une suspension à la main, en suppression ou avant l'ouverture. Trois essais au plus. Un échec n'arrête jamais les rappels.
- **Site** : après l'enregistrement de l'action, un seul essai. Un échec n'annule rien ; il se voit dans la fiche de l'administration, sans nouvel essai automatique.
- **Une seule fois** : ligne `SubscriptionNotice` réservée avant l'envoi ; son identifiant sert de clé d'idempotence chez Resend (champ facultatif ajouté à `EmailMessage`).
- Langue `Professional.locale` ; adresse prouvée seulement. Prix et consignes lus à l'envoi.
- **Plafond quotidien** pour la tâche : l'offre gratuite de Resend (100 e-mails par jour) est partagée avec les codes de connexion, qui passent d'abord. Le reste part le lendemain.
- **Recette gratuite** : la tâche n'y tourne pas, ses e-mails ne partent pas ; l'état reste juste.

### 7. Réglages et ouverture
- Sept réglages, les mêmes sur le site **et** la tâche, saisis par le porteur chez l'hébergeur : `SUBSCRIPTION_STARTS_ON` (date) ; quatre prix, `SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES` ; `SUBSCRIPTION_INSTRUCTIONS_FR`, `SUBSCRIPTION_INSTRUCTIONS_AR`. Aucun contrôle entre les prix.
- **Borne d'un prix et d'un montant** : de 1 à **10 000 000 centimes** (100 000 DH), une seule constante dans `domain`, lue par les réglages (au-delà : illisible) et par le contrôle d'un paiement (au-delà : refusé). Elle reste loin sous la limite de la colonne entière (2 147 483 647). Un prix saisi en dirhams au lieu de centimes reste acceptable pour la machine : l'administration affiche donc les quatre prix en DH, contrôlés au 059-z.
- **Une seule lecture**, `readSubscriptionSettings` : l'abonnement est ouvert si les sept sont présents et lisibles et si la date est atteinte. Sinon il est `NOT_OPEN` et la fonction **nomme** ce qui manque, que l'administration affiche. Une valeur illisible compte comme manquante : une faute de frappe laisse les réservations ouvertes, elle ne suspend personne et n'arrête pas le site.
- **Aucune reprise de données** : les comptes déjà inscrits ont 30 jours à partir de l'ouverture, par le calcul.
- L'administration s'ouvre à part, par `ADMIN_EMAIL`, donc avant l'abonnement.
- Démonstration : comptes recréés à chaque déploiement, traités comme les autres.

### 8. Suppression d'un compte
L'effacement supprime les prolongations et les activations de la visio, vide `note` et `voidReason`, puis efface le compte : les **paiements restent** avec `professionalId` vide (date, montant, durée, formule, moyen). Le journal perd le lien avec la personne ; suspensions et e-mails partent en cascade. Une nouvelle inscription repart avec un essai neuf (accepté par le PO).

### 9. Page « Votre abonnement » et appli Android
Validé par le porteur (décision 58.1) : une page unique, la même dans le navigateur et dans l'appli, **sans prix, ni consignes, ni lien de paiement**, donc sans détection de l'appli. Prix et consignes partent par e-mail. Accessible quand l'abonnement est ouvert, ou quand le compte est suspendu à la main. Règle de Google à relire avant la publication.

### 10. Ce qui prépare le paiement en ligne, sans le construire
Montants en centimes avec leur monnaie, clé d'envoi unique, moyen de paiement en liste extensible, et une seule fonction qui note un paiement.

**Hors périmètre** : liste 10.10 du besoin.

## Limites des règles du PO (rien n'est contourné)
1. **« La date d'ouverture ne se change plus »** : l'application ne peut pas l'empêcher, c'est un réglage de l'hébergeur. Elle l'affiche ; l'interdiction est une consigne de `docs/deploiement.md`. **Danger** : posée par erreur loin dans le passé, elle suspend d'un coup les comptes anciens. L'administration l'annonce en tête de la liste, avec le nombre de comptes suspendus par la date (059-k) ; à contrôler juste après la saisie (059-z).
2. **Reçu pendant la grâce mais noté plus d'un mois après** : la nouvelle échéance peut être déjà dépassée, et le compte rester fermé malgré le paiement. L'écran montre le résultat avant d'enregistrer ; le porteur prolonge pour compenser.
3. **Corriger un paiement reçu après la grâce** : la ligne renotée part du jour de la correction. Quelques jours offerts au professionnel, jamais perdus.
4. **« Le journal ne se modifie pas »** : une exception, l'effacement d'un compte, qui retire le lien avec la personne.

## Choix du porteur
Le 2026-12-28 (décision 58) : oui aux cinq questions de l'avis du PO (partie 9) et au second facteur par application d'authentification, avec codes de secours. Le même jour (décision 59) : deux formules, « Sans visio » et « Avec visio ».

Options écartées pour les formules : une case « visio » sur le professionnel (une deuxième vérité à tenir d'accord avec les paiements, sans historique) ; un paiement sans montant pour activer la visio (fausse les paiements gardés) ; passer d'office les plages en visio « sur place » (modifie le planning du professionnel sans son accord).

## Conséquences
- \+ L'état est juste sans tâche planifiée, et une correction le recalcule d'elle-même.
- \+ Aucune dépendance nouvelle, aucun service ni coût mensuel de plus.
- \+ La suspension tient en une condition ; rappels et visio ne la connaissent pas.
- − Administration et site public partagent le même serveur : une faille du site toucherait les deux. Limité par la garde, le second facteur et les droits réduits de `forAdmin`.
- − Changer la durée de l'essai changerait aussi les essais en cours : il faudrait alors la stocker (nouvelle ADR).
- − Changer `BETTER_AUTH_SECRET` rend le second facteur illisible : il faut le remettre en place.
- − Les réglages sont à saisir deux fois (site et tâche) ; s'ils diffèrent, les e-mails et l'écran se contredisent. Contrôle au 059-z.
- Garde-fous :
  - les 13 exemples, plus la veille, le jour et le lendemain de chaque limite ;
  - compte suspendu, par la date **ou** à la main, mêmes tests : réservation refusée, y compris page déjà ouverte ; rappel, réponse, annulation, visio et liens inchangés ;
  - les cas de la partie 2 ter ; formule sans visio : réservation en visio refusée sur le serveur, sur place acceptée ; visio déjà prise : rappel, « Rejoindre » et salle inchangés ;
  - `forAdmin` : avec des clients et des rendez-vous témoins, aucun de leurs noms, numéros ou identifiants ne sort, et les requêtes émises ne citent aucune des tables `Client`, `Appointment`, `Reminder`, `AccessLink` ;
  - chaque page et action de `/admin` appelle la garde (test qui parcourt le dossier) ; même réponse 404 pour un visiteur, un client et un professionnel ;
  - les connexions du professionnel et du client ne changent pas quand le greffon est posé ;
  - e-mails : deux passages simultanés n'en envoient qu'un ; reprise après une panne ; un seul après un long arrêt ;
  - chaque action écrit une ligne au journal, et aucune si elle échoue ou si elle est envoyée deux fois.
