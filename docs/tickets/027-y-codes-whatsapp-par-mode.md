# Ticket 027-y — Codes de connexion WhatsApp envoyés par le client choisi par WHATSAPP_MODE

- **Statut** : terminé, PR #122
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : aucune
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture parties 8.1, 9 ; ADR 004, 005
- **Recette PO** : sans objet
- **Branche** : `feature/027-y-codes-whatsapp-par-mode`

## Besoin (porteur)
« Code reçu sur WhatsApp pour le client. Ni mot de passe ni SMS » (décision 17.7).

## Objectif
Les codes de connexion partent par le même réglage que les rappels : `WHATSAPP_MODE=real` les envoie vraiment, sinon le faux. Aujourd'hui le site utilise un faux codé en dur, même en mode réel.

## Périmètre
`getAuthCodeWhatsAppClient()` passe par `createWhatsAppClient` avec `WHATSAPP_MODE`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` et les options du faux actuel (dossier `FAKE_WHATSAPP_OUTBOX_DIR`, préfixe d'identifiant).

## Fichiers concernés
- `apps/web/src/server/whatsapp/auth-code-whatsapp-client.ts` et un `.test.ts` (nouveau)
- `apps/web/src/auth-code/whatsapp-code-services.ts` (commentaire seulement)
- `packages/integrations/src/whatsapp/cloud-api-whatsapp-client.test.ts` (corps envoyé pour `code_connexion`)
- Modèle à suivre : `apps/jobs/src/index.ts`, qui choisit déjà son client ainsi

## Critères d'acceptation
- [ ] CA1 : `WHATSAPP_MODE` absent ou `fake` → faux, même dossier de dépôt ; les tests de bout en bout ne changent pas.
- [x] CA2 : `real` avec les deux clés → vrai client.
- [x] CA3 : `real` sans clé → erreur au premier usage qui nomme le réglage manquant, jamais une valeur ; une page qui n'envoie pas de code s'affiche normalement. Valeur inconnue → erreur claire.
- [x] CA4 : corps envoyé pour `code_connexion` : code en paramètre du corps, puis bouton `sub_type: "url"`, `index: "0"`, même code.
- [x] CA5 : ni code, ni numéro complet, ni jeton dans le journal, y compris quand Meta répond une erreur.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
Unitaires de `getAuthCodeWhatsAppClient` pour chaque mode (l'environnement est rendu tel quel après chaque test) ; unitaire du corps exact ; `fetch` simulé, aucun réseau.

## Sécurité
Tant que `CLIENT_ACCOUNT_VISIBLE` et `PRO_WHATSAPP_LOGIN_VISIBLE` sont éteints, aucun chemin n'envoie de code : le vérifier pour les cinq appelants (connexion du client, ajout du numéro, connexion du professionnel, profil, réglages WhatsApp). Le plafond `WA_AUTH_DAILY_CAP` et les limites par adresse IP restent appliqués avant l'envoi.

## Changement visible
Non. Aucune capture. Aucun effet sur la recette : `WHATSAPP_MODE` n'y est pas `real`.

## Travail en parallèle
Aucun autre ticket du lot ne touche ces fichiers. 021-y écrit ses tests dans des fichiers à part.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : échec d'envoi → message existant
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun nouveau texte.

## Hors périmètre
- Dépôt et acceptation du modèle `code_connexion`, allumage, essai réel (027-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : sous-ticket créé au tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`. La forme de l'envoi suit la documentation Meta des modèles « Copier le code », lue ce jour ; à confirmer par l'aperçu de Meta au 027-z.
- 2026-12-24, chef de projet, après le rapport du développeur, trois compléments avant la PR : (1) `createWhatsAppClient` nomme seulement la ou les clés réellement manquantes, et signale un `WHATSAPP_MODE` inconnu sans recopier sa valeur (CA3, « jamais une valeur ») ; (2) un envoi de code refusé par Meta écrit au journal `kind` et `metaCode` uniquement ; (3) `docs/deploiement.md` dit l'effet de `WHATSAPP_MODE=real` sur les codes de connexion.

## Réalisation (développeur, 24/12/2026)
`getAuthCodeWhatsAppClient()` passe par `createWhatsAppClient`, avec les mêmes trois réglages que la tâche des rappels et les options du faux inchangées (dossier de dépôt, préfixe d'identifiant propre au processus). Le client est toujours créé au premier usage et partagé par le processus ; une erreur de réglage n'est pas gardée.

### Fichiers modifiés
- `apps/web/src/server/whatsapp/auth-code-whatsapp-client.ts` : choix du client.
- `apps/web/src/server/whatsapp/auth-code-whatsapp-client.test.ts` (nouveau) : CA1 à CA5, limites avant l'envoi.
- `apps/web/src/server/whatsapp/auth-code-senders-hidden.test.ts` (nouveau, en plus de la liste de la fiche) : interrupteurs éteints et `WHATSAPP_MODE=real`, aucun des cinq appelants ne crée le client ni n'appelle le réseau.
- `apps/web/src/auth-code/whatsapp-code-services.ts` : envoi refusé → une ligne au journal, « Code WhatsApp non envoyé. », avec `kind` et `metaCode` seulement (complément 2).
- `packages/integrations/src/whatsapp/create-whatsapp-client.ts` et son test : erreurs de réglage sans valeur (complément 1). `apps/jobs` utilise la même fonction ; aucun de ses tests ne lisait ces messages.
- `docs/deploiement.md` : ligne `WHATSAPP_MODE` (complément 3).
- `packages/integrations/src/whatsapp/cloud-api-whatsapp-client.test.ts` : corps exact de `code_connexion`, fr et ar.

### Comment tester
- `pnpm --filter @rdv/web test server/whatsapp/auth-code` (27 tests) ; `pnpm --filter @rdv/integrations test cloud-api`.
- **Passé le 24/12/2026** : `format:check`, `lint`, `typecheck`, `build` ; tests sans base : racine 94, domain 580, integrations 171, i18n 219, web 1160, jobs 25, tous verts (chiffres après les compléments et la fusion de `develop`).
- **NON LANCÉ, Docker éteint sur le poste** : les 45 fichiers `*.int.test.ts` et les 8 fichiers de tests unitaires de `@rdv/db` (sa préparation commune ouvre la base) ; en particulier `whatsapp-code.int.test.ts`, `pro-whatsapp-login.int.test.ts`, `phone-proof.int.test.ts` ; et **tous les tests de bout en bout**, y compris la connexion par code WhatsApp. CA6 reste donc ouvert, et la partie « bout en bout » de CA1 n'est vérifiée que par les tests unitaires du faux et de son dossier de dépôt.
- Contre-épreuves : garde d'interrupteur retirée pour chacun des cinq appelants → 2 tests rouges à chaque fois ; erreur d'envoi écrite entière au journal → test CA5 rouge. Compléments : message ou numéro ajouté à la ligne du journal, ligne supprimée → 4 tests rouges à chaque fois ; deux clés toujours citées, valeur du mode recopiée → 1 test rouge chacune. Mutations annulées.

### Points d'attention pour la revue
- CA3 : l'erreur de réglage sort à l'appel de `getAuthCodeWhatsAppClient()`, donc dans l'action du formulaire (page d'erreur, cause au journal), avant tout code créé ou compteur consommé. Elle touche toutes les étapes de cette action (« Changer de numéro », vérification du code), pas seulement l'envoi. Aucune page n'appelle cette fonction à l'affichage (recherche dans le code : cinq actions seulement).
- Complément 1 : le message nomme la ou les clés qui manquent, et elles seules ; un mode inconnu est signalé sans sa valeur. Vaut aussi pour la tâche des rappels.
- Complément 2 : la ligne sort pour toute `WhatsAppSendError`, donc aussi pour une panne réseau (`UNAVAILABLE`, sans `metaCode`). Elle est écrite dans le service commun aux cinq appelants. Un numéro sans WhatsApp (131026) y figure aussi, sans le numéro.
- Complément 3 : `docs/deploiement.md` dit que `real` sur le site envoie vraiment les codes dès qu'un des deux interrupteurs est allumé.

## Revue + QA (24/12/2026)

**Verdict : verte**, sous réserve de la CI de la PR (intégration et bout en bout, CA6), surveillée par le chef de projet. Aucun bloquant ; un défaut important, corrigé dans la passe.

### Suite
- Passé sur le poste : `format:check`, `lint`, `typecheck`, `build` ; tests sans base : racine 96, domain 580, integrations 171, i18n 219, web 1160, jobs 25, 0 échec.
- **Non lancé, Docker éteint** : les `*.int.test.ts`, les tests de `@rdv/db` et tous les tests de bout en bout. Ils tournent dans la CI de la PR ; la fusion attend leur résultat.

### Critères d'acceptation
- CA1 : ⚠️ faux, dossier de dépôt et préfixe vérifiés par les tests unitaires (mode absent, vide, `fake`) ; bout en bout par la CI.
- CA2 : ✅ test unitaire (vrai client, avec les deux clés posées, un seul par processus).
- CA3 : ✅ tests unitaires (message exact, aucune valeur) ; lecture : `getAuthCodeWhatsAppClient` n'est appelé que par cinq actions, par aucune page.
- CA4 : ✅ corps exact testé, fr et ar, et de l'action jusqu'à `fetch`. Conforme à la forme décrite par la fiche ; aperçu réel de Meta au 027-z.
- CA5 : ✅ une seule ligne, `kind` et `metaCode` ; la cause gardée par une panne réseau n'est écrite nulle part. Le faux masque le numéro et n'écrit pas le code.
- CA6 : ⚠️ partiel, voir « Suite ».

### Sécurité
- Interrupteurs éteints : les cinq actions relisent le leur avant de créer le client ; vérifié par lecture et par test, avec `WHATSAPP_MODE=real`.
- Limites par adresse IP et par numéro, puis plafonds, avant la création du code et l'envoi, dans les deux moteurs (`runWhatsAppCodeStep`, `attachProvenPhone`).

### Conditions de vérification
- Échec d'envoi : ✅ messages existants. Thème, police, petit écran : sans objet (aucun changement visible).

### Revue de code
Bloquant : (aucun)
Important :
- `e2e/playwright.config.ts` — les serveurs des tests ne fixaient pas `WHATSAPP_MODE`. Sans effet tant que le faux était codé en dur ; avec ce ticket, un `.env.local` réglé sur `real` aurait fait partir de vrais messages pendant les tests de bout en bout. **Corrigé.**
Mineur :
- `whatsapp-code-services.ts` : une erreur d'envoi qui n'est pas une `WhatsAppSendError` donne « envoi impossible » sans ligne au journal. Comportement d'avant le ticket, laissé tel quel.

### Petites corrections faites par la QA (commit séparé)
- `WHATSAPP_MODE: "fake"` dans l'environnement commun des serveurs de test.

### Tests ajoutés par la QA
- `tests/e2e-fake-whatsapp.test.ts` : le mode est fixé à `fake`, aucun serveur ne le change, tous reprennent l'environnement commun.

### Contre-épreuves
Toutes annulées, `git diff` vide ensuite.
- Message de l'erreur ajouté au journal → 4 tests rouges.
- Refus du plafond ignoré → 1 rouge.
- Garde `CLIENT_ACCOUNT_VISIBLE` retirée de la connexion du client → 2 rouges (les quatre autres appelants : contre-épreuves du développeur, non refaites).
- `sub_type` changé en `copy_code` → 1 rouge (web), 3 (integrations).
- Mode des serveurs de test absent, puis `real` → 1 rouge chaque fois.

### Non vérifié
- Intégration et bout en bout sur le poste ; envoi réel et acceptation du modèle par Meta (027-z).

## Recette PO (JJ/MM/AAAA)

## PR

PR #122 vers `develop`, ouverte le 2026-12-24. Fusion quand la CI est verte (décision 48).
