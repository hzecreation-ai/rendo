# Ticket 059-k — Administration : code de vérification et liste des professionnels

- **Statut** : terminé, PR #162 ; CA13 : revue + QA verte, recette PO acceptée, captures validées, CI à passer
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-f, 059-g ; maquettes validées
- **Besoins** : US-A1, US-A2, US-A9
- **Recette PO** : requise
- **Branche** : `feature/059-k-admin-liste`

## Objectif
Le porteur entre dans son administration avec un code et voit tous les professionnels et leur état.

## Critères d'acceptation
- [x] CA1 : A1 `/admin/verification` : saisir un code ou un code de secours. Si la mise en place est permise : clé à recopier, lien `otpauth://`, codes de secours montrés une fois. Second facteur absent et mise en place non permise : `admin.setup.notAllowed`, sans champ. Bouton « Continuer ».
- [x] CA2 : A2 `/admin` : nom, état en un mot, échéance (absente avant l'ouverture et pour un compte en suppression), date de suspension pendant la grâce ; ordre de US-A1, par nom avant l'ouverture ; un compte sans profil enregistré n'apparaît pas ; textes `admin.list.*` et `admin.status.*`. État jamais indiqué par la couleur seule.
- [x] CA3 : recherche dans un seul champ, sur la liste chargée : nom, e-mail, numéro ; sans majuscules ni accents ; « 06… » et « +212 6… », avec ou sans espaces. Rien dans l'adresse de la page.
- [x] CA4 : en tête : abonnement ouvert depuis telle date, ou pas ouvert et ce qui manque (noms en français, sans aucune valeur). Tout est réglé et la date est à venir : `admin.opening.scheduled`.
- [x] CA5 : liste vide et recherche sans résultat ont leur texte.
- [x] CA6 : visiteur, client, autre professionnel, ou `ADMIN_EMAIL` absent : « introuvable », même page et même code que toute adresse inconnue, pour toutes les adresses sous `/admin`.
  - Précision de la revue du 059-g : `/admin` et `/admin/verification` répondent **à l'identique** d'une adresse inconnue de même forme (un segment, deux segments) : statut, titre, contenu et en-têtes. À comparer en e2e, en français et en arabe, pour un visiteur, un client et un professionnel. L'application a aujourd'hui **deux** pages « introuvable » (`global-not-found.tsx` et `(app)/not-found.tsx`) : choisir la bonne pour chaque adresse, ou les réunir.
- [x] CA7 : pages `noindex` et `private, no-store`, absentes du plan du site ; aucun lien vers elles ailleurs dans le site.
- [x] CA8 : un test parcourt `app/**/admin` et échoue si une page ou une action n'appelle pas `requireAdmin`, ou si `forAdmin` est utilisé ailleurs.
- [x] CA9 : aucune donnée de client dans la réponse du serveur.
- [x] CA10 : suite complète verte ; captures téléphone et ordinateur, en français, validées par le porteur.

- [x] CA11 (QA du 059-c) : date d'ouverture atteinte et au moins un compte suspendu **par la date** : la tête de liste l'annonce avec leur **nombre** et la date d'ouverture. Le nombre vient des états déjà calculés pour la liste ; les suspensions à la main n'y comptent pas.
- [x] CA12 (QA du 059-c, décision 59) : la tête de liste montre les **quatre prix lus, en DH**, par formule et par durée, même si la date est à venir ou si un autre réglage manque. Un prix absent ou illisible est nommé, sans sa valeur. Jamais les consignes.
- [x] CA13 (décision 59) : la liste montre la formule du jour à côté de l'état, s'il existe un paiement valable (US-A1, CA1).

## Fichiers concernés
- Nouveaux : `apps/web/src/app/(app)/(produit)/admin/` (mise en page, `page.tsx`, `verification/`), `apps/web/src/admin/` (textes en français, vue de la liste, recherche), `apps/web/src/admin-guard-placement.test.ts`
- `packages/domain/src/professional/pro-mobile.ts` : à réutiliser pour le numéro
- `e2e/tests/administration.spec.ts`, `captures-059k.spec.ts`, une aide `e2e/tests/helpers/admin-login.ts` (nouveaux) ; `e2e/playwright.config.ts` si un réglage est à poser
- « admin » est déjà un lien réservé (`packages/domain/src/professional/slug.ts`)

## Tests attendus
Parcours complet : connexion, mise en place, code, liste. Accès expiré. Chaque refus de CA6.

## Sécurité
Captures avec des comptes fictifs. Ni clé, ni code de secours sur une capture.

## Conditions de vérification
- [x] Identité du produit ; téléphone et ordinateur
- [x] Police à 200 %, clavier
- [x] Longue liste, nom très long

## Changement visible
Oui, au porteur seul, une fois `ADMIN_EMAIL` posé. Captures obligatoires.

## Travail en parallèle
Avec 059-i et 059-j. Aucun fichier commun.

## Textes exacts
Avis PO, parties 7 et 7.1 (A1 : T1 à T8). CA13 : avis du PO sur les deux formules, partie 6. CA11 et CA12 : même avis, partie 6. Captures : prix remplacés par « [prix] ».

## Hors périmètre
Fiche (059-l), filtres, export, statistiques de revenus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : textes de l'administration en français, hors de `packages/i18n` (chaque clé y existe dans les deux langues).
- 2026-12-28, QA et PO du 059-q : pendant un essai déjà suivi d'un paiement, `plan` vaut `null` ; lire `isVideoIncluded` et `nextVideoChange` pour afficher la formule.
- 2026-12-28, chef de projet : CA13 (formule dans la liste) attend la validation du porteur ; pas codé.

## Réalisation (2026-12-28)

**Fait** : CA1 à CA9, CA11, CA12. **Reste** : CA10 (captures à valider par le porteur) et CA13 (en attente).

- **A1** (`admin/verification/`, `src/admin/verification-panel.tsx`) : code de l'application ou code de secours ; mise en place en deux temps. Rien n'est tiré avant un appui sur « Continuer », car commencer retire l'ancien second facteur. Clé, lien et codes de secours : seulement dans la réponse de l'action, puis dans la mémoire de l'écran ; quitter la page les perd.
- **A2** (`admin/page.tsx`, `src/admin/professional-list*.ts(x)`, `professional-search.ts`) : `listProfessionals` inchangé, une seule lecture ; recherche dans le navigateur, sans requête ni adresse modifiée ; nombre des suspendus compté sur les états déjà calculés.
- **CA6** (`src/proxy.ts`, `src/admin/admin-address.ts`, `next.config.ts`) : le relais reconnaît l'administrateur. Pour toute autre personne, il pose un en-tête de **requête**, et des réécritures mènent l'adresse à la page « introuvable » de même forme. Une réécriture faite par le relais lui-même aurait ajouté un en-tête visible à la réponse. Les gardes des pages restent la vraie protection.
- **CA8** (`src/admin-guard-placement.test.ts`) : lecture de l'arbre du code ; la garde doit être la **première** instruction, attendue. `requireAdminAccount` n'est admise que pour A1.
- **Hors de la liste des fichiers** : `packages/domain/src/subscription/subscription-settings.ts` rend aussi la date quand l'abonnement est fermé (nécessaire à `admin.opening.scheduled`) ; `components/ui/message.tsx` (variante `warning` de la maquette) et `icons.tsx` (pause) ; `i18n/request.ts` (administration en français, quelle que soit la langue choisie) ; `admin-account.ts` (la session est prolongée par le relais, pas par la page) ; `tests/logical-properties.test.ts` (« prévue » y était pris pour la classe `pr`).

**Comment tester** : `pnpm --filter @rdv/web test src/admin admin-guard proxy` ; `pnpm test:e2e administration`. Plan : `docs/tests.md`, 7.97. Captures : commande en tête de `captures-059k.spec.ts`.

**Écarts avec la maquette**
- Les lignes ne sont pas des liens et l'en-tête n'a pas « Journal » : ces pages arrivent au 059-l.
- Dix codes de secours et non huit : valeur de la bibliothèque, fixée au 059-g.
- Second facteur en place et mise en place permise (téléphone perdu) : lien « Reliez votre application » sous le code, non dessiné ; texte existant.

**Points d'attention pour la revue**
- CA6 : une limite mineure, sans accès ni contenu montré, est décrite au chef de projet dans le rapport.
- Nombre de résultats annoncé au lecteur d'écran depuis la recette PO (voir « Corrections »).
- **Non vérifié sur appareil.**

## Revue + QA (28/12/2026)

**Verdict : rouge**, pour un seul point : CA6 n'est pas tenu pour toutes les adresses. Ni accès ni donnée en jeu. Le détail et la correction, déjà essayée, sont transmis au chef de projet (dépôt public). Tout le reste est vert ; une seconde passe sur la seule différence suffira.

### Tests lancés
- `pnpm check` : vert, 3 821 réussis, 2 sautés.
- e2e de l'administration : 57 réussis, avec les deux ajouts ci-dessous. Connexion, langue, adresse inconnue, session : 423 réussis, 17 sautés. Présentation, accueil, thème et lien de rendez-vous, sur trois projets : 122 réussis, 18 sautés. Suite complète : à la CI.

### Critères d'acceptation
- CA1 : ✅ parcours complet ; clé tirée une fois malgré un double appui ; retour en arrière et rechargement sans clé ni code de secours.
- CA2 à CA5 : ✅ e2e, tests unitaires et captures, liste vide comprise.
- CA6 : ❌ identique pour les six adresses du test, mais pas pour toutes les adresses sous `/admin`.
- CA7 : ✅ en-têtes, `noindex` ; aucun lien ailleurs.
- CA8 : ✅ le test échoue si une garde manque.
- CA9 : ✅ réponse entière relue ; seuls partent nom, e-mail, numéro, état et dates du professionnel.
- CA10 : ⚠️ ouvert : captures à valider par le porteur, suite complète à la CI.
- CA11, CA12 : ✅ suspensions à la main non comptées ; deux décimales toujours ; consignes jamais envoyées.
- CA13 : pas codé, attend le porteur.

### Conditions de vérification
Téléphone et ordinateur, Chromium et WebKit, 320 px, 200 %, clavier, axe, hors ligne, nom très long : ✅. 1 000 professionnels : réponse en 0,2 s (0,55 s la première fois), 1,2 Mo avant compression, recherche en moins de 0,1 s, sur le poste.

### Revue de code
Important :
- CA6 : voir le verdict. Ajouter les adresses manquantes à `HIDDEN_ADDRESSES` (`administration.spec.ts`).

Mineur :
- Limites d'en-tête sur des requêtes fabriquées, sans contenu ni accès : une se corrige avec le point précédent, les autres viennent de Next.js et peuvent être acceptées.
- La maquette (partie 6) demande d'annoncer les résultats de la recherche ; seul « Aucun professionnel ne correspond. » l'est. Texte du nombre à fixer par le PO, ou écart à accepter.

Sans remarque : actions appelées directement par un visiteur, un professionnel, ou l'administrateur sans code récent (aucune clé, aucune donnée) ; données de navigation et préchargement ; `proxy.ts` sans effet sur les autres pages ; `subscription-settings.ts` ajoute un champ, `isOpen` est inchangé ; règle des classes gauche / droite : 24 classes interdites toujours détectées.

### Tests ajoutés par la QA
- Retour en arrière après la déconnexion : « introuvable », sans la liste.
- Accès expiré pendant l'usage : le lien de l'en-tête et la relecture mènent à l'écran du code.

### Contre-épreuves (annulées, `git diff` vide)
Sept, chacune fait échouer son test : garde retirée d'une page ; en-tête forgé gardé ; prix sans décimales ; classe `pr-4` ajoutée ; réécriture d'un niveau retirée ; double appui non bloqué ; âge du code ignoré (deux tests, dont l'ajout).

### Non vérifié
Essai sur appareil ; vraie application d'authentification et lien `otpauth://` ; écran « liste illisible » (relu, pas affiché) ; comportement derrière le relais de l'hébergeur.

## Corrections après la revue et la recette (28/12/2026)
- **CA6** : `/admin/reserver` et `/admin/merci` répondent comme une adresse inconnue de même forme (`PROFESSIONAL_SUBPAGES`, `admin-address.ts`) ; quatre adresses de plus dans `HIDDEN_ADDRESSES`. `admin-address.test.ts` échoue si une page apparaît sous `[slug]` sans être traitée. L'adresse est décodée avant d'être reconnue ; mal encodée, elle ne casse rien.
- **Textes du PO** : `admin.setup.startNew`, `admin.setup.startReplace` (encadré d'avertissement), `admin.list.resultCount` (annoncé, pas affiché), `admin.opening.prices.missing`.
- **Serveurs des tests** : le cinquième a maintenant l'abonnement ouvert (059-i) ; le cas « pas ouvert » se vérifie sur le deuxième.
- **Défaut antérieur au ticket, trouvé par les e2e et corrigé ici** (`src/auth/auth.ts`, commit à part) : si, après un démarrage, la première demande venait d'une personne déjà connectée, plus aucun code WhatsApp ne partait jusqu'au redémarrage (« Le code n'a pas pu être envoyé »). Le relais et les pages partagent l'instance de Better Auth, mais pas la variable qui reçoit le code ; elle est maintenant commune. Test : `whatsapp-code.int.test.ts`, rouge avant, vert après.
- **CI, PR #162** : à 320 px et 200 %, avec une police plus large que celle du poste, le lien « Professionnels » de l'en-tête élargissait la page (mot seul, qui ne se coupait pas). L'en-tête coupe maintenant un mot trop long ; `wideFontProblems` force une police large sur la liste et sur chaque étape de l'écran du code.

## Recette PO
2026-12-28, PO : **accepté**, sur dossier (captures téléphone et ordinateur, textes). Textes conformes aux avis. Corrections demandées et faites : consigne au début de la mise en place, avec avertissement si un second facteur existe déjà ; nombre de résultats annoncé ; "[absent ou illisible]" pour un prix manquant. CA13 (formule dans la liste) reste à recetter après l'accord du porteur.

## Revue + QA, seconde passe (28/12/2026)

**Verdict : vert.** Seule la différence depuis la première passe est relue ; aucune remarque nouvelle.

- **CA6** : ✅ les adresses manquantes répondent comme une adresse inconnue de même forme ; 912 comparaisons de réponses refaites. Restent deux limites d'en-tête de Next.js sur des requêtes fabriquées, sans contenu ni accès, transmises au chef de projet : à accepter.
- **Page ajoutée sous `[slug]`** : ✅ le test échoue si elle n'est pas traitée. Adresse décodée, même mal encodée : ✅.
- **Textes du PO** : ✅ mot pour mot ; avertissement seulement si un second facteur est en place ; nombre annoncé, rien si le champ est vide.
- **Fusion du 059-i** : ✅ réglages d'abonnement cohérents entre les serveurs des tests ; cas « pas ouvert » vérifié sur le deuxième.
- **`src/auth/auth.ts`** : revu avec BUG-055.
- **Tests** : unitaires du ticket, 228 réussis ; e2e de l'administration et des réservations fermées, 80 réussis. `pnpm check` : celui du développeur, code inchangé depuis.
- **Contre-épreuves**, annulées, `git diff` vide : page de `[slug]` oubliée (1 test unitaire et 2 e2e échouent), avertissement retiré (1), nombre annoncé faux (1).
- **Ouvert** : CA10, captures à valider par le porteur et suite e2e complète à la CI ; CA13 attend le porteur.
- **Non vérifié** : comme à la première passe.

## Réalisation de CA13 (28/12/2026)
Branche `feature/059-k-formule-dans-la-liste`.

- **Fait** : « Avec visio » ou « Sans visio » sous l'échéance, d'après `shownPlan` seul (`professional-list-view.ts`, `professional-list.tsx`). Aucun calcul ni texte nouveau (`admin.plan.*`).
- **Règles** : formule du jour seulement, sans le changement à venir, qui se lit sur la fiche ; rien sans paiement valable ; rien pour un compte en suppression, même payé, comme l'échéance et comme la fiche. En grâce : échéance, formule, puis suspension, dans l'ordre de la fiche.
- **Cas à connaître** : payé « Sans visio » pendant l'essai, le compte montre « Avec visio » jusqu'à la fin de l'essai, car la visio y est comprise.
- **Maquette** : conforme (partie 5 bis). La grâce après un paiement n'y est pas dessinée.
- **Comment tester** : `docs/tests.md`, 7.104. Captures : `captures-059k.spec.ts`, avec `-g CA13`.
- **Contre-épreuves**, annulées : lire `status.plan` ; montrer la formule en suppression. Chacune fait échouer des tests.
- **Reste** : revue + QA, recette PO, captures à valider par le porteur, suite e2e complète à la CI. Non vérifié sur appareil.

## Revue + QA de CA13 (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant, important ni mineur.

- **Même formule que la fiche** : ✅ dix comptes comparés dans le navigateur, un par situation (essai, essai payé, avec visio, sans visio, visio activée, paiement annulé, grâce, impayé, suspendu à la main, en suppression) ; comptes suivis par les vraies actions, au début et à la fin de chaque jour, changement à venir compris. Avant l'ouverture : aucune formule des deux côtés.
- **Requêtes** : ✅ quatre pour toute la liste, test existant ; `packages/db` n'est pas modifié.
- **Rien d'autre n'a changé** : ✅ un champ et une ligne de texte ; ordre, recherche, états, dates et tête de liste inchangés.
- **Données** : ✅ un seul champ de plus au navigateur, « Avec visio », « Sans visio » ou rien ; aucune donnée de client.
- **Accessibilité** : ✅ le nom du lien contient la formule, séparée de l'échéance ; 320 px, police à 200 %, police large ; axe sans défaut bloquant.
- **Maquette et textes** : ✅ conformes (partie 5 bis ; avis du PO, partie 6). Captures téléphone, ordinateur et 320 px à 200 % regardées : rien de coupé.
- **Tests lancés** : `administration.spec.ts` en entier, 64 réussis ; `administration-fiche.spec.ts`, 56 réussis ; aucun saut, aucune relance. `pnpm check` : vert, 3 992 réussis, aucun sauté.
- **Tests ajoutés** (`administration.spec.ts`) : visio activée, comparaison avec la fiche, nom du lien.
- **Contre-épreuves**, annulées : lire `status.plan` (10 tests échouent) ; formule montrée en suppression (2) ; formule déduite de la visio ouverte (3) ; formule masquée au lecteur d'écran (1 e2e).
- **Reste** : recette PO, captures à valider par le porteur, suite e2e complète à la CI.
- **Non vérifié** : appareil réel, vrai lecteur d'écran.

## Recette PO, CA13 (28/12/2026)
**Accepté**, sur dossier (captures téléphone, ordinateur, 320 px police à 200 % ; code). Formule en texte sous l'échéance, conforme à US-A1 (CA1) et à la maquette, partie 5 bis. Confirmé : ordre échéance, formule, suspension ; rien pour un compte en suppression ; un compte payé « Sans visio » pendant son essai montre « Avec visio » jusqu'à la fin de l'essai, le changement à venir se lisant sur la fiche. Ce dernier cas est jugé sur le code, sans capture. Aucun texte nouveau.

## Validation du porteur, CA13
2026-12-28 : captures validées (« Valider 059-k »).
