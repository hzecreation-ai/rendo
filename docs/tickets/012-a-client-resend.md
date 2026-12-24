# Ticket 012-a — Client Resend réel, choisi par EMAIL_MODE

- **Statut** : en revue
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
- [x] CA3 : délai de 10 s par tentative ; 3 tentatives au plus, espacées de 0,5 s puis 1,5 s (ou de `retry-after` s'il est inférieur à 3 s), seulement sur réseau coupé, délai dépassé, 429 `rate_limit_exceeded`, 500 et 503.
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
- **Cas non précisés par la fiche**, tous sans nouvelle tentative (lecture stricte du CA3) : 502 et 504, 429 sans nom connu et 409 `concurrent_idempotent_requests` → `UNAVAILABLE` ; autres 4xx → `REJECTED`. Le 409 « en cours » peut suivre un délai dépassé : l'écran dit alors « réessayez » alors que le premier e-mail peut encore arriver.
- **`retry-after` de 3 s ou plus, ou illisible** : attente normale (0,5 s ou 1,5 s).
- **Durée au pire** : environ 32 s (3 × 10 s + 2 s) avant « réessayez », si Resend ne répond pas du tout.
- **Réglage manquant en mode `real`** : l'erreur arrive à la première action qui demande le service d'e-mail, pas au démarrage du site (contrôle de démarrage : 028-a).
- **Valeur inconnue d'`EMAIL_MODE`** non recopiée dans l'erreur, à la différence de `WHATSAPP_MODE` : une clé collée dans le mauvais champ ne finit pas dans le journal.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
