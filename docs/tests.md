

### 7.86 Règle de l'abonnement : échéance, état, réservations ouvertes (ticket 059-a) — besoins 10.2, 10.3, US-A5 ; ADR 010, parties 2 et 2 bis
Commande : `pnpm --filter @rdv/domain test src/subscription`. Fonctions pures, sans base ni horloge : l'instant présent est donné par le test.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T059a-01 | les 13 exemples du besoin 10.3 et celui de US-A5 | dates recopiées du besoin | `reference-cases.test.ts` |
| T059a-02 | veille, jour et lendemain de E et de E + 7, à 0 h et 23 h 59 | essai ou actif, grâce, suspendu | `subscription-status.test.ts` |
| T059a-03 | paiement reçu le 7e ou le 8e jour ; reçu à temps et noté tard ; reçu un mois et noté le suivant | la réception départage, le jour noté sert de départ après la grâce | même fichier |
| T059a-04 | jour de référence : 31 janvier, prolongation, prolongation annulée | 28 février puis 31 mars ; remplacé ; rendu | même fichier, `reference-cases.test.ts` |
| T059a-05 | ordre de priorité | suppression, suspension à la main, pas ouvert, dates | `subscription-status.test.ts` |
| T059a-06 | date d'ouverture absente, à venir ou illisible | pas ouvert, réservations ouvertes | même fichier |
| T059a-07 | aperçus « après » et ligne annulable | même résultat que la ligne une fois notée ; dernière ligne non annulée | `subscription-entry.test.ts` |
| T059a-08 | saisies : durée, montant, jours, motif, date de réception | bornes acceptées, le reste refusé | même fichier |

**Règle pour les nouveaux tests** : une date attendue se recopie du besoin ou se compte à la main ; elle ne se calcule pas avec les fonctions testées.

Sonde jour par jour et contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-a.

### 7.87 Tables de l'abonnement et effacement d'un compte abonné (ticket 059-b) — besoins 10.8, US-A10 ; décision 59 ; ADR 010, parties 1 et 8
Commandes : `pnpm --filter @rdv/db test domain-enums schema.int cascade.int account-deletion subscription-facts demo-data.int` ; `pnpm --filter @rdv/web test auth-tables`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T059b-01 | paiement ou prolongation incomplet, hors limites, ou avec un champ de l'autre genre | refusé par la contrainte du genre | `schema.int.test.ts` |
| T059b-02 | même clé d'envoi, deux envois simultanés | une seule ligne | `schema.int.test.ts` |
| T059b-03 | annulation sans date ou sans motif | refusée | `schema.int.test.ts` |
| T059b-04 | deux suspensions ouvertes ; suspension sans motif ou levée avant son début | refusées ; nouvelle suspension possible après la levée | `schema.int.test.ts` |
| T059b-05 | même e-mail d'abonnement réservé deux fois ; quatrième essai | refusés | `schema.int.test.ts` |
| T059b-06 | faits d'un professionnel | lignes dans l'ordre noté, annulées comprises ; ni montant, ni moyen, ni texte libre | `subscription-facts.int.test.ts` |
| T059b-07 | effacement d'un compte abonné | paiements gardés sans lien ni texte, journal sans lien, le reste supprimé ; autre professionnel intact | `account-deletion.int.test.ts` |
| T059b-08 | recherche dans **toutes** les tables après l'effacement | ni identifiant, ni adresse, ni nom, ni texte de la personne | `account-deletion.int.test.ts` (QA) |
| T059b-09 | erreur au milieu de l'effacement | registre intact ; compte effacé au passage suivant | `account-deletion.int.test.ts` |
| T059b-10 | ligne notée pendant que l'effacement attend | nettoyée aussi | `account-deletion.int.test.ts` (QA) |
| T059b-11 | suppression directe d'un compte avec prolongation, note ou motif | refusée par la base | `cascade.int.test.ts` |
| T059b-12 | démonstration rechargée | aucune ligne orpheline ; celles des autres restent | `demo-data.int.test.ts` |
| T059b-13 | tables de connexion | champs du second facteur identiques à ceux du greffon installé | `auth-tables.test.ts` |
| T059b-14 | paiement sans formule ; prolongation avec une formule | refusés ; la base n'a pas de formule par défaut | `schema.int.test.ts` |
| T059b-15 | activation de la visio sans motif, ou avec formule, durée, montant, monnaie, moyen, date de réception, note ou jours | refusée ; acceptée avec son seul motif | `schema.int.test.ts` |
| T059b-16 | faits d'un professionnel qui a une activation | formule rendue sur le paiement ; activation rendue à sa place, sans motif | `subscription-facts.int.test.ts` |
| T059b-17 | effacement d'un compte avec une activation | activation supprimée, formule gardée sur les paiements ; suppression directe refusée | `account-deletion.int.test.ts`, `cascade.int.test.ts` |
| T059b-18 | états de l'abonnement | mêmes valeurs en base et dans `domain` (type et exécution) | `domain-enums.test.ts` |

**Règle pour les nouveaux tests** : un compte qui a une prolongation, une activation de la visio, une note ou un motif ne se supprime pas par un simple `DELETE` ; passer par `eraseDueAccountsForJob`, ou supprimer d'abord ses lignes. Une nouvelle table qui cite un professionnel doit recevoir une ligne dans T059b-08 pour y être couverte.

Migration essayée à la main sur une base remplie (100 000 comptes), avec l'ancien et le nouveau code : résultats et contre-épreuves dans la fiche.

Non couvert : migration sur la base de Render.

### 7.88 Réglages d'ouverture de l'abonnement et de l'administration (ticket 059-c) — besoins 10.4, US-A9 ; ADR 010, parties 4 et 7
Commandes : `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/web test subscription-config admin-config` ; `pnpm --filter @rdv/jobs test subscription-config` ; `pnpm exec vitest run render` (plans Render).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059C-01 | sept réglages lisibles ; veille, jour, lendemain | fermé sans rien de manquant, puis ouvert avec date, prix par formule et durée, et consignes | `subscription-settings.test.ts` |
| 059C-02 | un réglage absent, vide ou fait d'espaces ; plusieurs à la fois | fermé, chacun nommé, dans l'ordre | `subscription-settings.test.ts` |
| 059C-03 | date impossible, avec heure ou espace, hors de 2020 à 2099, chiffres arabes | fermé, « illisible » ; le 29/02/2028 est admis | `subscription-settings.test.ts` |
| 059C-04 | prix nul, négatif, décimal, avec espace ou unité ; 10 000 000 centimes, puis un de plus | fermé, « illisible » ; admis à la borne | `subscription-settings.test.ts` |
| 059C-05 | une seconde avant et à 0 h GMT, en hiver et en été | fermé, puis ouvert | `subscription-config.test.ts` (site et tâche) |
| 059C-06 | valeur illisible, lue deux fois | aucune erreur ; une ligne au journal, nom du réglage seulement | `subscription-config.test.ts`, `admin-config.test.ts` |
| 059C-07 | `ADMIN_EMAIL` : majuscules, espaces autour, vide, mal écrite, deux adresses | comparée sans majuscules ni espaces ; sinon aucun administrateur, même pour une adresse vide | `admin-config.test.ts` |
| 059C-08 | `ADMIN_SETUP_ALLOWED` | permis par `true` exact seulement, avec un avertissement | `admin-config.test.ts` |
| 059C-09 | production, abonnement ouvert, `EMAIL_MODE` absent ou `fake` | la tâche démarre | `subscription-config.test.ts` (tâche) |
| 059C-10 | plans Render | réglages déclarés sans valeur ; sans eux, le site et la tâche démarrent | `render-blueprint.test.ts`, `render-production-blueprint.test.ts` |
| 059C-11 | pas encore ouvert, prix en partie lisibles | prix lisibles rendus, `null` pour les autres | `subscription-settings.test.ts` |

**Règle pour les nouveaux tests** : aucun prix ni consigne réels ; des valeurs repérables (`VALEUR-…`), pour vérifier qu'elles ne sortent pas.

Contre-épreuves de la revue + QA (28/12/2026), toutes annulées : dans la fiche 059-c.

Non couvert : écran de Render (plusieurs lignes, champs vides), à contrôler au 059-z.

### 7.89 E-mails d'abonnement : textes, envoi une seule fois, suivi (ticket 059-d) — besoin US-P4 ; ADR 010, partie 6 ; avis du PO du 2026-12-28 (deux avis)
Commandes : `pnpm --filter @rdv/i18n test subscription-emails` ; `pnpm --filter @rdv/integrations test email` ; `pnpm --filter @rdv/db test subscription-notices` ; `pnpm --filter @rdv/jobs test subscription-email`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059D-01 | les sept e-mails, essai ou abonnement, en français et en arabe | objet et corps entiers, dates avec l'année, « Rendo » isolé en arabe, ligne vide autour des prix et des consignes | `subscription-emails.test.ts` |
| 059D-02 | « paiement reçu » : quatre phrases de formule, compte suspendu à la main ou non | bonne phrase, bonne date ; ligne « restent arrêtées » seulement si suspendu | `subscription-emails.test.ts` |
| 059D-03 | consigne avec `$&` ou `{date}` | recopiée telle quelle | `subscription-emails.test.ts` |
| 059D-04 | clé d'idempotence fournie, puis absente | transmise à chaque tentative ; absente : une clé par appel, comme avant | `resend-email-sender.test.ts` |
| 059D-05 | dix réservations simultanées | une seule obtient l'envoi | `subscription-notices.int.test.ts` |
| 059D-06 | échec, envoi interrompu, essais épuisés, un seul essai (site) | reprise avec le même identifiant, dans la limite de 3 essais et de 11 heures | `subscription-notices.int.test.ts` |
| 059D-07 | panne avant l'envoi, puis après | ni perte, ni doublon | `subscription-email.int.test.ts` |
| 059D-08 | contenu changé avant la reprise ; professionnel effacé pendant l'envoi | un seul e-mail ; rien n'est levé | `subscription-email.int.test.ts` |
| 059D-09 | adresse non prouvée ou en `.invalid` ; base injoignable | aucun appel au service ; cause rendue, rien n'est levé | `send-subscription-email.test.ts` |
| 059D-10 | journal | adresse masquée ; ni prix, ni consigne, ni erreur d'origine | `send-subscription-email.test.ts` |

**Règle pour les nouveaux tests** : prix et consignes en repères (« [prix] », « [consignes de paiement] »), jamais une coordonnée bancaire, même fausse.

Contre-épreuves de la revue + QA (28/12/2026), neuf mutations toutes annulées : dans la fiche 059-d.

Non couvert : envoi réel par Resend, affichage dans de vraies messageries, consignes réelles en arabe (059-z, CA6 bis).

### 7.90 Formules sans et avec visio (ticket 059-q) — besoins 10.3 bis, US-A6 bis ; ADR 010, partie 2 ter
Commandes : `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/db test domain-enums`. Avec le seul filtre `src/subscription`, la commande sort en erreur à cause du seuil de couverture, même si tous les tests passent.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059Q-01 | les 15 exemples du besoin et les trois cas de l'ADR | visio, sur place ou rien, la veille à 23 h 59 et le jour à 0 h ; échéance du document | `reference-plans.test.ts` |
| 059Q-02 | payé pendant l'essai, « Sans visio » | actif, aucune formule du jour, visio comprise jusqu'à la fin de l'essai, fermeture annoncée | `subscription-status.test.ts` |
| 059Q-03 | plusieurs périodes payées d'avance | seul le prochain vrai changement est rendu | `subscription-status.test.ts` |
| 059Q-04 | pas ouvert, même avec un paiement noté | visio comprise, aucune formule | `subscription-status.test.ts` |
| 059Q-05 | suspension à la main, puis réactivation | aucune réservation, puis la formule des dates | `subscription-status.test.ts` |
| 059Q-06 | activation le premier jour sans visio, le jour de l'échéance, le lendemain | ouverte, ouverte, sans effet | `subscription-status.test.ts` |
| 059Q-07 | formule changée ou activation ajoutée à un registre | état, échéance et fin de grâce identiques | `subscription-status.test.ts` |
| 059Q-08 | réserver en visio, dans chaque état | jamais si le compte est suspendu ou en suppression, ni si la visio n'est pas comprise | `subscription-status.test.ts` |
| 059Q-09 | activer la visio | permis si actif avec au moins un jour sans visio jusqu'à l'échéance | `subscription-entry.test.ts` |
| 059Q-10 | aperçus d'un paiement, d'une activation, de son annulation | résultat constaté une fois la ligne notée | `subscription-entry.test.ts` |
| 059Q-11 | montant de 100 000 DH, puis un centime de plus | admis, refusé | `subscription-entry.test.ts` |
| 059Q-12 | lignes rendues par la base | acceptées telles quelles ; formules et genres identiques des deux côtés | `domain-enums.test.ts` |

**Règle pour les nouveaux tests** : ne jamais déduire la visio de l'état ni de `plan` ; lire `isVideoIncluded`, ou `isVideoBookingOpen` pour une réservation.

Sonde indépendante et contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-q.

Visio déjà réservée qui a lieu après la fermeture : prouvée au 059-e (partie 7.92).

### 7.92 Réservations fermées, ou fermées en visio (ticket 059-e) — besoins 10.3 bis, US-C1 à US-C3 ; ADR 010, parties 2 ter et 3
Commandes : `pnpm --filter @rdv/db test closed` ; `pnpm --filter @rdv/web test booking free-slots video-entry subscription reserver/actions` ; `pnpm --filter @rdv/jobs test send-due`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059E-01 | impayé, dernier jour de grâce à 23 h 59, puis 0 h | acceptée, puis refusée ; rien d'écrit | `booking-closed.int.test.ts` |
| 059E-02 | suspendu à la main, abonnement pas ouvert, puis réactivé | refusée, puis acceptée | `booking-closed.int.test.ts` |
| 059E-03 | suspension et réservation en même temps | la réservation attend, puis est refusée ; trente tours : avant, ou pas du tout | `booking-closed.int.test.ts` |
| 059E-04 | formule sans visio, premier jour à 0 h | visio refusée, sur place acceptée | `booking-closed.int.test.ts` |
| 059E-05 | visio déjà réservée, puis impayé, suspendu ou sans visio | lien, réponses, salle, « Mes rendez-vous », agenda, annulation : inchangés, tables de l'abonnement illisibles | `closed-bookings-unchanged.int.test.ts`, `video-entry.int.test.ts` |
| 059E-06 | rappels d'un compte suspendu | envoyés tous les deux | `send-due-reminders.int.test.ts` |
| 059E-07 | visio, rappels et réponses | aucun import de l'abonnement | `subscription-boundary.test.ts` |
| 059E-08 | créneaux d'un compte fermé, ou sans visio | aucun, ou seulement sur place ; « fermé » distingué de « aucun créneau libre » ; jamais « pris » | `free-slots-loader.int.test.ts` |
| 059E-09 | fermeture juste après la vérification du créneau | « plus disponible », ni rendez-vous, ni rappel, ni notification | `booking-services.int.test.ts` |
| 059E-10 | double envoi après la suspension | sa confirmation | `booking-services.int.test.ts`, `booking-flow.test.ts` |
| 059E-11 | action serveur appelée directement : réglages absents, un illisible, ouverts et impayé, suspendu à la main | acceptée, acceptée, refusée, refusée avec la même adresse de retour | `reserver/actions.int.test.ts` |
| BUG-053 | second envoi du même formulaire, premier enregistré avant la vérification du créneau | même confirmation, un seul rendez-vous, une seule notification ; avec un autre numéro : « créneau pris » | `booking-services.int.test.ts` (ordre imposé, 25 tours), `booking-flow.test.ts` |

**Règle pour les nouveaux tests** : `withoutSubscriptionTables` renomme des tables ; seulement dans une base jetable, sans autre test en même temps.

Contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-e.

Non couvert : lecture des réglages par les pages C1 et C2, et site construit avec l'abonnement ouvert (059-i).

## 8. Fonctionnalité A (ticket NNN) — besoins AAA-1 (modèle de section)

### 2.1 Référence et nominal
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| A-R01 | | | |

### 2.2 Limites

### 2.3 Invalides

### 2.4 Hors périmètre
