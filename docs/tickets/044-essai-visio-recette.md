# Ticket 044 — Essai de la visio à deux en recette : lien vers « Votre rendez-vous » après la réservation

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #64) ; captures validées par le porteur le 2026-12-17 (« oui ») ; textes identiques à ceux du PO, vérifiés par la QA
- **Taille** : S
- **Ticket parent** : aucun (outil d'essai, rattaché à l'étape 6 « La visio »)
- **Dépendances** : 015 (C3), 021-b (liens personnels), 021-e (C4), 022-d (« Rejoindre la visio » depuis C4) : tous fusionnés. Textes fixés par le PO (section « Textes exacts »). Aucune maquette nouvelle (voir « Décisions », point 7).
- **Besoins** : aucun besoin nouveau ; outil d'essai de la recette (décision 49 de `docs/decisions.md`). Sert à vérifier la visio côté client (périmètre, point 5).
- **Recette PO** : requise (texte visible, même s'il n'existe qu'en recette)
- **Branche** : `feature/044-essai-visio-recette`

## Besoin (porteur)
Décision 49 du 2026-12-17. Le porteur a ouvert un projet LiveKit gratuit et posé ses clés sur la recette gratuite. Il veut faire une vraie visio à deux (ordinateur côté professionnel, téléphone côté client). Or le client n'entre dans la visio que par le lien de son rappel WhatsApp, et **aucun rappel ne part en recette gratuite** (ni tâche planifiée, ni WhatsApp branché). Choix proposé « A : un interrupteur propre à la recette qui affiche, après la réservation, un lien vers la page "Votre rendez-vous" du client (jamais en production) ». Réponse du porteur : « A ».

## Objectif
En recette, et seulement en recette, quand l'interrupteur `STAGING_MANAGE_LINK_VISIBLE` est allumé, la page C3 « Votre rendez-vous est réservé » montre un lien secondaire qui ouvre la page C4 « Votre rendez-vous » de ce rendez-vous, d'où part « Rejoindre la visio ». En production, l'interrupteur est sans effet, quelle que soit sa valeur.

## Ce qu'il faut savoir avant de coder (constat de l'architecte, 2026-12-17, sur `develop` au commit fa3ec73)
- **Aucun lien `MANAGE` n'existe au moment de la réservation.** Il n'est créé que par la tâche planifiée, au départ de chaque rappel (`apps/jobs/src/send-due-reminders.ts`, `tools.createAccessLink("MANAGE")`, qui appelle `createAccessLinkForJob` de `packages/db/src/access-links.ts`). Il n'y a donc **rien à « retrouver en clair »** : la base ne garde que l'empreinte (SHA-256) et le jeton en clair n'existe qu'à la création. Ce ticket **crée un nouveau lien `MANAGE`** au moment où le client appuie sur le lien de C3.
- C3 (`apps/web/src/app/(app)/[slug]/merci/page.tsx`) retrouve la réservation par le **témoin signé** `rdv_booking` (HttpOnly, `Path=/{slug}`, une heure, `apps/web/src/booking/booking-receipt-cookie.ts`), jamais par l'adresse. C3 n'écrit rien en base ; recharger relit la même chose. Ce ticket garde cette règle : **la page C3 n'écrit toujours rien**.
- Précédent du même schéma : `joinVideoAction` de C4 (`apps/web/src/app/(app)/rdv/[token]/actions.ts`) crée un lien `JOIN_VIDEO` à l'appui sur un bouton, puis redirige vers `/visio/{jeton}`. Ce ticket fait pareil depuis C3 vers `/rdv/{jeton}`.
- Interrupteurs existants : `apps/web/src/server/feature-flags.ts` (`readSwitch`, lus à chaque requête, jamais `NEXT_PUBLIC_`).
- La recette et la production tournent toutes deux en `NODE_ENV=production` : ce n'est pas un critère utilisable.

## Choix techniques (architecte, 2026-12-17)

### 1. Nom et valeur par défaut
`STAGING_MANAGE_LINK_VISIBLE` (identifiant en anglais comme les autres variables ; suffixe `_VISIBLE` comme `VIDEO_VISIBLE` ; préfixe `STAGING_` qui dit « recette seulement »). Lecture **stricte** : seule la valeur exacte `"true"` l'allume ; absente, `"false"` ou toute autre valeur = **éteint**. Constante `STAGING_MANAGE_LINK_VISIBLE_DEFAULT = false`.

### 2. Garde-fous : jamais en production
Fonction unique `isStagingManageLinkEnabled(environment = process.env)` dans `apps/web/src/server/feature-flags.ts`. Elle rend vrai **seulement si les trois conditions** sont réunies :
1. `STAGING_MANAGE_LINK_VISIBLE === "true"` ;
2. **pas le domaine du produit** : l'hôte de `SITE_URL` et celui de `BETTER_AUTH_URL` (quand elles sont posées) ne sont ni `rendo.ma` ni `www.rendo.ma` (réutiliser la constante du domaine du produit, `PRODUCT_DOMAIN`, au lieu de réécrire le nom) ;
3. **sur Render, seulement la branche de recette** : si `RENDER === "true"`, alors `RENDER_GIT_BRANCH === "develop"` (la recette suit `develop`, la production suivra `main` : architecture, partie 12.2). Hors Render (poste local, CI, tests de bout en bout), cette condition ne s'applique pas.

Variables de Render vérifiées le 2026-12-17 dans la documentation officielle (https://render.com/docs/environment-variables) : `RENDER` vaut toujours `"true"` chez Render ; `RENDER_GIT_BRANCH` donne la branche du service ; toutes deux sont présentes au build **et à l'exécution**.

Si la condition 1 est remplie mais pas la 2 ou la 3 : l'interrupteur reste **éteint** (on ne casse jamais la production pour une variable mal posée) et le serveur écrit **une seule fois par processus** une erreur dans le journal, sans aucune valeur secrète, par exemple `STAGING_MANAGE_LINK_VISIBLE ignoré : réservé à la recette (branche ou domaine de production).` (nom de la condition refusée possible : `branche` ou `domaine` ; la branche et le domaine ne sont pas secrets mais inutile de les recopier).

**Pas de refus au démarrage** : une erreur au démarrage ferait tomber la production au premier redémarrage de l'hébergeur (le contrôle de santé de Render garde l'ancienne version seulement lors d'un déploiement, pas lors d'un redémarrage). On préfère « éteint et signalé ».

Les trois conditions sont **revérifiées dans l'action serveur** (point 3), pas seulement dans la page : appeler l'action directement, sans le lien affiché, ne donne rien quand l'interrupteur est éteint ou refusé.

### 3. Transmettre le lien sans le stocker, ni le mettre dans l'adresse de C3, ni dans un journal
- C3 (rendu GET) **ne crée rien** : elle affiche, si `isStagingManageLinkEnabled()` est vrai, un petit **formulaire** (méthode POST, sans champ visible) dont le bouton a l'apparence d'un lien secondaire. Marche sans JavaScript.
- Nouvelle action serveur `openStagingManagePageAction(slug)` dans `apps/web/src/app/(app)/[slug]/merci/actions.ts` :
  1. `isStagingManageLinkEnabled()` faux → `notFound()` (comme une adresse inconnue) ;
  2. professionnel du `slug` (`getVisibleProfessionalOfSlug`), sinon retour à `/{slug}` ;
  3. identifiant du rendez-vous lu dans le **témoin signé** `rdv_booking` (`readBookingReceipt`, même clé que C3) ; absent, faux ou expiré → retour à `/{slug}` (comme C3) ;
  4. création d'un nouveau lien `MANAGE` par une **nouvelle fonction** de `@rdv/db`, `createManageLinkForBookedAppointment(db, professionalId, appointmentId)` : elle vérifie que le rendez-vous appartient à **ce professionnel** et n'est pas annulé (sinon `null`), puis crée le lien exactement comme `createAccessLinkForJob` (même tirage, même empreinte, même échéance `getAccessLinkExpiresAt` ; factoriser la partie commune, ne pas la recopier). Respecte le cloisonnement (ticket 002, CA4) : le professionnel est connu par le lien public, le rendez-vous par le témoin signé ;
  5. redirection **303** vers `clientAppointmentPath(token)` (`/rdv/{jeton}`).
- Le jeton en clair n'existe donc que dans la réponse de redirection et dans l'adresse de C4, **exactement comme le lien du rappel WhatsApp** : rien de nouveau par rapport au fonctionnement prévu en production. Il n'est écrit ni en base (empreinte seulement), ni dans un témoin, ni dans l'adresse de C3, ni dans un journal (en cas d'erreur, journaliser seulement `error.name`, comme `joinVideoAction`).
- Chaque appui crée un nouveau lien ; les précédents restent valables jusqu'à leur échéance (même règle que les rappels) et sont effacés par la purge. Pas de plafond : l'action n'est possible qu'avec un témoin d'une heure, et seulement en recette.

### 4. Effets sur la sécurité
- Le lien `MANAGE` permet de **confirmer ou d'annuler** le rendez-vous et d'entrer dans la visio. Ici, il est remis à **la personne qui vient de réserver, sur le même navigateur** (preuve : le témoin signé, HttpOnly, limité aux pages du professionnel, une heure). Elle n'obtient aucun droit sur un autre rendez-vous.
- Ce qui change par rapport à la production : en production, recevoir le lien prouve que l'on détient le **numéro WhatsApp** saisi ; ici, on l'obtient sans cette preuve. Quelqu'un qui réserve avec le numéro d'un autre peut donc annuler ou rejoindre **son propre** rendez-vous, ce qu'il pouvait déjà empêcher en ne venant pas. **Acceptable en recette** (données d'essai, numéros du porteur et de ses proches) ; **pas acceptable en production**, d'où les garde-fous du point 2.
- La visio reste gardée par ses propres règles : `VIDEO_VISIBLE`, fenêtre d'accès (15 minutes avant à 30 minutes après), un seul appareil à la fois.
- Les journaux de requêtes de l'hébergeur peuvent montrer l'adresse `/rdv/{jeton}`, comme pour un lien de rappel : rien de nouveau.

### 5. Où le porteur pose la variable
- **Dans le tableau de bord de Render**, service `rendo-recette`, onglet *Environment* : `STAGING_MANAGE_LINK_VISIBLE` = `true`, puis « Save, rebuild, and deploy ». **Pas dans `render.yaml`** : la variable reste un réglage d'essai qu'on retire d'un clic, et elle ne risque pas d'être recopiée dans un futur fichier de production. Le développeur ajoute dans `render.yaml`, à côté de `envVars`, un commentaire d'une ligne : « `STAGING_MANAGE_LINK_VISIBLE` : à poser dans le tableau de bord, jamais ici (ticket 044). »
- Le développeur met à jour `docs/deploiement.md` :
  - une ligne dans le tableau « Variables d'environnement de la recette » (nom, « interrupteur public, sans secret, recette seulement ; sans effet sur la branche `main` ou le domaine `rendo.ma` », « posée par le porteur pour l'essai de la visio à deux ; à retirer après ») ;
  - la partie « Essayer la visio en recette » : ligne « Côté client » du tableau (« Oui, avec `STAGING_MANAGE_LINK_VISIBLE=true` »), étape 3 (après « Réserver » : appuyer sur le nouveau lien, **garder cet onglet ouvert ou l'ajouter aux favoris** : C3 ne le redonne qu'une heure, sur ce navigateur, et la visio n'ouvre que 15 minutes avant l'heure, au moins 4 heures plus tard), « Pour l'essai à deux » (A fait) et « Après l'essai » (retirer la variable).
- Pas de `.env.example` à toucher (la variable est facultative et éteinte par défaut), sauf une ligne commentée si l'usage du fichier le veut.

### 6. Tests
- **Unitaires** (`apps/web/src/server/feature-flags.test.ts`) : `isStagingManageLinkEnabled`
  - éteint par défaut (variable absente), `"false"`, `"TRUE"`, `"1"`, `""` → faux ;
  - `"true"` hors Render, sans `SITE_URL` → vrai (poste local, CI) ;
  - `"true"` avec `RENDER=true` et `RENDER_GIT_BRANCH=develop`, `SITE_URL` en `.onrender.com` → vrai ;
  - `"true"` avec `RENDER=true` et `RENDER_GIT_BRANCH=main` → faux ; branche absente → faux ;
  - `"true"` avec `SITE_URL=https://rendo.ma` ou `https://www.rendo.ma/` (même hors Render, même sur `develop`) → faux ; idem avec `BETTER_AUTH_URL` ;
  - le refus écrit une seule erreur dans le journal par processus, sans la valeur des variables.
- **Intégration** (`packages/db/src/access-links.int.test.ts` ou fichier voisin) : `createManageLinkForBookedAppointment`
  - crée un lien `MANAGE` dont l'empreinte est en base, pas le jeton ; échéance = `getAccessLinkExpiresAt` du rendez-vous ; le jeton rendu ouvre C4 (`findAccessLinkAppointment` le retrouve) ;
  - rendez-vous d'un autre professionnel → `null`, aucun lien créé ; rendez-vous annulé → `null` ; identifiant inconnu → `null`.
- **De bout en bout** (Playwright, nouveau fichier `e2e/tests/essai-visio-recette.spec.ts`) :
  - premier serveur (interrupteur absent) : après une réservation, C3 **ne montre pas** le lien ; un envoi direct du formulaire de l'action n'ouvre pas C4 ;
  - deuxième serveur (`@video-on`, où l'on ajoute `STAGING_MANAGE_LINK_VISIBLE: "true"` dans `playwright.config.ts`) : réserver un créneau en visio → C3 montre le lien → l'appui ouvre C4 du bon rendez-vous (nom du professionnel, heure) → l'adresse de C3 reste `/{slug}/merci` sans jeton ; rendez-vous dans la fenêtre de visio (aide `e2e/tests/helpers/database.ts`) : le bouton « Rejoindre la visio » de C4 ouvre C5 ;
  - vérifier qu'aucun test existant du deuxième serveur qui passe par C3 ne casse (captures comprises) ; sinon, le dire dans la réalisation.
  - axe sur C3 avec le lien affiché (thème A).
- Pas de test de bout en bout du refus « branche `main` » : la condition est couverte par les tests unitaires (on ne simule pas Render dans Playwright).

### 7. Ce qui reste hors du produit
Le lien n'apparaît que sur C3, que pour un rendez-vous réservé dans cette visite, que si l'interrupteur est allumé **et** autorisé. Il n'existe pas dans l'espace du professionnel, ni dans le compte client, ni dans un e-mail.

## Critères d'acceptation
- [x] CA1 : interrupteur `STAGING_MANAGE_LINK_VISIBLE` éteint par défaut ; seule la valeur exacte `true` l'allume (choix 1).
- [x] CA2 : l'interrupteur est sans effet, et une erreur unique est journalisée sans valeur, quand le site tourne sur Render sur une autre branche que `develop`, ou quand `SITE_URL` ou `BETTER_AUTH_URL` désigne `rendo.ma` ou `www.rendo.ma` (choix 2). Le site démarre normalement dans ce cas.
- [x] CA3 : interrupteur allumé et autorisé : C3 montre, sous le bloc des rappels et sous la forme d'un lien secondaire (« Terminé » reste la seule action principale), le texte `booking.done.stagingManageLink` et la mention `booking.done.stagingNotice`, pour un rendez-vous en visio comme sur place.
- [x] CA4 : l'appui sur ce lien crée un nouveau lien `MANAGE` pour le rendez-vous du témoin de réservation, puis ouvre C4 `/rdv/{jeton}` de ce rendez-vous. Témoin absent ou expiré → retour à C1 ; interrupteur éteint ou refusé → « introuvable ». Marche sans JavaScript.
- [x] CA5 : le jeton n'est ni en base (empreinte seulement), ni dans un témoin, ni dans l'adresse de C3, ni dans un journal ; la page C3 elle-même n'écrit toujours rien en base.
- [x] CA6 : depuis C4 ouvert ainsi, pendant la fenêtre de visio, « Rejoindre la visio » ouvre C5 (avec `VIDEO_VISIBLE=true`).
- [x] CA7 : `docs/deploiement.md` (tableau des variables, « Essayer la visio en recette ») et le commentaire de `render.yaml` sont à jour (choix 5).
- [x] CA8 : tests automatiques ajoutés (choix 6) ; suite complète verte (`pnpm check` puis `pnpm test:e2e`).
- [ ] CA9 : captures de C3 avec le lien (A-fr-téléphone, A-ar-ordinateur ; les autres thèmes ne changent que de couleurs) ; après fusion et pose de la variable par le porteur, essai à deux sur la recette (ordinateur + téléphone Android) validé par le porteur. « Non vérifié sur appareil » écrit ici s'il n'a pas pu être fait.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thèmes A, B, C : couleur du lien par les jetons du thème)
- [x] Police agrandie (le lien et la mention passent à la ligne sans être coupés)
- [x] Petit écran et grand écran
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur (témoin expiré, rendez-vous annulé entre-temps, erreur de la base → retour à C3 sans jeton journalisé)
- [ ] Valeurs extrêmes
- [x] Français et arabe (droite à gauche)

## Textes exacts
Fixés par le PO le 2026-12-17 (recette seulement, mais visibles du porteur et de ses proches ; vouvoiement). Fichiers : `packages/i18n/src/messages/{fr,ar}/booking.json`, bloc `done`. Arabe à faire relire par un locuteur natif, comme le reste de C3 (ne bloque pas : texte de recette seulement).

| Clé | Texte (fr) | Texte (ar) | Relu PO |
|---|---|---|---|
| `booking.done.stagingManageLink` | Ouvrir la page de votre rendez-vous | افتحوا صفحة موعدكم | ☑ 2026-12-17 |
| `booking.done.stagingNotice` | Version d'essai : ce lien n'existe qu'ici. Dans l'appli publiée, il arrive dans le rappel WhatsApp. Pour une visio, gardez la page ouverte ou en favori : elle ne s'ouvre que 15 minutes avant l'heure. | نسخة تجريبية: هذا الرابط موجود هنا فقط. في التطبيق المنشور، يصلكم في تذكير واتساب. إذا كان الموعد بالفيديو، أبقوا الصفحة مفتوحة أو احفظوها في المفضلة: لا يُفتح الفيديو إلا قبل الموعد بـ15 دقيقة. | ☑ 2026-12-17 |

Décisions du PO (2026-12-17) :
- **La mention `booking.done.stagingNotice` est gardée**, affichée juste sous le lien, en texte secondaire (pas d'encadré d'alerte) : un proche qui fait l'essai comprend pourquoi ce lien existe et qu'il ne le retrouvera pas ailleurs.
- **Une seule mention pour les deux modes** : « Pour une visio, … » rend la dernière phrase juste aussi pour un rendez-vous sur place (CA3 montre le lien dans les deux cas). Pas de clé distincte par mode.
- « 15 minutes avant l'heure » reprend la fenêtre d'accès existante (choix 4) ; si cette fenêtre change, ce texte change avec elle.
- Pas de nom du produit ni de mot technique (« recette », « jeton ») : « Version d'essai » et « appli publiée » suffisent.
- **`booking.done.modeVideo` reste inchangée** en fr et en ar (« Le lien de la visio sera dans votre rappel WhatsApp. ») : c'est le texte du produit, et la mention d'essai explique l'écart. Aucun autre texte de C3 ne bouge.

## Hors périmètre
- Envoyer les rappels en recette (tâche planifiée payante, WhatsApp réel : tickets 021-z et 022-z).
- Retrouver le lien plus tard (après l'heure du témoin, sur un autre navigateur) : le porteur garde l'onglet ou le favori.
- Tout changement du comportement en production, de C4, de C5 ou des textes du produit.
- Une maquette : simple lien secondaire dans les styles existants ; le designer peut le relire sur les captures.

## Questions au porteur
Aucune. (L'emplacement de la variable et sa suppression après l'essai sont expliqués dans `docs/deploiement.md`.)

## Décisions
- 2026-12-17, porteur : choix « A » (décision 49 de `docs/decisions.md`).
- 2026-12-17, architecte : choix techniques 1 à 7 ci-dessus (nom, garde-fous sans refus au démarrage, action serveur et nouveau lien `MANAGE`, variable posée dans le tableau de bord et non dans `render.yaml`, tests).
- 2026-12-17, PO : textes exacts fixés (section « Textes exacts ») ; mention d'essai gardée, une seule pour les deux modes ; `booking.done.modeVideo` inchangée.

## Réalisation (développeur, 17/12/2026)

Fait selon les choix 1 à 7 de l'architecte et les textes du PO, sans nouvelle dépendance.
- **Interrupteur** : `isStagingManageLinkEnabled()` et `STAGING_MANAGE_LINK_VISIBLE_DEFAULT = false` dans `feature-flags.ts`. Lecture stricte (`"true"` seulement). Refus si `SITE_URL` ou `BETTER_AUTH_URL` a pour hôte `rendo.ma` ou `www.rendo.ma` (casse et point final ignorés ; adresse illisible = pas le domaine du produit), ou si `RENDER=true` et `RENDER_GIT_BRANCH` n'est pas `develop`. Refus : éteint, et une seule erreur par processus (`STAGING_MANAGE_LINK_VISIBLE ignoré : réservé à la recette (branche ou domaine de production).`, avec `{ condition: "domaine" | "branche" }`, sans aucune valeur). Aucun refus au démarrage.
- **`PRODUCT_DOMAIN`** déplacé de `link-preview/preview-image-store.ts` vers `seo/site.ts` (même valeur ; l'aperçu l'importe de là). Sinon `feature-flags.ts` aurait chargé le code de dessin des images d'aperçu. Petit déplacement hors du périmètre strict, signalé ici.
- **`@rdv/db`** : nouvelle `createManageLinkForBookedAppointment(db, professionalId, appointmentId)`, cloisonnée (rendez-vous de ce professionnel, non annulé, sinon `null` sans rien créer). La création commune (tirage, hash, échéance, insertion) est factorisée dans `insertAccessLink`, partagée avec `createAccessLinkForJob`. Liste figée des exports (`index.test.ts`) mise à jour.
- **Action** `openStagingManagePageAction(slug)` (`[slug]/merci/actions.ts`) : interrupteur revérifié (sinon `notFound()`), professionnel du lien, témoin `rdv_booking` (lu comme C3), nouveau lien `MANAGE`, redirection vers `/rdv/{jeton}` (303 d'une action serveur). Témoin absent ou faux, rendez-vous annulé ou d'un autre professionnel → C1. Erreur de la base → retour à C3, journal `{ name }` seulement.
- **C3** : sous le bloc des rappels, un formulaire POST sans champ visible ; le bouton a l'allure d'un lien secondaire (souligné, couleur `primary-text` du thème, 48 px de haut), suivi de la mention en `text-small text-text-muted` (reliée par `aria-describedby`). « Terminé » reste la seule action principale. La page n'écrit toujours rien.
- **Textes** : `booking.done.stagingManageLink` et `booking.done.stagingNotice` (fr, ar) exactement comme fixés ; en français, espaces insécables avant les deux-points, comme le reste du fichier.
- **Recette** : ligne du tableau des variables, partie « Essayer la visio en recette » (tableau « Côté client », étape 3 point 5, « Pour l'essai à deux », « Après l'essai ») de `docs/deploiement.md` ; commentaire d'une ligne dans `render.yaml`.
- **Tests de bout en bout** : `STAGING_MANAGE_LINK_VISIBLE: "true"` ajouté au deuxième serveur de `playwright.config.ts`. Aucun test existant du deuxième serveur ne passe par C3 (`reserver-sans-compte` et `captures-015` tournent sur le premier) : rien de cassé.

### Fichiers modifiés
- `apps/web/src/server/feature-flags.ts`, `feature-flags.test.ts`
- `apps/web/src/seo/site.ts`, `apps/web/src/link-preview/preview-image-store.ts` (`PRODUCT_DOMAIN`)
- `apps/web/src/app/(app)/[slug]/merci/page.tsx`, `actions.ts` (nouveau)
- `packages/db/src/access-links.ts`, `access-links.int.test.ts`, `index.ts`, `index.test.ts`
- `packages/i18n/src/messages/fr/booking.json`, `ar/booking.json`
- `e2e/playwright.config.ts`, `e2e/tests/essai-visio-recette.spec.ts` (nouveau), `e2e/tests/captures-044.spec.ts` (nouveau)
- `docs/deploiement.md`, `render.yaml`

### Résultats (poste local, 17/12/2026)
- `pnpm check` : vert (format, lint, types, build ; tests unitaires et d'intégration : 1 647 réussis — web 570, db 218, domain 478, i18n 145, integrations 125, jobs 40, racine 71).
- Bout en bout liés (`E2E_PORT=3301`) : `essai-visio-recette` 24/24 (4 navigateurs × premier serveur, 4 × deuxième serveur) ; `reserver-sans-compte` et `captures-015` (C3 sur le premier serveur, pour vérifier qu'il n'a pas changé) : 102 réussis, 66 sautés (captures et tests réservés à certains navigateurs, comme avant).
- Non lancé sur le poste : le reste de `pnpm test:e2e` (laissé à la CI, décision 43). Le test du ticket s'arrête au titre de C5 : il n'entre pas dans la salle.

### Captures
`docs/captures/044/` (dossier ignoré par Git) : `C3-A-fr-telephone.png`, `C3-A-fr-ordinateur.png`, `C3-A-ar-telephone.png`, `C3-A-ar-ordinateur.png` (thème A, interrupteur allumé) ; `avant/` : C3 sans le lien (captures du ticket 015, premier serveur). Pour les refaire : `CAPTURES_DIR=… pnpm exec playwright test captures-044 --project=chromium-phone-views-off --project=chromium-desktop-views-off` depuis `e2e/`.

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/web test feature-flags.test.ts` ; `pnpm --filter @rdv/db test access-links.int.test.ts` ; depuis `e2e/` : `pnpm exec playwright test essai-visio-recette` (site construit).
3. Sur l'appareil de test : après fusion et pose de `STAGING_MANAGE_LINK_VISIBLE=true` sur `rendo-recette`, suivre « Essayer la visio en recette » de `docs/deploiement.md`.

### Points d'attention pour la revue
- Les trois conditions du garde-fou sont lues dans l'action serveur, pas seulement dans la page.
- Aucun jeton dans un `console.*`, un témoin ou l'adresse de C3 (le test de bout en bout vérifie les témoins après l'appui).
- Le test « interrupteur éteint » rejoue sur le premier serveur le formulaire relevé sur le deuxième (même site construit, même clé de chiffrement des actions, même base) : réponse 404, aucun lien `MANAGE` créé. Il dépend donc des deux serveurs de `playwright.config.ts` (ports N et N+1).
- Chaque appui crée un nouveau lien (choix 3) ; pas de plafond.
- **Non vérifié sur appareil** : l'essai à deux sur la recette (ordinateur + téléphone Android) attend la fusion et la pose de la variable par le porteur (CA9). Thèmes B et C non capturés (seules les couleurs changent, par les jetons du thème).

## Revue + QA (17/12/2026)

**Verdict : vert.** Garde-fous solides (domaine et branche, revérifiés dans l'action), cloisonnement par professionnel prouvé en base, aucun jeton dans C3, un témoin ou un journal ; textes exacts ; « Terminé » reste la seule action principale. Aucun bloquant.

### Suite complète
- `pnpm check` (worktree `qa/044`, base 5433) : vert. Format, lint, types, build ; tests : 1 647 réussis (web 570, db 218, domain 478, i18n 145, integrations 125, jobs 40, racine 71), 0 échec ; 1 655 avec les 8 tests unitaires ajoutés par la QA (web 578).
- Bout en bout liés (`E2E_PORT=3311`) : `essai-visio-recette` (avec les 8 tests ajoutés par la QA), `reserver-sans-compte`, `captures-015` : tout vert dans Chromium ; **2 échecs dans WebKit** (téléphone et ordinateur, deuxième serveur) sur le test « … puis C5 dans la fenêtre », dus au poste : le WebKit de Playwright pour Windows n'a pas WebRTC (`RTCPeerConnection` absent, vérifié), C5 affiche « Ouvrez ce lien dans Chrome ou Safari ». Rejoué seul 3 fois : même résultat ; le test `rejoindre-la-visio` du ticket 022-d (code non touché ici) échoue de la même façon. **Pas imputable au ticket** : BUG-016 ouvert. Pas rejoué sur un build de `develop` (le diff ne touche ni C4 ni C5). CI de la PR #64 : `check`, `build`, `integration` verts ; e2e encore en cours pendant la passe (non attendue).
- Reste de `pnpm test:e2e` non lancé sur le poste (laissé à la CI).

### Critères d'acceptation
- CA1 : ✅ tests unitaires (`false`, `TRUE`, `1`, vide, ` true`, `oui` → éteint).
- CA2 : ✅ tests unitaires + lecture. Cas limites ajoutés par la QA : port (`:443`, `:8443`), majuscules, point final, chemin et paramètres, une seule des deux adresses sur `rendo.ma`, branche `Develop` / `develop ` / vide / autre, `RENDER` absent. Erreur unique sans valeur ; aucun refus au démarrage (rien n'est lu à l'import).
- CA3 : ✅ e2e (visio fr, sur place ar) ; captures A-fr-téléphone et A-ar-ordinateur relues : lien souligné sous le bloc des rappels, mention en texte secondaire, « Terminé » seul bouton plein.
- CA4 : ✅ e2e : C4 du bon rendez-vous (nom, 9 h 00) ; témoin absent ou rendez-vous annulé → C1 sans lien créé ; formulaire rejoué sans interrupteur → 404 sans lien ; sans JavaScript → C4.
- CA5 : ✅ intégration (empreinte seule en base) + e2e (jeton absent des témoins, adresse de C3 inchangée, C3 ne crée aucun lien) + lecture (journal : `error.name` seulement).
- CA6 : ✅ e2e dans Chromium (C5 ouvert depuis C4) ; WebKit sur Windows : voir BUG-016.
- CA7 : ✅ lecture de `docs/deploiement.md` (tableau, « Côté client », étape 3 point 5, « Pour l'essai à deux », « Après l'essai ») et du commentaire de `render.yaml` (variable absente du fichier).
- CA8 : ✅ sous réserve de la fin de la CI e2e de la PR #64.
- CA9 : ⚠️ captures faites (thème A ; fr et ar, téléphone et ordinateur) ; **essai à deux sur la recette non vérifié sur appareil** (attend la fusion et la pose de la variable par le porteur).

### Conditions de vérification
- Thèmes : A vérifié (captures, axe) ; B et C non capturés (couleur par le jeton `primary-text`, aucun risque relevé).
- Police agrandie et petit écran : ✅ test ajouté (320 px, police à 200 %, fr et ar). Grand écran : ✅ captures ordinateur.
- États d'erreur : ✅ témoin absent, rendez-vous annulé (e2e) ; erreur de la base → retour à C3 (lecture : `redirect` hors du `try`, journal `{ name }`).
- Français et arabe : ✅ textes comparés mot pour mot à la table du PO (fr avec espaces insécables, ar identique), `dir="rtl"`.
- Hors ligne, valeurs extrêmes : sans objet.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `apps/web/src/app/(app)/[slug]/merci/actions.ts` — pas de plafond : un navigateur avec un témoin valide peut créer un lien `MANAGE` (une ligne en base) à chaque envoi, pendant une heure, sans limite. Choix assumé par l'architecte (recette seulement, purge à l'échéance). Pour fermer la porte : une petite règle du limiteur existant (`server/rate-limit.ts`) par témoin.
- `apps/web/src/server/feature-flags.ts`, `isProductionUrl` — une adresse sans schéma (`SITE_URL=rendo.ma`) est illisible pour `new URL` et n'est donc pas reconnue comme le domaine du produit ; un sous-domaine (`app.rendo.ma`) non plus (conforme au ticket). Sur Render, le garde-fou de branche couvre ces cas ; hors Render (autre hébergeur un jour), seul le domaine protège. À garder en tête si la production quitte Render.
- Le déplacement de `PRODUCT_DOMAIN` vers `seo/site.ts` est propre (une seule définition, deux usages, aucun import lourd tiré dans `feature-flags.ts`).

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA (commit `test(044) : cas limites du garde-fou de recette…`)
- `feature-flags.test.ts` : port, casse, point final, chemin ; une seule des deux adresses sur `rendo.ma` ; branche exacte `develop` sur Render ; `RENDER` absent → branche non lue.
- `essai-visio-recette.spec.ts` : « 320 px, police à 200 %, fr / ar » (rien de coupé, lien dans l'écran, 48 px de haut).

### Contre-épreuves
- `isProductionUrl` qui rend toujours faux → 9 tests unitaires rouges ; condition de branche neutralisée → 3 rouges ; « une seule fois par processus » retiré → 1 rouge.
- `createManageLinkForBookedAppointment` sans filtre `professionalId`, puis sans filtre « non annulé » → test d'intégration du cloisonnement rouge les deux fois.
- Revérification de l'interrupteur retirée de l'action (site reconstruit) → e2e « interrupteur éteint » rouge (« Expected 404, Received 303 »).
- `whitespace-nowrap` sur le lien → test 320 px / 200 % rouge (fr et ar).
- Tout annulé, `git diff` du code vide ; site reconstruit avec le code du ticket.

### Non vérifié
- Essai à deux sur la recette (ordinateur + téléphone Android du porteur) : **non vérifié sur appareil**.
- Refus réel sur Render (`main`, `rendo.ma`) : seulement par variables simulées.
- Thèmes B et C ; lecteur d'écran à la main ; arabe relu par un locuteur natif.
- Fin de la CI e2e de la PR #64 (en cours, non attendue).

## Recette PO (JJ/MM/AAAA)

## PR
