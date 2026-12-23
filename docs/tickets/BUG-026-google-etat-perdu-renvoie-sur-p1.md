# BUG-026 — Retour de Google sans état lancé depuis C6 : le client arrive sur P1 (connexion du professionnel)

- **Statut** : corrigé, PR #117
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
- ~~**Effacement** : à **chaque** réponse de la route de retour (succès comme échec, réécrite ou non), ajouter un `Set-Cookie` qui efface `rdv_google_origin` (même nom, même `Path`, `Max-Age=0`). Il ne survit pas au retour.~~ **Remplacé le 2026-12-23 par la partie 8 : la route de retour n'efface jamais ce cookie.**
- `route.ts` passe à `routeAuthRequest` ce qu'il faut en paramètres, pour que la fonction reste pure et testée sans `process.env` : `isClientGoogleVisible` et `baseURL` (écart du développeur validé en partie 8, au lieu de `isSecure`).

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
- Liste des cookies de `docs/architecture.md` : à compléter par l'architecte, comme il le propose. **Fait le 2026-12-23** (partie 9.3 et journal).

Recette PO de ce bug : **requise** (une ligne visible sur la page « Confidentialité », fr et ar), sur dossier suffit (texte dans les fichiers de traduction, capture de la partie « Cookies » fr et ar).

### 7. Risques
- Réécriture trop large : limitée à l'adresse repère exacte (origine du site + chemin + `origine=inconnue`) ; tests ci-dessous.
- Une montée de Better Auth qui changerait l'emploi de `onAPIError.errorURL` : le test d'intégration « ligne consommée » le détecte.
- Deux onglets (C6 puis P1) : le dernier départ gagne ; au pire P1, c'est-à-dire le comportement actuel.

### 8. Ajout de l'architecte (2026-12-23, suite à la revue du développeur) : **la route de retour n'efface jamais `rdv_google_origin`**
Constat du développeur, confirmé : avec l'effacement à chaque réponse (partie 3, barrée), le cas principal de la partie 0 (retour rejoué : « précédent » puis rechargement de l'adresse de retour) n'est **pas** corrigé dans un vrai navigateur. Le premier retour (réussi ou non) consomme la ligne d'état **et** efface le cookie ; le second arrive sans les deux → P1. Le test d'intégration ne le voyait pas parce qu'il renvoyait le cookie lui-même.

Options écartées :
- **Effacer seulement après une connexion réussie** : ne corrige pas le cas le plus courant, justement « connexion réussie, puis précédent et rechargement » (ligne consommée, cookie effacé → P1).
- **Effacer après un échec seulement** : même défaut pour « échec, puis rechargement ».

**Retenu : ne jamais l'effacer dans la route de retour.** Le cookie vit au plus 1 h (`Max-Age`) et il est remplacé à chaque départ vers Google (P1 ou C6). Le code d'effacement de `routeAuthRequest` est retiré (ni `Set-Cookie` d'effacement, ni réécriture du cookie ; les `Set-Cookie` de Better Auth restent tous). Le reste de la décision est inchangé.

Pourquoi c'est sûr :
- **Sécurité** : la valeur ne fait que choisir entre deux écrans de connexion du site (P1 ou C6) pour afficher un message d'échec ; liste fermée, jamais d'adresse, jamais lue ailleurs que sur `/api/auth/callback/google` (`Path`), `HttpOnly`. Elle n'ouvre aucune session, ne prouve rien et ne passe jamais avant l'état de Better Auth. Un tiers qui la forgerait (il lui faudrait écrire un cookie sur notre domaine) ne gagnerait qu'à faire voir C6 au lieu de P1. Aucune donnée personnelle : la garder une heure après une connexion ne change rien pour la loi 09-08 ; la ligne de la page « confidentialité » (« gardé une heure au plus ») reste exacte.
- **Deux onglets** (même navigateur, une seule personne) : chaque retour dont la ligne d'état existe suit son propre écran, quel que soit le cookie. Seul un retour **sans état** lit le cookie, et c'est alors le **dernier départ** qui décide : au pire P1, le comportement d'avant ce bug. Accepté.
- **Poste partagé** : la personne suivante, dans l'heure, ne verrait au pire que l'écran de connexion de l'autre type après un retour sans état ; rien d'autre ne fuit.
- **Suppression du compte** : pas besoin d'effacer ce cookie avec ceux de la connexion (il ne porte rien du compte).

**Écart `baseURL` au lieu de `isSecure` : validé.** La vérification « même origine que le site » en a besoin ; c'est la même adresse que celle donnée à Better Auth (`resolveBaseURL`). Avec la décision ci-dessus, la route ne pose plus aucun cookie : `isSecure` n'y sert plus ; `Secure` reste tiré de l'adresse publique dans les actions de départ (même règle que `agendaViewCookieOptions`).

**Ce que les tests doivent prouver, comme un vrai navigateur** :
- **Intégration (`google.int.test.ts`) avec une boîte à cookies** : une petite aide de test qui garde les cookies comme un navigateur (applique **chaque** `Set-Cookie` des réponses, y compris `Max-Age=0`, respecte le `Path`, n'envoie à une requête que les cookies dont le `Path` correspond) ; **aucun test de retour rejoué ne fabrique l'en-tête `cookie` à la main**. La boîte part des cookies posés au départ : le cookie d'état rendu par `signInSocial` et `rdv_google_origin` tel que l'action le pose (nom, valeur, options de `googleOriginCookieOptions`). Scénarios, tous par `routeAuthRequest` :
  1. Départ C6 → **retour réussi** (arrivée prévue, session créée) → **même adresse rejouée** avec la boîte → `Location` = `/connexion?error=…`, aucune nouvelle session. **Doit échouer avec l'effacement à chaque réponse** (code actuel de la branche) et passer après.
  2. Départ C6 → retour **refusé** chez Google (`access_denied`, état connu → C6 avec `retour`) → **même adresse rejouée** → C6 (`/connexion?error=…`).
  3. Même scénario 1 depuis P1 → P1, sans `origine` dans l'adresse.
  4. **Deux onglets** : départ C6 puis départ P1 (le cookie passe à `pro` dans la boîte) ; retour de C6 avec sa ligne d'état → C6 avec `retour` (l'état l'emporte) ; ce même retour rejoué → P1 (dernier départ ; comportement accepté).
  5. Après chaque réponse de la route de retour, la boîte contient toujours `rdv_google_origin` avec sa valeur ; aucune réponse de la route ne porte de `Set-Cookie` qui le vise.
  Les tests existants qui vérifiaient « cookie effacé » sont inversés : « cookie non touché ».
- **Unitaire (`google.test.ts`)** : `routeAuthRequest` ne rend jamais de `Set-Cookie` pour `rdv_google_origin` (réponse réécrite, non réécrite, succès, 404) ; les `Set-Cookie` de Better Auth sont gardés.
- **e2e (`connexion-google-origine.spec.ts`)** : la boîte à cookies de Playwright est un vrai navigateur ; ajouter : retour sans état depuis C6 → C6, puis **rechargement** de l'adresse de retour (`page.reload()` ou nouvelle visite de la même adresse) → encore C6 ; le cookie est toujours présent après le retour (au lieu de « cookie effacé »). Idem depuis P1 → P1.

## Correction
Faite le 2026-12-23 (branche `fix/BUG-026-google-etat-perdu`, avec BUG-029), en suivant la décision de l'architecte :
- `auth/google.ts` : cookie `rdv_google_origin` (`GOOGLE_ORIGIN_COOKIE`), `googleOriginCookieOptions(isSecure)` (`Path=/api/auth/callback/google`, 3600 s, `HttpOnly`, `SameSite=Lax`, `Secure` si l'adresse publique est en `https://`), `parseGoogleOrigin` (liste fermée `pro`/`client`, valeur brute jamais décodée), lecture de l'en-tête `Cookie`, adresse repère `googleUnknownOriginErrorURL(baseURL)` = `<site>/pro/connexion?origine=inconnue`, et `rewriteUnknownOriginLocation` (seulement l'adresse repère exacte : même origine que le site, chemin `/pro/connexion`, `origine=inconnue` ; code `error` gardé s'il vérifie `^[a-z0-9_]{1,64}$`, sinon `state_mismatch` ; C6 pour `client` si la connexion Google du client est ouverte, P1 sinon ; ni `retour` ni repère dans l'adresse rendue).
- `auth/auth.ts` : `onAPIError.errorURL` = adresse repère (P1 ignore `origine` : repli identique à avant si la réécriture ne s'appliquait pas).
- `auth/google-callback-route.ts` (`routeAuthRequest`) : après `handle`, réécrit `Location` d'une redirection (301/302/303/307/308) tombée sur l'adresse repère ; nouvelle `Response` sur une copie des en-têtes (tous les `Set-Cookie` de Better Auth gardés) ; **ne touche jamais au cookie d'origine** (second passage du 2026-12-23, partie 8 : effacement retiré, en-tête d'effacement supprimé de `google.ts`). Paramètres ajoutés : `isClientGoogleVisible` et `baseURL` (l'adresse publique donnée à Better Auth). Écart mineur à la décision : `baseURL` passé à la place de `isSecure` seul, parce que la vérification « même origine que le site » en a besoin. **(2026-12-23, architecte : écart validé ; effacement retiré au second passage.)**
- `app/api/auth/[...all]/route.ts` : passe `isClientGoogleLoginVisible(process.env)` et `resolveBaseURL(process.env)`.
- Actions « Continuer avec Google » : `pro/connexion/actions.ts` pose `pro`, `connexion/actions.ts` (C6) pose `client`, juste avant `redirect` (aussi après un `start_failed`) ; rien quand l'action répond « introuvable ».
- Page « Confidentialité » : ligne `privacy.section.cookies.6` fr et ar, textes exacts du PO, toujours affichée (`LIST_ITEMS.cookies` à six) ; « Google » isolé en arabe par `isolateLatin` comme les autres noms. `privacy.updatedOn` et `privacy.updatedOnWithClientAccount` à « 23 décembre 2026 » / « 23 دجنبر 2026 » : **à ajuster si la fusion se fait un autre jour**.
- Non fait (hors périmètre du développeur) : ajout de `rdv_google_origin` à la liste des cookies de `docs/architecture.md` (à l'architecte, comme prévu dans sa décision). **Fait par l'architecte le 2026-12-23.**

## Tests
- **Échoue avant la correction** (lancé sur le code de `develop` avec les nouveaux tests) : `google.int.test.ts`, « départ depuis C6, ligne consommée, cookie `client` → C6 » : `expected '/pro/connexion' to be '/connexion'` ; 7 des 11 nouveaux tests d'intégration en échec avant, 11/11 verts après.
- **Second passage (partie 8), échoue avant** : avec une boîte à cookies de test (`CookieJar` dans `google.int.test.ts` : applique chaque `Set-Cookie`, y compris `Max-Age=0`, respecte `Path`, aucun en-tête `cookie` de retour rejoué fabriqué à la main), le scénario 1 (départ C6, retour réussi, même adresse rejouée) donnait `expected '/pro/connexion' to be '/connexion'` avec l'effacement ; les 13 tests du bloc échouaient aussi sur « cookie non touché ». Après : 38/38. Scénarios 1 à 5 de la partie 8. Écart pour le scénario 4 (deux onglets) : Better Auth 1.7.30 ne consomme pas la ligne d'un retour refusé pour cookie d'état différent, donc ce retour rejoué tel quel revient encore sur C6 (l'état l'emporte) ; le cas « dernier départ → P1 » est montré après disparition de la ligne (effacée en base, comme après 10 min).
- `google.int.test.ts`, premier passage (base réelle, Google simulé, par `routeAuthRequest` + `auth.handler`, désormais avec la boîte à cookies) : retour rejoué (ligne consommée) avec `client` → C6, aucune session créée, cookie gardé ; ligne effacée en base → C6, aucun compte ; `pro` → P1 sans `origine` ; sans cookie → P1 ; valeurs forgées (`client2`, `CLIENT`, `/connexion`, `https://exemple.invalid`, vide, `%63lient`, `"client"`) → P1 ; sans `state` → C6 `state_not_found` ; compte client éteint → P1 ; non-régression « cookie d'état absent, ligne en base » → C6 avec `retour` ; l'état l'emporte sur le cookie (P1 → P1 avec `retour`, C6 → C6 avec `retour`) ; connexion réussie → arrivée inchangée, session, `Set-Cookie` de Better Auth présents, cookie d'origine non touché. Tous les tests d'avant restent verts.
- `google.test.ts` (sans base) : `parseGoogleOrigin`, `googleOriginCookieOptions`, adresse repère, réécriture limitée à l'adresse repère exacte (autre site, `http` au lieu de `https`, chemin `/pro/connexion/`, `origine=autre`, réponse 200 : inchangés), code d'erreur filtré, **jamais de `Set-Cookie` pour `rdv_google_origin`** (réponse réécrite, non réécrite, succès, site HTTPS ou local, 404) et `Set-Cookie` de Better Auth gardés (24/24).
- Actions : `pro/connexion/actions.test.ts` et `connexion/actions.test.ts` : cookie posé avec la bonne valeur et les options communes (`Secure` selon l'adresse publique), aucun cookie quand l'action répond « introuvable ».
- `privacy-texts.test.ts` (`cookies: 6` ; l'assertion « les deux dates diffèrent » du 027-g retirée, les deux dates passant à la date de fusion selon le PO) ; `tests/privacy-cookies-listed.test.ts` (`GOOGLE_ORIGIN_COOKIE` → ligne 6).
- e2e (nouvelle spec `e2e/tests/connexion-google-origine.spec.ts`) : départ depuis C6, cookie `client` posé (chemin, `HttpOnly`, `Lax`, 1 h), retour sans état → C6 avec `clientLogin.error.googleCancelled`, puis même adresse revisitée → encore C6, cookie toujours là ; départ depuis P1 → P1, et encore P1 au second passage ; compte client caché avec un vieux cookie `client` → P1. `confidentialite.spec.ts` : date « 23 décembre 2026 ».
- e2e lancés (site construit une fois) : `connexion-google-origine`, `connexion-google`, `compte-client-google`, `compte-client-connexion`, `pro-connexion`, `connexion-whatsapp-pro`, `confidentialite`, sur les quatre navigateurs et les serveurs concernés : 324 réussis, 0 échec (premier passage à 7 workers : quelques échecs de délai sur WebKit dus à la charge du poste, tous verts au second passage à 3 workers).
- Captures avant/après pour le porteur (fr et ar, 360 px et ordinateur ; « avant » prises sur `develop` 8e33851) : `e2e/tests/captures-bug026.spec.ts` (sur demande, `CAPTURES_DIR`), images hors du dépôt, transmises au chef de projet. Avant : retour sans état depuis C6 → P1 ; après : C6 avec `clientLogin.error.googleCancelled`. Partie « Cookies » : cinq lignes avant, six après.

## Comment tester
Précisé par l'architecte le 2026-12-23 ; **mis à jour le même jour (décision partie 8)** : le cookie d'origine n'est plus effacé par la route de retour, et les retours rejoués se testent avec une boîte à cookies qui imite un navigateur.

Les tests d'intégration passent par **`routeAuthRequest`** (avec `handle: auth.handler`), pas par `auth.handler` seul : la correction vit dans la route.

**Test qui doit échouer avant la correction** (`google.int.test.ts`) : départ depuis C6 (`clientGoogleSignInTarget(C4)`), **ligne d'état absente** (retour complet réussi puis **même adresse de retour rejouée**, cookies tenus par la boîte à cookies de la partie 8 ; ou ligne `verification` de cet état effacée en base) → `Location` = `/connexion?error=…` (avant : `…/pro/connexion?error=state_mismatch`), aucune nouvelle session, et `rdv_google_origin` **toujours présent** dans la boîte.

Autres tests d'intégration (`google.int.test.ts`) :
- Scénarios 1 à 5 de la partie 8 (retour réussi puis rejoué, refus puis rejoué, depuis P1, deux onglets, cookie jamais touché par la route).
- Même cas avec `rdv_google_origin=pro` → `/pro/connexion?error=…`, **sans** `origine` dans l'adresse.
- Même cas **sans** cookie d'origine → P1 (comportement actuel gardé).
- Valeurs forgées du cookie (`client2`, `CLIENT`, `/connexion`, `https://exemple.invalid`, vide, valeur encodée) → P1, jamais autre chose. (Ces cas-là peuvent poser l'en-tête `cookie` à la main : ils ne simulent pas un retour rejoué.)
- Retour sans paramètre `state` avec `rdv_google_origin=client` → C6 (`state_not_found`).
- Compte client éteint au retour (`isClientGoogleVisible` faux) avec `rdv_google_origin=client` → P1.
- **Non-régression, doit passer avant et après** : départ depuis C6, **cookie d'état absent mais ligne en base** → C6 **avec `retour` gardé** (Better Auth connaît l'écran). C'est le test proposé dans « Piste » ; il ne prouve pas la correction mais doit rester vert.
- **L'état l'emporte sur le cookie** : départ depuis P1 (avec `retour`) refusé chez Google (`access_denied`) alors que le cookie dit `client` → P1 avec `retour` ; et l'inverse depuis C6. Les tests existants (lignes « refus » de P1 et de C6, « cookie d'état absent » de P1) restent verts.
- Connexion réussie avec cookie d'origine → `Location` inchangée (arrivée prévue), session créée, cookie d'origine **non touché**, `Set-Cookie` de Better Auth tous présents (`headers.getSetCookie()`).

Tests unitaires (`google.test.ts`, sans base) :
- `parseGoogleOrigin` : `pro` et `client` seuls acceptés ; tout le reste `null`.
- `googleOriginCookieOptions(isSecure)` : `path` = `/api/auth/callback/google`, `maxAge` 3600, `httpOnly`, `sameSite: "lax"`, `secure` selon l'argument.
- `routeAuthRequest` avec un `handle` simulé : seule une redirection vers l'adresse repère exacte (origine du site + `/pro/connexion` + `origine=inconnue`) est réécrite ; une redirection vers `/pro/connexion?error=x` sans repère, vers un autre site portant le repère, ou une réponse 200 ne le sont pas ; code d'erreur hors `^[a-z0-9_]{1,64}$` remplacé par `state_mismatch` ; aucun `Set-Cookie` visant `rdv_google_origin` dans aucune réponse ; 404 inchangé pour les autres routes (tests actuels).

Tests des actions (`pro/connexion/actions.test.ts`, test de l'action C6) : un appui sur « Continuer avec Google » pose `rdv_google_origin` avec la bonne valeur (`pro` / `client`) et les options de `googleOriginCookieOptions` ; l'action C6 éteinte (« introuvable ») n'en pose aucun.

e2e (`connexion-google-origine.spec.ts`) : retour sans état depuis C6 → C6, puis rechargement de la même adresse de retour → encore C6, cookie toujours présent ; idem depuis P1 → P1.

Commandes :
- `pnpm --filter @rdv/web test google.int.test.ts` (Docker et la base locale démarrés) ; `pnpm --filter @rdv/web test google.test.ts` ; puis `pnpm check` et `pnpm test:e2e`.

Sur l'appareil de test (avec les clés Google, recette) : sur le téléphone, ouvrir C6, « Continuer avec Google », se connecter ; puis bouton « précédent » jusqu'à l'adresse `/api/auth/callback/google?…` et la recharger (retour rejoué, ligne d'état consommée) → C6 avec l'encadré « La connexion avec Google n'a pas abouti… ». Même geste depuis P1 → P1 avec son message. Si les clés Google ne sont pas posées : « Non vérifié sur appareil », les tests d'intégration et e2e font foi.

## Fichiers modifiés
- `apps/web/src/auth/google.ts`, `google-callback-route.ts`, `auth.ts`, `google.test.ts`, `google.int.test.ts`
- `apps/web/src/app/api/auth/[...all]/route.ts`
- `apps/web/src/app/(app)/(produit)/pro/connexion/actions.ts`, `actions.test.ts`
- `apps/web/src/app/(app)/(produit)/connexion/actions.ts`, `actions.test.ts`
- `apps/web/src/privacy/privacy-page.tsx`, `privacy-texts.test.ts` ; `packages/i18n/src/messages/{fr,ar}/privacy.json` ; `tests/privacy-cookies-listed.test.ts`
- `e2e/tests/connexion-google-origine.spec.ts` (nouveau, aussi pour BUG-029), `e2e/tests/captures-bug026.spec.ts` (nouveau), `e2e/tests/confidentialite.spec.ts` (date)
- `docs/architecture.md` (partie 9.3 et journal, architecte, 2026-12-23)

### Points d'attention pour la revue
- ~~**Retour rejoué dans un vrai navigateur** : le cookie d'origine est effacé à chaque réponse du retour (décision, partie 3). Après un premier retour, un « précédent » puis rechargement de l'adresse de retour arrive donc **sans** cookie d'origine → P1, pas C6. Le test d'intégration « ligne consommée » envoie le cookie explicitement (comme demandé), mais l'essai sur appareil décrit dans « Comment tester » (« précédent » puis recharger → C6) donnera **P1**. La correction sert surtout les retours uniques sans ligne (plus de 10 min chez Google, `state` absent, adresse illisible). À trancher par l'architecte : garder l'effacement à chaque réponse, ou ne l'effacer qu'après une connexion réussie.~~ **Tranché le 2026-12-23 (décision, partie 8) : ne jamais l'effacer dans la route de retour ; tests avec boîte à cookies. Appliqué au second passage : e2e `connexion-google-origine`, `connexion-google`, `compte-client-google` : 136 réussis, 0 échec (3 workers). Écrans inchangés par ce second passage : captures « après » non refaites.**
- Non vérifié sur appareil (pas de clés Google réelles) : les tests d'intégration et e2e font foi.

## Revue + QA (23/12/2026)

**Verdict : vert.** Correction conforme à la décision de l'architecte (parties 3 et 8) : réécriture limitée à l'adresse repère exacte, cookie en liste fermée jamais touché par la route, état de Better Auth toujours prioritaire. Passe faite avec BUG-029 (même branche), sur `e34b0ac`, worktree séparé en tête détachée.

### Suite complète
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts.
- `pnpm test` (racine + tous les paquets, base partagée 5433) : 2 771 réussis, 0 échec (racine 94, i18n 219, domain 580, integrations 166, db 335, web 1 321, jobs 56). Dont `google.int.test.ts` 38/38, `google.test.ts` 24/24.
- `pnpm --filter @rdv/web build:e2e` puis `E2E_SKIP_BUILD=1 E2E_PORT=3410 pnpm test:e2e connexion-google-origine connexion-google compte-client-google compte-client-connexion pro-connexion connexion-whatsapp-pro confidentialite --workers=3` : 420 réussis, 3 sautés, 1 échec hors périmètre (voir « Instabilité »).
- `pnpm build` complet non relancé (le build e2e est le même `next build`) ; la CI le fera.

### Points vérifiés (demandés en priorité)
- **Aucune redirection ouverte** : ✅ `rewriteUnknownOriginLocation` n'agit que si `Location` a la même origine que `baseURL`, le chemin exact `/pro/connexion` et `origine=inconnue` ; l'adresse rendue est relative, construite sur une constante (`/connexion` ou `/pro/connexion`) et un code filtré `^[a-z0-9_]{1,64}$` (sinon `state_mismatch`). Adresses piégées ajoutées par la QA (`//autre`, `/\autre`, `site@autre`, `site.autre`, autre port) : inchangées.
- **Liste fermée** : ✅ `parseGoogleOrigin` n'accepte que `pro` et `client`, valeur brute jamais décodée.
- **L'état l'emporte** : ✅ Better Auth 1.7.30 (`state.mjs`, `callback.mjs`) n'utilise `onAPIError.errorURL` que sans ligne d'état (ou sans `errorCallbackURL`, que nos deux actions donnent toujours) ; tests « l'état l'emporte » (P1 et C6) et non-régression « cookie d'état absent, ligne en base » verts. `appendQueryParams` de Better Auth ajoute bien `&error=` à l'adresse repère (vérifié dans le code et par l'intégration).
- **Aucun `Set-Cookie` du cookie d'origine par la route ; ceux de Better Auth gardés** : ✅ nouvelle `Response` sur une copie des en-têtes ; unitaire + garde systématique dans chaque visite de l'intégration ; scénario 5 (session et expiration de `state` présents).
- **Cinq scénarios de la partie 8 avec la boîte à cookies** : ✅ `CookieJar` applique chaque `Set-Cookie` (dont `Max-Age=0`, `Expires` passé), respecte `Path` ; aucun retour rejoué ne fabrique l'en-tête `cookie` à la main (seuls les cas « valeur forgée » posent la valeur dans la boîte, comme prévu). Scénarios 1 à 5 présents et verts.
- **Écart du scénario 4** : ✅ noté dans la fiche et dans le test (Better Auth ne consomme pas la ligne d'un retour refusé pour cookie d'état différent ; « dernier départ → P1 » montré après effacement de la ligne). Justifié, comportement accepté par l'architecte.
- **Textes du PO** : ✅ `privacy.section.cookies.6` fr et ar identiques caractère pour caractère au tableau de la fiche (comparaison par script, `\u00A0` compris) ; ligne hors condition du compte client ; dates fr/ar au 23/12/2026 (à ajuster si la fusion se fait un autre jour, comme noté par le développeur).
- **Google ou WhatsApp éteints** : ✅ par lecture et tests : sans clés Google, route en 404 avant `handle` (unitaire), `googleNotice` et `googleLead` nuls (P1 identique à avant ; lecture seule, les serveurs e2e ont tous des clés Google factices) ; WhatsApp éteint : `LoginForm` reçoit encadré + bloc Google comme avant ; compte client éteint au retour → P1 (intégration + e2e).

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `apps/web/src/auth/google-callback-route.ts` : toute réponse de la route est reconstruite (même un succès) ; sans effet observé (en-têtes et corps gardés, tests de succès verts), noté pour mémoire si Better Auth renvoyait un jour un flux à corps particulier.
- `pro/connexion/actions.ts` et `connexion/actions.ts` : `resolveBaseURL(...).startsWith("https://")` recopié dans les deux actions (même règle que `agendaViewCookieOptions`) ; une petite fonction commune serait plus nette, sans urgence.

### Tests ajoutés par la QA (commit séparé `e34b0ac`)
- `google.test.ts`, « seule l'adresse repère exacte est réécrite » : cinq adresses piégées portant le repère sur un autre site (`//exemple.invalid/…`, `/\exemple.invalid/…`, `https://rendo.example@exemple.invalid/…`, `https://rendo.example.exemple.invalid/…`, `https://rendo.example:8443/…`), jamais réécrites.

### Contre-épreuves (mutations jamais committées, `git diff` vide après chacune)
- Effacement du cookie remis dans `routeAuthRequest` (`Set-Cookie: rdv_google_origin=; …; Max-Age=0`) → 14 échecs (13 intégration, 1 unitaire). Garde de `visit` neutralisée en plus, pour isoler le comportement : le scénario 1 tombe sur `expected '/pro/connexion' to be '/connexion'`.
- Contrôle `url.origin !== site.origin` retiré (réécriture élargie) → « seule l'adresse repère exacte » échoue (`https://exemple.invalid/…` réécrit en `/connexion?error=x`).
- Liste fermée élargie (toute valeur non vide = `client`) → 3 échecs (unitaires et « valeurs forgées » en intégration).

### Instabilité (hors périmètre)
- `connexion-whatsapp-pro.spec.ts:257` (ar, numéro inconnu → P2), projet `webkit-phone-pro-whatsapp` : 1 échec sur la série, puis 1 sur 8 rejoué seul (`--repeat-each=4`). La page reste sur P1 après la saisie du code : c'est le défaut connu **BUG-025** (`signInByWhatsApp`, code tapé avant la prise de focus, l. 88, fiche « à corriger »). La branche ne touche ni ce parcours ni ce test ; pas rejoué sur `develop` (même cause déjà établie par BUG-025).

### Non vérifié
- **Non vérifié sur appareil** (pas de clés Google réelles) : « précédent » puis rechargement de l'adresse de retour sur le téléphone. Les tests d'intégration (boîte à cookies) et e2e (vrai navigateur, retour sans état revisité) font foi.
- Vrai compte Google ; lecteur d'écran réel ; relecture native de l'arabe (prévue, décision 55).
- Recette PO (ligne visible de la page « Confidentialité ») : **requise**, à faire.

## Recette PO (23/12/2026)

**Verdict : accepté.** Recette **sur dossier** (fiche, fichiers de traduction de la branche, captures avant/après fr et ar, 360 px et ordinateur) ; non faite sur appareil (pas de clés Google réelles).

- **Texte exact** : `privacy.section.cookies.6` fr et ar identiques au tableau de la réponse PO (espace insécable avant « : » en fr compris). Ligne affichée hors condition du compte client. ✅
- **Ton** : vouvoiement (« vous y ramener », « بدأتم », « لإرجاعكم »), une phrase courte, même forme que les lignes 3 à 5 (« gardé… au plus »). ✅
- **Exactitude après la partie 8** (cookie jamais effacé par la route de retour) : « gardé une heure au plus » reste vrai (`Max-Age` 3600 s, remplacé à chaque départ) ; « pour vous y ramener si elle échoue » décrit bien le seul usage. Rien à changer au texte. ✅
- **Dates** : `privacy.updatedOn` et `privacy.updatedOnWithClientAccount` à « 23 décembre 2026 » / « 23 دجنبر 2026 » (mois marocain). **À ajuster si la fusion se fait un autre jour** (condition de la réponse PO, pas une réserve).
- **Comportement** : captures « après » : un client parti de C6 et revenu sans état arrive sur **C6**, formulaire WhatsApp, avec `clientLogin.error.googleCancelled` (« … ou recevez un code sur WhatsApp. ») ; « avant » : P1 avec le message du professionnel (code par e-mail). Conforme à l'attendu du 23/12. Arabe : même écran, encadré et formulaire WhatsApp corrects en droite à gauche. ✅
- **Rien d'autre de visible** : partie « Cookies » passe de cinq à six lignes, les cinq premières inchangées ; aucun texte d'écran nouveau. ✅
- Écart accepté : `retour` non gardé dans ce cas rare (client mené à C7 après connexion) ; sans gêne pour l'utilisateur.

Arabe : relecture par une personne de langue maternelle déjà prévue (décision 55), ne bloque pas la fusion dans `develop`.

Captures validées par le porteur le 2026-12-23 (« oui je valide »).
