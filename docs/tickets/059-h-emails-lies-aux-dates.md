# Ticket 059-h — E-mails liés aux dates, par la tâche planifiée

- **Statut** : terminé, PR #158
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-c, 059-d, 059-q
- **Besoins** : US-P4 ; besoin 10.8 (adresse changée, tâche en panne) ; ADR 010, partie 6
- **Recette PO** : requise (jours d'envoi), sur les résultats des tests
- **Branche** : `feature/059-h-emails-dates`

## Objectif
Une fois l'abonnement ouvert, chaque professionnel reçoit l'e-mail de sa situation du jour, une seule fois. Avant l'ouverture, la tâche ne fait rien de plus qu'aujourd'hui.

## Critères d'acceptation
- [x] CA1 : `getDueSubscriptionNotice` (`domain`) rend au plus un genre, selon le tableau de l'ADR 010, partie 6. Exemple du besoin (échéance le 4 février 2027) : 28 janvier, 3, 5 et 12 février.
- [x] CA2 : rien pour : abonnement pas ouvert, suspension à la main, compte en suppression, e-mail déjà parti pour cette échéance.
- [x] CA3 : « Abonnement ouvert » part aux comptes créés avant l'ouverture, une fois, et jamais à un compte créé après.
- [x] CA4 : envoi à partir de 9 h, heure du Maroc, après les rappels WhatsApp et l'effacement des comptes. Les passages suivants du jour n'envoient rien de plus au même professionnel.
- [x] CA5 : l'état est relu juste avant chaque envoi : un paiement noté entre-temps annule l'e-mail.
- [x] CA6 : tâche arrêtée plusieurs jours : à la reprise, un seul e-mail, celui du jour.
- [x] CA7 : trois essais au plus. Un échec n'arrête ni les autres e-mails, ni les rappels, ni la purge ; le passage se termine en erreur visible, comme pour les autres parties.
- [x] CA8 : plafond quotidien d'e-mails d'abonnement (50 par défaut), pour laisser passer les codes de connexion ; le reste part le lendemain.
- [x] CA9 : production sans envoi réel d'e-mails : cette partie échoue et le dit, sans rien marquer « envoyé ».
- [x] CA10 : `pnpm check` vert.
- [x] CA11 (QA du 059-d) : les trois essais ne s'épuisent pas en quelques minutes. Un échec se reprend aujourd'hui dès le passage suivant, 5 minutes après. Espacer les essais, et ne pas réserver quand le quota du jour est atteint ou que l'adresse n'est pas prouvée. Testé avec une panne d'une heure du service d'e-mail.
- [x] CA12 (QA du 059-d) : `reserveSubscriptionNotice` reçoit l'heure lue juste avant **chaque** envoi, pas celle du début du passage : au-delà de 10 minutes, un envoi en cours passerait pour interrompu.

## Fichiers concernés
- Nouveau : `packages/domain/src/subscription/subscription-notice.ts` et son test ; `packages/domain/src/index.ts`
- Nouveau : `apps/jobs/src/send-subscription-notices.ts` et ses tests
- `apps/jobs/src/scheduled-pass.ts`, `scheduled-pass.test.ts`, `index.ts`
- `packages/db/src/subscription-notices.ts` (liste des comptes à examiner)

## Tests attendus
Un professionnel suivi jour par jour de l'inscription à la suspension ; deux passages en même temps ; panne de 10 jours ; prolongation après une relance (nouvelle échéance, nouvelle relance) ; réactivation après une suspension à la main.

## Sécurité
Adresse masquée au journal. Jamais les consignes ni le prix dans un journal.

## Changement visible
Non. Essai à la main sur le poste, avec le faux envoi. **La tâche ne tourne pas en recette gratuite** : le vrai passage se vérifie au 059-z.

## Travail en parallèle
Avec 059-g. Aucun fichier commun.

## Textes exacts
Ceux du 059-d.

## Hors périmètre
« Paiement reçu » (059-m) et « suspendu à la main » (059-n).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : plafond de 50, soit la moitié des 100 e-mails quotidiens gratuits de Resend.
- 2026-12-28, architecte (décision 59) : jours d'envoi inchangés ; la tâche transmet les quatre prix aux e-mails. Une ligne « visio activée » ne déclenche aucun e-mail et, comme elle ne change pas l'échéance, n'en répète aucun.
- 2026-12-28, QA du 059-d : le délai entre deux essais est à fixer ici. Deux bornes : « 1 jour avant » ne part que sur deux jours, et la reprise d'un envoi interrompu s'arrête à 11 heures. Si l'e-mail du jour a changé entre-temps, la ligne interrompue n'est pas reprise.
- 2026-12-28, développeur (CA11) : deux heures au moins entre deux essais ; après deux échecs, le troisième attend le lendemain 9 h. Un envoi interrompu se reprend entre 2 et 11 heures après. Pas de migration : la date et le nombre d'essais suffisent.
- 2026-12-28, développeur : « Abonnement ouvert » ne part que pendant l'essai. Le tableau de l'ADR ne le dit pas, mais l'e-mail promet 30 jours gratuits : faux pour un compte déjà payé. À confirmer par le PO.
- 2026-12-28, développeur : prix des e-mails écrits « 1 234 DH », avec les centimes seulement s'il y en a (« 456,50 DH ») ; « درهم » en arabe. À confirmer par le PO.

## Réalisation
Faite le 2026-12-28.

**Fichiers**
- `packages/domain/src/subscription/subscription-notice.ts` : `getDueSubscriptionNotice` (e-mail du jour, déjà parti, essais), heure d'envoi, plafond. Les bornes des reprises (3 essais, 11 heures) y sont passées depuis `@rdv/db`, qui les réexporte.
- `packages/db/src/subscription-notices.ts` : quatre lectures pour la tâche (comptes à examiner, e-mails notés, destinataire, nombre du jour). `subscription-facts.ts` : la lecture d'un compte et celle de tous partagent les mêmes colonnes ; comportement inchangé.
- `apps/jobs/src/send-subscription-notices.ts` (la partie elle-même), `subscription-email-config.ts` (service d'e-mail et contact), `scheduled-pass.ts` (appel en dernier), `index.ts` (commentaire).
- **Hors de la liste prévue** : `packages/i18n/src/money.ts` (`formatDirhams`, réutilisable au 059-m) ; `erase-deleted-accounts.int.test.ts` (une ligne, la nouvelle partie du passage).

**Déroulement d'un passage**
1. Avant 9 h ou abonnement pas ouvert : rien, sans lire la base.
2. Réglages d'e-mail contrôlés ; un défaut arrête cette partie seule, en nommant le réglage.
3. Une lecture de tous les comptes, puis les e-mails dus dans l'ordre : 1 jour avant, suspendu, grâce, 7 jours avant, ouvert.
4. Avant chaque envoi : heure, durée, quota et plafond revérifiés, état relu, puis réservation à l'heure lue à cet instant.

**Arrêts d'un passage** (le reste attend un passage suivant)

| Cause | Reprise |
|---|---|
| service d'e-mail en panne : dès le premier échec | passage suivant, avec un autre compte |
| trois échecs d'affilée, quelle que soit la cause | passage suivant |
| deux minutes écoulées (plus l'envoi en cours, environ 33 s) | passage suivant |
| quota de Resend épuisé | lendemain 9 h |
| plafond de 50 atteint | lendemain 9 h |

- Le plafond compte les e-mails envoyés ou en cours, ceux du site compris, jamais les échecs.
- Le quota épuisé est retenu dans la table `RateLimitCounter`, effacé par la purge. L'e-mail qui le découvre use un essai ; aucun autre ce jour-là.
- Adresse non prouvée : rien de réservé, seulement comptée au bilan. Ce n'est pas un échec du passage.
- Échéance changée dans la journée : pas de second e-mail lié aux dates le même jour.

**Coût d'un passage**, mesuré avec 1 000 professionnels et environ 11 000 lignes de registre, sur un poste chargé : 3 requêtes et 0,7 à 1,5 s quand rien n'est dû ; environ 10 requêtes de plus par e-mail ; 34 e-mails en 1,9 s avec le faux service.

**Comment tester** : `pnpm --filter @rdv/jobs test send-subscription scheduled-pass` ; `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/db test subscription`.

**Résultat** : `pnpm check` vert, 3 684 tests (dépôt 182, domain 752, i18n 269, integrations 256, db 467, web 1 608, jobs 150). Une première exécution avait échoué : base locale injoignable un moment, sans rapport avec le code. `pnpm test:e2e` non lancé : aucun écran ne change.

**Essai à la main** : vraie commande `scheduled`, base jetable, faux service. Premier passage : un e-mail ; deuxième : aucun ; réglages de production sans envoi réel : code de sortie 1, `EMAIL_MODE` nommé, rappels passés avant.

**Points d'attention pour la revue**
- `nextVideoChange` n'est pas lu : aucun de ces cinq e-mails n'annonce la fin de la visio.
- Le journal garde l'adresse **masquée** (faux service et échecs), comme le veut la fiche ; le bilan ne donne que des nombres.
- Annuler un paiement noté par erreur n'envoie rien sur le moment, mais le passage suivant peut envoyer l'e-mail de la situation retrouvée (« suspendu », par exemple).

**Limites**
- Aucun vrai e-mail envoyé ; vrai passage à vérifier au 059-z.
- « 1 jour avant » essayé pour la première fois le jour de l'échéance n'a que deux essais : le lendemain, c'est l'e-mail de grâce.
- Deux passages en même temps peuvent dépasser le plafond d'un e-mail. Render n'en lance jamais deux à la fois.
- Un e-mail raté deux fois puis réessayé plus de 24 heures après le premier essai peut faire un doublon si le premier était parti sans réponse : limite acceptée au 059-d.

## Revue + QA (28/12/2026)

**Verdict : vert.** Les jours d'envoi sont ceux du besoin, et aucune panne d'e-mail essayée n'a retardé ni perdu un rappel WhatsApp.

### Suite complète
- `pnpm check` : vert, 3 757 tests (dépôt 182, domain 752, i18n 269, integrations 256, db 538, web 1 608, jobs 152), 2 ignorés.
- Trois exécutions avaient échoué avant, dans `@rdv/db` seulement : un délai dépassé (`testing.int.test.ts`, rejoué seul : 3 fois sur 3 vert), puis deux fois « too many clients already ». Plusieurs suites tournaient en même temps sur la base partagée, limitée à 100 connexions. Vert une fois la base libre, sans changement de code.
- `pnpm test:e2e` non lancé : aucun écran ne change.

### Critères d'acceptation
- CA1, CA2, CA3, CA4, CA6 : ✅ neuf comptes suivis chaque jour du 1er janvier au 5 mars 2027 (voir « Simulation »).
- CA5 : ✅ paiement, suspension ou suppression entre la liste et l'envoi : l'e-mail est annulé.
- CA7 : ✅ trois essais au plus ; un vrai rappel part à chaque passage pendant la panne ; passage en erreur visible.
- CA8 : ✅ plafond de 50, e-mails du site compris. Voir la remarque sur le nombre de comptes à l'ouverture.
- CA9 : ✅ réglage nommé, rien de noté.
- CA10 : ✅
- CA11 : ✅ panne d'une heure : un essai perdu par compte. Quota épuisé ou adresse non prouvée : rien de réservé.
- CA12 : ✅ heure relue à chaque réservation.

### Conditions de vérification
Sans objet : aucun écran.

### Simulation
- **Jour par jour**, dates attendues écrites à la main d'après US-P4 : jamais payé (ancien et nouveau compte), payé pendant l'essai, payé deux minutes avant la relance, payé après la suspension, payé pour un an, prolongé, suspendu puis réactivé, suppression demandée. Tous les jours et toutes les heures concordent.
- **Janvier entier**, un passage toutes les 5 minutes, chaque fois deux à la fois (sonde temporaire, 3 comptes) : 9 e-mails attendus, 9 envoyés, tous à 9 h, un seul essai chacun.

### Revue de code
Bloquant : (aucun)

Important, sans effet au pilote :
- **Plafond et comptes inscrits avant l'ouverture.** Ils ont tous la même échéance, donc leurs e-mails tombent le même jour. Au-delà de 50 comptes, une partie part un ou plusieurs jours plus tard ; au-delà de 100, certains ne reçoivent jamais « 1 jour avant ». Mesuré, si aucun ne paie :

  | Comptes | 7 jours avant | 1 jour avant | Grâce |
  |---|---|---|---|
  | 100 | 100 | 100 | 100 |
  | 150 | 150 | **100** | 150 |
  | 300 | 300 | **100** | 300 |
  | 1 000 | **300** | **100** | **350** |

  C'est l'effet du CA8, pas un défaut du code. Avant l'ouverture, compter les comptes : au-delà de 50, passer Resend en payant et relever `MAX_SUBSCRIPTION_NOTICES_PER_DAY`. Ajouté au 059-z (CA4 quater).

Mineur :
- **Débit de Resend par seconde** : les e-mails partent à la suite, sans pause, et ce débit est partagé avec les codes de connexion. Un code refusé à cet instant est réessayé deux fois en deux secondes environ. Une courte pause entre deux e-mails l'éviterait ; à voir si l'essai du 059-z montre des refus.
- **1 000 adresses non prouvées** : 5,4 s par passage, car chaque compte est relu avant d'être écarté. Cas théorique.

### Réponses aux points cherchés
- **Rappels** : toujours envoyés avant. La partie « e-mails » s'arrête au premier échec du service et ne commence plus d'envoi après deux minutes : environ 2 min 35 s au pire, sous les 5 minutes entre deux passages.
- **Doublon** : réservation unique en base et clé d'idempotence. Reste la limite acceptée au 059-d (plus de 24 heures après un envoi sans réponse).
- **Abonnement pas ouvert** : la base n'est même pas lue.
- **Journal** : ni prix, ni consignes, ni adresse entière.
- **Coût avec 1 000 comptes** (sans registre) : 4,4 s au plus pour un passage, envois compris, sur un poste chargé. Le BUG-054 réduira la part de calcul.
- **Fusion avec le 059-f** : `toStoredSubscriptionFacts` est le même code pour la liste de l'administration, la lecture d'un compte et la tâche. Aucun reste de l'ancien nom, rien d'exporté en trop.

### Petites corrections faites par la QA
Aucune dans le code.

### Tests ajoutés par la QA
Dans `send-subscription-notices.int.test.ts` : « neuf comptes suivis chaque jour pendant deux mois » ; « un vrai rappel dû part à chaque passage ».

### Contre-épreuves
Huit mutations, toutes vues par au moins un test, puis annulées (`git diff` vide) :

| Mutation | Tests en échec |
|---|---|
| relance 2 dès l'échéance − 2 jours | 7 |
| « ouvert » envoyé aux comptes du jour même | 2 |
| état non relu avant l'envoi | 8 |
| quota épuisé non retenu | 1 |
| échec des e-mails non rattrapé par le passage | 3 |
| garde de production retirée | 1 |
| panne du service qui n'arrête pas le passage | 1 |
| second e-mail permis le même jour | 1 |

### Non vérifié
- Aucun vrai e-mail envoyé ; vrai passage chez l'hébergeur : 059-z.
- Débit et quota réels de Resend.
- Durée sur l'hébergeur, plus petit que le poste.

## Recette PO
2026-12-28, PO : **accepté**, sur dossier (code et tests lus, non relancés). Jours d'envoi conformes à US-P4. Confirmés : « Abonnement ouvert » pendant l'essai seulement ; prix des e-mails avec les centimes seulement s'il y en a, « DH » et « درهم ». Après l'annulation d'un paiement, l'e-mail de la situation retrouvée peut partir : accepté, avec un avertissement sur l'écran d'annulation (`admin.cancelEntry.emailMayFollow`, 059-m). Vrai passage à vérifier au 059-z.
