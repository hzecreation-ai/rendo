# BUG-026 — Retour de Google sans état lancé depuis C6 : le client arrive sur P1 (connexion du professionnel)

- **Statut** : à corriger
- **Gravité** : mineure (cas rare : cookie d'état perdu ou expiré, autre navigateur au retour)
- **Trouvé le** : 23/12/2026, par QA du ticket 027-g (point signalé par le développeur)
- **Tickets liés** : 013 (réglage `onAPIError.errorURL`), 027-g
- **Branche** : `fix/BUG-026-google-etat-perdu`

## Étapes pour reproduire
1. Avec les clés Google et `CLIENT_ACCOUNT_VISIBLE` allumé, ouvrir C6 (`/connexion`) et appuyer sur « Continuer avec Google ».
2. Perdre le cookie d'état de Better Auth avant le retour (cookies effacés, retour ouvert dans un autre navigateur, ou état expiré après une longue attente chez Google).
3. Revenir sur `/api/auth/callback/google?code=…&state=…`.

## Attendu
Précisé par le PO le 2026-12-23 (recette du 027-g) :
- Départ depuis C6 → retour sur **C6** (formulaire WhatsApp, `retour` gardé si possible) avec l'encadré `clientLogin.error.googleCancelled` (« La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code sur WhatsApp. »). Aucun texte nouveau.
- Départ depuis P1 → retour sur **P1** avec `proLogin.error.googleCancelled`, comme aujourd'hui.
- Origine inconnue (aucune trace du départ) → P1 comme aujourd'hui, ou la page neutre si l'architecte la retient ; une page neutre demanderait une maquette et des textes (PO), ce qui plaide pour la première piste.
Raison : un client n'a rien à faire sur l'écran de connexion du professionnel ; le message de P1 lui propose un code par e-mail qui le mène hors de son parcours, alors que C6 lui propose WhatsApp (action principale du client).

## Avis PO (23/12/2026)
Gravité **mineure** confirmée : cas rare (cookie d'état perdu ou expiré, autre navigateur au retour), rien n'est créé ni exposé, le client voit un message d'échec et peut revenir sur C6 par le lien de réservation ou « Mes rendez-vous ». Ne bloque ni le 027-g ni le 027-z ; à corriger avant l'ouverture du compte client au pilote si le coût est faible (piste du petit cookie d'origine, sans donnée personnelle). Textes de la fiche : corrects, aucun texte visible nouveau.

## Obtenu
Lecture de code, non reproduit dans un navigateur : `apps/web/src/auth/auth.ts`, `onAPIError: { errorURL: \`${baseURL}${PRO_LOGIN_PATH}\` }`. Sans état, Better Auth ne sait plus quel écran a lancé Google et renvoie sur P1 avec le message « la connexion n'a pas abouti ». Comportement voulu au 013 (seul écran Google à l'époque), devenu inexact depuis que C6 lance aussi Google.

## Piste
Choix à faire par l'architecte, par exemple :
- un petit cookie `rdv_google_from` (`pro` ou `client`, sans donnée personnelle, même durée que l'état) posé par l'action de départ et relu par la route de retour pour choisir P1 ou C6 quand Better Auth renvoie vers `errorURL` ;
- ou `errorURL` vers une page neutre qui propose les deux connexions.
Test qui doit échouer avant la correction : intégration, départ depuis C6 puis retour sans le cookie d'état → l'adresse `Location` doit être C6 (aujourd'hui `/pro/connexion?error=…`).

## Décision de l'architecte (2026-12-23)
**Retenu : le petit cookie d'origine** (piste du PO). Pas de page neutre (maquette et textes en plus pour un cas rare).

### 0. Cas réellement concernés (vérifié dans le code de Better Auth 1.7.30, `dist/oauth2/state.mjs`, `dist/state.mjs`, `dist/api/routes/callback.mjs`, `dist/db/internal-adapter.mjs`)
L'état est rangé **en base** (`storeStateStrategy` = `database`, une ligne `verification` de 10 min) ; le cookie `state` (5 min) ne sert qu'à vérifier que c'est le même navigateur. D'où :
- **Cookie d'état perdu ou expiré, ligne encore en base** (autre navigateur, cookies effacés, 5 à 10 min chez Google, ou ligne expirée mais pas encore nettoyée) : Better Auth lit la ligne et renvoie déjà sur **l'`errorCallbackURL` de l'écran de départ** (C6 avec `retour`). **Pas de défaut** dans ce cas : la fiche le surestimait, et le test proposé dans « Piste » passerait déjà avant la correction.
- **Ligne absente** : seul cas qui tombe sur `onAPIError.errorURL` (P1). Il arrive quand la ligne a été **consommée** (retour rejoué : bouton « précédent », rechargement de l'adresse de retour, double envoi) ou **effacée** après expiration (plus de 10 min chez Google ; Better Auth efface en lot les lignes expirées au plus une fois par minute), ou quand `state` manque dans l'adresse (`state_not_found`), ou adresse de retour illisible (`invalid_callback_request`).
Le cookie d'origine doit donc **survivre à la ligne d'état** (plus de 10 min) : c'est pourquoi sa durée n'est **pas** « celle de l'état ».

### 1. Le cookie
| Attribut | Valeur | Raison |
|---|---|---|
| Nom | `rdv_google_origin` | Convention des cookies du produit (`rdv_booking`, `rdv_client_deleted`, `rdv_login_prefill`) ; **pas** `rendo.*`, réservé à Better Auth (`isAuthCookieName`). |
| Valeur | `pro` ou `client`, **liste fermée** | Jamais une adresse, jamais `retour`, aucune donnée personnelle. Toute autre valeur (vide, `client2`, `/connexion`, `https://…`, encodée…) = origine inconnue. |
| `Path` | `/api/auth/callback/google` (`GOOGLE_CALLBACK_PATH`) | Envoyé seulement au retour de Google, nulle part ailleurs. |
| `Max-Age` | **3600 s** (1 h) | Plus long que la ligne d'état (600 s), sinon il disparaît justement dans le cas à corriger ; court quand même. |
| `HttpOnly` | oui | Aucun script n'en a besoin. |
| `SameSite` | `Lax` | Le retour de Google est une navigation de premier niveau venue d'un autre site : `Lax` l'envoie, `Strict` non. |
| `Secure` | quand l'adresse publique est en `https://` | Même règle que `agendaViewCookieOptions` (pas d'après `NODE_ENV` : WebKit en CI refuse un `Secure` en HTTP). |

Options dans **une seule fonction** (`googleOriginCookieOptions(isSecure)`), lecture dans **une seule** (`parseGoogleOrigin(value): "pro" | "client" | null`), toutes deux dans `auth/google.ts` (sans Next ni réseau, testables seules).

### 2. Où il est posé
Dans les deux actions serveur « Continuer avec Google », juste avant `redirect(...)` : `pro/connexion/actions.ts` pose `pro`, `connexion/actions.ts` (C6) pose `client`. Posé à chaque appui (il remplace le précédent : le dernier départ gagne). Posé même si le départ a échoué (`start_failed`) : sans effet, l'écran de départ s'affiche déjà. L'action C6 ne le pose que là où elle lance Google (interrupteurs du 027-g allumés) ; « introuvable » sinon, comme aujourd'hui.

### 3. Où il est lu : la route de retour, pas une nouvelle page
- `auth.ts` : `onAPIError.errorURL` devient une **adresse repère** : P1 avec un paramètre réservé, `${baseURL}/pro/connexion?origine=inconnue` (constante dans `google.ts`). Si la réécriture ci-dessous ne s'appliquait pas, le navigateur arriverait sur P1 avec le message d'échec, **exactement comme aujourd'hui** (P1 ignore `origine`) : le repli est sûr.
- `google-callback-route.ts` (`routeAuthRequest`, seule porte déjà testée) : après `handle(request)`, si la réponse est une redirection (301/302/303/307/308) dont `Location` a **la même origine que le site, le chemin `/pro/connexion` et `origine=inconnue`**, elle est réécrite :
  - code d'erreur = paramètre `error` de Better Auth, gardé seulement s'il vérifie `^[a-z0-9_]{1,64}$`, sinon `state_mismatch` (l'écran le traduit de toute façon en « n'a pas abouti », `googleLoginErrorOf`) ;
  - origine `client` **et** `isClientGoogleLoginVisible(process.env)` vrai au moment du retour → `Location: /connexion?error=<code>` (C6, formulaire WhatsApp ; `retour` **non gardé** : l'origine est une liste fermée, aucune adresse n'est conservée ; le client arrive sur C7 après connexion, acceptable pour ce cas rare) ;
  - sinon (`pro`, absent, invalide, ou compte client éteint entre-temps) → `Location: /pro/connexion?error=<code>` (le repère `origine` retiré).
  Les `Set-Cookie` de Better Auth (expiration du cookie `state`…) sont **tous gardés** : nouvelle `Response` construite à partir d'une copie des en-têtes, pas une modification en place.
- **Une réponse où l'écran de départ est connu n'est jamais touchée** : l'`errorCallbackURL` de l'état (relative, sans `origine`) l'emporte toujours sur le cookie. Le cookie ne sert que quand Better Auth n'a plus rien.
- **Effacement** : à **chaque** réponse de la route de retour (succès comme échec, réécrite ou non), ajouter un `Set-Cookie` qui efface `rdv_google_origin` (même nom, même `Path`, `Max-Age=0`). Il ne survit pas au retour.
- `route.ts` passe à `routeAuthRequest` ce qu'il faut (`isClientGoogleVisible`, `isSecure`) en paramètres, pour que la fonction reste pure et testée sans `process.env`.

### 4. S'il manque
Cookie absent, expiré, invalide, ou compte client éteint : **P1 avec le message d'échec, comme aujourd'hui** (pas de page neutre). Aucune erreur levée, rien au journal hors du message existant de Better Auth.

### 5. Ce qui ne change pas
Aucun texte d'écran nouveau ; aucun changement de Google Cloud (même adresse de retour) ; ADR 005 inchangé ; état de Better Auth toujours en base ; route `/api/auth/…` toujours fermée sauf le retour de Google.

### 6. Point pour le PO (page « confidentialité »)
La fiche 037 pose la règle « tout cookie de plus ajoute une ligne, relue par le PO » (et la QA y a figé la liste). Ce cookie en ajoute donc une, malgré « aucun texte nouveau » côté écrans. **Recommandation** : une ligne courte, du genre « Pendant une connexion avec Google : l'écran d'où vous êtes parti, gardé une heure au plus. » (fr et ar à fixer par le PO), et le cookie ajouté à la liste des cookies de `docs/architecture.md` (même forme que `rdv_login_prefill`, par l'architecte). Si le PO préfère s'en passer, il le note ici et daté.

### Réponse du PO (2026-12-23) : **avec une ligne**
Raisons : la page dit « Rendo n'utilise que les cookies nécessaires » et liste chacun d'eux ; `rdv_google_origin` est posé par notre code (pas par Better Auth, contrairement à `rendo.state`, couvert par `cookies.1` à la recette du 037), il dure une heure et vaut pour le professionnel comme pour le client. Sans ligne, la page serait incomplète et le test `privacy-cookies-listed` échouerait. Le cookie est nécessaire au service demandé (se connecter) : pas de consentement à demander.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.cookies.6` | Pendant une connexion avec Google\u00A0: l'écran de départ, gardé une heure au plus pour vous y ramener si elle échoue. | أثناء تسجيل الدخول باستخدام Google: الصفحة التي بدأتم منها، يُحتفظ بها ساعة على الأكثر لإرجاعكم إليها إذا لم ينجح الدخول. | ☑ 2026-12-23 |

Règles d'écriture :
- `\u00A0` = espace insécable avant « : » (S-038), comme les autres lignes du fichier `fr`. « Google » isolé en arabe par le rendu de la page (`<bdi>`, comme les autres noms de service).
- **Ligne toujours affichée** (le cookie sert aussi à P1, compte client allumé ou non) : ne pas la mettre sous la condition `isClientAccountVisible()`.
- **Numéro** : `cookies.6` revient à ce bug, qui sera fusionné avant le 027-z. La ligne `rdv_login_prefill` prévue en `cookies.6` dans les fiches 027-c et 027-z devient **`cookies.7`** (même texte, toujours sous la condition du compte client). Note ajoutée dans la fiche 027-z. Si le 027-z était fusionné le premier, ce bug prendrait `.7` : le dernier fusionné prend le numéro libre suivant, sans trou.
- **Dates** : la page change dans les deux états de l'interrupteur, donc `privacy.updatedOn` **et** `privacy.updatedOnWithClientAccount` passent à la date de la fusion de ce bug (fr « J mois AAAA », ar avec le mois marocain, ex. « 23 دجنبر 2026 »).
- Code à suivre (développeur) : `LIST_ITEMS.cookies` de `privacy-page.tsx` à six éléments ; `privacy-texts.test.ts` (`cookies: 6`) ; `tests/privacy-cookies-listed.test.ts`, entrée de l'écriture du nouveau cookie vers « 6 (écran de départ de Google) ».
- Arabe : compris dans la relecture par une personne de langue maternelle déjà prévue (décision 55) ; ne bloque pas la fusion dans `develop`.
- Liste des cookies de `docs/architecture.md` : à compléter par l'architecte, comme il le propose.

Recette PO de ce bug : **requise** (une ligne visible sur la page « Confidentialité », fr et ar), sur dossier suffit (texte dans les fichiers de traduction, capture de la partie « Cookies » fr et ar).

### 7. Risques
- Réécriture trop large : limitée à l'adresse repère exacte (origine du site + chemin + `origine=inconnue`) ; tests ci-dessous.
- Une montée de Better Auth qui changerait l'emploi de `onAPIError.errorURL` : le test d'intégration « ligne consommée » le détecte.
- Deux onglets (C6 puis P1) : le dernier départ gagne ; au pire P1, c'est-à-dire le comportement actuel.

## Correction

## Tests

## Comment tester
Précisé par l'architecte le 2026-12-23. Les tests d'intégration passent par **`routeAuthRequest`** (avec `handle: auth.handler`), pas par `auth.handler` seul : la correction vit dans la route.

**Test qui doit échouer avant la correction** (`google.int.test.ts`) : départ depuis C6 (`clientGoogleSignInTarget(C4)`), **ligne d'état absente** (soit retour complet réussi puis **même adresse de retour rejouée**, soit ligne `verification` de cet état effacée en base), requête avec `cookie: rdv_google_origin=client` → `Location` = `/connexion?error=…` (aujourd'hui `…/pro/connexion?error=state_mismatch`), aucun compte ni session créé, et un `Set-Cookie` qui efface `rdv_google_origin`.

Autres tests d'intégration (`google.int.test.ts`) :
- Même cas avec `rdv_google_origin=pro` → `/pro/connexion?error=…`, **sans** `origine` dans l'adresse.
- Même cas **sans** cookie d'origine → P1 (comportement actuel gardé).
- Valeurs forgées du cookie (`client2`, `CLIENT`, `/connexion`, `https://exemple.invalid`, vide, valeur encodée) → P1, jamais autre chose.
- Retour sans paramètre `state` avec `rdv_google_origin=client` → C6 (`state_not_found`).
- Compte client éteint au retour (`isClientGoogleVisible` faux) avec `rdv_google_origin=client` → P1.
- **Non-régression, doit passer avant et après** : départ depuis C6, **cookie d'état absent mais ligne en base** → C6 **avec `retour` gardé** (Better Auth connaît l'écran). C'est le test proposé dans « Piste » ; il ne prouve pas la correction mais doit rester vert.
- **L'état l'emporte sur le cookie** : départ depuis P1 (avec `retour`) refusé chez Google (`access_denied`) alors que le cookie dit `client` → P1 avec `retour` ; et l'inverse depuis C6. Les tests existants (lignes « refus » de P1 et de C6, « cookie d'état absent » de P1) restent verts.
- Connexion réussie avec cookie d'origine → `Location` inchangée (arrivée prévue), session créée, cookie d'origine effacé, `Set-Cookie` de Better Auth tous présents (`headers.getSetCookie()`).

Tests unitaires (`google.test.ts`, sans base) :
- `parseGoogleOrigin` : `pro` et `client` seuls acceptés ; tout le reste `null`.
- `googleOriginCookieOptions(isSecure)` : `path` = `/api/auth/callback/google`, `maxAge` 3600, `httpOnly`, `sameSite: "lax"`, `secure` selon l'argument.
- `routeAuthRequest` avec un `handle` simulé : seule une redirection vers l'adresse repère exacte (origine du site + `/pro/connexion` + `origine=inconnue`) est réécrite ; une redirection vers `/pro/connexion?error=x` sans repère, vers un autre site portant le repère, ou une réponse 200 ne le sont pas ; code d'erreur hors `^[a-z0-9_]{1,64}$` remplacé par `state_mismatch` ; 404 inchangé pour les autres routes (tests actuels).

Tests des actions (`pro/connexion/actions.test.ts`, test de l'action C6) : un appui sur « Continuer avec Google » pose `rdv_google_origin` avec la bonne valeur (`pro` / `client`) et les options de `googleOriginCookieOptions` ; l'action C6 éteinte (« introuvable ») n'en pose aucun.

Commandes :
- `pnpm --filter @rdv/web test google.int.test.ts` (Docker et la base locale démarrés) ; `pnpm --filter @rdv/web test google.test.ts` ; puis `pnpm check`.

Sur l'appareil de test (avec les clés Google, recette) : sur le téléphone, ouvrir C6, « Continuer avec Google », se connecter ; puis bouton « précédent » jusqu'à l'adresse `/api/auth/callback/google?…` et la recharger (retour rejoué, ligne d'état consommée) → C6 avec l'encadré « La connexion avec Google n'a pas abouti… ». Même geste depuis P1 → P1 avec son message. Si les clés Google ne sont pas posées : « Non vérifié sur appareil », les tests d'intégration font foi.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
