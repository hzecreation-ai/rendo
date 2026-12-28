# ADR 010 — Administration et abonnement : état calculé depuis les dates, administration dans le même site

- **Statut** : proposé (2026-12-28, architecte ; à accepter par le porteur avec le besoin et les maquettes, avant le code)
- **Besoins** : décision 57 du 2026-12-28 (`docs/decisions.md`) ; `docs/besoins.md`, partie 10 (écrite en parallèle par le PO). ADR liées : 002, 005, 006, 009.
- **Ticket** : découpage à venir (suite possible en fin d'ADR)

## Contexte
Le professionnel s'abonne : essai de 30 jours, puis abonnement au mois ou à l'année, encaissé en virement ou en espèces et **noté à la main** par le porteur. En cas d'impayé : 7 jours de grâce, puis plus de nouvelles réservations ; les rendez-vous pris et leurs rappels sont maintenus. Il faut une administration réservée au porteur, qui ne montre jamais un client ni un rendez-vous, une page « Mon abonnement » et des relances par e-mail.

Contraintes de l'existant :
- la tâche planifiée (`apps/jobs`) ne tourne pas en recette gratuite : aucun état ne doit dépendre d'elle ;
- la connexion est sans mot de passe (e-mail, Google, WhatsApp), avec des sessions de 60 jours : trop longues pour une administration ;
- toute réservation d'un client passe par une seule fonction, `bookAppointment` de `forProfessional` (`@rdv/db`), sous un verrou par professionnel ;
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
2. Date « payé jusqu'au », ou période écrite sur chaque paiement. Rejetée : annuler une ligne ancienne laisserait les suivantes à une place fausse.
3. **État calculé à chaque lecture**, en rejouant dans l'ordre les lignes valables (paiements et jours offerts) depuis la date d'inscription et la date d'ouverture. **Retenue.**

**Correction d'un paiement**
4. Modifier ou effacer la ligne. Rejetée : plus de trace.
5. **Annuler la ligne (date et motif), puis en noter une autre.** **Retenue.** Même règle pour les jours offerts.

**Jours offerts et suspension à la main** (ajouté le 2026-12-28)
- Jours offerts notés comme un paiement de 0 DH : rejeté, cela fausserait les paiements gardés pour la comptabilité. **Table à part retenue.**
- Suspension par une case à cocher sur le professionnel : rejetée, sans historique. **Une ligne par suspension, avec début et fin, retenue.**

**Administration : où**
6. Application séparée. Meilleure isolation, mais un service de plus à héberger (environ 7 USD par mois), une seconde connexion et un second déploiement. Rejetée à ce stade.
7. **Même application, sous `/admin`.** **Retenue** : même base, même connexion, une garde commune.

**Administration : qui**
8. Greffon « admin » de Better Auth (rôles, bannissement, prise d'identité). Rejetée : la prise d'identité ouvrirait l'agenda et les clients d'un professionnel, contre la décision 57.6.
9. Rôle en base. Rejetée : il faudrait un accès à la base de production pour le poser.
10. **Adresse du compte dans un réglage de l'hébergeur**, saisie par le porteur. **Retenue** (même principe que `CONTACT_EMAIL`).

**Second facteur**
11. Code WhatsApp. Rejetée : payant, dépend des comptes Meta, et d'un service qui peut tomber.
12. Clé d'accès (passkey). Très solide, mais une dépendance et une table de plus. À rouvrir plus tard.
13. TOTP écrit par nous. Rejetée : chiffrement du secret et codes de secours à réinventer.
14. **TOTP du greffon « double vérification » de Better Auth**, déjà dans le paquet installé. **Retenue**, avec notre propre garde, puisque le greffon n'arrête pas les connexions sans mot de passe.

## Décision

### 1. Modèle de données
- **`SubscriptionPayment`** : `id`, `number` (numéro d'ordre, unique), `professionalId?` (remis à vide à l'effacement du compte), `amountCentimes` (entier), `currency` (`MAD`), `method` (`CASH`, `BANK_TRANSFER`), `billingPeriod` (`MONTHLY`, `YEARLY`), `receivedOn` (date civile, jamais dans le futur), `reference?` (texte court), `submissionKey` (UUID unique : un double envoi ne note qu'un paiement), `recordedAt`, `voidedAt?`, `voidReason?`. Contrainte de la base : montant positif. La période couverte n'est pas écrite : elle se calcule. Aucune fonction de modification ni d'effacement : noter ou annuler.
- **`SubscriptionExtension`** (jours offerts) : `id`, `professionalId` (cascade), `days` (entier positif), `grantedOn` (jour de l'action), `submissionKey` (unique), `recordedAt`, `voidedAt?`, `voidReason?`.
- **`SubscriptionSuspension`** (suspension à la main) : `id`, `professionalId` (cascade), `suspendedAt`, `reason?` (texte court, vu du porteur seul), `liftedAt?`. Une seule suspension ouverte par professionnel (index unique partiel). Réactiver pose `liftedAt` ; la ligne reste.
- **`AdminAction`** (journal) : `id`, `occurredAt`, `kind` (liste fermée : accès ouvert, code refusé, second facteur posé, paiement noté, paiement annulé, jours offerts, jours offerts annulés, compte suspendu, compte réactivé), `actorUserId`, `professionalId?`, `targetId?` (ligne concernée). Ni texte libre, ni adresse, ni adresse IP. Écrit dans la **même transaction** que l'action. Le code ne sait qu'ajouter et lire.
- **`SubscriptionNotice`** (relances) : `id`, `professionalId` (cascade), `kind`, `deadline` (dernier jour couvert concerné), `status` (`PLANNED`, `SENT`, `FAILED`), `attempts`, `lastAttemptAt?`, `sentAt?`. Unique (`professionalId`, `kind`, `deadline`).
- **`TwoFactor`** et `User.twoFactorEnabled` : tables du greffon.
- **`Session.adminVerifiedAt?`** : dernier second facteur réussi sur cette session.
- **Pas de table « abonnement »** : elle ne contiendrait que des valeurs calculées.

### 2. Règle de l'état (`packages/domain`, fonctions pures, « aujourd'hui » fourni par l'appelant)
- Jours civils au fuseau `Africa/Casablanca`, calculés sur le serveur (ADR 006).
- Dernier jour d'essai = le plus tardif de l'inscription et de l'ouverture de l'abonnement, plus 30 jours.
- **Dernier jour couvert** : on part du dernier jour d'essai, puis on rejoue les lignes **non annulées**, paiements et jours offerts, dans l'ordre de leur date (`receivedOn`, `grantedOn`), puis de leur enregistrement. Chaque ligne ajoute sa durée :
  - à la suite du dernier jour couvert, si sa date tombe pendant l'essai, l'abonnement ou la grâce ;
  - à partir de sa propre date, ce jour compris, si la grâce était déjà finie.
- Durée d'un paiement : un mois ou un an, ramené à la fin du mois quand le jour n'existe pas. Durée d'une prolongation : son nombre de jours.
- États : `NOT_OPEN` (abonnement pas ouvert), `TRIAL` (aucun paiement valable), `ACTIVE`, `GRACE` (les 7 jours qui suivent le dernier jour couvert), `SUSPENDED` (ensuite). La suspension à la main est rendue **à côté** de l'état, pas à sa place.
- Toute ligne notée ou annulée change l'état aussitôt. L'écran montre l'ancienne et la nouvelle échéance avant la confirmation. Le PO confirme ces règles.

### 2 bis. Prolonger, suspendre, réactiver (ajouté le 2026-12-28)

**Prolonger de N jours**

| Au moment de l'action | Effet |
|---|---|
| Essai ou abonnement | N jours de plus après l'échéance ; l'essai reste un essai |
| Grâce | N jours comptés depuis l'échéance, puis 7 nouveaux jours de grâce. Moins de jours que le retard : le compte reste en grâce, l'écran le montre |
| Suspendu par la date | N jours à partir d'aujourd'hui compris ; les réservations rouvrent, sauf suspension à la main |
| Abonnement pas ouvert | Action absente, comme « Noter un paiement » |

**Annuler une prolongation** : ses jours disparaissent du calcul et les lignes suivantes se replacent. Le compte peut donc passer aussitôt en grâce ou suspendu : l'écran l'annonce avant. Les rendez-vous pris entre-temps restent.

**Suspendre**
- La suspension à la main **l'emporte sur les dates** : réservations fermées même en essai, avec un abonnement payé, ou avant l'ouverture de l'abonnement.
- Les jours continuent de courir ; pour les rendre, le porteur prolonge.
- Un paiement ou une prolongation notés pendant ce temps comptent, mais ne lèvent pas la suspension. L'écran le dit.
- **Côté client, exactement les mêmes effets que pour un impayé** (partie 3), sans jamais en donner la raison.
- Le professionnel garde son espace. Le bandeau et « Mon abonnement » disent que les réservations sont arrêtées par Rendo et comment nous joindre ; `reason` ne lui est pas montré. Abonnement pas encore ouvert : le bandeau seul, avec notre contact.

**Réactiver**
- Lève seulement la suspension à la main, sans ajouter de jour. L'état redevient celui des dates.
- Échéance dépassée mais grâce en cours : les réservations rouvrent. Grâce finie : elles **restent fermées** ; l'écran le dit avant la confirmation et propose ensuite de noter un paiement ou de prolonger.
- Double envoi de « suspendre » ou de « réactiver » : un seul effet, une seule ligne au journal.

### 3. Suspension
- **Un point de décision** : `isBookingOpen`, dans `domain` ; faux si une suspension à la main est ouverte **ou** si l'état est `SUSPENDED`.
- **Un point de blocage** : `bookAppointment`, sous le verrou existant, à côté du refus d'un compte en cours de suppression. Erreur nommée `BookingClosedError`. La page ouverte avant la suspension est donc refusée elle aussi.
- **L'affichage suit la même décision** : aucun créneau libre sur C1 ; à l'envoi de C2, « créneau plus disponible » (jamais « pris »). Le client ne lit jamais que le professionnel n'a pas payé. Le texte actuel « aucun créneau libre pour le moment » convient ; le PO tranche.
- **Rien d'autre ne lit l'abonnement** : rendez-vous pris, rappels, réponses du client, annulation, liens personnels, visio, « Mes rendez-vous ». Le double envoi d'une réservation déjà enregistrée rend toujours sa confirmation.
- **Le professionnel suspendu garde tout son espace** (agenda, visio, annulation, clients, réglages, suppression du compte). Un bandeau dit que les nouvelles réservations sont arrêtées et mène à « Mon abonnement ».

### 4. Accès à l'administration
- `ADMIN_EMAIL` désigne **un seul** compte, comparé à l'adresse **prouvée** de la session. Absent : `/admin` n'existe pas.
- Premier facteur : la connexion actuelle (P1). Second facteur : code TOTP, avec codes de secours.
- **Garde unique `requireAdmin`**, appelée par chaque page **et** chaque action : compte désigné, puis second facteur récent. L'accès vaut **2 heures** après un code ; une action qui écrit redemande un code s'il date de plus de **15 minutes**. Les 60 jours de la session ordinaire ne suffisent donc jamais.
- **Tous les autres**, connectés ou non : « introuvable » (404), la même page que toute adresse inconnue. Aucun lien vers l'administration dans le site ; pages `noindex` et `private, no-store`.
- Limitation de débit propre à l'administration sur chaque essai de code, par compte et par adresse IP, avec les compteurs existants, en plus de celle du greffon. Les échecs vont au journal.
- **Mise en place** du second facteur : possible seulement quand `ADMIN_SETUP_ALLOWED` vaut `true`, posé par le porteur le temps de l'opération. Même chemin en cas de perte du téléphone et des codes de secours. Le secret s'affiche en lien `otpauth://` et en clé à recopier : pas de bibliothèque de QR code.
- Les routes du greffon restent fermées au navigateur : tout passe par nos actions serveur.

### 5. Vie privée
- **Une porte d'entrée `forAdmin(db)`** dans `@rdv/db`, quatrième exception au cloisonnement. Elle ne lit que `Professional`, l'adresse et le numéro de son `User`, `SubscriptionPayment`, `SubscriptionExtension`, `SubscriptionSuspension`, `AdminAction` et des **sommes** de `UsageEvent` par professionnel, type et mois.
- `UsageEvent.refId`, qui désigne un message ou un rendez-vous, ne sort jamais.
- Compteurs montrés : messages WhatsApp et minutes de visio **par participant** (une séance à deux compte double). Les codes de connexion du professionnel sont comptés à part.
- Aucune prise d'identité, aucun lien vers l'espace du professionnel.

### 6. Relances par e-mail
- Troisième partie du passage planifié, **après** les rappels et l'effacement des comptes ; un échec n'arrête pas les autres parties.
- `domain` rend **au plus une** relance, celle qui correspond à l'état du jour : après un arrêt de la tâche, le professionnel ne reçoit pas les relances en retard. Moments et textes fixés par le PO.
- **Aucune relance pendant une suspension à la main** : demander un paiement à un compte que nous avons fermé serait trompeur. Après la réactivation, seule part la relance de l'état du jour, si elle n'est pas déjà partie pour cette échéance. La suspension à la main n'envoie pas d'e-mail automatique.
- Une prolongation change l'échéance, donc rouvre les relances pour la nouvelle date ; l'annuler ne renvoie pas celles déjà parties.
- Idempotence : ligne `SubscriptionNotice` réservée avant l'envoi, puis marquée ; l'identifiant de la ligne sert de clé d'idempotence chez Resend (ajout d'une clé facultative à `EmailMessage`). Trois essais au plus.
- Langue `Professional.locale` ; adresse prouvée seulement ; jamais un compte en cours de suppression ; en journée, heure du Maroc.
- **Plafond quotidien** de relances : l'offre gratuite de Resend (100 e-mails par jour) est partagée avec les codes de connexion, qui passent d'abord.
- **Recette gratuite** : aucun e-mail ne part. L'état, la suspension, le bandeau et « Mon abonnement » restent justes, puisqu'ils sont calculés. Essai des relances en local, à la main.

### 7. Ouverture, comptes existants, démonstration
- **Un seul interrupteur : `SUBSCRIPTION_STARTS_ON`** (date). Absent : ni page, ni suspension par la date, ni relance (seule la suspension à la main reste possible). Posé (site **et** tâche) : tout compte déjà inscrit a 30 jours à partir de cette date. **Aucune reprise de données à la migration.**
- L'administration s'ouvre à part, par `ADMIN_EMAIL`, donc avant l'abonnement.
- Prix : `SUBSCRIPTION_MONTHLY_PRICE_CENTIMES` et `SUBSCRIPTION_YEARLY_PRICE_CENTIMES` ; absents, l'écran le dit sans inventer de chiffre. Le montant réellement reçu est gardé sur chaque paiement. Coordonnées de paiement : un réglage aussi, jamais dans le dépôt.
- Une date ou un prix illisible bloque le démarrage en production (garde du ticket 028-a). Date posée : l'envoi réel des e-mails devient obligatoire pour la tâche.
- Démonstration : comptes recréés à chaque déploiement, donc en essai ; l'un d'eux reçoit un paiement fictif. Aucun n'est suspendu.

### 8. Suppression d'un compte
Techniquement, les paiements **restent** sans lien avec la personne (`professionalId` vide, `reference` et `voidReason` effacés) : numéro, montant, dates et moyen. Le journal perd aussi le lien ; les relances, les jours offerts et les suspensions sont effacés en cascade. Une nouvelle inscription repart donc de zéro, même après une suspension à la main : limite acceptée, garder un identifiant pour l'empêcher contredirait l'effacement. Combien de temps les garder, et faut-il garder l'identité du payeur ? **Question ouverte** pour le porteur et son comptable ; aucune durée légale n'est affirmée ici. La page « confidentialité » est complétée avant l'ouverture.

### 9. Appli Android
Dans l'appli du Play Store, « Mon abonnement » montre l'état et l'échéance, **sans prix, ni moyen de payer, ni lien vers eux** (affichage `standalone`) ; ces informations sont sur le site ouvert dans un navigateur et dans les e-mails. À vérifier sur appareil, et la règle de Google à relire avant la publication.

### 10. Ce qui prépare le paiement en ligne, sans le construire
Montants en centimes avec leur monnaie, clé d'envoi unique, moyen de paiement en liste extensible, et une seule fonction qui note un paiement : une notification de prestataire pourra l'appeler plus tard. Aucune colonne, aucun écran ni aucun prestataire n'est ajouté pour l'instant.

**Hors périmètre** : paiement en ligne, factures, plusieurs offres, plusieurs administrateurs, plafonds d'usage, remboursement.

## Choix du porteur
En attente. Quatre questions, avec la recommandation :
1. **Comptes déjà inscrits à l'ouverture** : 30 jours d'essai à partir de l'ouverture. *Recommandé : oui.*
2. **Second facteur** : application d'authentification sur ton téléphone, avec codes de secours. *Recommandé : oui.*
3. **Appli Android** : ni prix ni moyen de payer dans l'appli. *Recommandé : oui, à cause des règles de Google Play.*
4. **Paiements d'un compte supprimé** : gardés sans identité. *Recommandé : oui, en attendant la réponse de ton comptable.*

## Conséquences
- \+ L'état est juste sans tâche planifiée, et une correction le recalcule d'elle-même.
- \+ Aucune dépendance nouvelle, aucun service ni coût mensuel de plus.
- \+ La suspension tient en une condition ; rappels et visio ne la connaissent pas.
- − Administration et site public partagent le même serveur : une faille du site toucherait les deux. Limité par la garde, le second facteur et les droits réduits de `forAdmin`.
- − Changer `SUBSCRIPTION_STARTS_ON` après l'ouverture déplace les fins d'essai : date à ne plus avancer une fois posée. Une date passée posée par erreur suspendrait des comptes : à contrôler dans l'administration juste après.
- − Changer la durée de l'essai changerait aussi les essais en cours : il faudrait alors la stocker (nouvelle ADR).
- − Changer `BETTER_AUTH_SECRET` rend le second facteur illisible : il faut le remettre en place.
- − Prix et coordonnées se changent chez l'hébergeur, pas dans un écran.
- Garde-fous :
  - règle d'état testée jour par jour (veille, jour même, lendemain de chaque limite ; fin de mois ; année bissextile ; ligne annulée au milieu des autres, puis renotée à sa date) ;
  - prolongation dans chaque état, et son annulation ; suspension à la main avec un compte payé, en essai et avant l'ouverture ; paiement noté pendant la suspension ; réactivation avant l'échéance, en grâce et après la grâce ; aucune relance pendant la suspension ;
  - chaque action écrit une ligne au journal, et aucune si elle échoue ou si elle est envoyée deux fois ;
  - compte suspendu, par la date **ou** à la main, mêmes tests : réservation refusée, y compris page déjà ouverte ; rappel, réponse, annulation, visio et liens inchangés ;
  - `forAdmin` : avec des clients et des rendez-vous témoins, aucun de leurs noms, numéros ou identifiants ne sort, et les requêtes émises ne citent aucune des tables `Client`, `Appointment`, `Reminder`, `AccessLink` ;
  - chaque page et action de `/admin` appelle la garde (test qui parcourt le dossier) ; même réponse 404 pour un visiteur, un client et un professionnel ;
  - les connexions du professionnel et du client ne changent pas quand le greffon est posé ;
  - relances : deux passages simultanés n'envoient qu'un e-mail ; reprise après une panne ; un seul e-mail après un long arrêt.

## Suite de tickets possible (à découper plus tard)
1. D'abord, en parallèle : règle d'état dans `domain` (M), tables et couches d'accès (M), accès administrateur et second facteur (M).
2. Ensuite, en parallèle, après les maquettes : écrans d'administration en lecture (M), puis leurs actions (M) ; blocage des réservations (S), « Mon abonnement » et bandeau (M), relances (M).
3. Enfin : confidentialité et suppression de compte (S), puis « rendre visible » (S).
