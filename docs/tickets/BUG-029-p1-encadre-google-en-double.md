# BUG-029 — P1 : l'encadré d'erreur de Google existe dans les deux formulaires (e-mail et WhatsApp)

- **Statut** : corrigé, PR #117
- **Gravité** : mineure (accessibilité et cohérence avec C6 ; seulement avec `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, les clés Google posées, et après un retour de Google en erreur)
- **Trouvé le** : 23/12/2026, par revue (signalé au chef de projet) ; confirmé par le PO en lecture de code le 23/12/2026
- **Tickets liés** : 013 (bloc Google de P1), 040-b (deux formulaires de P1), 027-g (même défaut corrigé sur C6 à sa revue + QA), BUG-026 (corrigé dans la même branche)
- **Branche** : `fix/BUG-026-google-etat-perdu` (corrigé avec BUG-026)

## Étapes pour reproduire
1. Avec les clés Google et `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, ouvrir P1 (`/pro/connexion`), appuyer sur « Continuer avec Google », puis annuler chez Google (ou ouvrir directement `/pro/connexion?error=access_denied`).
2. Sur P1, regarder le formulaire e-mail affiché : un encadré « La connexion avec Google n'a pas abouti… ».
3. Appuyer sur « Recevoir plutôt un code sur WhatsApp » (bascule vers le formulaire WhatsApp), avec ou sans lecteur d'écran.

## Attendu
D'après la maquette `docs/design/maquettes/p1-connexion.md` (état 3f, critère 7 : « retour sur P1 avec le message `proLogin.error.googleCancelled` ») et le ticket 013 (encadré au-dessus du bouton « Continuer avec Google ») :
- **Un seul encadré** dans la page, au-dessus du bouton « Continuer avec Google » **du formulaire affiché à l'arrivée** (e-mail par défaut, WhatsApp avec `?moyen=whatsapp`).
- Il n'est **pas recopié** dans le formulaire caché : après une bascule, l'autre formulaire s'affiche sans encadré, et un lecteur d'écran ne l'annonce pas une seconde fois. Même règle que C6 (027-g, `client-login-methods.tsx`, `headingNotice`), pour que les deux écrans de connexion se comportent pareil.
- Textes inchangés : `proLogin.error.googleCancelled` ou `proAccount.deletionInProgress` selon le cas. Aucun texte nouveau.
- Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` éteint (un seul formulaire, `LoginForm`) : inchangé, déjà un seul encadré.

## Obtenu
Lecture de code, non reproduit dans un navigateur. `apps/web/src/app/(app)/(produit)/pro/connexion/page.tsx` construit `googleLead` (encadré d'erreur `Message variant="error"`, donc `role="alert"`, puis bouton Google et « ou ») et le passe à `ProLoginMethods` (`lead`). `pro-login-methods.tsx` le donne aux **deux** formulaires (`emailStepLead={lead}` et `phoneStepLead={lead}`). Le formulaire caché porte `hidden` : visuellement un seul encadré à la fois, mais :
- l'encadré est deux fois dans le HTML ;
- à la bascule, le second encadré `role="alert"` devient visible et peut être annoncé une seconde fois par le lecteur d'écran ;
- l'erreur réapparaît dans l'autre formulaire, alors que C6 ne la montre qu'avec le formulaire d'arrivée.

## Piste
Faire comme C6 (027-g) : séparer l'encadré du bloc Google. La page passe l'encadré à part (par ex. `leadNotice`), et `ProLoginMethods` ne le rend qu'avec le formulaire de `initialMethod` (au-dessus du bouton Google) ; le bouton Google et « ou » restent dans les deux formulaires. Le chemin sans WhatsApp (`LoginForm` seul) garde l'encadré au-dessus du bouton.

Test qui doit échouer avant la correction : rendu statique de `ProLoginMethods` (comme `client-login-methods.test.tsx`) avec un encadré `role="alert"`, pour `initialMethod` `email` puis `whatsapp` → exactement **un** `role="alert"`, placé dans le formulaire d'arrivée ; sans erreur, aucun. Le bouton « Continuer avec Google » reste présent dans les deux formulaires.

## Correction
Faite le 2026-12-23 avec BUG-026 (même branche), comme C6 (027-g, `headingNotice`) :
- `pro/connexion/page.tsx` : l'encadré d'erreur de Google (`googleNotice` : `proLogin.error.googleCancelled` ou `proAccount.deletionInProgress`) est séparé du bloc Google (`googleLead` : bouton et « ou »). Avec `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, il est passé à part (`leadNotice`) ; éteint (`LoginForm` seul), il reste au-dessus du bouton Google, comme avant. Textes inchangés.
- `pro/connexion/pro-login-methods.tsx` : nouvelle propriété `leadNotice`, rendue une seule fois, avec le formulaire de `initialMethod`, au-dessus de `lead` ; le bouton Google et « ou » restent dans les deux formulaires.

## Tests
- **Échoue avant la correction** : `pro-login-methods.test.tsx` (nouveau, rendu statique), avec l'encadré passé dans `lead` comme le faisait la page : `expected 2 to be 1` pour l'arrivée e-mail et WhatsApp. Après : 3/3 verts (un seul `role="alert"`, dans le formulaire d'arrivée et au-dessus de son bouton Google ; aucun sans erreur ; bouton Google présent deux fois).
- e2e `@pro-whatsapp-on` (`e2e/tests/connexion-google-origine.spec.ts`) : `/pro/connexion?error=access_denied` → un seul `role="alert"` dans la page ; bascule vers WhatsApp → aucun encadré visible, bouton Google visible ; retour à l'e-mail → l'encadré du départ ; `?moyen=whatsapp&error=access_denied` → un seul encadré, au-dessus du bouton Google.
- Captures avant/après (fr et ar, 360 px et ordinateur) : `e2e/tests/captures-bug026.spec.ts` (série `bug029-…`), hors du dépôt, transmises au chef de projet. Avant : après la bascule vers WhatsApp, l'encadré réapparaît au-dessus du bouton Google ; après : plus d'encadré dans le formulaire WhatsApp.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test pro-login-methods.test.tsx` (nouveau), puis les e2e de P1 (`tests/pro-connexion.spec.ts`).
- Sur l'appareil de test : avec les clés Google et WhatsApp allumé, ouvrir `/pro/connexion?error=access_denied` → un encadré au-dessus de « Continuer avec Google » ; basculer sur WhatsApp → pas d'encadré ; revenir sur l'e-mail → l'encadré du départ. Même chose en arabe et avec `?moyen=whatsapp`. Sans clés Google : « Non vérifié sur appareil », le test unitaire fait foi.

## Fichiers modifiés
- `apps/web/src/app/(app)/(produit)/pro/connexion/page.tsx`
- `apps/web/src/app/(app)/(produit)/pro/connexion/pro-login-methods.tsx`
- `apps/web/src/app/(app)/(produit)/pro/connexion/pro-login-methods.test.tsx` (nouveau)
- `e2e/tests/connexion-google-origine.spec.ts` (partagé avec BUG-026)

Non vérifié sur appareil (pas de clés Google réelles) : le test unitaire et l'e2e font foi.

## Revue + QA (23/12/2026)

**Verdict : vert.** Un seul encadré d'erreur de Google sur P1, avec le formulaire d'arrivée, comme C6. Passe commune avec BUG-026 (suite complète et détails dans sa fiche).

### Suite complète
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` verts ; `pnpm test` : 2 771 réussis, 0 échec ; e2e ciblés (dont `connexion-google-origine` `@pro-whatsapp-on` et `pro-connexion`) : 420 réussis, 1 échec hors périmètre (BUG-025, voir fiche BUG-026).

### Critères (partie « Attendu »)
- Un seul encadré, au-dessus du bouton Google du formulaire d'arrivée (e-mail, ou WhatsApp avec `?moyen=whatsapp`) : ✅ `pro-login-methods.test.tsx` (3/3) + e2e (un seul `role="alert"` dans `main`, placé avant le bouton Google).
- Pas recopié dans le formulaire caché ; rien après la bascule ; de retour sur l'e-mail, l'encadré du départ : ✅ e2e.
- Textes inchangés (`proLogin.error.googleCancelled`, `proAccount.deletionInProgress`) : ✅ lecture du diff (même `Message`, mêmes clés).
- WhatsApp éteint (`LoginForm` seul) : ✅ encadré puis bloc Google dans `emailStepLead`, comme avant ; Google éteint : aucun encadré ni bloc (lecture seule : `googleError` n'est calculé que si Google est disponible ; les serveurs e2e ont tous des clés Google factices).

### Revue de code
Bloquant : (aucun). Important : (aucun). Mineur : (aucun).

### Contre-épreuve (jamais committée, `git diff` vide après)
- `leadOf` modifié pour rendre l'encadré dans les deux formulaires → `pro-login-methods.test.tsx` : 2 échecs, `expected 2 to be 1` (arrivée e-mail et WhatsApp).

### Non vérifié
- **Non vérifié sur appareil** (pas de clés Google réelles) ; lecteur d'écran réel non essayé (annonce unique déduite du DOM : un seul `role="alert"`).

## Recette PO (23/12/2026)

**Verdict : accepté.** Recette **sur dossier** (fiche, captures avant/après fr et ar, 360 px et ordinateur) ; non faite sur appareil.

- **Un seul encadré** : à l'arrivée sur P1 (formulaire e-mail), encadré `proLogin.error.googleCancelled` au-dessus de « Continuer avec Google », identique avant et après (fr et ar). Après la bascule vers WhatsApp : « avant », l'encadré réapparaissait ; « après », plus d'encadré, bouton Google et « ou » toujours là. Même comportement que C6. ✅
- **Textes** : inchangés, aucun texte nouveau. ✅
- **Rien d'autre de visible** : seul l'encadré disparaît du formulaire WhatsApp ; mise en page, libellés et ordre des éléments inchangés. ✅

Captures validées par le porteur le 2026-12-23 (« oui je valide »).
