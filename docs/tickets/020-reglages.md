# Ticket 020 — Réglages du professionnel (écran P9)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #71)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 010, 011, 016-a (menu ; découpage du 016 le 2026-12-15) ; identité visuelle validée ; maquette de l'écran P9 validée
- **Besoins** : périmètre points 1, 2 et 7 ; règle de conception 3 ; architecture partie 7.2 (P9)
- **Recette PO** : requise (textes)
- **Branche** : `feature/020-reglages`

## Besoin (porteur)
« Une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser » (décision 7) : retrouver facilement ses créneaux, son lien et sa langue.

## Objectif
Depuis la navigation, le professionnel ouvre ses Réglages : modifier ses créneaux (P3), revoir et partager son lien (P4), changer de langue, se déconnecter. D'autres entrées s'ajoutent ensuite, chacune par son ticket : « Thème » (032-z), « Votre compte » (034, 036), « Notifications » (024), « Confidentialité » (037). La liste est conçue pour les recevoir sans refaire l'écran.

## Critères d'acceptation
- [ ] CA1 : écran P9 conforme à la maquette : une liste d'entrées, une action par sous-écran.
- [ ] CA2 : « Vos créneaux » ouvre P3 ; « Enregistrer » y revient aux Réglages ; les rendez-vous déjà pris ne sont pas modifiés par un changement de créneaux.
- [ ] CA3 : « Votre lien » ouvre P4.
- [ ] CA4 : changement de langue (`fr` / `ar`) : l'interface bascule aussitôt ; la langue du professionnel est enregistrée (elle sert à l'aperçu du lien et au message prérempli).
- [ ] CA5 : déconnexion (remplace le lien provisoire du ticket 008).
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p9-reglages.md` (maquette validée, décision 50). **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038 (dans les JSON).

Clés : **chaque ligne de réglage est un groupe** (`proSettings.<ligne>.label`, et `.hint` si besoin), pour que les lignes à venir (024, 037, 040-c) suivent la même forme et qu'aucune clé ne soit à la fois un texte et un groupe. Lignes des autres tickets : `proSettings.account.label` (034), `proSettings.theme.label` (032-z).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proNav.settings` (entrée du menu, absente des JSON) | Réglages | الإعدادات | ☑ 2026-12-18 |
| `proSettings.pageTitle` (onglet) | Réglages · Rendo | الإعدادات · روندو | ☑ 2026-12-18 |
| `proSettings.title` | Réglages | الإعدادات | ☑ 2026-12-18 |
| `proSettings.group.activity` | Votre activité | نشاطكم | ☑ 2026-12-18 |
| `proSettings.group.preferences` | Préférences | التفضيلات | ☑ 2026-12-18 |
| `proSettings.slots.label` | Vos créneaux | أوقاتكم المتاحة | ☑ 2026-12-18 |
| `proSettings.slots.hint` | Jours, heures, visio ou sur place | الأيام والساعات، فيديو أو حضوريًا | ☑ 2026-12-18 |
| `proSettings.link.label` (valeur affichée : l'adresse du lien) | Votre lien | رابطكم | ☑ 2026-12-18 |
| `proSettings.language.hint` | Elle sert aussi au message proposé quand vous partagez votre lien. | تُستعمل أيضًا في الرسالة المقترحة عند مشاركة رابطكم. | ☑ 2026-12-18 (plus précis que « message envoyé avec votre lien » : les rappels, eux, partent dans la langue du rendez-vous) |
| `proSettings.language.switchLabel` (lu seulement, dans le lien de langue) | (passer en arabe) | (التحويل إلى الفرنسية) | ☑ 2026-12-18 |
| `proSettings.language.error` | La langue n'a pas pu être changée. Réessayez dans un instant. | تعذّر تغيير اللغة. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-18 |
| `proSettings.logout.label` | Se déconnecter | تسجيل الخروج | ☑ 2026-12-18 |
| `proSettings.logout.hint` | Compte : {email} | الحساب: {email} | ☑ 2026-12-18 |
| `proSettings.back` (ordinateur, au-dessus du titre d'un sous-écran) | Réglages | الإعدادات | ☑ 2026-12-18 |
| `proSettings.backLabel` (nom de la flèche, téléphone) | Retour aux réglages | العودة إلى الإعدادات | ☑ 2026-12-18 |

Clés existantes réutilisées : `common.language.label` (« Langue », titre de la ligne), `common.language.fr` et `common.language.ar` (langue actuelle et lien vers l'autre langue), `proSlots.saved` et `proSlots.existingUnchanged` (message au retour de P3), `common.offline`, `common.loading`. La clé `proSpace.signOut` disparaît avec le lien provisoire du ticket 008 (CA5).

## Hors périmètre
- Notifications (ticket 024).
- Modifier le nom ou le métier (ticket 034), supprimer son compte (036), choisir son thème (032-z), page de confidentialité (037).
- Abonnement et paiement.

## Questions au porteur
Aucune propre à ce ticket.

## Décisions
- 2026-12-14, PO : ticket placé à l'étape 7, avant les notifications (024 en dépend).
- 2026-12-14, PO : « Votre compte » (modifier le nom affiché et le métier, supprimer le compte) recommandé au porteur (question 4) : sans lui, une faute de frappe dans le nom reste dans tous les rappels WhatsApp. S'il l'accepte, c'est un ticket à part ajouté par l'architecte.

- 2026-12-15, PO (décision 38 du porteur, ticket 011-b) : l'entrée « Votre lien » des Réglages (CA3) **s'ajoute** au bouton « Votre lien de réservation » de l'agenda (consigne datée dans la fiche 016) ; elle ne le remplace pas. P4 n'a plus qu'une version (sans étape, sans « Aller à votre agenda »). P3 ouvert depuis les Réglages ne montre plus de bandeau « Étape 2 sur 2 ».

- 2026-12-15, architecte : reprend la seconde moitié du CA6 du ticket 010. P3 s'ouvre sous les Réglages avec `context="settings"`, déjà accepté par le formulaire et l'action du 010. À faire ici : la page sous les Réglages avec sa barre de titre et le lien retour (libellé « Retour aux réglages », clé à fixer par le PO, fr et ar) ; le squelette de chargement (`common.loading`, état 3a de la maquette P3) ; le retour aux Réglages après l'enregistrement, qui remplace l'adresse provisoire, avec l'affichage de `proSlots.saved` ; `proSlots.existingUnchanged` visible (état 3h). Tests e2e fr et ar, axe.

- 2026-12-18, porteur (décision 50, point 3) : maquette P9 validée ; **« Se déconnecter » seulement dans les Réglages**, et le nom en bas du menu de côté ouvre « Votre compte ». Les critères 1 à 9 de la partie 8 de `docs/design/maquettes/p9-reglages.md` complètent CA1 à CA6. Tant que le ticket 034 n'est pas fusionné, le nom en bas du menu reste un simple texte (il devient un lien avec 034, clé `proNav.accountLabel`).
- 2026-12-18, PO : **déconnexion sans confirmation** (rien n'est perdu ; se reconnecter ne demande qu'un code). Après la déconnexion, P1 ; le retour arrière du navigateur ne rouvre pas l'espace.
- 2026-12-18, PO : **deux groupes** : « Votre activité » (Votre compte, Vos créneaux, Votre lien, Thème, dans cet ordre) et « Préférences » (Langue, puis à leur arrivée : Notifications 024, Connexion par WhatsApp 040-c, Confidentialité 037). Les libellés de ces futures lignes sont fixés dans leurs tickets. Pas de ligne « Abonnement » (pas de paiement dans l'appli).
- 2026-12-18, PO : **langue en un geste** (lien vers l'autre langue au bout de la ligne, sans sous-écran) ; elle s'enregistre sur le compte du professionnel et sert à l'aperçu du lien et au message prérempli de P4. Elle ne change pas la langue des rappels, qui suivent la langue du rendez-vous.

## Réalisation (développeur, 18/12/2026)

Écran P9 « Réglages » (`/pro/reglages`) : groupe « Votre activité » (Vos créneaux, Votre lien avec son adresse), groupe « Préférences » (Langue, avec l'autre langue au bout de la ligne), puis « Se déconnecter » avec « Compte : {email} ». Entrée « Réglages » ajoutée au menu (côté, bas, « Menu »). Bas du menu de côté : initiales et nom du professionnel, en simple texte (le lien vient avec 034) ; « Se déconnecter » a quitté le menu (décision 50).
- **CA2** : P3 sous les Réglages, `/pro/reglages/creneaux` (même formulaire, `context="settings"`, sans bandeau d'étape, `proSlots.existingUnchanged`) ; écran secondaire : flèche « Retour aux réglages » sans menu du bas sur téléphone, lien « Réglages » au-dessus du titre sur ordinateur. « Enregistrer » ramène à `/pro/reglages?enregistre=creneaux` : `proSlots.saved` + `proSlots.existingUnchanged` dans un message vert `role="status"` qui reçoit le focus. Le test e2e vérifie qu'un rendez-vous déjà pris reste tel quel.
- **CA3** : « Votre lien » ouvre `/pro/lien?depuis=reglages` : P4 en écran secondaire (même barre de retour) ; P4 ouvert par le menu reste inchangé.
- **CA4** : petit formulaire (action serveur) : enregistre `Professional.locale`, puis pose le cookie de langue (mêmes réglages que `/langue`, mis en commun dans `i18n/locale-cookie.ts`), puis rouvre `/pro/reglages?langue=changee` : interface basculée, focus sur le titre. Marche sans JavaScript. Hors ligne : `common.offline`, rien n'est envoyé ; échec de l'enregistrement : `proSettings.language.error`, cookie non posé (langue inchangée).
- **CA5** : « Se déconnecter » sans confirmation → P1 ; le retour arrière ne rouvre pas l'espace (testé).
- Textes : `proSettings.*` (fr, ar) et `proNav.settings` exactement comme le tableau ; `proSpace.signOut` supprimée.

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(app)/pro/(espace)/reglages/{page,actions,settings-row,language-switch,focus-on-arrival}.tsx|ts`, `reglages/creneaux/page.tsx`, `creneaux/slots-screen.ts` (textes de P3 partagés par ses deux adresses), `pro-settings/{settings-flow,language-field}.ts` + `settings-flow.test.ts`, `i18n/locale-cookie.ts`, `packages/i18n/src/messages/{fr,ar}/proSettings.json`, `e2e/tests/reglages.spec.ts`, `e2e/tests/captures-020.spec.ts`.
- Modifiés : `menu-frame.tsx` (entrée « Réglages », nom en bas), `creneaux/{page,actions,slots-form}` (retour aux Réglages, lien « Réglages »), `lien/page.tsx` (`?depuis=reglages`), `profil/page.tsx`, `setup-header.tsx`, `sign-out-button.tsx`, `auth/paths.ts` (+ test), `app/langue/route.ts`, `components/ui/icons.tsx` (`SettingsIcon`, `LogoutIcon`), `messages/{fr,ar}/{proNav,proSpace}.json`, `messages/index.ts` ; e2e `agenda-jour`, `agenda-mois`, `votre-lien` (« Se déconnecter » du menu remplacé par « Réglages » dans l'ordre du clavier).

### Comment tester
- `pnpm check` (vert le 18/12/2026 : domaine 488, base 240, web 604 + 1 sauté, i18n 149, intégrations 130, jobs 40, racine 71 ; build vert).
- e2e (`E2E_PORT=3341`) : `reglages` sur les 4 projets : 83 réussis ; `reglages agenda-mois agenda-semaine votre-lien vos-creneaux votre-profil pro-connexion logo-espace-pro theme-du-professionnel rendez-vous-pro lien-de-langue` sur les 4 projets : 739 réussis, 123 sautés, 10 échecs, tous corrigés ou rejoués verts (8 = ordre de lecture de `votre-lien` qui cherchait « Se déconnecter » dans l'en-tête, corrigé ; 2 = WebKit ordinateur sous charge, rejoués seuls : verts) ; `agenda-jour` interrupteur éteint (3 projets) : 91 réussis, 2 sautés.
- Captures (non versionnées) : `docs/captures/020/`, 20 images (P9 Argile fr/ar téléphone/ordinateur, Nuit et safran ar, Encre fr, menu sur l'agenda fr/ar, 320 px à 200 % fr/ar, P3 et P4 depuis les Réglages, retour après « Enregistrer »). Depuis `e2e/` : `CAPTURES_DIR=../docs/captures/020 pnpm exec playwright test captures-020 --project=chromium-phone --project=chromium-desktop`.
- À la main : `pnpm dev`, se connecter avec un compte prêt, menu « Réglages ».

### Points d'attention pour la revue
- **« Se déconnecter » reste dans le bandeau de la mise en route (P2, P3 au premier passage)**, avec le texte `proSettings.logout.label` : sans lui, un professionnel entré avec le mauvais compte ne pourrait pas en sortir avant d'avoir fini (raison notée au ticket 009). Décision 50 lue comme visant l'espace avec menu. À confirmer par le PO.
- Lignes « Votre compte » (034) et « Thème » (032-z) **non ajoutées** : elles viennent avec leurs tickets, par le composant `SettingsRow` ; aucune ligne réservée n'est affichée.
- Le lien de langue est un **bouton** (action qui enregistre) et non un lien : `lang` posé, mais pas `hreflang` (sans objet sur un bouton). Il est annoncé « bouton ».
- Le message prérempli de P4 reste dans la langue de l'interface (comme avant) ; après un changement de langue dans les Réglages, les deux sont alignées. Un professionnel dont le cookie diffère de la langue du compte (autre navigateur) verra P4 dans la langue de l'interface.
- **Pas de squelette de chargement** (planche 3b, P3 état 3a) : essayé avec `loading.tsx`, mais sans JavaScript la page restait bloquée sur le squelette, et le cadre était en double dans la page. Retiré : l'écran ne lit que le compte, déjà lu par la mise en page ; la navigation garde l'écran précédent jusqu'à l'arrivée du suivant.
- À 200 % / 320 px, la flèche du bout de ligne disparaît aussi (en plus des icônes du début) et les marges se resserrent : sinon les mots étaient coupés au milieu (« crénea|ux »). Écart léger avec la planche 3d.
- **Échec du serveur au changement de langue** : couvert par les tests unitaires (`settings-flow.test.ts`), pas par un e2e (pas de moyen simple de faire échouer la base pendant le test).
- **Coordination avec le 019** (entrée « Clients ») : je touche `menu-frame.tsx` (type `ProMenuEntry`, tableau `items`, bas du menu) et les ordres du clavier des e2e `agenda-jour`, `agenda-mois`, `votre-lien`, `reglages` ; le 019 devra insérer « Clients » entre « Agenda » et « Votre lien » (maquette) et ajouter un arrêt de Tab dans ces tests.
- Non vérifié sur appareil (téléphone Android du porteur) ; arabe relu par le PO seulement (pas de locuteur natif).

## Revue + QA (18/12/2026)

**Verdict : vert**. Écran conforme à la maquette et aux textes fixés, langue et déconnexion sûres ; aucun bloquant.

### Suite complète
- `pnpm check` : vert (racine 71, i18n 149, domaine 488, intégrations 130, base 240, web 604 + 1 sauté, jobs 40 ; build vert).
- e2e (`E2E_PORT=3371`, 4 projets) : `reglages votre-lien agenda-mois` : 247 réussis, 51 sautés, 6 échecs, tous `votre-lien` « P4 dans les trois thèmes » sur WebKit (délai de 30 s dépassé dans axe, sous charge) ; rejoués seuls : 6/6 verts. Après la contre-épreuve et la reconstruction : déconnexion et 320 px × 3 répétitions × 4 projets : 60 réussis.

### Critères d'acceptation
- CA1 : ✅ e2e (deux groupes, valeurs actuelles, pas de bouton plein, entrée « Réglages » marquée) + captures lues (Argile ordinateur, Nuit et safran ar 320 px à 200 %).
- CA2 : ✅ e2e fr et ar (sans étape, `existingUnchanged`, retour avec `role="status"` focalisé). « Les rendez-vous déjà pris ne changent pas » : vrai par construction, le service des créneaux n'écrit que les plages et la durée, jamais `Appointment` ; l'e2e le confirme en base.
- CA3 : ✅ e2e.
- CA4 : ✅ e2e (avec et sans JavaScript, hors ligne) + unitaires. L'aperçu du lien suit `Professional.locale` (version de l'image calculée avec la langue) ; le message prérempli suit la langue de l'interface (voir Important).
- CA5 : ✅ e2e, y compris page hydratée (test ajouté).
- CA6 : ✅ axe 3 thèmes × fr/ar, clavier ; captures à valider par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ (axe) ; police 200 % et 320 px : ✅ (fr, ar, téléphone et ordinateur) ; hors ligne : ✅ ; erreur : unitaire ; chargement : pas de squelette (voir points à trancher) ; fr/ar : ✅ ; clavier : ✅ (Chromium ; WebKit sauté) ; mode sombre : non vérifié (`color-scheme: light`).

### Revue de code
Sécurité du changement de langue : ✅ action serveur derrière `requireReadyPro` (pro connecté et prêt seulement) ; valeur lue par `isLocale` (liste blanche `fr`/`ar`, toute autre valeur ne fait rien) ; redirection vers une adresse fixe (`/pro/reglages?langue=changee`), donc aucune redirection ouverte ; CSRF couvert par la vérification d'origine des actions serveur de Next.js ; base d'abord, cookie ensuite (rien à moitié changé) ; journal sans donnée personnelle. Le cookie partage ses réglages avec `/langue` (`httpOnly`, `sameSite=lax`).

Bloquant :
- (aucun)

Important :
- Message prérempli de P4 : il suit la langue de l'interface (cookie), pas `Professional.locale`. Après un changement dans les Réglages, les deux sont alignées ; mais un pro qui a changé de langue sur P1 (lien de langue de la page de connexion) a une interface en arabe, un message prérempli en arabe et un aperçu de lien en français. Écart avec la lettre du CA4 (« la langue du professionnel … sert au message prérempli »). Non bloquant : **avis PO à demander** (garder tel quel, ou faire suivre `Professional.locale` au message dans un petit ticket).

Mineur :
- Le test e2e du CA2 enregistre P3 sans changer les créneaux : il prouve que l'enregistrement ne touche pas le rendez-vous, pas qu'un créneau retiré le laisse en place. Suffisant ici (le service n'écrit jamais `Appointment`), à renforcer si le service évolue.
- `votre-lien` « P4 dans les trois thèmes » frôle le délai de 30 s sur WebKit sous charge (préexistant, pas propre à ce ticket).

Avis sur les points à trancher :
- « Se déconnecter » dans le bandeau de la mise en route : **d'accord** (sans lui, impossible de sortir d'un mauvais compte avant la fin) ; à confirmer par le PO.
- Lignes 034 et 032-z absentes : d'accord, `SettingsRow` les accueille.
- Langue en bouton (sans `hreflang`) : d'accord, c'est une action qui enregistre ; `lang` posé, texte caché lu.
- Pas de squelette de chargement : d'accord (l'écran ne lit rien de plus que la mise en page ; un `loading.tsx` bloquait sans JavaScript).
- Flèche du bout masquée à 200 %/320 px : d'accord, toute la ligne reste un lien ; écart léger avec la planche 3d.
- Échec de la base couvert en unitaire seulement : acceptable.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `reglages.spec.ts` « page hydratée, après l'agenda : aucun retour arrière ne rouvre l'espace » : déconnexion après navigation par le routeur du navigateur (son cache sert les retours arrière), deux retours arrière → toujours P1 (4 projets, ×3 répétitions vertes).

### Contre-épreuves
- `settings-flow.ts` : `readLanguageChoice` sans liste blanche → « refuse une langue inconnue » échoue ; annulée.
- `settings-flow.ts` : cookie posé avant l'enregistrement → 2 tests d'ordre échouent ; annulée.
- `settings-row.tsx` : `[overflow-wrap:anywhere]` retiré de la valeur → le test 320 px / 200 % échoue en fr et ar ; annulée, site reconstruit, `git diff` vide.

### Non vérifié
- Non vérifié sur appareil (téléphone Android du porteur, appli, police système au maximum, mode sombre forcé).
- Lecteur d'écran réel (seulement noms accessibles et ordre du clavier testés) ; clavier sous WebKit.
- Arabe relu par le PO seulement, pas par un locuteur natif.
- Captures à valider par le porteur.

## Recette PO (18/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : fiche, maquette P9, fichiers `proSettings.json` (fr, ar) et captures de `docs/captures/020/` (P9 Argile fr téléphone, Argile ar ordinateur, Nuit et safran ar 320 px à 200 %, retour après « Enregistrer » Encre fr). Non essayé sur appareil.

### Textes visibles
- `proSettings.*` fr et ar : conformes mot pour mot au tableau « Textes exacts » ; espace insécable avant les deux-points de « Compte : {email} » présente (S-038).
- Captures : deux groupes dans l'ordre fixé, langue actuelle + autre langue écrite dans sa langue au bout de la ligne, « Se déconnecter » à part, sans couleur de danger, avec l'adresse du compte ; message vert au retour de P3 (« Vos créneaux sont enregistrés. Les rendez-vous déjà pris ne changent pas. »). En arabe, l'adresse e-mail et l'adresse du lien restent lisibles de gauche à droite ; à 320 px et 200 %, rien n'est coupé ni ne déborde.
- Arabe relu par le PO seulement : la relecture par un locuteur natif reste due (ticket 043), comme pour les autres écrans.

### Règles métier
- Rendez-vous déjà pris inchangés par un changement de créneaux : vérifié par la QA (le service n'écrit jamais les rendez-vous) et dit au professionnel au retour. Conforme.
- Déconnexion sans confirmation, retour à P1, retour arrière sans effet : conforme à la décision PO du 2026-12-18.
- Pas de ligne « Abonnement » : conforme (pas de paiement dans l'appli).
- La langue du compte ne change pas la langue des rappels (ils suivent la langue du rendez-vous) : le texte d'aide ne promet rien de plus. Conforme.

### Décisions (PO, 18/12/2026)
1. **« Se déconnecter » dans le bandeau de la mise en route (P2, P3 au premier passage) : d'accord, on le garde.** La décision 50 du porteur vise l'espace avec menu (le menu de côté ne porte plus la déconnexion). Pendant la mise en route, il n'y a ni menu ni Réglages : sans ce bouton, un professionnel entré avec le mauvais compte (adresse d'un collègue, ordinateur partagé) resterait coincé jusqu'à la fin. Même texte `proSettings.logout.label`. Rien à demander au porteur : c'est une lecture de sa décision, pas un changement.
2. **Message prérempli de P4 qui suit la langue de l'interface et non `Professional.locale` : on accepte ce ticket tel quel, correction dans un petit ticket à part.** Raison : le cas est rare (changement de langue sur P1 ou autre navigateur), et dès que le professionnel change de langue dans les Réglages, tout s'aligne ; rien de faux ne part chez un client sans que le professionnel le voie (il relit le message avant de l'envoyer). Mais la règle du CA4 est la bonne : le message part chez ses clients, il doit suivre la langue choisie sur son compte, comme l'aperçu du lien. Sinon il peut voir un aperçu en français et un message en arabe.
   **Ticket de suite à créer** (par le chef de projet sur `develop`, numéro libre suivant, taille XS, étape 7, recette PO requise) — « Message prérempli de P4 dans la langue du compte » : CA1 le message prérempli de P4 (bouton WhatsApp et texte à copier) est écrit dans `Professional.locale`, quelle que soit la langue de l'interface ; CA2 l'interface de P4 reste dans la langue de l'interface ; CA3 test e2e : interface en arabe, compte en français → message en français, aperçu en français ; et l'inverse. Aucun texte nouveau. Pas de question au porteur.
3. **Pas d'écran de chargement (squelette) : acceptable.** L'écran ne lit que le compte, déjà lu par la mise en page ; l'écran précédent reste affiché jusqu'à l'arrivée du suivant, et un squelette qui bloquait la page sans JavaScript serait pire pour un réseau faible. La planche 3b de la maquette est sans objet pour P9.
4. Autres écarts lus dans la fiche, acceptés : lien de langue en bouton (sans `hreflang`), flèche du bout masquée à 200 % / 320 px (toute la ligne reste un lien), lignes « Votre compte » et « Thème » absentes jusqu'à leurs tickets (034, 032-z).

### Réserves
- R1 : ticket de suite « message prérempli de P4 dans la langue du compte » (point 2), à créer.
- R2 : captures à faire valider par le porteur (condition de fusion d'un changement visible) ; essai sur le téléphone Android à faire après la fusion (non vérifié sur appareil).

## PR
