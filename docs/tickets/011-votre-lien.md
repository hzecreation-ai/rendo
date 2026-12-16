# Ticket 011 — Votre lien de réservation à partager (écran P4)

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #22)
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 010 ; identité visuelle validée ; maquette de l'écran P4 validée
- **Besoins** : périmètre points 1 et 2 ; règle de conception 1 ; architecture partie 7.2 (P4, chronométrage P1 → P4)
- **Recette PO** : requise (texte du message partagé, chronométrage « deux minutes »)
- **Branche** : `feature/011-votre-lien`

## Besoin (porteur)
« Lien de réservation à partager : indispensable dès la première version » (décision 13.8) ; « Il reçoit son lien de réservation à partager » (décision 16.2).

## Objectif
Le professionnel voit son lien de réservation et le partage sur WhatsApp en un geste (ou le copie). Le parcours complet P1 → P4 tient en deux minutes.

## Critères d'acceptation
- [ ] CA1 : écran P4 conforme à la maquette ; action principale « Partager sur WhatsApp », action secondaire « Copier le lien » avec confirmation visible et annoncée au lecteur d'écran.
- [ ] CA2 : « Partager sur WhatsApp » ouvre WhatsApp (appli sur téléphone, WhatsApp Web sur ordinateur) avec un message prérempli contenant le lien, dans la langue du professionnel ; sur téléphone, le partage natif du système est proposé s'il existe (choix du designer).
- [ ] CA3 : le lien affiché est l'adresse complète de la page C1 du professionnel (`/{slug}`), construite à partir de l'adresse du site (variable d'environnement), jamais en dur.
- [ ] CA4 : depuis P4, accès à l'agenda (écran provisoire si 016 n'est pas fusionné). *Remplacé le 2026-12-15 par le ticket 011-b (décision 38) : plus de « Aller à votre agenda » ; retour par « Rendo » dans l'en-tête, puis par la navigation du ticket 016.*
- [ ] CA5 : test de bout en bout « prêt en deux minutes » : P1 → P2 → P3 (proposition prête cochée) → P4 sans erreur, en `fr` et `ar` (garde-fou automatique) ; **chronométrage à la main par le porteur ou un proche qui découvre l'appli**, sur la recette, en `fr` puis en `ar`, du premier appui sur P1 (ou sur « Créer mon compte » de la page de présentation si le ticket 033 est fusionné) jusqu'à l'affichage de P4 ; objectif : moins de 2 minutes ; les deux temps, la date et l'appareil (sans identifiant) sont notés dans ce ticket par le chef de projet ; le PO relit les temps lors de sa recette. Si l'objectif n'est pas tenu : fiche `BUG-NNN` décrivant l'étape qui a coûté du temps. *Modifié le 2026-12-15 (décision 38, ticket 011-b) : l'arrivée est l'agenda affiché avec le bouton « Votre lien de réservation » ; protocole dans « Décisions ».*
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : copie refusée par le navigateur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : lien long
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Arabe : pluriel poli, mots du Maroc, chiffres occidentaux ; **à faire relire par un locuteur natif** avant la publication publique (ne bloque pas ce ticket). Titre de l'onglet : `{proLink.title} · Rendo` au premier passage comme depuis le menu (pas de clé à part). `{link}` = adresse complète de la page C1, avec `https://` ; toujours de gauche à droite, aussi en arabe.

| Clé | Texte | Relu PO |
|---|---|---|
| `proSetup.step` (existante, ticket 009) + `proSetup.stepName.link` | fr : « votre lien » (→ « Étape 3 sur 3 : votre lien ») ; ar : « رابطكم » (→ « الخطوة 3 من 3: رابطكم ») | ☑ (2026-12-15) |
| `proLink.titleReady` (premier passage) | fr : « Votre lien est prêt » ; ar : « رابطكم جاهز » | ☑ (2026-12-15) |
| `proLink.title` (depuis le menu, et titre de l'onglet) | fr : « Votre lien » ; ar : « رابطكم » | ☑ (2026-12-15) |
| `proLink.intro` | fr : « Partagez-le avec vos clients. Ils choisiront leur créneau, sans rien installer. » ; ar : « شاركوه مع زبائنكم. سيختارون موعدهم دون تثبيت أي شيء. » | ☑ (2026-12-15) |
| `proLink.linkLabel` | fr : « Votre lien de réservation » ; ar : « رابط الحجز الخاص بكم » | ☑ (2026-12-15) |
| `proLink.shareWhatsApp` | fr : « Partager sur WhatsApp » ; ar : « مشاركة عبر واتساب » | ☑ (2026-12-15) |
| `proLink.shareWhatsAppHint` (lu seulement) | fr : « s'ouvre dans WhatsApp » ; ar : « يُفتح في واتساب » | ☑ (2026-12-15) |
| `proLink.copy` | fr : « Copier le lien » ; ar : « نسخ الرابط » | ☑ (2026-12-15) |
| `proLink.copied` (bouton après la copie, et annonce `role="status"`) | fr : « Lien copié » ; ar : « تم نسخ الرابط » | ☑ (2026-12-15) |
| `proLink.copyFailed` | fr : « Le lien n'a pas pu être copié. Sélectionnez-le, puis copiez-le. » ; ar : « تعذّر نسخ الرابط. حدّدوه ثم انسخوه. » | ☑ (2026-12-15) |
| `proLink.shareMessage` (message prérempli dans WhatsApp et dans le partage du téléphone) | fr : « Bonjour, vous pouvez prendre rendez-vous ici : {link} » ; ar : « مرحبًا، يمكنكم حجز موعد من هنا: {link} » | ☑ (2026-12-15) |
| `proLink.preparedMessage` | fr : « Message préparé : » ; ar : « الرسالة المُعدّة: » | ☑ (2026-12-15) |
| `proLink.shareOther` (téléphone seulement) | fr : « Partager autrement » ; ar : « مشاركة بطريقة أخرى » | ☑ (2026-12-15) |
| `proLink.tip` | fr : « Vous pouvez aussi le mettre dans votre bio Instagram ou votre statut WhatsApp. » ; ar : « يمكنكم أيضًا وضعه في نبذتكم على إنستغرام أو في حالتكم على واتساب. » | ☑ (2026-12-15) |
| `proLink.goToAgenda` (premier passage) | fr : « Aller à votre agenda » ; ar : « الذهاب إلى جدول مواعيدكم » | ☑ (2026-12-15) |
| `proLink.noSlots` | fr : « Vous n'avez pas encore indiqué vos créneaux : vos clients ne peuvent pas réserver pour l'instant. » ; ar : « لم تحدّدوا أوقاتكم بعد: لا يمكن لزبائنكم الحجز الآن. » | ☑ (2026-12-15) |
| `proLink.addSlots` | fr : « Indiquer vos créneaux » ; ar : « تحديد أوقاتكم » | ☑ (2026-12-15) |
| `proLink.loadFailed` | fr : « Votre lien n'a pas pu s'afficher. Réessayez dans un instant. » ; ar : « تعذّر عرض رابطكم. أعيدوا المحاولة بعد قليل. » | ☑ (2026-12-15) |
| `common.retry` (nouvelle clé commune, maquette des éléments de base) | fr : « Réessayer » ; ar : « إعادة المحاولة » | ☑ (2026-12-15) |
| `common.loading` (existante, réutilisée) | fr : « Chargement… » ; ar : « جارٍ التحميل… » | ☑ (2026-12-15) |
| `common.offline` (existante, réutilisée) | fr : « Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. » ; ar : « يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. » | ☑ (2026-12-15) |

## Hors périmètre
- Code QR, partage Instagram dédié : non prévus dans le périmètre.
- Aperçu du lien dans WhatsApp (ticket 017).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO (décision 38 du porteur, ticket 011-b) : **le lien sort de l'inscription**. Remplace, pour ce ticket, le « premier passage » de P4 (étape 3 sur 3, « Votre lien est prêt », « Aller à votre agenda ») et le CA4 : l'inscription finit sur l'agenda, qui porte un bouton « Votre lien de réservation » vers P4. **Chronométrage du CA5, protocole modifié** [P] (remplace la consigne et l'arrivée du protocole ci-dessous ; le reste est inchangé) :
  - consigne unique, dite à voix haute : « Créez votre compte de professionnel et indiquez vos créneaux » ;
  - **arrivée** : l'agenda affiché avec le bouton « Votre lien de réservation » (et non plus le titre « Votre lien est prêt ») ; objectif inchangé, moins de 2 minutes ;
  - puis, **hors chronomètre**, seconde consigne : « Retrouvez votre lien de réservation et partagez-le » ; noter si la personne trouve le bouton sans aide et le temps qu'il lui faut (attendu : quelques secondes). Si elle ne le trouve pas sans aide : le dire au PO avant toute fiche `BUG-NNN`.
  - Le garde-fou automatique devient P1 → P2 → P3 → agenda (bouton visible), voir 011-b, CA8.
- 2026-12-15, PO (décision 34 du porteur) : le chronométrage du CA5 inclut la saisie du numéro WhatsApp sur P2 (ticket 009). Estimation : + 10 à 15 secondes ; chemin Google ≈ 45 à 75 s, chemin code e-mail ≈ 80 à 125 s (à la limite). Si le chemin e-mail dépasse 2 minutes, noter l'étape qui coûte et en parler au porteur avant toute fiche de bug sur le numéro lui-même.
- 2026-12-15, PO (textes et règles, à partir de la maquette P4 validée, décision 23) : table « Textes exacts » fixée ; elle reprend la maquette sauf les écarts ci-dessous.
  - **Message prérempli** [P] : `proLink.shareMessage`, dans la **langue de l'interface** au moment du partage ; le lien complet (avec `https://`) **en dernier**, seul après les deux-points, pour que WhatsApp le rende cliquable et en fasse l'aperçu (ticket 017). Ni nom du produit ni nom du professionnel : c'est lui qui écrit, et WhatsApp montre déjà l'expéditeur. Il peut modifier le message dans WhatsApp avant l'envoi. « Partager sur WhatsApp » ouvre `https://wa.me/?text=` suivi du message encodé en entier (`encodeURIComponent`) ; « Partager autrement » passe le même message au partage du téléphone. Le message affiché sous les boutons (`preparedMessage`) est exactement celui qui part.
  - **Écart 1, message** : « avec moi » retiré (« Bonjour, vous pouvez prendre rendez-vous ici : {link} ») : le nom affiché peut être celui d'une activité (« Votre nom, ou celui de votre activité », ticket 009), où « avec moi » sonne faux. Arabe aligné (« معي » retiré).
  - **Écart 2, clé** : `proLink.shareWhatsApp.srHint` devient `proLink.shareWhatsAppHint` (une clé ne peut pas être à la fois un texte et un groupe, comme l'écart 3 du ticket 009). Étape : `proSetup.stepName.link`, modèle du ticket 009. Paramètre `{link}` au lieu de `{lien}`.
  - **Écart 3, textes** : `intro` « Partagez-le avec vos clients » (« partager à » est familier) ; `noSlots` sans le double « encore » ; bouton arabe « مشاركة عبر واتساب » sans article, comme « نسخ الرابط » et « مشاركة بطريقة أخرى ».
  - **Réutilisées** : `common.loading`, `common.offline` ; `common.retry` est créée ici si elle n'existe pas encore (texte de la maquette des éléments de base).
  - **Hors périmètre confirmé** : le conseil `tip` (bio Instagram, statut WhatsApp) est un simple texte, pas un partage Instagram dédié ; pas de code QR.
  - **Chronométrage « deux minutes » (CA5), protocole** [P] : une personne qui n'a jamais vu l'appli (le porteur seulement s'il n'a pas encore fait le parcours lui-même) ; consigne unique, dite à voix haute : « Créez votre compte de professionnel et obtenez votre lien de réservation » ; aucune aide pendant l'essai. Sur la recette, d'abord sur le **téléphone Android du porteur** (cas le plus lent : saisie au doigt, passage par la messagerie pour le code), puis sur l'ordinateur si le temps le permet ; un essai en `fr`, un autre en `ar` (personne différente si possible, sinon le second temps est noté « deuxième essai »). Départ : premier appui sur P1 (ou sur « Créer mon compte » de la page de présentation si le ticket 033 est fusionné) ; arrivée : titre « Votre lien est prêt » affiché. Notés dans ce ticket : temps, langue, appareil (sans identifiant), chemin de connexion (Google ou code e-mail), temps d'attente du code e-mail s'il dépasse 30 secondes (compté dans le total, mais noté à part), et l'étape où la personne a hésité. Objectif : moins de 2 minutes. Au-delà : voir la décision du 2026-12-15 ci-dessus avant toute fiche `BUG-NNN`.
- 2026-12-14, PO : CA5 précisé — le chronométrage « deux minutes » est fait **par le porteur ou un proche qui découvre l'appli**, sur la recette, en `fr` puis en `ar` ; le temps est noté dans ce ticket. Le PO ne manipule pas d'appareil : il relit le temps noté lors de sa recette.
- 2026-12-14, architecte : CA5 réécrit pour être vérifiable (qui chronomètre, où, de quel geste à quel écran, où le temps est noté, que faire s'il dépasse).

## Réalisation (développeur, 15/12/2026)

### Ce qui a été fait
- **Écran P4** (`/pro/lien`), conforme à la maquette et aux textes du PO du 2026-12-15. Deux situations, une seule adresse :
  - **premier passage** (`/pro/lien?depuis=creneaux`, ouvert par « Enregistrer » de P3 : `PRO_AFTER_SLOTS_PATH` pointe maintenant ici) : bandeau « Étape 3 sur 3 : votre lien », coche dans un rond vert, « Votre lien est prêt » (focus à l'arrivée), « Aller à votre agenda » sous un trait ;
  - **ensuite** (`/pro/lien`, future entrée « Votre lien » du menu) : titre « Votre lien », cadre de l'espace (nom du produit, « Se déconnecter »), ni coche ni lien vers l'agenda.
- **Lien** (CA3) : `siteOrigin(process.env)` (`SITE_URL`, sinon `RENDER_EXTERNAL_URL`, sinon le poste local), déjà utilisé pour la page de présentation, suivi du `slug` ; rien en dur. Affiché sans « https:// », dans une carte, toujours de gauche à droite (`<bdi dir="ltr">`), passe à la ligne n'importe où, jamais coupé par « … » ; copié et partagé complet.
- **« Partager sur WhatsApp »** (action principale) : un lien `https://wa.me/?text=` + message `proLink.shareMessage` encodé en entier (`encodeURIComponent`), dans la langue de l'interface, lien complet en dernier ; nouvel onglet (`target="_blank"`, `rel="noopener noreferrer"`), « s'ouvre dans WhatsApp » lu en description. Marche sans JavaScript.
- **« Copier le lien »** (secondaire) : presse-papiers du navigateur, sinon ancienne méthode par sélection (page servie sans https) ; devient « Lien copié » avec une coche, en vert, annoncé dans une zone `role="status"` ; redevient « Copier le lien » au geste suivant (appui ou touche). **Copie refusée** : `proLink.copyFailed` (`role="alert"`), et le lien est affiché **complet** (avec `https://`) et sélectionné en entier.
- **Message préparé** affiché sous les boutons : exactement celui qui part (avec `https://`), entre guillemets, lien de gauche à droite.
- **« Partager autrement »** : seulement si `navigator.share` existe **et** sur écran tactile (jamais sur ordinateur) ; passe le même message (`{ text }`).
- **Téléphone** : les deux boutons dans une barre fixée en bas (règle des 30 em, comme P2 et P3), mais juste après le lien dans l'ordre du code ; police à 200 % ou sans JavaScript : ils suivent le lien. **Ordinateur** : colonne de 40 rem, boutons côte à côte.
- **États** : sans créneaux (`noSlots` en information + lien « Indiquer vos créneaux » vers P3, partage possible) ; hors ligne (`common.offline`, la copie marche) ; lecture impossible (`loadFailed` + « Réessayer », formulaire qui recharge l'écran, sans bouton de partage).
- **Garde** : `requireReadyPro` (sans session → P1 ; profil ou numéro manquant → P2). Aucune mention de fuseau.
- **Textes** : `proLink` (fr, ar), `proSetup.stepName.link`, `common.retry`, textes exacts du ticket.

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(app)/pro/(espace)/lien/page.tsx`, `lien/link-share.tsx` ; `apps/web/src/app/(app)/pro/(espace)/menu-frame.tsx` ; `apps/web/src/pro-link/booking-link.ts` (+ test) ; `packages/i18n/src/messages/{fr,ar}/proLink.json` ; `e2e/tests/votre-lien.spec.ts`, `e2e/tests/captures-011.spec.ts`.
- Modifiés : `apps/web/src/auth/paths.ts` (`PRO_LINK_PATH`, `PRO_LINK_FIRST_VISIT_PATH`, `PRO_AFTER_SLOTS_PATH`) ; `(menu)/layout.tsx` (utilise le cadre commun, rendu identique) ; `components/ui/button.tsx` (`buttonClassName` exporté, pour un lien qui a l'allure d'un bouton ; rendu du bouton inchangé) ; `components/ui/icons.tsx` (bulle, copie, partage, flèche « suite ») ; `packages/i18n/src/messages/index.ts`, `{fr,ar}/proSetup.json`, `{fr,ar}/common.json` ; `e2e/playwright.config.ts` (`SITE_URL` = adresse du site des tests) ; `e2e/tests/helpers/database.ts` (`addWeeklyAvailability`) ; `e2e/tests/vos-creneaux.spec.ts` (après P3 : P4).

### Comment tester
- `pnpm check` : vert le 15/12/2026 (55 + 40 + 274 domaine + 8 + 118 + 196 = 691 tests).
- `E2E_PORT=3192 pnpm test:e2e` : 835 réussis, 305 sautés (captures, cas propres à un format ou à un moteur), 0 échec (BUG-002 non rencontré).
- À la main : `pnpm dev`, nouveau compte, P2, P3 (cocher « En semaine, en journée »), « Enregistrer » → P4. Essayer « Partager sur WhatsApp » (téléphone : l'appli ; ordinateur : WhatsApp Web), « Copier le lien » puis coller, « Partager autrement » sur téléphone, `/pro/lien` directement (version du menu). Sans `SITE_URL`, le lien est `localhost:3000/…` : poser `SITE_URL` pour l'adresse réelle (en recette, Render fournit `RENDER_EXTERNAL_URL`).
- Captures (non versionnées) : `docs/captures/011/` — A, B, C × téléphone et ordinateur (fr) ; A en arabe × téléphone et ordinateur ; depuis le menu, Nuit et safran, « Lien copié » (téléphone, ordinateur) ; depuis le menu, Encre, arabe (ordinateur) ; copie refusée ; sans créneaux ; hors ligne ; 320 px à 200 % en Nuit et safran, fr et ar. Commande en tête de `captures-011.spec.ts`.

### Points d'attention pour la revue
- **Une adresse, deux situations** : P4 vit hors du groupe `(menu)` (comme P2 et P3) parce qu'il est aussi l'étape 3 ; le premier passage est reconnu par `?depuis=creneaux` (mêmes constantes que « Retour » de P3). La version « menu » reprend le cadre de l'espace, sorti de `(menu)/layout.tsx` dans `menu-frame.tsx`. Le **menu lui-même n'existe pas encore** : l'entrée « Votre lien » active (maquette 1b, 2c) et le squelette de chargement « depuis le menu » (3a) restent au ticket qui créera le menu. Pas de `loading.tsx` : il cacherait la page sans JavaScript (contenu envoyé en différé, ticket 032-b).
- **« Réessayer »** : l'état `loadFailed` couvre une lecture qui échoue dans la page (plages horaires). Si la base tombe, la lecture du compte, faite d'abord par la mise en page de l'espace (thème), échoue avant : page d'erreur générale de Next.js. Pas de test automatique de cet état (pas de moyen de faire échouer une seule requête).
- **Message préparé affiché avec `https://`** : la maquette le montrait sans ; la décision du PO (« exactement celui qui part ») l'emporte. La carte du lien reste sans `https://`, sauf après une copie refusée.
- **Guillemets** du message préparé : `« … »` (fr, espaces insécables) et `«…»` (ar), par la mise en forme (`quotes`), comme la maquette.
- **Sans JavaScript**, « Copier le lien » est affiché mais ne fait rien (WhatsApp marche).
- **Lien à 320 px et police à 200 %** : il se coupe n'importe où (« localhos/t:3192/… »), comme demandé par la maquette (3f) : jamais de « … » ni de défilement de côté.
- **Clavier dans Safari** : le test clavier est sauté dans WebKit (Tab n'atteint pas les liens sans réglage), comme les autres écrans.
- **Partage du téléphone** : vérifié avec un `navigator.share` remplacé dans les tests (Pixel 7 et iPhone 15 émulés) ; le vrai panneau du téléphone n'est pas testé.
- **Non vérifié** : sur le téléphone Android du porteur et sur iPhone (ouverture de l'appli WhatsApp, WhatsApp Web sur un ordinateur non connecté, partage du téléphone, police système au maximum, mode sombre forcé) ; lecteur d'écran réel ; arabe non relu par un locuteur natif ; captures non validées par le porteur (CA6) ; **chronométrage « deux minutes » à la main (CA5) à faire sur la recette** par le porteur ou un proche (le test automatique P1 → P4, fr et ar, n'est qu'un garde-fou). Lien réel `rendo.ma/…` seulement une fois `SITE_URL` posée en production.

## Revue + QA (15/12/2026)

**Verdict : vert.** L'écran P4 est conforme à la maquette et aux textes du PO ; un petit défaut de focus et un test instable ont été corrigés par la QA ; il reste un point important à reporter au ticket 028 (adresse du site en production), sans blocage pour ce ticket.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (55 + 40 + 274 domaine + 8 + 118 + 196 = 691 tests), rejoué vert après les corrections de la QA.
- `E2E_PORT=3202 pnpm test:e2e` (par projets, un seul build) : chromium-phone 222 réussis / 65 sautés ; chromium-desktop, webkit-phone, webkit-desktop 620 réussis / 240 sautés / **1 échec** (« barre du bas » dans webkit-phone, test instable : vert 20 fois seul, cause trouvée et corrigée, voir plus bas). Après corrections : `votre-lien` + `vos-creneaux` sur les 4 projets, 205 réussis, 7 sautés, 0 échec. BUG-002 non rencontré.

### Critères d'acceptation
- CA1 : ✅ maquette (captures régénérées et regardées : Argile ar téléphone, Nuit et safran ar 320 px à 200 %) ; « Partager sur WhatsApp » principal, « Copier le lien » secondaire ; « Lien copié » dans `role="status"` (zone présente dès le départ, donc annoncée), copie refusée dans `role="alert"` ; tests e2e.
- CA2 : ✅ `https://wa.me/?text=` + message entier encodé (`encodeURIComponent` : `&`, `?`, `#`, accents, arabe), langue de l'interface, lien complet en dernier, nouvel onglet `noopener noreferrer` ; « Partager autrement » seulement avec `navigator.share` et écran tactile, même message. Unitaires + e2e. ⚠️ ouverture réelle de l'appli WhatsApp et de WhatsApp Web non vérifiée.
- CA3 : ✅ `siteOrigin(process.env)` + `/{slug}`, rien en dur (contre-épreuve). Voir « Important » pour la production sans `SITE_URL`.
- CA4 : ✅ « Aller à votre agenda » → `/pro` (agenda provisoire), au premier passage seulement.
- CA5 : ✅ garde-fou automatique P1 → P2 → P3 → P4, fr et ar, sans erreur. ⚠️ chronométrage à la main à faire en recette.
- CA6 : ✅ Playwright fr et ar, axe dans les trois thèmes (premier passage, copie refusée, menu), suite complète verte. ⚠️ captures non validées par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ (axe × 3, captures) ; thème sombre du système : ⚠️ non vérifié (`color-scheme: light`, à voir sur appareil).
- Police à 200 % et 320 px, fr et ar, lien de 80 caractères : ✅ rien ne déborde, pas de « … », WhatsApp atteignable, boutons à la suite du lien.
- Hors ligne : ✅ encadré gris, la copie marche. Réseau lent : ✅ par construction (lien, message et bouton WhatsApp envoyés par le serveur, utilisables avant les scripts ; c'est le cas « sans JavaScript », testé).
- États : sans créneaux ✅ ; copie refusée ✅ ; « n'a pas pu s'afficher » : lu dans le code seulement (pas de test automatique).
- RTL : ✅ lien `<bdi dir="ltr">`, guillemets du message bien retournés en arabe (capture).
- Clavier : ✅ (Chromium ordinateur ; WebKit sauté comme ailleurs). Lecteur d'écran réel : ⚠️ non vérifié.
- Garde : ✅ sans session → P1 ; profil incomplet → P2 ; sans créneaux → information, pas de renvoi (maquette 3d).
- Cloisonnement : ✅ le lien vient du compte de la session ; test ajouté (deux professionnels).
- Aucune mention de fuseau : ✅ (fr et ar).
- Textes : ✅ identiques au tableau (script QA : 21 clés, 42 textes, 0 écart, même jeu de clés fr/ar dans `proLink`).
- Hors périmètre du ticket, sans régression : `menu-frame.tsx` (rendu identique de l'agenda, tests de `/pro` verts), `buttonClassName` (bouton inchangé, toute la suite verte), `vos-creneaux.spec.ts` (« Enregistrer » → P4, vert sur les 4 projets).

### Revue de code
Bloquant :
- (aucun)

Important :
- `apps/web/src/seo/site.ts` / `lien/page.tsx:344` — en production sans `SITE_URL` **ni** `RENDER_EXTERNAL_URL`, le lien affiché, copié et envoyé sur WhatsApp serait `http://localhost:3000/…`, **sans aucun signal**. Chez Render, `RENDER_EXTERNAL_URL` existe à l'exécution (et P4 est rendu à chaque requête), donc la recette affiche son adresse `.onrender.com` ; le risque est un hébergement ou un réglage oublié. Proposition : au ticket 028, ajouter P4 à la liste des usages de `SITE_URL` (déjà prévue pour la page de présentation) et faire échouer le démarrage, ou au moins écrire une erreur dans le journal, si `NODE_ENV=production` et que l'origine retombe sur `localhost`. À trancher par le chef de projet / l'architecte ; ne bloque pas ce ticket.

Mineur :
- `lien/link-share.tsx` — sans JavaScript, « Copier le lien » est affiché mais ne fait rien. **Jugé acceptable** : l'appli Android et les navigateurs du pilote ont JavaScript ; le lien reste visible et sélectionnable (`select-all`) ; masquer le bouton jusqu'au chargement des scripts ferait sauter la barre du bas sur réseau lent, ce qui est pire. À revoir seulement si le ticket 032-b durcit la règle « sans JavaScript ».
- `lien/page.tsx` — `/pro/lien?depuis=creneaux` ouvert plus tard montre encore « Votre lien est prêt » et l'étape 3 sur 3 : sans conséquence (même contenu), à garder en tête quand le menu arrivera.
- État « Réessayer » sans test automatique (le développeur l'a signalé) ; base en panne → page d'erreur générale de Next.js, avant même P4.
- La maquette prévoit le squelette « Chargement… » depuis le menu (3a) et l'entrée active du menu (1b, 2c) : reportés au ticket qui crée le menu, avec une raison juste (pas de `loading.tsx` qui cacherait la page sans JavaScript).

### Petites corrections faites par la QA (commits séparés)
- `a109ffb` `lien/link-share.tsx` — la copie de secours (sans presse-papiers moderne, page servie sans https) passait par un champ caché qui gardait le focus : au clavier, après « Copier le lien », le focus tombait sur la page. Le focus est maintenant rendu au bouton (2 lignes).
- `c2bf894` `votre-lien.spec.ts` — le test « barre du bas » mesurait la position des boutons avant que la barre soit fixée (elle ne l'est qu'une fois les scripts chargés) : rouge dans WebKit sous charge. Il attend maintenant (`expect.poll`). Le test « le lien mène à C1 » ouvrait le lien calculé par le test ; il ouvre maintenant celui lu dans le bouton WhatsApp.

### Tests ajoutés par la QA (`185a1f9`)
- « copie sans presse-papiers moderne (page sans https) : copiée par sélection, le focus reste sur le bouton ».
- « cloisonnement : chaque professionnel ne voit que son lien et ses créneaux » (A avec une plage, B sans : B voit son lien, pas celui de A, et l'information « pas de créneaux »).
- `docs/tests.md`, § 7.8 (T11-01 à T11-09).

### Contre-épreuves
- Barre du bas non fixée (`sticky bottom-0 order-last` retiré) → « barre du bas » rouge (avant et après la correction du test) ; annulé.
- `siteOrigin(process.env)` remplacé par `"http://localhost:3000"` → « premier passage » rouge (`localhost:3202` attendu, `localhost:3000` reçu) ; annulé.
- `encodeURIComponent` retiré de `whatsAppShareUrl` → test unitaire « message entier encodé » rouge ; annulé.
- Rendu du focus retiré de la copie de secours → test « copie sans presse-papiers moderne » rouge (c'est aussi l'état du code du développeur) ; annulé. `git status` propre après chaque essai.

### Non vérifié
- Sur le téléphone Android du porteur et sur iPhone : ouverture de l'appli WhatsApp, vrai panneau « Partager autrement », police système au maximum, mode sombre forcé.
- WhatsApp Web sur un ordinateur non connecté ; lecteur d'écran réel.
- Production réelle (`SITE_URL`, ticket 028) ; état « Réessayer ».
- Chronométrage « deux minutes » à la main (CA5) ; captures à valider par le porteur (CA6) ; arabe à relire par un locuteur natif.

## Recette PO (15/12/2026)
Accepté, sur dossier (ticket, code des textes, captures). Les textes fr et ar sont identiques au tableau ; le message de partage, le premier passage, la version menu et les états (sans créneaux, hors ligne, copie refusée, lecture impossible) sont conformes ; aucune mention de fuseau. Le message préparé affiché avec https:// est confirmé (c'est le texte qui part). Le bouton Copier inactif sans JavaScript est acceptable. Le chronométrage CA5 reste à faire sur la recette après la fusion, par une personne qui découvre l'appli (proposition : un proche du porteur, sur son téléphone Android), en fr puis en ar ; le PO relira les temps avant de clore le ticket. Points sans réserve : espaces simples avant « : » dans tous les textes fr du projet (typographie, à voir avec le designer) ; guillemets du message arabe à regarder lors de la relecture par un locuteur natif.

## PR
