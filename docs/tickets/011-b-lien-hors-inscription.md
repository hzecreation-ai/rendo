# Ticket 011-b — Le lien de réservation sort de l'inscription

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #23)
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 011 (fusionné, PR #22) ; décision 38 du porteur. Pas de nouvelle maquette : l'agenda est encore l'écran provisoire du ticket 008 ; les captures valent validation (CA9).
- **Besoins** : périmètre points 1 et 2 ; règles de conception 1 et 3 ; décision 38
- **Recette PO** : requise (textes visibles, parcours d'inscription, chronométrage « deux minutes »)
- **Branche** : `feature/011-b-lien-hors-inscription`

## Besoin (porteur)
Décision 38 (2026-12-15), après avoir essayé la recette : « pkoi il est dans les etape d'enregistrement ! ça doit tout simplement etre une fonctionnalité dans le compte pro ! mais pâs necessairement pendant l'enregistrement ! ». À la proposition du chef de projet (inscription en deux étapes ; après l'enregistrement des créneaux, arrivée sur l'agenda ; sur l'agenda, un bouton bien visible « Votre lien de réservation » vers la page du lien, sans coche ni « Étape 3 sur 3 », en attendant le menu) : « oui vas-y ».

Pourquoi c'est utile : l'inscription ne demande que ce qui est indispensable pour recevoir des réservations (le profil, les créneaux). Le lien n'est pas une étape à franchir mais un outil du compte, qu'on ouvre quand on veut le partager.

## Objectif
L'inscription compte deux étapes (« Votre profil », « Vos créneaux ») et se termine sur l'agenda. Sur l'agenda, un bouton bien visible ouvre la page « Votre lien », qui n'a plus qu'une seule version (celle « depuis le menu » du ticket 011).

## Critères d'acceptation
- [ ] CA1 — **Deux étapes** : le bandeau de mise en route affiche « Étape 1 sur 2 : votre profil » sur P2 et « Étape 2 sur 2 : vos créneaux » sur P3 (fr et ar, textes ci-dessous) ; la barre de progression a **2 segments** (1 rempli sur P2, 2 remplis sur P3). Plus aucun écran n'affiche « sur 3 ».
- [ ] CA2 — **Fin de l'inscription** : sur P3, à la première mise en route, « Enregistrer » enregistre les créneaux puis ouvre l'**agenda** (`/pro`). Aucun écran intermédiaire, aucun message de bienvenue, aucun paramètre dans l'adresse. Depuis les Réglages (ticket 020, `context="settings"`), le comportement prévu au ticket 020 est inchangé. « Retour » de P3 vers P2 (`/pro/profil?depuis=creneaux`) est inchangé.
- [ ] CA3 — **Bouton du lien sur l'agenda** : sous le titre « Votre agenda » et la phrase provisoire, un court texte (`proSpace.agenda.linkHint`) puis un bouton **plein, couleur principale du thème** (`proSpace.agenda.openLink`, « Votre lien de réservation ») qui ouvre `/pro/lien`. C'est un lien (`<a>`) qui a l'allure d'un bouton principal (`buttonClassName` du ticket 011) : il marche sans JavaScript. Téléphone : pleine largeur, dans le fil de la page (pas de barre fixée en bas) ; ordinateur : largeur de son texte. Zone à toucher d'au moins 48 px. C'est la **seule action principale** de l'écran (règle 3) ; « Se déconnecter » reste un lien discret dans l'en-tête.
- [ ] CA4 — **P4 a une seule version** (celle « depuis le menu » du ticket 011) : titre « Votre lien », cadre de l'espace (`ProMenuFrame`), ni coche, ni bandeau d'étape, ni « Aller à votre agenda », pas de focus forcé sur le titre à l'arrivée. Titre de l'onglet inchangé : « Votre lien · Rendo ». Tout le reste de P4 est inchangé (partage, copie, message préparé, « sans créneaux », hors ligne, « Réessayer »).
- [ ] CA5 — **`?depuis=creneaux` sur `/pro/lien` est ignoré** : `/pro/lien?depuis=creneaux` (ancien favori, historique du navigateur) affiche exactement la page `/pro/lien`, sans erreur, sans redirection ni réécriture de l'adresse. Le formulaire « Réessayer » ne renvoie plus ce paramètre. La constante `PRO_LINK_FIRST_VISIT_PATH` disparaît ; `PRO_AFTER_SLOTS_PATH` vaut `PRO_HOME_PATH`. Le paramètre reste utilisé pour P2 (« Retour » de P3).
- [ ] CA6 — **Retour à l'agenda depuis P4** (en attendant la navigation du ticket 016) : dans l'en-tête du cadre de l'espace (`ProMenuFrame`), le nom « Rendo » devient un lien vers `/pro`, de nom accessible `proSpace.homeLink` (qui commence par « Rendo »). Raison : sur iPhone, le site ajouté à l'écran d'accueil n'a pas de bouton « retour » ; sans ce lien, le professionnel resterait bloqué sur P4. Le bandeau de mise en route (P2, P3) ne change pas (le nom n'y est pas un lien).
- [ ] CA7 — **Textes** : clés et textes exacts du tableau ci-dessous ; les clés retirées n'existent plus ni en fr ni en ar (vérification des clés du ticket 039 verte) ; aucune mention de fuseau sur ces écrans.
- [ ] CA8 — **Tests automatiques adaptés** ; `pnpm check` et `pnpm test:e2e` verts :
  - `votre-profil.spec.ts` : « Étape 1 sur 2 : votre profil » / « الخطوة 1 من 2: ملفكم الشخصي » ; la barre a 2 segments.
  - `vos-creneaux.spec.ts` : « Étape 2 sur 2 : vos créneaux » / « الخطوة 2 من 2: أوقاتكم المتاحة » ; après « Enregistrer » à la première mise en route, l'adresse est `/pro` (fin d'adresse `/pro$`, plus `/pro/lien?depuis=creneaux`).
  - `votre-lien.spec.ts` : les tests « premier passage » (étape 3 sur 3, « Votre lien est prêt », focus sur le titre, « Aller à votre agenda ») sont retirés ou réécrits sur la version unique ; nouveau test « `?depuis=creneaux` est ignoré » (même titre « Votre lien », pas d'étape, pas de coche, pas de « Aller à votre agenda », pas d'erreur de page) ; nouveau test « depuis l'agenda » : le bouton « Votre lien de réservation » ouvre `/pro/lien` ; puis « Rendo » ramène à `/pro` ; axe dans les trois thèmes sur la version unique (fr et ar).
  - **Parcours d'inscription « prêt en deux minutes »** (garde-fou automatique, `fr` et `ar`) : P1 → P2 → P3 (une proposition cochée) → agenda (`/pro`), bouton « Votre lien de réservation » visible ; un appui l'ouvre et le lien affiché contient le `slug` du professionnel ; aucune erreur de page.
  - Agenda : bouton visible et atteignable au clavier (Tab puis Entrée ouvre P4), fr et ar ; axe sans violation critique ou sérieuse dans les trois thèmes.
  - `captures-011.spec.ts` : plus de captures « premier passage » ; remplacé ou complété par les captures du CA9.
  - `docs/tests.md` § 7.8 : cas T11 mis à jour (premier passage retiré, cas 011-b ajoutés).
- [ ] CA9 — **Captures** (non versionnées, `docs/captures/011-b/`) validées par le porteur : agenda avec le bouton en Argile, Nuit et safran, Encre (téléphone et ordinateur, fr ; mêlés selon la matrice réduite de l'ADR 007), Argile en arabe (téléphone et ordinateur) ; agenda à 320 px et police à 200 %, fr et ar ; bandeau « Étape 1 sur 2 » (P2) et « Étape 2 sur 2 » (P3) sur téléphone, fr et ar ; P4 ouvert par `?depuis=creneaux` (version unique) sur téléphone.
- [ ] CA10 — **Chronométrage « deux minutes »** (règle de conception 1) : protocole du ticket 011, CA5, modifié le 2026-12-15 (voir la fiche 011) : l'arrivée est l'**agenda affiché avec le bouton « Votre lien de réservation »**. À faire sur la recette après la fusion ; temps notés dans la fiche 011.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée) : `color-scheme: light`, mode sombre forcé à voir sur appareil
- [x] Dans les trois thèmes (A, B, C) : captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie : 320 px à 200 %, fr et ar : le bouton ne se coupe pas (le texte passe à la ligne dans le bouton, jamais de « … »), rien ne déborde ; bandeau « Étape 2 sur 2 » lisible
- [x] Petit écran (téléphone) et grand écran (ordinateur)
- [x] Hors ligne / réseau lent : le bouton est un simple lien rendu par le serveur, utilisable avant le chargement des scripts
- [ ] États vide, chargement, erreur : sans objet sur l'agenda provisoire ; ceux de P4 inchangés
- [ ] Valeurs extrêmes : sans objet (aucune valeur saisie)
- [x] Conditions d'usage réelles du `CLAUDE.md` : professionnel sur ordinateur au bureau, sur téléphone dehors ; le bouton se voit d'un coup d'œil, en plein jour
- [x] Français et arabe (droite à gauche) : le bandeau et la barre de progression se remplissent de droite à gauche en arabe
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran : ordre de lecture de l'agenda = « Rendo » (lien), « Se déconnecter », titre, phrase provisoire, `linkHint`, bouton ; focus visible sur le bouton et sur « Rendo »

## Textes exacts
Vouvoiement ; arabe au pluriel poli, mots du Maroc, chiffres occidentaux (aussi dans « 1 من 2 ») ; **arabe à faire relire par un locuteur natif** avant la publication publique (ne bloque pas ce ticket). Espaces avant « : » comme dans le reste du projet.

**Nouvelles clés**

| Clé | Texte | Relu PO |
|---|---|---|
| `proSpace.agenda.linkHint` | fr : « Envoyez votre lien à vos clients : ils choisiront leur créneau, sans rien installer. » ; ar : « أرسلوا رابطكم إلى زبائنكم: سيختارون موعدهم دون تثبيت أي شيء. » | ☑ (2026-12-15) |
| `proSpace.agenda.openLink` (bouton principal de l'agenda, vers `/pro/lien`) | fr : « Votre lien de réservation » ; ar : « رابط الحجز الخاص بكم » | ☑ (2026-12-15) |
| `proSpace.homeLink` (nom accessible du lien « Rendo » de l'en-tête, vers l'agenda) | fr : « Rendo, votre agenda » ; ar : « Rendo، جدول مواعيدكم » | ☑ (2026-12-15) |

**Clés inchangées, textes affichés modifiés** (seul `{total}` change : 3 devient 2)

| Clé | Texte affiché | Relu PO |
|---|---|---|
| `proSetup.step` + `proSetup.stepName.profile` | fr : « Étape 1 sur 2 : votre profil » ; ar : « الخطوة 1 من 2: ملفكم الشخصي » | ☑ (2026-12-15) |
| `proSetup.step` + `proSetup.stepName.slots` | fr : « Étape 2 sur 2 : vos créneaux » ; ar : « الخطوة 2 من 2: أوقاتكم المتاحة » | ☑ (2026-12-15) |

**Clés inchangées et réutilisées** : `proSpace.agenda.title` (« Votre agenda » ; « جدول مواعيدكم »), `proSpace.agenda.placeholder` (« Votre agenda arrive bientôt sur cet écran. » ; provisoire jusqu'au ticket 016), `proSpace.signOut`, `proLink.title` (« Votre lien », titre de P4 et de l'onglet) et toutes les autres clés `proLink`.

**Clés retirées** (fr et ar, supprimées des fichiers, pas gardées en double)

| Clé | Ancien texte | Raison |
|---|---|---|
| `proSetup.stepName.link` | « votre lien » ; « رابطكم » | plus d'étape 3 |
| `proLink.titleReady` | « Votre lien est prêt » ; « رابطكم جاهز » | P4 n'a plus de premier passage |
| `proLink.goToAgenda` | « Aller à votre agenda » ; « الذهاب إلى جدول مواعيدكم » | P4 n'est plus une étape ; retour à l'agenda par « Rendo » (CA6) puis par la navigation du ticket 016 |

## Hors périmètre
- La navigation du professionnel (menu Agenda, Clients, Réglages, éventuellement « Votre lien ») : ticket 016. L'agenda réel : ticket 016.
- P3 ouvert plus tard (lien « Indiquer vos créneaux » de P4) montre encore le bandeau « Étape 2 sur 2 » : déjà prévu au ticket 020 (P3 sous les Réglages).
- Tout changement du contenu de P4 (partage, copie, message) ; le lien « Changer le thème de votre page » (032-z).
- Message de bienvenue, visite guidée, case « ne plus afficher » : non (voir Décisions).

## Questions au porteur
Aucune. Deux choix faits par le PO, signalés au chef de projet (proposition par défaut appliquée) : le texte d'accompagnement sous le bouton, et le nom « Rendo » qui devient un lien vers l'agenda (CA6).

## Décisions
- 2026-12-15, PO (décision 38 du porteur) :
  - **Libellé et forme du bouton** : « Votre lien de réservation », le libellé proposé au porteur et accepté ; même texte que l'étiquette du lien sur P4 (`proLink.linkLabel`), donc le professionnel retrouve le même mot des deux côtés. Bouton plein de la couleur du thème : sur l'agenda provisoire, il n'y a rien d'autre à faire, c'est donc l'action principale (règle 3). Pas d'icône exigée (le designer peut en ajouter une si elle aide, sans changer le texte).
  - **Texte d'accompagnement** (`linkHint`) : utile, car « Votre lien de réservation » est un nom et non un verbe ; la phrase dit à quoi sert le lien, sans promesse (« sans rien installer » est déjà dit sur P4 et vrai pour le client).
  - **« Votre lien est prêt » est retiré**, sans message de bienvenue à la place : le plus simple, conforme à la décision (« pas nécessairement pendant l'enregistrement »). Le passage du bandeau d'étapes à l'agenda suffit à dire que l'inscription est finie ; un message de plus serait un texte à lire et à fermer, contraire à « simplicité d'usage avant tout ». Si les entretiens ou le pilote montrent des professionnels perdus à l'arrivée, on reverra ce point.
  - **`?depuis=creneaux` sur P4** : ignoré sans erreur ni redirection (anciens favoris et historique).
  - **« Rendo » vers l'agenda** (CA6) : un professionnel sur iPhone (site ajouté à l'écran d'accueil, sans bouton « retour ») resterait bloqué sur P4 avant le ticket 016. Le nom accessible commence par le texte visible « Rendo » (accessibilité : le nom lu contient le texte vu).
  - **Après ce ticket** : consigne datée ajoutée aux fiches 016 (agenda et navigation) et 020 (Réglages) pour que l'accès au lien depuis l'agenda ne disparaisse pas ; notes datées dans les fiches 010 (CA6) et 011 (CA4, CA5).
  - **Maquette P4** : les états « premier passage » (1a, 2a, 2b de la planche) ne s'appliquent plus ; le reste de la maquette vaut toujours. À noter dans l'historique de la maquette par le designer.

## Réalisation (développeur, 15/12/2026)

### Ce qui a été fait
- **Deux étapes** : `SETUP_STEP_COUNT = 2`, barre à 2 colonnes ; P2 « Étape 1 sur 2 », P3 « Étape 2 sur 2 » (CA1).
- **Fin de l'inscription** : `PRO_AFTER_SLOTS_PATH = PRO_HOME_PATH` ; `PRO_LINK_FIRST_VISIT_PATH` supprimée ; « Enregistrer » de P3 (première mise en route) ouvre `/pro`. Les Réglages (`context="settings"`) et « Retour » vers `/pro/profil?depuis=creneaux` sont inchangés (CA2, CA5).
- **Agenda** : sous la phrase provisoire, `proSpace.agenda.linkHint` puis le lien `proSpace.agenda.openLink` vers `/pro/lien`, à l'allure du bouton principal (`buttonClassName({ isBlock: true })`) : pleine largeur dans le fil sur téléphone, largeur du texte à partir de `md` (même point de rupture que la mise en page de l'agenda) ; 52 px de haut (CA3).
- **P4 version unique** : plus de lecture de `searchParams` ; plus de coche, de bandeau, de « Aller à votre agenda », ni de focus forcé (prop `isFocusOnArrival`/`titleId` retirée de `LinkShare`) ; « Réessayer » ne renvoie plus de paramètre ; toujours dans `ProMenuFrame` (CA4, CA5).
- **« Rendo » vers l'agenda** dans `ProMenuFrame` (`next/link`, `aria-label` = `proSpace.homeLink`, zone de 48 px) (CA6).
- **Textes** : 3 clés ajoutées (fr, ar, caractère pour caractère du tableau), 3 clés retirées (`proSetup.stepName.link`, `proLink.titleReady`, `proLink.goToAgenda`) (CA7).

### Fichiers modifiés
- `apps/web/src/app/(app)/pro/(espace)/setup-header.tsx`, `menu-frame.tsx`, `layout.tsx` (commentaire), `(menu)/page.tsx`, `lien/page.tsx`, `lien/link-share.tsx`, `creneaux/actions.ts` (commentaire)
- `apps/web/src/auth/paths.ts`
- `packages/i18n/src/messages/{fr,ar}/proSetup.json`, `proLink.json`, `proSpace.json`
- e2e : `votre-lien.spec.ts` (tests « premier passage » réécrits ; nouveaux : `?depuis=creneaux` ignoré, « depuis l'agenda » + « Rendo », bloc « agenda : bouton » fr/ar — taille, largeur téléphone/ordinateur, ordre de lecture, clavier Tab puis Entrée, 320 px à 200 % ; axe dans les trois thèmes sur P4 et l'agenda ; parcours « deux minutes » jusqu'à l'agenda puis P4 ; sans JavaScript : « Rendo » et bouton de l'agenda), `vos-creneaux.spec.ts` (« sur 2 », 2 segments remplis, fin d'adresse `/pro$`), `votre-profil.spec.ts` (« sur 2 », 2 segments, remplissage de droite à gauche en arabe), `captures-011.spec.ts` (plus de premier passage), nouveau `captures-011b.spec.ts` (CA9)
- `docs/tests.md` § 7.8 (T11-05, 07, 08, 09 mis à jour ; T11-10 à T11-13 ajoutés)

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert. Résultat du 15/12/2026 : `pnpm check` vert (691 tests unitaires et d'intégration : web 196, db 118, domain 274, i18n 40, integrations 8, jobs 55) ; `pnpm test:e2e` (`E2E_PORT=3212`) 861 réussis, 355 sautés, 0 échec.
2. Tests ciblés : `votre-profil.spec.ts`, `vos-creneaux.spec.ts`, `votre-lien.spec.ts`.
3. À la main : `pnpm dev`, nouveau compte, P2 (« Étape 1 sur 2 »), P3 (« Étape 2 sur 2 », cocher « En semaine, en journée »), « Enregistrer » → agenda avec le bouton ; bouton → P4 « Votre lien » ; « Rendo » → agenda ; ouvrir `/pro/lien?depuis=creneaux` → même page que `/pro/lien`.
4. Captures (CA9) : `CAPTURES_DIR=… pnpm exec playwright test captures-011b --project=chromium-phone --project=chromium-desktop` depuis `e2e/`. Faites le 15/12/2026 dans `docs/captures/011-b/` (15 images, non versionnées) : agenda A, B, C (fr, téléphone et ordinateur), A en arabe (téléphone et ordinateur), agenda 320 px à 200 % (Nuit et safran, fr et ar), P2 « Étape 1 sur 2 » et P3 « Étape 2 sur 2 » (téléphone, fr et ar), P4 ouvert par `?depuis=creneaux`. À valider par le porteur.

### Points d'attention pour la revue
- **Choix** : `PRO_LINK_PATH` gardée ; `BACK_FROM_SLOTS_PARAM` ne sert plus qu'à P2. Le titre de P4 n'a plus `tabIndex={-1}` ni `id` (plus rien ne le focalise).
- **« Rendo »** : `px-1` ajouté pour la zone de 48 px ; le nom est donc décalé de 4 px par rapport au contenu (visible sur les captures, sans gêne). Le bandeau de mise en route (P2, P3) est inchangé.
- La barre de progression est vérifiée par la classe `bg-primary` des segments (elle est `aria-hidden`, sans autre prise).
- Hors périmètre, non touché : P3 rouvert plus tard (lien « Indiquer vos créneaux » de P4) montre encore « Étape 2 sur 2 » (prévu au ticket 020).
- **Non vérifié sur appareil** (téléphone Android du porteur, iPhone) ; lecteur d'écran réel non essayé ; mode sombre forcé non vu ; chronométrage « deux minutes » (CA10) à faire sur la recette après la fusion ; arabe à faire relire par un locuteur natif.


## Revue + QA (15/12/2026)

**Verdict : vert.** L'inscription compte deux étapes et finit sur l'agenda ; le bouton « Votre lien de réservation » ouvre la version unique de P4 ; aucun reste du « premier passage ». Aucun bloquant ni point important ; deux petites corrections et deux tests ajoutés par la QA.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types, unitaires et intégration, build).
- `E2E_PORT=3222 pnpm test:e2e` : **861 réussis, 355 sautés, 0 échec** (4,3 min). BUG-002 non rencontré.
- Après les ajouts QA : `votre-profil`, `vos-creneaux`, `votre-lien` sur les 4 projets : 295 réussis, 17 sautés, 0 échec.

### Critères d'acceptation
- CA1 : ✅ « Étape 1 sur 2 » / « Étape 2 sur 2 » (fr, ar) ; barre à 2 segments (1 puis 2 remplis), remplie de droite à gauche en arabe ; plus aucun « sur 3 » dans le code ni les textes (recherche). Tests e2e (assertions arabes complétées par la QA).
- CA2 : ✅ `PRO_AFTER_SLOTS_PATH = PRO_HOME_PATH` ; « Enregistrer » → `/pro` sans paramètre (e2e `/pro$`, parcours « deux minutes » fr et ar) ; contexte Réglages inchangé (lecture de `actions.ts`) ; « Retour » de P3 → `/pro/profil?depuis=creneaux` (test existant vert).
- CA3 : ✅ `<Link>` (`<a href="/pro/lien">`) à l'allure du bouton principal ; seul élément `bg-primary` de `main` ; ≥ 48 px (52) ; pleine largeur sur téléphone, largeur du texte sur ordinateur (contre-épreuve) ; marche sans JavaScript (e2e) ; ordre de lecture et Tab puis Entrée (fr, ar) ; captures regardées (Argile fr téléphone, Nuit et safran ar 320 px à 200 % : le texte passe à la ligne dans le bouton).
- CA4 : ✅ P4 dans `ProMenuFrame`, ni coche, ni bandeau, ni « Aller à votre agenda », pas de focus forcé ; titre d'onglet « Votre lien · Rendo » ; reste de P4 couvert par les tests du ticket 011, tous verts.
- CA5 : ✅ `?depuis=creneaux` ignoré : même page, adresse inchangée, aucune erreur de page (e2e) ; formulaire « Réessayer » sans champ caché ; `PRO_LINK_FIRST_VISIT_PATH` supprimée ; paramètre encore utilisé pour P2 seulement.
- CA6 : ✅ « Rendo » lien vers `/pro`, nom « Rendo, votre agenda » / « Rendo، جدول مواعيدكم » (commence par le texte visible), avec et sans JavaScript (contre-épreuve). **Pas de piège pendant l'inscription** : `ProMenuFrame` ne sert qu'à l'agenda et à P4, tous deux gardés par `requireReadyPro` ; un professionnel au profil incomplet ne voit jamais ce lien (P2 et P3 gardent le bandeau sans lien), et s'il tapait `/pro` il serait renvoyé sur P2 (garde testée, T11-06).
- CA7 : ✅ textes comparés par script au tableau : 5 textes affichés × 2 langues identiques ; 3 clés retirées absentes en fr et ar ; aucune utilisation restante (recherche dans `apps`, `packages`, `e2e`) ; aucune mention de fuseau (e2e sur l'agenda et P4). La vérification des clés du ticket 039 n'existe pas encore : contrôle fait par le script QA.
- CA8 : ✅ tests adaptés et verts (voir ci-dessus).
- CA9 : ⚠️ captures du développeur présentes (15 images) ; validation du porteur à obtenir. Aucune correction visible de la QA : pas de nouvelles captures.
- CA10 : ⚠️ chronométrage à faire sur la recette après la fusion.

### Conditions de vérification
- Trois thèmes : axe sans violation bloquante sur l'agenda et P4 (fr, ar) ✅ ; police à 200 % à 320 px (Nuit et safran, fr et ar) ✅ ; téléphone et ordinateur ✅ ; RTL ✅ ; clavier (Chromium ordinateur) ✅ ; sans JavaScript ✅ ; mode sombre forcé : non vu.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `menu-frame.tsx` — le `px-1` de « Rendo » décale le nom de 4 px par rapport au contenu et au « Rendo » du bandeau de P2/P3 (visible sur les captures). Avis QA : acceptable ; si le designer veut l'aligner, `-ms-1` (ou `-mx-1`) garde la zone de 48 px sans décalage. Non corrigé (changement visible, à trancher par le designer).
- Titre de P4 sans `tabIndex` : juste ; rien ne le focalise plus, et l'annonce de navigation de Next.js lit le titre de l'onglet.
- Barre de progression vérifiée par la classe `bg-primary` : acceptable (la barre est `aria-hidden`, sans autre prise) et prouvée par contre-épreuve ; mais le test de P2 en arabe ne comptait pas les segments remplis (il passait avec 2 segments remplis) : complété par la QA.
- Hors périmètre, déjà prévu au ticket 020 : P3 rouvert depuis P4 (« Indiquer vos créneaux ») montre « Étape 2 sur 2 » et « Enregistrer » ramène désormais à l'agenda (au lieu de P4) ; cohérent avec la décision 38.

### Petites corrections faites par la QA (commits séparés)
- `creneaux/actions.ts` : commentaire de 138 colonnes remis sous 110 (sans effet sur le code).

### Tests ajoutés par la QA
- `votre-profil.spec.ts` « parcours en arabe » : un seul segment rempli sur P2.
- `vos-creneaux.spec.ts` « P3 en arabe, textes » : 2 segments, tous deux remplis.

### Contre-épreuves
- Remplissage `index <= current` dans `setup-header.tsx` → P2 fr rouge (« Expected 1, Received 2 ») ; P2 ar vert avant l'ajout QA, rouge après.
- Bouton de l'agenda `buttonClassName()` + `self-start` → test « bouton principal, taille » rouge sur téléphone (210 px au lieu de > 372). Retirer seulement `isBlock` ne suffit pas à casser la pleine largeur (colonne flex qui étire ses enfants) : comportement juste, pas un défaut du test.
- « Rendo » vers `/pro/creneaux` → test « depuis l'agenda … « Rendo » ramène à l'agenda » rouge (téléphone et ordinateur).
- Tout annulé, `git diff` vide sur `apps/` ; site reconstruit et tests rejoués verts.

### Non vérifié
- Téléphone Android du porteur, iPhone (site ajouté à l'écran d'accueil : retour par « Rendo »), lecteur d'écran réel, mode sombre forcé.
- Clavier dans Safari (tests sautés par réglage de Safari).
- Validation des captures par le porteur (CA9), chronométrage (CA10), relecture de l'arabe par un locuteur natif.

## Recette PO (JJ/MM/AAAA)

## PR
