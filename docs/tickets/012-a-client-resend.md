# Ticket 012-a — Client Resend réel, choisi par EMAIL_MODE

- **Statut** : terminé, PR #121
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : 012
- **Dépendances** : aucune
- **Besoins** : périmètre point 1 ; architecture parties 8.3 (Resend), 9.2 ; ADR 005
- **Recette PO** : sans objet (aucun texte ni écran nouveau ; l'e-mail reçu se juge au ticket 012)
- **Branche** : `feature/012-a-client-resend`

## Besoin (porteur)
« Google ou code par e-mail pour le professionnel » (décision 17.7). Tout le code faisable sans les comptes est écrit d'abord ; il ne restera qu'à saisir la clé.

## Objectif
Le site sait envoyer un vrai e-mail par Resend quand `EMAIL_MODE=real` ; sans ce réglage, rien ne change et le faux reste utilisé.

## Périmètre
1. `ResendEmailSender implements EmailSender`, avec une fonction `fetch` injectable, sans bibliothèque ajoutée.
2. `readEmailMode` et `createEmailSender({ mode, apiKey, from, fake })`, sur le modèle de `createWhatsAppClient`.
3. `getEmailSender()` passe par cette fabrique.
4. Variables : **`EMAIL_MODE`** (`fake` par défaut, ou `real`), **`EMAIL_FROM`** (expéditeur, par exemple `Nom <adresse@domaine>`), `RESEND_API_KEY` (existe déjà dans `.env.example`).

## Fichiers concernés
- `packages/integrations/src/email/resend-email-sender.ts` et son `.test.ts` (nouveaux)
- `packages/integrations/src/email/create-email-sender.ts` et son `.test.ts` (nouveaux)
- `packages/integrations/src/index.ts` (exports) ; `packages/integrations/src/email/email-sender.ts` (cause de `EmailSendError`)
- `apps/web/src/auth/server.ts` (`getEmailSender`, qui rend toujours le faux aujourd'hui)
- `.env.example` ; `docs/deploiement.md` (tableau des variables de la recette seulement)
- Modèles à suivre : `packages/integrations/src/whatsapp/cloud-api-whatsapp-client.ts` et son test

## Critères d'acceptation
- [x] CA1 : `POST https://api.resend.com/emails` avec `Authorization: Bearer <clé>`, corps `from`, `to`, `subject`, `text`, et l'en-tête `Idempotency-Key`. Forme exacte revérifiée dans la documentation Resend, date notée dans « Réalisation ».
- [x] CA2 : `EMAIL_MODE` absent ou `fake` → faux, comme aujourd'hui (dossier `FAKE_EMAIL_OUTBOX_DIR` compris) ; valeur inconnue → erreur claire ; `real` sans `RESEND_API_KEY` ou sans `EMAIL_FROM` → erreur qui nomme le réglage manquant, jamais une valeur.
- [x] CA3 *(modifié le 2026-12-24, voir « Décisions »)* : délai de 10 s par tentative ; 3 tentatives au plus, espacées de 0,5 s puis 1,5 s (ou de `retry-after` s'il est inférieur à 3 s), seulement sur réseau coupé, délai dépassé, 409 `concurrent_idempotent_requests`, 429 `rate_limit_exceeded`, 500, 502, 503 et 504. Aucune nouvelle tentative sur un autre 409 (dont `invalid_idempotent_request`), un 409 ou un 429 de nom absent ou inconnu, ni un autre statut.
- [x] CA4 : aucune nouvelle tentative sur 400, 401, 403, 422, `daily_quota_exceeded` ni `monthly_quota_exceeded`.
- [x] CA5 : les tentatives d'un même message portent **la même** `Idempotency-Key` (UUID tiré une fois par message) : jamais deux codes envoyés.
- [x] CA6 : `EmailSendError` porte une cause : `REJECTED`, `QUOTA`, `UNAVAILABLE`, ou `SANDBOX_RECIPIENT` (403 « seulement votre propre adresse », sans domaine vérifié). À l'écran, le message « réessayez » existant ne change pas.
- [x] CA7 : le journal ne contient que l'adresse masquée (`maskEmailAddress`) et la cause ; jamais le sujet ni le corps (ils contiennent le code), ni la clé.
- [x] CA8 : une adresse en `.invalid` est refusée sans appel réseau.
- [ ] CA9 : `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
- Unitaires avec `fetch` remplacé et minuteries simulées, sans réseau : un cas par ligne des CA1 à CA8, dont « même clé d'idempotence à la deuxième tentative » et « ni adresse complète, ni code, ni clé dans le journal ».
- Test d'intégration existant avec `shouldFail` gardé vert.
- `pnpm --filter @rdv/integrations test resend-email-sender.test.ts`

## Sécurité
La clé n'est lue que sur le serveur, dans l'environnement ; elle n'apparaît ni dans une erreur, ni dans un journal, ni dans un test (valeur factice évidente). Le sujet de l'e-mail contient le code : le traiter comme le corps.

## Changement visible
Non. Aucune capture. Aucun effet sur la recette à la fusion : `EMAIL_MODE` n'y est pas posé.

## Travail en parallèle
- `apps/web/src/auth/server.ts` est aussi touché par 027-x (`getSessionUser`) : fonctions différentes, petite fusion. Fusionner 012-a le premier de préférence.
- `packages/integrations/src/index.ts` : aussi 021-y (lignes d'export). `.env.example` : aussi 028-a. `docs/deploiement.md` : aussi 021-y, 028-a, 028-c ; ne toucher ici que le tableau des variables.
- 012-b attend ce ticket (mêmes fichiers).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : service indisponible, délai dépassé
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun nouveau texte.

## Hors périmètre
- HTML, langue de l'e-mail, texte de l'ajout d'adresse (012-b).
- Ouvrir le compte, saisir la clé, essai réel (012) ; pas-à-pas du compte (028-c).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : sous-ticket créé au tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`. Documentation Resend lue ce jour : https://resend.com/docs/api-reference/emails/send-email, https://resend.com/docs/api-reference/errors, https://resend.com/docs/api-reference/rate-limit
- 2026-12-24, architecte (question de la revue + QA) : **oui**, 409 `concurrent_idempotent_requests`, 502 et 504 sont retentés ; CA3 réécrit, à coder et tester avant la fusion (un test par cas ajouté, un pour `invalid_idempotent_request` et un pour un 409 sans nom, sans nouvelle tentative).
  - **409 « en cours »** : Resend écrit que la demande peut être refaite plus tard sans risque, et que la même clé avec le même contenu rend la première réponse sans renvoyer l'e-mail (clé gardée 24 h). Lu ce jour : https://resend.com/docs/dashboard/emails/idempotency-keys et https://resend.com/docs/api-reference/errors
  - **502 et 504** : absents de la documentation Resend, qui ne cite que 500 et 503. Traités comme des pannes passagères de relais ; la même clé d'idempotence écarte le double envoi.
  - **429 de nom inconnu** : pas de nouvelle tentative, car ce peut être un quota.
  - **Limite acceptée** : si le 409 dure jusqu'à la troisième tentative, l'envoi reste déclaré raté (`UNAVAILABLE`) alors que l'e-mail peut arriver. Le nombre de tentatives et la durée au pire (environ 32 s) ne changent pas.

## Réalisation (développeur, 24/12/2026)
`EMAIL_MODE=real` envoie par Resend ; sans ce réglage, le faux reste utilisé, dossier de dépôt compris. Aucune bibliothèque ajoutée, aucun appel réel fait.

Documentation Resend relue le **2026-12-24** (envoi, erreurs, débit) : adresse, champs et en-têtes du CA1 confirmés ; `Idempotency-Key` de 256 caractères au plus, gardée 24 h ; `retry-after` en secondes.

### Fichiers modifiés
- `packages/integrations/src/email/resend-email-sender.ts` et `.test.ts` (nouveaux) : envoi, tentatives, classement des erreurs, ligne de journal.
- `packages/integrations/src/email/create-email-sender.ts` et `.test.ts` (nouveaux) : `readEmailMode`, `createEmailSender`.
- `packages/integrations/src/email/email-sender.ts` : `EmailSendError` porte `kind` (même nom que `WhatsAppSendError`), en premier paramètre.
- `packages/integrations/src/email/fake-email-sender.ts` : cause ajoutée à ses deux erreurs (**hors de la liste de la fiche**, imposé par le changement ci-dessus).
- `packages/integrations/src/index.ts` : exports.
- `apps/web/src/auth/server.ts` : `getEmailSender()` passe par la fabrique ; `server.test.ts` (nouveau, **hors de la liste**).
- `docs/deploiement.md` : tableau des variables de la recette.

### Comment tester
- `pnpm --filter @rdv/integrations test email-sender` ; `pnpm --filter @rdv/web test auth/server.test.ts`

Résultats du 24/12/2026 : format, lint, types et build verts ; tests unitaires verts : racine 94, `domain` 580, `i18n` 219, `integrations` 207, `web` 1135, `jobs` 25.

Contre-épreuves (chacune fait échouer au moins un test, puis annulée) : clé d'idempotence tirée à chaque tentative ; objet ajouté au journal ; nouvelle tentative sur 502 ; `retry-after` de 3 s accepté.

**Non lancé, Docker éteint (CA9 reste ouvert)** :
- les 45 fichiers `*.int.test.ts` (`packages/db`, `apps/web`, `apps/jobs`), dont `apps/web/src/auth/auth.int.test.ts`, qui couvre `shouldFail` ;
- tous les tests de `packages/db`, même unitaires : leur préparation exige la base ;
- tous les e2e. Liés au ticket : `pro-connexion` et les autres parcours qui lisent un code dans `FAKE_EMAIL_OUTBOX_DIR`.

### Points d'attention pour la revue
- **`.env.example` non modifié** (consigne : le chef de projet s'en charge). Lignes à ajouter : `EMAIL_MODE=` et `EMAIL_FROM=`. Présence de `RESEND_API_KEY` non vérifiée (fichier non ouvert).
- **Journal** : une ligne par envoi raté, écrite par le client lui-même, car les écrans avalent l'erreur : `[e-mail] envoi impossible à n••••@example.com : QUOTA`. Rien en cas de succès ni entre deux tentatives.
- **Erreur d'origine de `fetch` non jointe** : son message peut citer un en-tête, donc la clé. L'erreur ne dit que « délai dépassé », « injoignable » ou le statut HTTP.
- **`SANDBOX_RECIPIENT`** se reconnaît au texte anglais du 403 : Resend donne le même `name` (`validation_error`) à d'autres refus. Si ce texte change, la cause devient `REJECTED`.
- **Sans nouvelle tentative** : 429 sans nom connu et autres 5xx → `UNAVAILABLE` ; autres 409 et autres 4xx → `REJECTED`. (Les 409 « en cours », 502 et 504, d'abord dans ce cas, sont retentés depuis le CA3 modifié, ci-dessous.)
- **`retry-after` de 3 s ou plus, ou illisible** : attente normale (0,5 s ou 1,5 s).
- **Durée au pire** : environ 32 s (3 × 10 s + 2 s) avant « réessayez », si Resend ne répond pas du tout.
- **Réglage manquant en mode `real`** : l'erreur arrive à la première action qui demande le service d'e-mail, pas au démarrage du site (contrôle de démarrage : 028-a).
- **Valeur inconnue d'`EMAIL_MODE`** non recopiée dans l'erreur, à la différence de `WHATSAPP_MODE` : une clé collée dans le mauvais champ ne finit pas dans le journal.

### Après la revue : CA3 modifié (24/12/2026)
- `resend-email-sender.ts` : 409 `concurrent_idempotent_requests`, 502 et 504 sont retentés, avec la même clé d'idempotence. Un 409 « en cours » jusqu'à la troisième tentative donne `UNAVAILABLE`.
- Tests : ces trois cas retentés ; `invalid_idempotent_request` (déjà présent), 409 sans nom et 501 non retentés ; 409 « en cours » jusqu'au bout.
- Contre-épreuves, toutes annulées : ancienne liste de statuts (4 échecs), tout 409 retenté (2), tout 5xx retenté (1), `EMAIL_MODE` absent des serveurs e2e (1).
- **e2e, jamais de vrai e-mail** : `EMAIL_MODE: "fake"` dans `serverEnvironment` de `e2e/playwright.config.ts` (le site lit `.env.local`, un poste réglé sur `real` aurait envoyé de vrais e-mails) ; garde `tests/e2e-fake-email.test.ts`.
- **Tests d'intégration** : aucun ne peut appeler Resend. Imports suivis de proche en proche depuis les 45 fichiers `*.int.test.ts` : aucun n'atteint `apps/web/src/auth/server.ts`, seul endroit qui lit `EMAIL_MODE` ; ils créent eux-mêmes un `FakeEmailSender`.
- Relancé : format, lint et types verts ; tests unitaires verts : racine 96, `domain` 580, `i18n` 219, `integrations` 213, `web` 1135, `jobs` 25. Docker éteint : intégration, `packages/db` et e2e non lancés (CA9, par la CI).

## Revue + QA (24/12/2026)

**Verdict : verte**, sous réserve de la CI de la PR (CA9). Le code suit CA1 à CA8 à la lettre ; aucun bloquant. Un point important à trancher sur la liste des nouvelles tentatives du CA3.

### Suite complète
- `format:check`, `lint`, `typecheck`, `build` : verts.
- Tests unitaires verts, 0 échec : racine 94, `domain` 580, `i18n` 219, `integrations` 209 (207 + 2 ajoutés), `web` 1135, `jobs` 25.
- **Non lancés, Docker éteint** : tests d'intégration (`*.int.test.ts`), `packages/db` en entier, tous les e2e. Ils tournent dans la CI de la PR, surveillée par le chef de projet.

### Critères d'acceptation
- CA1 : ✅ test « adresse, en-têtes et corps » ; documentation Resend non relue par la QA (aucun appel réseau dans cette passe) : la date et les adresses notées par le développeur font foi.
- CA2 : ✅ `create-email-sender.test.ts` et `server.test.ts` (dossier de dépôt compris) ; aucune valeur dans les erreurs.
- CA3 : ✅ 10 s, 0,5 s puis 1,5 s, 3 tentatives, `retry-after` de 0 à moins de 3 s ; contre-épreuves.
- CA4 : ✅ un cas par statut et par quota ; contre-épreuve.
- CA5 : ✅ même clé après refus, coupure et délai dépassé (dernier cas ajouté par la QA) ; clé différente d'un message à l'autre.
- CA6 : ✅ quatre causes ; les écrans attrapent toute erreur et gardent `sendFailed` / `SEND_FAILED` (lecture de `login-flow.ts` et `attach-proven-email.ts`).
- CA7 : ✅ journal et erreurs sans clé, adresse, objet ni code, même si l'erreur de `fetch` ou la réponse de Resend les cite ; journal par défaut vérifié (ajout QA).
- CA8 : ✅ aucun appel de `fetch`.
- CA9 : ⚠️ à confirmer par la CI (intégration et e2e).

### Conditions de vérification
- Service indisponible, délai dépassé, erreur : ✅ en unitaire. Thèmes, police, petit écran : sans objet (aucun écran touché).

### Revue de code
Bloquant :
- (aucun)

Important (ne bloque pas la fusion, `EMAIL_MODE` n'étant posé nulle part ; **à trancher avant le ticket 012**) :
- `resend-email-sender.ts`, `canRetry` — **502, 504 et 409 `concurrent_idempotent_requests` devraient être retentés.** La clé d'idempotence écarte le double envoi, et 502/504 sont des pannes passagères au même titre que 500 et 503. Le 409 est le cas le plus gênant : après un délai dépassé, si Resend traite encore la première demande, la 2e tentative reçoit ce 409 et l'envoi est déclaré raté tout de suite, alors que l'e-mail peut arriver. La personne redemande un code, et celui du premier e-mail ne marche plus. Non corrigé par la QA : le CA3 dit « seulement » et donne une liste fermée. Proposition à l'architecte : ajouter ces trois cas au CA3 (une condition et trois lignes de test). Le 429 sans nom connu peut rester sans nouvelle tentative : rien ne dit s'il s'agit du débit ou d'un quota.

Mineur :
- **Attente de 32 s au pire** : acceptable. Elle découle du CA3 (3 × 10 s + 2 s) et suppose que Resend ne réponde à aucune des trois tentatives. L'écran montre « Envoi du code… » et bloque le second appui ; aucune transaction de base n'est ouverte pendant l'attente ; un code parti à la dernière tentative reste valable plus de 4 minutes sur 5. C'est long sans autre message : à juger à l'essai réel (012), en baissant au besoin le délai par tentative (`timeoutMs` existe déjà).
- Une clé contenant un caractère interdit dans un en-tête fait échouer `fetch` avant tout envoi : le journal dit `UNAVAILABLE`, pas `REJECTED`. À savoir en cas de mauvais copier-coller au 012.
- `SANDBOX_RECIPIENT` dépend du texte anglais de Resend (déjà signalé par le développeur) : à confirmer sur un vrai 403 au 012.

### Petites corrections faites par la QA (commit séparé)
- Aucune dans le code.

### Tests ajoutés par la QA
- « CA3, CA5 : délai dépassé, puis accepté, avec la même clé d'idempotence ».
- « CA7 : sans journal fourni, seule la ligne masquée part dans le journal d'erreurs du serveur ».
- `docs/tests.md` : cas de test du ticket.

### Contre-épreuves
Sept mutations temporaires de `resend-email-sender.ts`, chacune fait échouer au moins un test, toutes annulées (`git diff` vide) : clé tirée à chaque tentative (5 échecs) ; adresse non masquée (1) ; délai jamais déclenché (1) ; nouvelle tentative sur tout refus (11) ; adresse `.invalid` envoyée (1) ; délai dépassé sans nouvelle tentative (2) ; réglages joints au journal par défaut (1).

### Non vérifié
- Intégration, `packages/db` et e2e (voir plus haut).
- `.env.example` : non ouvert ; `EMAIL_MODE=` et `EMAIL_FROM=` restent à y ajouter (chef de projet).
- Envoi réel et réponses réelles de Resend (ticket 012).

## Recette PO (JJ/MM/AAAA)

## PR

PR #121 vers `develop`, ouverte le 2026-12-24.

Changements faits après la passe de la QA (nouvelles tentatives sur 409 « en cours », 502 et 504 ; `EMAIL_MODE` fixé à `fake` dans les tests de bout en bout) : relus par le chef de projet le 2026-12-24, conformes au CA3 modifié par l'architecte. Fusion quand la CI est verte (décision 48).
