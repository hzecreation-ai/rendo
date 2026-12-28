# Ticket 059-d — E-mails d'abonnement : contenus, envoi une seule fois, suivi

- **Statut** : revue + QA verte, à fusionner
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-b
- **Besoins** : US-P4 (CA1, CA4 à CA7) ; ADR 010, partie 6
- **Recette PO** : requise (textes), sur les e-mails produits par les tests
- **Branche** : `feature/059-d-emails-abonnement`

## Objectif
Le site et la tâche disposent des sept e-mails, en français et en arabe, et d'un envoi qui ne part jamais deux fois. Personne ne l'appelle encore.

## Critères d'acceptation
- [x] CA1 : une fonction par e-mail de l'avis PO, partie 5, construit l'objet et le corps dans la langue du professionnel. `{product}` isolé en arabe comme dans `login-code-email.ts`.
- [x] CA2 : prix, consignes et contact sont reçus en paramètre, jamais lus ici. Dates en toutes lettres avec l'année.
- [x] CA3 : « paiement reçu » dit qu'il ne remplace pas une facture ; avec `.stillClosed` si le compte est suspendu à la main.
- [x] CA4 : `EmailMessage` accepte une clé d'idempotence facultative, transmise à Resend. Sans clé, les codes de connexion partent comme avant.
- [x] CA5 : `reserveSubscriptionNotice` réserve (professionnel, genre, `eventKey`) ; deux appels simultanés : un seul obtient l'envoi. `markSubscriptionNotice` note envoyé ou échoué, avec le nombre d'essais.
- [x] CA6 : `sendSubscriptionEmail` enchaîne réserver, envoyer, marquer. Un échec est marqué et rendu à l'appelant, jamais levé. Adresse non prouvée ou en `.invalid` : échec marqué, aucun appel.
- [x] CA7 : aucun e-mail ne cite un client ni un rendez-vous ; adresse masquée dans les journaux.
- [x] CA8 : `pnpm check` vert (dont clés égales en français et en arabe, espaces insécables).

**Complément « formules » (décision 59)**
- [x] CA9 : les e-mails qui citent les prix reçoivent les **quatre** prix en paramètre, rangés par formule et par durée (059-c, CA10).
- [x] CA10 : « paiement reçu » reçoit en paramètre l'une des quatre phrases de formule (`planVideo`, `planVideoLater`, `planBasicLater`, `planBasicNow`) et sa date. Le choix de la phrase se fait au 059-m.
- [x] CA11 : toujours sept e-mails : aucun pour l'activation de la visio.

## Fichiers concernés
- `packages/i18n/src/messages/fr/email.json`, `ar/email.json` ; nouveau `packages/i18n/src/subscription-emails.ts` et son test (modèle : `push-messages.ts`) ; `packages/i18n/src/index.ts`
- `packages/integrations/src/email/email-sender.ts`, `resend-email-sender.ts`, leurs tests ; nouveau `packages/integrations/src/email/send-subscription-email.ts`, qui **reçoit** les fonctions « réserver » et « marquer » en paramètres : `integrations` et `db` ne peuvent pas s'importer (`tests/module-boundaries.test.ts`)
- Nouveau : `packages/db/src/subscription-notices.ts` et son test d'intégration ; `packages/db/src/index.ts`, `index.test.ts`

## Tests attendus
Contenu exact des e-mails dans les deux langues, avec des repères « [prix] » et « [consignes de paiement] » ; deux réservations simultanées ; reprise après un échec ; même clé envoyée deux fois.

## Sécurité
Aucune consigne de paiement réelle, même fausse, dans les tests ou les fichiers.

## Changement visible
Non à l'écran. Le PO relit les textes produits.

## Travail en parallèle
Avec 059-e et 059-f (exports de `@rdv/db` : petite fusion). Pas en même temps qu'un ticket qui modifie `email.json`.

## Textes exacts
Avis PO `2026-12-28-admin-abonnement-po.md`, partie 5, modifié par `2026-12-28-deux-formules-po.md`, partie 2 (décision 59).

## Hors périmètre
Choisir le jour d'envoi (059-h) ; appeler l'envoi depuis l'administration (059-m, 059-n).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, **changement en cours de ticket** : le porteur a décidé deux formules, sans et avec visio (décision 59). Cinq corps d'e-mail changent : quatre prix au lieu de deux, blocs `{plans}` et `{plansNote}`, phrase `{planLine}` dans « paiement reçu ». Objets, introductions, « suspendu à la main », genres et envoi unique ne changent pas.
- 2026-12-28, développeur : la phrase sur la formule est reçue en paramètre (`SubscriptionPlanLine`, quatre cas). Aucun type de formule n'est ajouté au schéma ; le choix du cas revient à l'appelant (059-m).
- 2026-12-28, développeur : `{stillClosed}` est une ligne du corps de « paiement reçu », retirée quand le compte n'est pas suspendu à la main.
- 2026-12-28, développeur : « Rendo » est isolé dans l'objet arabe aussi. Celui de « abonnement ouvert » commence par ce nom et se lirait sinon de gauche à droite.

## Réalisation (2026-12-28)
- **Textes** : six fonctions pour sept e-mails (les deux relances ont le même texte), dans `packages/i18n/src/subscription-emails.ts`. `formatFullDate` (`calendar.ts`) écrit la date avec l'année.
- **Clé d'idempotence** : `EmailMessage.idempotencyKey`, facultative. Sans elle, une clé au hasard par appel, comme avant : les tests des codes de connexion passent sans modification.
- **Réservation** : `reserveSubscriptionNotice` compte l'essai et pose `lastAttemptAt` **avant** l'envoi. `maxAttempts: 1` pour le site (un seul essai, ADR 010, partie 6), 3 par défaut pour la tâche.
- **Envoi** : `sendSubscriptionEmail` rend `SENT`, `SKIPPED` (avec la raison) ou `FAILED` (avec la cause), et dit si le résultat a pu être noté.

### Resend : ce qui a été vérifié (2026-12-28)
- Documentation : [clés d'idempotence](https://resend.com/docs/dashboard/emails/idempotency-keys) et [erreurs](https://resend.com/docs/api-reference/errors). En-tête `Idempotency-Key`, de 1 à 256 caractères, gardée 24 heures. Même clé et même contenu : même réponse, sans second e-mail. Même clé et contenu différent : 409 `invalid_idempotent_request`.
- « Version installée » : **il n'y a pas de paquet Resend** dans le dépôt. `ResendEmailSender` appelle l'API avec `fetch` et envoyait déjà cet en-tête.
- La documentation ne dit pas si une demande **refusée** occupe la clé, ni si un nouvel appel prolonge les 24 heures. Le code suppose que non pour la durée.

### Panne entre « réserver » et « marquer »
La ligne reste `PLANNED` : on ne sait pas si l'e-mail est parti.

| Âge du dernier essai | Ce qui se passe |
|---|---|
| moins de 10 minutes | tenu pour en cours, aucun autre envoi |
| de 10 minutes à 11 heures | repris avec la même clé : s'il était parti, Resend ne le renvoie pas |
| plus de 11 heures, ou plus d'essai | `OUTCOME_UNKNOWN` : aucun envoi ; la ligne reste visible pour le 059-f |

Onze heures : deux reprises tiennent en 22 heures, donc dans les 24 heures de la clé.

**Garanti**
- Deux appels simultanés : un seul obtient l'envoi.
- Un e-mail marqué « envoyé » ne repart jamais.
- Panne reprise dans les 11 heures, contenu inchangé : ni perte, ni doublon.
- Tout e-mail réservé laisse une ligne datée, donc visible.

**Pas garanti**
- **Panne de plus de 11 heures, ou sur le site (un seul essai)** : l'e-mail peut n'être jamais parti. Le doublon est évité, pas la perte ; elle se voit dans l'administration.
- **Contenu changé entre la panne et la reprise** (prix, consignes, contact, langue, adresse) : Resend refuse (409). La ligne passe à « échec » alors que l'e-mail est peut-être parti.
- **Doublon possible, rare** : le premier envoi est parti sans être noté (réponse perdue ou panne), l'essai suivant échoue aussi, puis un autre essai a lieu plus de 24 heures après le premier. Un échec n'a pas de limite d'âge, pour qu'un e-mail refusé par le quota puisse partir le lendemain.
- Arrêt **avant** la réservation : aucune trace. La tâche recalcule l'e-mail du jour (059-h) ; le site ne le rattrape pas.

### Fichiers hors de la liste prévue
- `packages/integrations/src/email/fake-email-sender.ts` et son test : le faux service applique la clé comme Resend.
- `packages/i18n/src/calendar.ts` ; `push-messages.ts` (`fill` exportée, rien d'autre).
- `apps/jobs/src/subscription-email.int.test.ts` : texte, base et envoi mis bout à bout. C'est le seul endroit où `db` et `integrations` se rencontrent.

### Comment tester
`pnpm --filter @rdv/i18n test subscription-emails` ; `pnpm --filter @rdv/integrations test email` ; `pnpm --filter @rdv/db test subscription-notices` ; `pnpm --filter @rdv/jobs test subscription-email`.

**Tests** : `pnpm check` vert (i18n 263, integrations 256, db 417, jobs 112, web 1 568, domain 581, dépôt 180). Pas d'e2e : rien n'est visible. Aucun e-mail réel envoyé.

**Recette PO** : tous les textes, dans les deux langues, sont écrits en entier dans `packages/i18n/src/subscription-emails.test.ts`.

### À savoir pour les fiches suivantes
- **059-c** : les réglages n'ont que deux prix ; il en faut quatre (décision 59).
- **059-h** : un échec se reprend dès le passage suivant. Les trois essais peuvent donc s'épuiser en quelques minutes, par exemple sur un quota épuisé ou une adresse non prouvée. Espacer les essais, ou ne pas réserver dans ces cas.
- **059-h** : la reprise d'une panne vise le même genre et la même `eventKey`. Si l'e-mail du jour a changé entre-temps, la ligne interrompue n'est pas reprise.
- **059-m, 059-n** : passer `maxAttempts: 1`.

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun e-mail doublé ni perdu sans trace dans les pannes essayées ; textes identiques aux deux avis du PO.

### Suite complète
- `pnpm check` : vert. Dépôt 180, i18n 263, domain 581, integrations 256, db 417, web 1 568, jobs 114 ; 0 échec. Pas d'e2e : rien n'est visible, personne n'appelle encore ce code.
- Passe faite sur la migration du 059-b **avant** l'ajout de la formule. À rejouer après la fusion du 059-b.

### Critères d'acceptation
- CA1, CA3, CA9 à CA11 : ✅ les 26 clés `email.subscription*` comparées par script aux tableaux des deux avis, en français et en arabe : aucun écart, hors espaces insécables et lignes vides. Contenu entier vérifié par `subscription-emails.test.ts`, donc aucune variable oubliée.
- CA2 : ✅ lecture et tests ; une valeur reçue n'est jamais relue (`$&`, `{date}`).
- CA4 : ✅ sans clé, une clé au hasard par appel, comme avant ; les tests des codes de connexion n'ont pas changé.
- CA5 : ✅ dix appels simultanés sur deux connexions, e-mail nouveau puis en échec.
- CA6 : ✅ panne simulée à chaque étape : réservation, envoi, marque.
- CA7 : ✅ aucun client ni rendez-vous en entrée ; ni adresse complète, ni prix, ni consigne, ni erreur d'origine au journal.
- CA8 : ✅

### Revue de code
Bloquant : aucun.

Important, à traiter dans les fiches suivantes (rien ne part avant elles) :
- **Trois essais en dix minutes.** Un échec se reprend au passage suivant, toutes les 5 minutes : une panne de Resend d'un quart d'heure ferait perdre l'e-mail, avec une ligne « échec » visible. Reporté au 059-h (CA11).
- **Coordonnées bancaires dans l'e-mail arabe.** Des groupes de chiffres séparés par des espaces s'affichent dans l'ordre inverse (« 111 222 333 » se lit « 333 222 111 »), vu dans Chromium avec des chiffres fictifs. Le code recopie les consignes telles quelles, comme demandé, et des signes d'isolement invisibles gêneraient la copie. Parade : saisir le numéro sans espace. Reporté au 059-z (CA6 bis).

Mineur :
- `now` est donné par l'appelant : l'heure du **début** d'un long passage ferait passer un envoi en cours pour interrompu. La clé de Resend évite encore le doublon. Reporté au 059-h (CA12).
- Reprise avec un contenu changé : la ligne dit « échec » alors que l'e-mail est peut-être parti. Rare, visible, sans doublon.

### Avis sur les limites et sur la règle des reprises
- **Limites acceptables.** Le doublon demande deux ratés et plus de 24 heures ; l'e-mail reste juste, seulement répété. Une perte laisse toujours une ligne « échec » ou « réservée » datée. Seule perte sans trace : l'arrêt du site entre l'enregistrement et la réservation (059-m, 059-n) ; le paiement reste noté.
- **Règle gardée.** Chaque seuil a sa raison : 10 minutes pour un envoi vivant, 11 heures pour rester dans les 24 heures de la clé. Un seul délai compté depuis le premier essai serait plus simple à dire, mais demanderait une colonne de plus et empêcherait de reprendre le lendemain un e-mail refusé par le quota.

### Corrections faites par la QA (commit séparé)
- Demande du PO : une ligne vide avant et après `{instructions}` (relance, grâce, suspension pour impayé), en français et en arabe, avec les tests. Aucun mot changé.

### Tests ajoutés par la QA
Dans `apps/jobs/src/subscription-email.int.test.ts` :
- contenu changé entre la panne et la reprise : un seul e-mail, ligne en « échec » ;
- professionnel effacé pendant l'envoi, puis à la réservation : rien n'est levé, aucune ligne recréée.

### Contre-épreuves
Neuf mutations, toutes rouges, puis annulées (arbre propre ensuite) :
- verrou `FOR UPDATE` retiré ; reprise sans limite d'âge ; échec tardif qui écrase la reprise ;
- clé au hasard au lieu de l'identifiant réservé ; clé non transmise à Resend ; clé fixe pour un code de connexion ;
- adresse complète au journal ; « Rendo » non isolé ; ligne vide retirée après les consignes.

### Non vérifié
- Aucun e-mail réel envoyé : comportement de Resend connu par sa documentation seulement (durée de la clé, demande refusée).
- Affichage dans de vraies messageries (Gmail, Outlook, téléphone), surtout en arabe. L'ordre de lecture des dates, du montant, de « Rendo » et de l'adresse a été vu dans Chromium.
- Arabe non relu par une personne de langue maternelle.

## Recette PO
2026-12-28, PO : **accepté**, sur dossier (e-mails produits par le code, en français et en arabe). Textes conformes aux deux avis, prix des deux formules lisibles, dates avec l'année, aucune donnée de client, mention « ne remplace pas une facture » présente. Correction demandée et faite : une ligne vide avant et après les consignes de paiement (relance, grâce, suspension pour impayé). Reste, avant l'ouverture de l'abonnement : relecture de l'arabe par une personne de langue maternelle.

À signaler pour cette relecture : « في Rendo في 4 فبراير » répète « في » ; « يوم 4 فبراير » serait peut-être plus naturel.
