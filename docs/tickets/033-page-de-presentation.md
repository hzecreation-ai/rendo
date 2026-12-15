# Ticket 033 — Page de présentation du produit

- **Statut** : en revue
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 039 (mise en page de l'application dans le groupe `(app)`) ; 008 (P1 existe) ; 032-a (identité du produit) ; maquette de la page de présentation validée (téléphone et ordinateur, `fr` et `ar`) ; **nom du produit choisi par le porteur** (titre, logo) ; textes fixés par le PO
- **Besoins** : décision 19.2 (« une page qui représente notre outil, qui est très bien designée ») ; accroche (décision 5, réécrite au vouvoiement) ; périmètre point 7 ; architecture parties 7.0, 11 ; ADR 007
- **Recette PO** : requise (tous les textes, promesses faites sur la page)
- **Branche** : `feature/033-page-de-presentation`

## Besoin (porteur)
« Je pense à avoir une page qui représente notre outil, qui est très bien designée... Ensuite quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) » (décision 19.2).

## Objectif
À l'adresse du produit, une page soignée, rapide sur téléphone, en français (`/`) et en arabe (`/ar`), présente le produit à un professionnel et l'amène à créer son compte (P1). Elle porte l'identité du produit, jamais un thème de professionnel.

## Critères d'acceptation
- [ ] CA1 : page conforme à la maquette, à `/` (`fr`) et `/ar` (`ar`, de droite à gauche) ; sélecteur de langue qui passe d'une adresse à l'autre ; `data-theme="brand"`.
- [ ] CA1 bis : deux mises en page racines minces, `app/(landing)/layout.tsx` + `page.tsx` (`/`, `fr`) et `app/ar/layout.tsx` + `page.tsx` (`/ar`, `ar`), autour d'un même composant partagé qui reçoit la langue ; chacune appelle `setRequestLocale` en premier, pose `lang`, `dir`, `data-theme="brand"` et ne charge que les polices de l'identité du produit ; métadonnées par `getTranslations({ locale, namespace })` ; `src/i18n/request.ts` prend la langue imposée sans lire ni cookie ni en-tête (sinon comportement inchangé) ; la page d'accueil provisoire de `(app)` est supprimée (ADR 007, complément, point 1).
- [ ] CA2 : action principale « Créer mon compte » → P1. La page est **identique pour tous** (rendue à l'avance) : un professionnel déjà connecté qui suit « Créer mon compte » ou « Se connecter » arrive dans son espace parce que P1 le redirige (ticket 008). La variante « Ouvrir votre espace » de la maquette n'est pas faite (décision ci-dessous).
- [ ] CA2 bis : les liens vers le reste du site (P1, « Mes rendez-vous », confidentialité) passent par `/langue?vers=<langue de la page>&retour=…` : un visiteur venu de `/ar` arrive sur P1 en arabe (test e2e). Le lien de langue mène directement de `/` à `/ar` et inversement. Pas de redirection automatique de `/` selon la langue du navigateur.
- [ ] CA3 : la page présente l'outil lui-même, avec ce qui est dans le périmètre de `CLAUDE.md` : lien à partager, réservation, rappel WhatsApp avec « je confirme / j'annule », visio ; **aucun prix, aucun témoignage, aucun chiffre inventé** ; aucune promesse de paiement, d'annuaire ou de fonction propre à un métier.
- [ ] CA3 bis : **aucune mention des thèmes** (précision du porteur du 2026-12-14) : ni vitrine des trois thèmes, ni phrase sur le thème attribué à l'inscription ; test automatique qui vérifie l'absence des noms des thèmes et des clés `proTheme.*` sur la page, en `fr` et `ar`.
- [ ] CA4 : page rendue à l'avance (statique), sans donnée de professionnel ni de client, **prouvé par un test** qui échoue si `/` ou `/ar` deviennent rendues à la demande (lecture du résultat de `next build`, moyen au choix du développeur) ; liens vers la page de confidentialité (ticket 037, lien ajouté par lui si cette page arrive après).
- [ ] CA5 : légèreté : JavaScript initial ≤ 100 Ko compressé ; affichage principal ≤ 2,5 s en réseau mobile lent simulé ; polices dans le budget de l'ADR 007 ; aucune vidéo ; images dimensionnées, au format moderne, chargées en différé hors du premier écran ; mesure Lighthouse ajoutée à la CI.
- [ ] CA6 : référencement : titre et description par langue ; `canonical` et `hreflang` (`fr`, `ar`, `x-default`) ; image d'aperçu du produit (identité du produit) ; `sitemap.xml` et `robots.txt` servis **en production seulement** (la recette reste interdite aux moteurs, ticket 005) ; `/pro/…`, `/rdv/…`, `/visio/…`, `/mes-rendez-vous`, `/langue` jamais indexés ; règle pour les pages `/{slug}` appliquée selon la décision du PO ci-dessous.
- [ ] CA7 : tant que cette page n'est pas fusionnée, `/` redirige vers P1 (ticket 008) ; après, `/` est la page de présentation et P1 reste à `/pro/connexion`.
- [ ] CA8 : accessibilité : titres hiérarchisés, contrastes de l'identité du produit, navigation au clavier, police à 200 % sans texte coupé ; contrôle axe sans violation critique ou sérieuse.
- [ ] CA9 : tests automatiques (Playwright Chromium et WebKit, `fr` et `ar`, téléphone et ordinateur, balises de référencement, redirection avant et après) ; suite complète verte ; captures validées par le porteur ; essai sur son téléphone en recette.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (pas de thème de professionnel) : vérifiée une fois, avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : 320, 360 px ; 1280, 1440 px
- [x] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : titres longs en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel qui ouvre le lien sur son téléphone, puis revient sur son ordinateur
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 15/12/2026 (espace de noms `landing`, fichiers `packages/i18n/src/messages/{fr,ar}/landing.json`). Les mêmes clés existent en `fr` et en `ar`. Les lignes marquées **corrigé** diffèrent du fichier actuel : le développeur reprend le texte de ce tableau.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `meta.title` | Rendo — vos rendez-vous clients en un seul endroit | روندو — مواعيد زبائنكم في مكان واحد | ☑ |
| `meta.description` (**corrigé**, fr et ar) | Pour les professionnels au Maroc : partagez votre lien, vos clients réservent. Rappel sur WhatsApp et visio dans le navigateur. En français et en arabe. | للمهنيين في المغرب: شاركوا رابطكم ويحجز زبائنكم. تذكير عبر واتساب ومكالمة فيديو في المتصفح. بالعربية وبالفرنسية. | ☑ |
| `meta.imageAlt` | Logo de Rendo | شعار روندو | ☑ |
| `skipLink` | Aller au contenu | الانتقال إلى المحتوى | ☑ |
| `logo.name` / `logo.homeLabel` | Rendo / Rendo, accueil | روندو / روندو، الصفحة الرئيسية | ☑ |
| `nav.label` / `nav.login` | Navigation / Se connecter | التنقل / تسجيل الدخول | ☑ |
| `hero.kicker` | Pour tous les professionnels qui reçoivent sur rendez-vous | لجميع المهنيين الذين يعملون بالمواعيد | ☑ |
| `hero.title` (accroche validée le 2026-12-14) | Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. | سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد. | ☑ |
| `hero.subtitle` | Partagez votre lien : vos clients choisissent leur créneau. Le rappel part tout seul sur WhatsApp, et la visio s'ouvre en un geste. | شاركوا رابطكم: يختار زبائنكم الموعد الذي يناسبهم. يُرسَل التذكير تلقائيًا عبر واتساب، وتُفتح مكالمة الفيديو بلمسة واحدة. | ☑ |
| `cta.createAccount` | Créer votre compte | أنشئوا حسابكم | ☑ |
| `cta.alreadyAccount` | Vous avez déjà un compte ? | لديكم حساب؟ | ☑ |
| `cta.openSpace` | non créée (variante non retenue en V1) | — | — |
| `example.caption` | Exemple : la page de réservation d'une professionnelle, et le rappel reçu par son client. | مثال: صفحة الحجز لدى مهنية، والتذكير الذي يتلقاه زبونها. | ☑ |
| `example.alt` (**corrigé**, ar seulement) | Exemple : la page de réservation d'une professionnelle, avec visio ou sur place à côté de chaque heure, et le rappel reçu par son client sur WhatsApp, avec Je confirme et J'annule. | مثال: صفحة الحجز لدى مهنية، مع الفيديو أو الحضور بجانب كل ساعة، والتذكير الذي يتلقاه زبونها عبر واتساب، مع أؤكد وألغي. | ☑ |
| `example.reminderLabel` | Rappel sur WhatsApp | تذكير عبر واتساب | ☑ |
| `example.reminderText` | Votre rendez-vous avec Nadia Tazi est demain, mardi 22 décembre, à 11 h 15. | موعدكم مع نادية التازي غدًا، الثلاثاء 22 دجنبر، على الساعة 11:15. | ☑ |
| `example.confirm` / `example.cancel` | Je confirme / J'annule | أؤكد / ألغي | ☑ |
| `example.page.initials` / `.name` / `.job` | NT / Nadia Tazi / Coach en prise de parole | ن ت / نادية التازي / مدربة في فن الخطابة | ☑ |
| `example.page.chooseSlot` / `.continue` | Choisissez un créneau / Continuer | اختاروا موعدًا / متابعة | ☑ |
| `example.page.day1` à `day4` | lun. / mar. / mer. / jeu. | الاثنين / الثلاثاء / الأربعاء / الخميس | ☑ |
| `example.page.time1` à `time6` | 9 h 45 / 10 h 30 / 11 h 15 / 14 h 45 / 15 h 30 / 16 h 15 | 09:45 / 10:30 / 11:15 / 14:45 / 15:30 / 16:15 | ☑ |
| `section.points.link` | Un lien à partager. Vos clients n'installent rien. | رابط تشاركونه. لا يحتاج زبائنكم إلى تثبيت أي شيء. | ☑ |
| `section.points.reminder` | Un rappel sur WhatsApp, pour confirmer ou annuler. | تذكير عبر واتساب للتأكيد أو الإلغاء. | ☑ |
| `section.points.video` | La visio s'ouvre depuis le rappel, en un geste. | تُفتح مكالمة الفيديو من التذكير بلمسة واحدة. | ☑ |
| `section.steps.title` | Comment ça marche | كيف يعمل؟ | ☑ |
| `section.steps.1.title` / `.text` | Créez votre compte / Avec Google, ou avec un code reçu par e-mail. Aucun mot de passe à retenir. | أنشئوا حسابكم / عبر Google، أو برمز يصلكم عبر البريد الإلكتروني. لا كلمة مرور لتتذكروها. | ☑ |
| `section.steps.2.title` / `.text` | Indiquez vos créneaux / Cochez vos jours et vos heures. Pour chaque plage : visio ou sur place. | حدّدوا أوقاتكم / اختاروا أيامكم وساعاتكم. لكل فترة: فيديو أو حضوريًا. | ☑ |
| `section.steps.3.title` / `.text` | Partagez votre lien / Envoyez-le sur WhatsApp. Vos clients réservent, et le rendez-vous arrive dans votre agenda. | شاركوا رابطكم / أرسلوه عبر واتساب. يحجز زبائنكم، ويظهر الموعد في جدول مواعيدكم. | ☑ |
| `section.clients.title` | Pour vos clients aussi, c'est simple | وبالنسبة لزبائنكم، الأمر بسيط أيضًا | ☑ |
| `section.clients.noAccount` | Pas de compte à créer pour réserver la première fois : un nom et un numéro WhatsApp suffisent. | لا حاجة لإنشاء حساب للحجز أول مرة: يكفي الاسم ورقم واتساب. | ☑ |
| `section.clients.reminders` | Un rappel sur WhatsApp la veille et une heure avant, pour confirmer ou annuler d'un geste. | تذكير عبر واتساب في اليوم السابق وقبل ساعة، للتأكيد أو الإلغاء بلمسة واحدة. | ☑ |
| `section.clients.video` | La visio s'ouvre dans le navigateur, sans rien installer. Elle n'est jamais enregistrée. | تُفتح مكالمة الفيديو في المتصفح دون تثبيت أي شيء، ولا تُسجَّل أبدًا. | ☑ |
| `section.clients.exampleAlt` | Exemple : le rappel reçu une heure avant un rendez-vous en visio, avec Je confirme, J'annule et Rejoindre la visio. | مثال: التذكير قبل ساعة من موعد عبر الفيديو، مع أؤكد وألغي والانضمام إلى مكالمة الفيديو. | ☑ |
| `section.clients.exampleLabel` | Rappel sur WhatsApp, une heure avant | تذكير عبر واتساب، قبل ساعة | ☑ |
| `section.clients.exampleText` | Votre rendez-vous en visio avec Nadia Tazi commence à 11 h 15. | يبدأ موعدكم عبر الفيديو مع نادية التازي على الساعة 11:15. | ☑ |
| `section.clients.exampleJoin` | Rejoindre la visio | الانضمام إلى مكالمة الفيديو | ☑ |
| `section.clients.exampleNote` | Exemple de rappel. Son texte exact sera fixé plus tard. | مثال للتذكير. سيُحدَّد نصه النهائي لاحقًا. | ☑ |
| `section.all.title` | Tout au même endroit | كل شيء في مكان واحد | ☑ |
| `section.all.agenda` | Votre agenda, sur ordinateur et sur téléphone. | جدول مواعيدكم، على الحاسوب وعلى الهاتف. | ☑ |
| `section.all.history` | L'historique de chaque client et le nombre de vos rendez-vous. | سجل كل زبون وعدد مواعيدكم. | ☑ |
| `section.all.languages` | En français et en arabe. | بالعربية وبالفرنسية. | ☑ |
| `final.title` | Commencez par votre lien. | ابدؤوا برابطكم. | ☑ |
| `footer.privacy` | Confidentialité (clé créée par le ticket 037 avec son lien) | الخصوصية | — |
| lien de langue | reprend `common.language.*` (pas de `landing.footer.language`) | — | ☑ |

Arabe : relu par le PO (forme polie au pluriel, mots du Maroc : « دجنبر », « زبائن », chiffres occidentaux) ; relecture par un locuteur natif marocain toujours conseillée avant la publication publique (ticket 028), sans bloquer ce ticket.

## Hors périmètre
- Prix, abonnement, paiement ; témoignages ; chiffres d'usage ou de résultats ; blog ; formulaire de contact (non prévus).
- **Les thèmes** : jamais présentés ni évoqués sur cette page ; ils n'apparaissent que dans l'espace du professionnel, au menu « Thème » (ticket 032-z). Le thème A est attribué d'office à la création du compte, sans écran ni texte qui l'annonce.
- Annuaire ou recherche de professionnels (« Ce que le produit ne fait pas », point 3).
- Sous-domaine ou nom de domaine propre au professionnel (partie 13.4).
- Achat du nom de domaine et mise en production (ticket 028).

## Questions au porteur
Aucune (il choisit le nom du produit et valide la maquette avec le designer).

## Décisions
- 2026-12-14, architecte : adresses `/` et `/ar` (Google recommande une adresse par langue) ; page statique ; budget identique à C1 (ADR 007).
- 2026-12-14, porteur (rapporté par le chef de projet), en voyant un brouillon du designer : « faut pas parler de theme sur la page ! » → CA3, CA3 bis et « Hors périmètre ».
- 2026-12-14, architecte : indexation des pages `/{slug}` des professionnels par les moteurs de recherche **à trancher par le PO** avant le développement ; proposition : non indexées en V1 (chaque professionnel amène ses clients par son lien ; moins d'exposition pour les métiers sensibles).
- 2026-12-14, architecte (après la revue + QA du ticket 007 ; détail : ADR 007, « Complément du 2026-12-14 », point 1) :
  - **Rendu à l'avance** : plusieurs mises en page racines. Le reste du site garde la sienne, langue par cookie, dans le groupe `(app)` (déplacement fait par le ticket 039) ; `/` et `/ar` ont chacune une mise en page racine mince qui fixe sa langue (`setRequestLocale`). Rejeté : un segment `[locale]` à la racine, qui entrerait en conflit avec les pages des professionnels `/{slug}` (étape 4).
  - **Professionnel connecté** : page identique pour tous ; P1 redirige un professionnel connecté vers son espace. La variante d'en-tête « Ouvrir votre espace » (maquette, planche 4a) n'est **pas** retenue en V1 : il faudrait du JavaScript qui interroge le serveur ou une page rendue à la demande. La clé `landing.cta.openSpace` n'est donc pas utilisée.
  - **« Mes rendez-vous »** : lien affiché seulement quand le compte client est visible (`CLIENT_ACCOUNT_VISIBLE`, lu à la construction ; ticket 027-z) ; il mène à `/mes-rendez-vous`, qui conduit à C6 sans session (ticket 027-b).
  - **Langue** : les liens vers le reste du site passent par `/langue` avec la langue de la page ; pas de redirection automatique de `/` (Google la déconseille, et la page ne serait plus rendue à l'avance). Le PO peut rouvrir ce dernier point.

## Réalisation (développeur, 15/12/2026)

Page de présentation à `/` (français) et `/ar` (arabe), conforme à la maquette, rendue à l'avance, identité du produit « Carnet ». `/` ne redirige plus vers P1 (CA7) ; P1 reste à `/pro/connexion`.

- **Mises en page racines** (CA1 bis) : `app/(landing)/layout.tsx` + `page.tsx` et `app/ar/layout.tsx` + `page.tsx`, minces, autour de `LandingRoot` (`lang`, `dir`, `ThemeScope theme="brand"`, une seule police : Fraunces en `fr`, Noto Naskh Arabic en `ar`) et de `LandingPage` ; `setRequestLocale` appelé en premier dans chaque mise en page et page ; métadonnées par `getTranslations({ locale, namespace })`. La page provisoire `app/(app)/page.tsx` est supprimée.
- **`src/i18n/request.ts`** : langue imposée d'abord (`locale`, puis `requestLocale`, fonction `imposedLocale` testée) ; sans elle, cookie puis navigateur, comme avant.
- **Liens** (CA2, CA2 bis) : « Créer votre compte » (haut et bas) et « Se connecter » → `/langue?vers=<langue de la page>&retour=/pro/connexion` ; lien de langue direct `/` ↔ `/ar` (`lang`, `hreflang`) ; aucune redirection selon le navigateur ou le cookie.
- **Contenu** (CA3, CA3 bis) : textes de la maquette (espace de noms `landing`, `packages/i18n/src/messages/{fr,ar}/landing.json`) ; exemples (page de réservation et rappels) en HTML et CSS, `role="img"` décrits ; ni thèmes, ni prix, ni paiement (test automatique en `fr` et `ar`, avec les noms des thèmes en arabe et `proTheme`).
- **Logo** : symbole de la proposition 3 « Le jour entouré » (dessin de la planche `identite/logo.html`) + nom en police des titres ; en-tête arabe avec « روندو » (décision 29) ; lien « Rendo, accueil ».
- **Référencement** (CA6) : titre, description, canonique, `hreflang` fr / ar / x-default, Open Graph, image d'aperçu 1200 × 630 (symbole crème sur prune, `opengraph-image.tsx`, dessinée à la construction). Deux réglages d'environnement : `SITE_URL` (adresse publique ; à défaut `RENDER_EXTERNAL_URL`, puis le poste local) et `SEARCH_INDEXING=1` (production seulement). Sans `SEARCH_INDEXING` : `noindex, nofollow`, `/robots.txt` « tout interdit », `/sitemap.xml` 404. Avec : `robots.txt` interdit `/pro`, `/pro/`, `/rdv/`, `/visio/`, `/mes-rendez-vous`, `/langue`, `/api/`, `/exemples/` et annonce le plan du site (`/` et `/ar`).
- **Pages `/{slug}`** : rien de nouveau, elles gardent le `noindex` de la mise en page `(app)` (proposition « non indexées en V1 » appliquée de fait ; décision du PO toujours à écrire dans ce ticket).

Mesures (Chromium téléphone, site construit) : polices 17,7 Ko (`fr`) et 67,1 Ko (`ar`), une seule famille ; affichage principal 924 ms (`fr`) et 972 ms (`ar`) en réseau mobile lent simulé (150 ms, 1,6 Mbit/s, processeur ÷ 4) ; **JavaScript 134,4 Ko compressés** (voir points d'attention) ; aucune image ni vidéo téléchargée.

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(landing)/{layout,page,opengraph-image}.tsx`, `apps/web/src/app/ar/{layout,page,opengraph-image}.tsx`, `apps/web/src/app/robots.txt/route.ts`, `apps/web/src/app/sitemap.xml/route.ts`, `apps/web/src/landing/` (`landing-page.tsx`, `landing-root.tsx`, `landing-metadata.ts`, `logo-symbol.tsx`, `preview-image.tsx`, `site-links.ts` + test), `apps/web/src/seo/site.ts` + test, `apps/web/src/i18n/imposed-locale.ts` + test, `apps/web/src/styles/themes/brand-image.ts` + test, `packages/i18n/src/messages/{fr,ar}/landing.json`, `e2e/tests/presentation.spec.ts`, `e2e/tests/captures-presentation.spec.ts`.
- Modifiés : `apps/web/src/i18n/request.ts`, `apps/web/src/components/ui/icons.tsx` (icônes lien, message, visio, lieu, personne, agenda, liste, globe), `packages/i18n/src/messages/index.ts`, `e2e/tests/home.spec.ts` et `e2e/tests/pro-connexion.spec.ts` (plus de renvoi de `/` vers P1).
- Supprimé : `apps/web/src/app/(app)/page.tsx`.

### Comment tester
- `pnpm check` puis `pnpm test:e2e` (ici avec `E2E_PORT=3200`) : 510 tests unitaires et d'intégration verts ; e2e 420 réussis, 112 sautés (mesures limitées à un navigateur, captures).
- Preuve du rendu à l'avance : `presentation.spec.ts`, « rendue à l'avance (CA4) » : lit `apps/web/.next/prerender-manifest.json` (`/` et `/ar` présents, P1 absent) et vérifie `x-nextjs-cache: HIT`.
- À la main : `pnpm build` puis `pnpm --filter @rdv/web start`, ouvrir `/` et `/ar`, suivre « Créer votre compte » depuis `/ar` (P1 en arabe).
- Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-presentation --project chromium-phone --project chromium-desktop` depuis `e2e/` (faites dans `docs/captures/033/`, non versionné : fr et ar, téléphone et ordinateur, 320 px à 200 %).

### Points d'attention pour la revue
1. **Budget JavaScript non tenu (CA5)** : 134,4 Ko compressés pour 100 Ko. La page n'a **aucun** composant client : c'est le socle de Next.js 16 et React 19 (amorçage du routeur et React), le même sur toutes les pages ; les polyfills (`nomodule`) ne sont pas téléchargés par un navigateur récent. Le même budget vaut pour C1 (ticket 014) : **décision de l'architecte nécessaire** (relever le budget, ou une autre façon de servir ces pages). Le test strict est gardé et marqué `test.fail` : il doit échouer tant que le budget n'est pas tenu, et Playwright signalera le jour où il passe. L'affichage principal, lui, est sous 1 s en réseau lent.
2. **Lighthouse en CI non ajouté** : ce serait une nouvelle dépendance (et du travail sur `.github/`, rôle du devops ; ticket 031 le prévoit). À la place, mesures Playwright dans le job e2e de la CI : JavaScript, polices, images et vidéos, affichage principal en réseau lent simulé (réglages de Lighthouse mobile).
3. **Textes** : ceux de la maquette, **à fixer par le PO** (case « Relu PO » non cochée). « Créer **votre** compte » (planche validée, vouvoiement) et non « Créer mon compte » du ticket : le PO tranche (maquette, partie 10). Nom arabe « روندو » dans l'en-tête (décision 29, relecture par des locuteurs natifs à faire). Clés ajoutées par rapport au tableau : `landing.logo.*`, `landing.nav.label`, `landing.example.page.*`, `landing.section.clients.exampleAlt`, `landing.meta.imageAlt`. Le lien de langue reprend `common.language.*` (pas de `landing.footer.language`).
4. **Non faits, par décision du ticket** : lien « Mes rendez-vous » (attend `CLIENT_ACCOUNT_VISIBLE`, ticket 027-z) ; lien « Confidentialité » (ajouté par le ticket 037) ; variante « Ouvrir votre espace » (clé `landing.cta.openSpace` non créée).
5. **Illustration aux couleurs d'Argile** : comme la maquette, la page d'exemple porte `data-theme="clay"`, **à l'intérieur** de l'illustration `role="img"` seulement, avec la police de la page (sinon Cairo serait téléchargé). Un test vérifie que la page est en `brand` et que ce seul autre jeu est dans l'illustration. Si la revue préfère une illustration aux couleurs du produit, c'est une ligne. L'illustration est en tailles fixes (comme une image) : elle ne grandit pas avec la police agrandie, sinon elle se déchirait à 320 px.
6. **Logo provisoire** : dessin de la planche, nom en police et non en tracés (critère 2 de `logo.md`) ; l'image d'aperçu n'a que le symbole (le nom viendra avec les fichiers définitifs du designer).
7. **Production (ticket 028)** : poser `SITE_URL=https://rendo.ma` et `SEARCH_INDEXING=1`. Disponibilité de `RENDER_EXTERNAL_URL` pendant la construction chez Render **[NON VÉRIFIÉ]** (sans lui, la recette prend `http://localhost:3000` pour les adresses absolues ; sans effet sur l'indexation, interdite).
8. **Mots à refuser comme lien de professionnel** (ticket 009) : ajouter `robots.txt`, `sitemap.xml` et `opengraph-image` à `ar`, `langue`…
9. `requestLocale` lit l'en-tête `X-NEXT-INTL-LOCALE` sur les pages du groupe `(app)` (comportement de next-intl) : une requête fabriquée peut y choisir la langue, valeur validée (`fr` / `ar`) ; sans conséquence.
10. **Non vérifié** : essai sur le téléphone du porteur, lecteur d'écran réel, mode sombre forcé par le téléphone, iPhone (WebKit seulement en automatique), Firefox. Test clavier fait dans Chromium (Safari ne met pas le focus sur les liens avec Tab par défaut).

## Revue + QA (JJ/MM/AAAA)

## Recette PO (15/12/2026)

**Faite sur dossier** : lecture du ticket, de la maquette, des fichiers `landing.json` (fr, ar) et des captures `docs/captures/033/` (fr et ar, téléphone, ordinateur, 320 px à 200 %). Pas d'essai sur appareil.

**Verdict : accepté avec réserves.** Les réserves sont deux corrections de texte, à faire **dans ce ticket avant la PR** (pas de nouveau ticket) :
1. `landing.meta.description`, fr et ar : ajouter « Pour les professionnels au Maroc » / « للمهنيين في المغرب » en tête (texte exact dans « Textes exacts »). Raison : le produit ne sert que le Maroc (décision 25) ; la description vue dans Google doit le dire pour ne pas attirer un professionnel d'ailleurs, et c'est le mot qu'un professionnel marocain cherche. Environ 150 caractères en fr, dans la limite d'affichage.
2. `landing.example.alt`, ar : le texte lu par le lecteur d'écran disait « نوع الموعد » (le type de rendez-vous) et omettait « أؤكد / ألغي » ; aligné sur le français.

Vérifications faites :
- **Périmètre** : chaque promesse correspond aux sept points et à leurs précisions (lien, réservation sans compte avec nom et numéro WhatsApp — écran C2, deux rappels la veille et une heure avant, « je confirme / j'annule », visio dans le navigateur sans installation et jamais enregistrée, visio ou sur place par plage, historique et nombre de rendez-vous, fr et ar, ordinateur et téléphone). Aucun prix, paiement, annuaire, témoignage, chiffre, ni métier privilégié (« prof, coach ou autre » est l'accroche validée) ; aucune mention des thèmes (vérifiée aussi sur les captures).
- **Vouvoiement** : partout en fr ; forme polie au pluriel en ar (`principes.md`, partie 3), boutons au pluriel ou en forme nominale.
- **Arabe** : naturel pour un lecteur marocain (« دجنبر », « زبائن », « حضوريًا », chiffres occidentaux) ; rien de faux.
- **Mêmes clés fr / ar** : oui (comparées une à une).
- **Titre pour les moteurs** : 50 caractères, nom du produit en tête : conforme.
- Les exemples (Nadia Tazi, rappels) sont présentés comme des exemples ; le texte réel des rappels viendra du ticket 021-c.

Points de vigilance (non bloquants) :
- « La visio s'ouvre **en un geste** » et « confirmer ou annuler **d'un geste** » sont des promesses : la recette des tickets de visio et de rappel vérifiera qu'un seul appui depuis le rappel suffit (la demande d'accès à la caméra du navigateur est tolérée). Sinon, ces textes seront revus.
- « Avec Google » et les blocs des étapes 5 à 8 (rappels, visio, historique) décrivent des fonctions pas encore faites : sans conséquence tant que la page reste en recette, non indexée ; elle ne devient publique qu'au ticket 028, quand tout existe. Pas besoin de masquer ces blocs d'ici là.
- Le lien « Confidentialité » (ticket 037) doit être présent avant la publication publique.

Décisions du PO (15/12/2026) :
- **« Créer votre compte »** (et non « Créer mon compte ») : c'est la planche validée par le porteur et la règle du vouvoiement partout. Le chef de projet aligne CA2 de ce ticket et l'architecture (partie 7.0).
- **Pages des professionnels `/{slug}` : non indexées par les moteurs de recherche en V1** (`noindex`, absentes du plan du site), comme c'est déjà le cas. Raisons : le produit n'est pas un annuaire, chaque professionnel amène ses clients par son lien (« Ce que le produit ne fait pas », point 3) ; un psychologue ou un thérapeute ne doit pas voir son activité exposée dans Google sans l'avoir choisi (données sensibles, loi 09-08) ; décision facile à rouvrir plus tard, par exemple sous forme d'un choix laissé au professionnel, si les entretiens de terrain le demandent.
- Pas de redirection automatique de `/` selon la langue du navigateur : confirmé (le lien « العربية » est visible en haut de page).

## PR
