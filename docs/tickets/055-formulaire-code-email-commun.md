# Ticket 055 — Un seul formulaire « adresse puis code e-mail »

- **Statut** : en revue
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
- [ ] CA3 : tests existants (unitaires, Playwright `ajouter-adresse`, `compte-client-email`, `compte-client-connexion`, Chromium et WebKit, axe) verts sans changer leurs attentes ; suite complète verte. (`pnpm check` et e2e ciblés verts ; suite e2e complète non lancée, voir « Réalisation »)
- [ ] CA4 : captures avant/après identiques sur les deux écrans (téléphone, 320 px à 200 %, fr et ar) ; une différence visible est signalée au PO avant la PR.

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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
