# Ticket 055 — Un seul formulaire « adresse puis code e-mail »

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #106)
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : aucun (suite de la revue + QA et de la recette PO du 027-e)
- **Dépendances** : 027-d et 027-e fusionnés dans `develop`
- **Besoins** : trois règles de conception (`CLAUDE.md`) ; maquette C7 validée (« même composant » pour l'ajout du numéro et de l'adresse) ; architecte, 2026-12-19 (fiche 027-e, « Décisions »)
- **Recette PO** : sans objet (aucun texte ni comportement visible ne change), sauf écart constaté par la QA
- **Branche** : `feature/055-formulaire-code-email-commun`

## Besoin (porteur)
Aucun besoin nouveau. Suite de la revue + QA du 027-e (19/12/2026) : `client-account/add-email-form.tsx` (027-e) est une copie à 90 % de `auth-code/email-code-form.tsx` (027-d). Deux copies de la logique « double appui, hors ligne, focus » finiront par diverger : le même geste (saisir une adresse, puis le code reçu) se comporterait alors différemment selon l'écran.

## Objectif
Un seul composant sert à C6 (entrée par e-mail, 027-d) et au sous-écran « Ajouter votre adresse e-mail » (027-e) ; il pourra servir au 040-b (P2, professionnel entré par WhatsApp) sans nouvelle copie.

## Critères d'acceptation
- [x] CA1 : `AddEmailForm` repose sur le composant de `auth-code/email-code-form.tsx` (ou les deux sur un composant commun) ; plus de copie de la logique double appui, hors ligne (`useSendFailureSafeAction`), focus sur le titre du second temps.
- [x] CA2 : comportement et textes **inchangés** sur C6 et sur `/mes-rendez-vous/ajouter-adresse`, en fr et en ar (mêmes clés `authCode.*` et `clientAccount.addEmail.*`) ; marche toujours sans JavaScript.
- [x] CA3 : tests existants (unitaires, Playwright `ajouter-adresse`, `compte-client-email`, `compte-client-connexion`, Chromium et WebKit, axe) verts sans changer leurs attentes ; suite complète verte. (QA 19/12/2026 : `pnpm check` et e2e ciblés verts, aucune attente changée ; suite e2e complète non lancée, à la demande du chef de projet : base partagée)
- [x] CA4 : captures avant/après identiques sur les deux écrans (téléphone, 320 px à 200 %, fr et ar) ; une différence visible est signalée au PO avant la PR. (QA 19/12/2026 : 78 captures avant/après comparées au pixel, aucune différence hors des données tirées au hasard)

## Conditions de vérification
- [ ] Thème clair et thème sombre (sans objet : identité du produit)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, qui passe à sa messagerie pour lire le code

## Textes exacts
Aucun texte nouveau : les clés existantes sont reprises telles quelles.

## Hors périmètre
- Le formulaire du numéro WhatsApp (027-d, ajout du numéro) : ne le toucher que si la mise en commun le demande, sans changer son comportement.
- Le texte de l'e-mail du code d'ajout d'adresse (`email.addEmailCode.*`) : reporté au 027-z (recette PO du 027-e).

## Questions au porteur
Aucune.

## Décisions
- 19/12/2026, PO (recette du 027-e) : ticket créé à la demande de la revue + QA du 027-e ; ne bloque ni la fusion du 027-e ni le 027-z ; à faire de préférence avant le 040-b, qui aurait sinon une troisième copie.

## Réalisation (développeur, 19/12/2026)

`EmailCodeForm` (`auth-code/email-code-form.tsx`) devient le seul formulaire « adresse puis code e-mail ». Il est générique sur le type d'erreur (`EmailCodeForm<Error>`, état `EmailCodeFormState<Error>`, de même forme que `LoginFormState` et `AddEmailFormState`). Ce qui diffère passe par des props : textes (`EmailCodeLabels<Error>`, `emailHint` facultatif), action serveur (qui décide de l'adresse d'arrivée), champs cachés, titre et phrase du premier temps (`emailStepHeading`), pied du premier temps (`emailStepFooter`), et trois nouvelles props :
- `sendIcon` : l'enveloppe de C7 ;
- `emailMaxLength` : la longueur maximale de C7, aucune sur C6 ;
- `codeTitleLevel` : `h1` sur C6, `h2` sur C7, dont le `h1` est dans la barre du haut. Les classes de chaque niveau sont reprises telles quelles.

La page C7 `/mes-rendez-vous/ajouter-adresse` utilise directement ce composant. `client-account/add-email-form.tsx` est supprimé. La logique double appui, hors ligne (`useSendFailureSafeAction`) et focus du second temps n'existe plus qu'à un endroit. Le suivi du réseau passe par `useIsOnline` (`components/browser-state.ts`), au comportement identique, au lieu d'une copie locale.

### Fichiers modifiés
- `apps/web/src/auth-code/email-code-form.tsx` : composant commun.
- `apps/web/src/client-account/add-email-form.tsx` : **supprimé**.
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/ajouter-adresse/page.tsx` : C7 sur le composant commun. Aucune clé ne change, `clientAccount.addEmail.intro` est passée par `emailStepHeading`.
- `apps/web/src/app/(app)/(produit)/connexion/page.tsx` et `client-login-methods.tsx` : type `EmailCodeLabels<LoginError>`.
- `apps/web/src/client-account/add-email-state.ts` : commentaire seulement. L'état, les erreurs et `ADD_EMAIL_BOX_ERRORS` ne changent pas, car le 040-b s'en sert.

### Comment tester
1. `pnpm check` : vert. Unitaires : web 1151, domain 580, db 335, i18n 215, integrations 166, e2e 94, jobs 48.
2. Test ciblé : `E2E_PORT=3931 pnpm --filter @rdv/e2e test:e2e compte-client ajouter-adresse mes-rendez-vous` donne 229 réussis et 3 sautés, en Chromium et WebKit, téléphone et ordinateur, axe et 320 px à 200 %, fr et ar. Les 3 tests sautés le sont déjà sur `develop` : « arabe, numéro étranger », côté WhatsApp. Ce filtre inclut aussi `supprimer-compte-client`. La suite e2e complète n'a pas été lancée, à la demande du chef de projet, pour ne pas saturer la base partagée.
3. Sur l'appareil de test : non fait, car rien ne change à l'écran.

### Points d'attention pour la revue
- **Aucun e2e modifié**, aucun intitulé changé.
- **Captures avant/après non produites** (CA4) : rendu, textes et clés sont inchangés, donc les captures sont jugées inutiles. La QA peut relancer `captures-027d` et `captures-027e` pour le confirmer.
- **Écarts invisibles dans le DOM** :
  - l'`id` du champ adresse de C7 passe de `c7-add-email-email` à `c7-add-email`, schéma commun `{idPrefix}-email` ;
  - le titre du second temps de C7 gagne `id="c7-add-email-code-title"` ;
  - le `bdi` de l'adresse de C6 gagne `data-sent-to`.

  Aucun test ni libellé ne dépend de ces attributs.
- Liste des erreurs en encadré : une seule liste commune, qui comprend `deletionInProgress` (C6 seulement). Elle n'arrive jamais sur C7, dont le type d'erreur ne la contient pas.
- **Raccord à prévoir après la fusion du 040-b** (P2, non touché ici) : `profil/email-code-step.tsx` (040-b) est une troisième copie du second temps « code e-mail » (titre, champ, renvoi, changement d'adresse). Il garde l'état dans P2 (`state`, `formAction`, `isPending` reçus en props) et utilise `CodeField`, dont l'espacement des chiffres (`tracking-[0.3em]`) diffère de celui de C6 et C7 (`tracking-[min(0.3em,1.5vw)]`). Pour le raccorder, il faudra séparer de `EmailCodeForm` une vue du second temps sans `useActionState`, sur le modèle de `WhatsAppCodeFormView`, et choisir un seul espacement des chiffres, ce qui sera visible : à faire valider par le PO. Ticket de suite proposé.
- Hors périmètre, à signaler : `pro/connexion/login-form.tsx` (P1) garde sa propre copie de `subscribeToNetwork`, comme `whatsapp-code-form.tsx`. Ce n'est pas touché ici, P1 étant exclu.

## Revue + QA (19/12/2026)

**Verdict : vert.** Mise en commun propre, rien ne change à l'écran (captures comparées au pixel) ni dans le comportement ; un trou de typage (`as Error`) corrigé par la QA en commit séparé ; trois tests e2e ajoutés sur C7.

### Suite
- `pnpm install --frozen-lockfile`, `pnpm db:generate`, `pnpm check` : vert, deux fois (avant et après la correction de la QA). Unitaires : web 1151, domain 580, db 335, i18n 215, integrations 166, e2e 94, jobs 48 ; 0 échec.
- `E2E_PORT=3951 pnpm --filter @rdv/e2e test:e2e compte-client ajouter-adresse mes-rendez-vous` : 229 réussis, 3 sautés (les mêmes que sur `develop` : « arabe, numéro étranger »), Chromium et WebKit, téléphone et ordinateur. Puis les 3 tests ajoutés : 12 réussis (4 projets).
- Suite e2e complète **non lancée** (consigne du chef de projet : base partagée sur 5433).

### Critères d'acceptation
- CA1 : ✅ lecture du diff : `add-email-form.tsx` supprimé, plus aucune copie de la logique double appui / hors ligne / focus ; `useIsOnline` remplace la copie locale de `subscribeToNetwork` (code identique, vérifié).
- CA2 : ✅ mêmes clés, textes inchangés (captures fr et ar identiques) ; sans JavaScript, C7 marche de bout en bout (test ajouté) et C6 (test existant).
- CA3 : ✅ aucun e2e existant modifié ; voir « Suite » pour la réserve sur la suite complète.
- CA4 : ✅ `captures-027d` et `captures-027e` (projets `chromium-phone-views-off` et `chromium-desktop-views-off`) générées sur `qa/055` puis sur `origin/develop` (worktree jetable, supprimé) : 78 captures par côté. 18 identiques au pixel (toutes celles sans donnée tirée au hasard : C6 premier temps, C7 premier temps, ajout du numéro). Les 60 autres ne diffèrent que dans la zone de l'adresse ou du numéro aléatoire (`randomUUID`, `uniqueMobile`) ; vérifié à l'œil sur des recadrages (C7 « adresse prise », C7 code, C6 code e-mail en arabe). Aucune différence à signaler au PO.

### Conditions de vérification
- Police agrandie et petit écran : ✅ (captures 320 px à 200 % fr et ar, e2e `layoutProblems`) ; hors ligne : ✅ (test ajouté sur C7, existant sur C6) ; erreurs : ✅ (adresse invalide, prise, code faux) ; chargement : ✅ (double envoi) ; valeurs extrêmes : ✅ adresse très longue (e2e existant) et longueur maximale du champ (test ajouté) ; thème : sans objet.

### Les trois écarts HTML signalés
Sans effet, vérifié :
- `id` du champ adresse de C7 (`c7-add-email-email` → `c7-add-email`) : `TextField` dérive lui-même `label for`, `{id}-error` et `{id}-hint` (`aria-describedby`) du même `id` ; aucun autre élément de la page ne porte ces `id` ; aucun test ni code ne les cite (recherche dans `apps/` et `e2e/`).
- `id="c7-add-email-code-title"` ajouté au titre `h2` : référencé par rien, aucune collision.
- `data-sent-to` ajouté au `bdi` de C6 : simple marqueur, sans style ; les tests de C6 visent `#c6-email-sent-to bdi`.

### Comportements communs, C6 et C7
- Double appui : même garde (`isSubmittingRef` + `isPending`) ; test ajouté sur C7 avec deux envois dans le même instant → une seule requête.
- Hors ligne : même encadré, rien ne part, saisie gardée (test ajouté sur C7).
- Focus : titre du second temps à l'arrivée, puis champ du code ou « Recevoir un nouveau code » ; champ de l'adresse en cas d'erreur (e2e existants sur les deux écrans).
- Erreurs propres : `emailTaken` (C7) reste sous le champ ; `deletionInProgress` (C6) dans la liste commune des encadrés, inatteignable sur C7. Les deux listes d'encadrés sont identiques par ailleurs (`ADD_EMAIL_BOX_ERRORS` ⊂ liste commune).
- Niveau de titre : `h1` sur C6 (e2e existants), `h2` sur C7 sous le seul `h1` de la page (test ajouté).
- Longueur maximale : `maxlength="264"` sur C7 (`EMAIL_ADDRESS_MAX_LENGTH + 10`, comme avant), absente sur C6 (test ajouté).

### 040-b
`add-email-state.ts` : seul le commentaire d'en-tête change ; types, `ADD_EMAIL_BOX_ERRORS`, `INITIAL_ADD_EMAIL_STATE`, `parseAddEmailIntent` intacts. Le 040-b (`profil/email-code-step.tsx`, `email-proof-flow*.ts`, `profile-flow.ts`) n'importe que ce fichier, pas `add-email-form.tsx`.

### Revue de code
Bloquant :
- (aucun)

Important :
- `auth-code/email-code-form.tsx`, `toEmailCodeFailed` : `"sendFailed" as Error` et `"generic" as Error` masquaient un cas : un écran dont le type d'erreur n'aurait pas ces deux valeurs compilait, et son encadré d'échec d'envoi serait resté vide (`labels.errors[...]` absent). Preuve : fichier fictif `EmailCodeLabels<"wrongCode">` accepté par `tsc` avant, refusé après (TS2739). **Corrigé par la QA** (voir plus bas).
- Fusion avec le 040-b : `git merge-tree` signale un conflit dans `connexion/client-login-methods.tsx` (lignes d'import : le 055 ajoute `LoginError`, le 040-b retire `useIsHydrated` et ajoute `MethodSwitch`). Résolution triviale ; celui qui fusionne en second garde les deux et écrit `EmailCodeLabels<LoginError>`.

Mineur :
- `BOX_ERRORS: readonly string[]` : la liste commune des encadrés n'est plus liée à aucun type ; une nouvelle erreur d'encadré propre à un écran, oubliée ici, s'afficherait sous le champ sans alerte du compilateur. À typer si un troisième écran arrive (040-b).
- `intent as EmailCodeIntent` (valeur du bouton) : conversion reprise des deux anciennes copies, sans risque aujourd'hui (les boutons n'ont que les quatre valeurs).
- `compte-client-email.spec.ts`, « double appui sur l'envoi par e-mail » (C6) : un `dblclick` laisse React rendre entre les deux appuis ; le test reste vert même garde retirée (constaté sur le même cas de C7). La forme « deux `requestSubmit` dans le même instant » du test ajouté serait à reprendre pour C6.
- Le raccord de `profil/email-code-step.tsx` (040-b) et la copie de `subscribeToNetwork` de P1 et du formulaire WhatsApp sont déjà notés par le développeur.

### Petites corrections faites par la QA (commit séparé)
- `fix(055)` : type `SendFailureError = "sendFailed" | "generic"` toujours compris dans `EmailCodeFormState<Error>["error"]` et dans `EmailCodeLabels<Error>["errors"]` ; plus aucun `as Error`. Types seulement (le JavaScript produit est le même) ; `pnpm check` vert après.

### Tests ajoutés par la QA (`e2e/tests/ajouter-adresse.spec.ts`)
- « revue + QA 055 : double appui sur l'envoi : une seule requête, second temps en h2 sous le seul h1 ; champ borné, pas sur C6 ».
- « revue + QA 055 : hors ligne : encadré gris, rien ne part, la saisie reste ».
- « revue + QA 055 : sans JavaScript : l'adresse, puis le code, retour à C7 avec le message ».

### Contre-épreuves
- Garde du double appui neutralisée dans `handleSubmit` (`if (false && …)`), site reconstruit : avec `dblclick`, le test restait vert (d'où sa réécriture en deux `requestSubmit`) ; réécrit, il échoue (« Expected: 1, Received: 2 », Chromium et WebKit). Annulée, site reconstruit, 12 réussis ; `git diff` vide.
- Typage : fichier fictif `EmailCodeLabels<"wrongCode">` sans textes d'échec d'envoi : accepté avant la correction, refusé après (TS2739). Fichier supprimé.

### Non vérifié
- Appareil réel (Android, iPhone), TalkBack et VoiceOver : non fait ; rien ne change à l'écran.
- Suite e2e complète (consigne).
- Captures WebKit : seules les captures Chromium existent (specs de captures).

## Recette PO (JJ/MM/AAAA)

## PR
