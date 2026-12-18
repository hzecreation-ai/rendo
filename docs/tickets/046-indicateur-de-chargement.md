# Ticket 046 — Indicateur de chargement commun au menu du professionnel

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #83)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 019 (fusionné) ; forme de l'indicateur fixée par le designer (planches 3c et 4a à mettre à jour)
- **Maquette** : 2026-12-18 — forme proposée par le designer, **direction A (la barre seule) validée par le porteur le 2026-12-18** : `docs/design/maquettes/indicateur-de-chargement.md` (fine barre de 4 px en haut de la fenêtre, couleur du thème ; l'écran d'avant reste affiché ; plus de squelette au changement d'écran) ; planches refaites : `p7-clients.html` 3c et `p8-fiche-client.html` 4a. Points pour le PO : annonce `common.loading` seulement après 1 s d'attente ; CA3 précisé (même lien sans effet, autre lien = le dernier compte).
- **Besoins** : ENF (simplicité, réseau mobile faible)
- **Recette PO** : requise
- **Branche** : `feature/046-indicateur-de-chargement`

## Besoin (porteur)
Réserve de la recette PO du ticket 019 (18/12/2026). Le professionnel utilise l'appli hors du bureau, sur un réseau mobile parfois faible : appuyer sur « Clients » sans que rien ne bouge pousse à appuyer de nouveau ou à croire l'appli en panne. À faire avant le pilote.

## Objectif
Un signe de chargement commun apparaît dès qu'on change d'écran dans l'espace du professionnel, sans squelette qui bloque la page.

## Critères d'acceptation
- CA1 : après un appui sur une entrée du menu (Agenda, Clients, Votre lien, Réglages) ou sur une ligne de P5, P7 ou P8, un signe de chargement visible apparaît en moins de 200 ms tant que l'écran suivant n'est pas affiché (forme fixée par le designer) ; il est annoncé au lecteur d'écran (`common.loading`, clé existante).
- CA2 : aucun squelette ne remplace l'écran pendant une recherche ou un « Voir plus » ; une fiche introuvable répond toujours 404.
- CA3 : un second appui pendant le chargement ne lance pas une seconde navigation.
- CA4 : sans JavaScript, les pages restent utilisables (pas d'indicateur bloqué).
- CA5 : e2e avec réseau ralenti (Playwright) sur P7 et P8, fr et ar ; essai sur le téléphone Android du porteur en 3G.

## Réalisation
Fait le 2026-12-18 par le développeur (direction A de la maquette `indicateur-de-chargement.md`).

**Ce qui a été fait**
- Barre de chargement commune `NavigationProgress`, placée **une seule fois** dans la mise en page de l'espace du professionnel (dans le thème) : 4 px (`h-[4px]`, ne grandit pas avec la police), toute la largeur, en haut de la fenêtre, **par-dessus** la page (`fixed`, rien ne bouge) ; rail `--color-primary-soft`, trait d'un tiers en `--color-primary` qui court en 1,2 s dans le sens de la lecture (de droite à gauche en arabe, par une variable de sens, sans `left`/`right`) ; apparition à **100 ms**, fondu de 150 ms à l'arrivée ; mouvement réduit : barre pleine, immobile, sans fondu. `aria-hidden`, jamais focalisable.
- Annonce : une zone `role="status"` invisible, vide au repos, qui reçoit `common.loading` (clé existante) **une seule fois** si l'attente dépasse 1 s, vidée à l'arrivée.
- Logique sans React ni DOM dans `navigation-progress-store.ts` (délais, « même lien = sans effet », « autre lien = le dernier compte, la barre continue », annonce unique, travail d'un écran).
- Ce qui lance la barre :
  - les liens de Next.js de l'espace, passés par un petit composant `ProgressLink` (Next.js `onNavigate`) : menu (côté, bas, « Menu »), logo, lignes de P7 et P8, flèche « Retour » de P8 sur téléphone, « Voir plus » de P7 et P8, « Effacer la recherche », lignes des Réglages, lien de P4 vers les créneaux ;
  - les liens `<a>` ordinaires que rien n'arrête (rechargement complet : lignes de P5, « Retour » de P8 sur ordinateur) ;
  - le changement de période de l'agenda (en plus de son état 4f, inchangé).
- Ce qui ne la lance pas : la frappe dans « Chercher un client », les liens dont un script empêche la navigation (« Supprimer ce client », « Annuler le rendez-vous »…), les envois de formulaire.
- Même lien rappuyé pendant l'attente : l'appui est arrêté avant Next.js (une seule requête, CA3). « Retour » du navigateur ou coupure du réseau pendant l'attente : la barre part.
- Menu « Menu » (police agrandie) : il se referme dès l'appui sur une entrée, le focus revient au bouton « Menu ».
- Aucun `loading.tsx` dans l'espace (il n'y en avait pas) : pas de squelette au changement d'écran, l'écran d'avant reste affiché. La page « introuvable » de P8 est inchangée (404).

**Fichiers**
- Nouveaux : `apps/web/src/navigation/navigation-progress-store.ts` (+ `.test.ts`), `navigation-progress.tsx`, `progress-link.tsx`
- `apps/web/src/app/(app)/pro/(espace)/layout.tsx` (barre), `compact-menu.tsx` (fermeture à l'appui), `(menu)/agenda-screen.tsx` (période de l'agenda), `apps/web/src/app/globals.css` (animation `animate-nav-progress`)
- `next/link` → `ProgressLink` : `menu-frame.tsx`, `clients/page.tsx`, `clients/[id]/page.tsx`, `lien/page.tsx`, `reglages/settings-row.tsx`, `apps/web/src/pro-clients/list-helpers.tsx`
- e2e : `e2e/tests/indicateur-de-chargement.spec.ts` (nouveau), `e2e/tests/captures-046.spec.ts` (nouveau)

**Tests**
- Unitaires : 15 cas (cible d'un appui, clés d'écran, délais 100 ms / 1 s / fondu, doublon, dernier lien, annulation, travail de l'agenda).
- e2e (réseau ralenti par Playwright, requêtes des écrans retenues) sur les quatre projets Chromium et WebKit, téléphone et ordinateur : P5 → P7 par le menu (fr ; barre entre 100 et 200 ms mesurée dans la page, forme, couleurs du thème, titre et sa position inchangés, trait parti de la gauche, annonce, axe pendant l'attente) ; P7 → P8 par une ligne (ar ; trait parti de la droite, « جارٍ التحميل… », retour par la flèche sur téléphone, « retour » du navigateur pendant l'attente) ; double appui = une seule requête, autre ligne = la dernière compte ; « Supprimer ce client » : jamais de barre, l'encadré se rouvre ; « Voir plus » garde les 50 lignes puis 60 ; recherche sans barre ; fiche introuvable en 404 ; mouvement réduit ; coupure du réseau (`common.offline`) ; P5 → P6 (page entière) ; période de l'agenda ; sans JavaScript (aucune barre dans la page, menu utilisable) ; 320 px et police à 200 %, fr et ar, trois thèmes (menu « Menu » refermé, barre de 4 px, rien de coupé, axe pendant l'attente).
- `pnpm check` vert : 1 915 tests unitaires et d'intégration (racine 71, i18n 165, domain 529, integrations 130, db 269, web 711, jobs 40).
- e2e liés (`E2E_PORT=3571`), quatre projets : `indicateur-de-chargement`, `supprimer-un-client`, `vos-clients` : 212 réussis ; `agenda-jour`, `agenda-semaine`, `agenda-mois`, `votre-lien`, `reglages`, `logo-espace-pro`, `rendez-vous-pro`, `menu-theme` : 610 réussis, 118 sautés (prévus : téléphone/ordinateur, autre serveur).

**Comment tester**
- Captures (barre visible, fr et ar, téléphone et ordinateur, trois thèmes) : `CAPTURES_DIR=../docs/captures/046 pnpm exec playwright test captures-046 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` (site construit) ; 12 images dans `docs/captures/046/` (non versionnées).
- À la main : outils du navigateur, réseau « 3G lente », espace du professionnel : appuyer sur « Clients », une ligne, « Voir plus » ; la barre court en haut, l'écran d'avant reste.

**Points d'attention pour la revue**
- Un lien de Next.js ajouté plus tard dans l'espace doit utiliser `ProgressLink` (sinon pas de barre). Un lien `<a>` dont un script empêche la navigation n'allume jamais la barre (vérifié avec « Supprimer ce client ») : c'est pourquoi les liens de Next.js passent par `onNavigate` plutôt que par l'écoute des clics.
- La fin de l'attente suit l'adresse affichée (`usePathname` + `useSearchParams`) : une navigation qui reviendrait sur la même adresse (renvoi du serveur vers l'écran de départ) laisserait la barre jusqu'à l'appui suivant. Aucun cas connu aujourd'hui.
- Coupure du réseau : la barre part et l'encadré `common.offline` de P7 s'affiche ; si Next.js retombe ensuite sur un chargement complet, c'est le navigateur qui affiche son message (comportement d'avant le ticket).
- Rechargement complet (lignes de P5) : Playwright n'interroge plus l'ancienne page pendant le chargement ; le test lit la barre et l'annonce par des messages de la page.
- Points PO de la maquette (annonce après 1 s seulement, CA3 « le dernier compte ») : faits comme la maquette, à confirmer en recette.
- **Non vérifié sur appareil** (téléphone Android du porteur en 3G, appli Android, plein soleil, mode sombre forcé, TalkBack) ni sur un vrai Safari d'iPhone.

## Revue + QA (18/12/2026)

**Verdict : vert**. La barre fait ce que dit la maquette (direction A), ne reste bloquée dans aucun des cas essayés, et aucun lien de Next.js de l'espace n'a été oublié ; seuls l'essai en 3G sur le téléphone du porteur et les lecteurs d'écran réels restent à faire.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert. 1 915 tests unitaires et d'intégration (racine 71, i18n 165, domain 529, integrations 130, db 269, web 711, jobs 40), 0 échec ; format, lint, types et build verts.
- e2e liés (`E2E_PORT=3581`, quatre projets) :
  - `indicateur-de-chargement` (avec les 4 cas ajoutés par la QA) : 60/60 réussis. Premier passage à 12 workers : 59 réussis et un test (« ar, P7 → P8 », webkit-desktop) resté figé au-delà de son délai, sans message d'erreur (blocage du worker Playwright sous charge) ; rejoué seul 5 fois puis tout le projet webkit-desktop (15/15) : vert. Non imputé au ticket.
  - `vos-clients`, `supprimer-un-client`, `logo-espace-pro`, `menu-theme` : 278 réussis, 18 sautés (prévus).
  - `agenda-jour`, `agenda-semaine`, `agenda-mois`, `rendez-vous-pro`, `reglages`, `votre-lien` : 367 réussis, 97 sautés (prévus : téléphone/ordinateur, autre serveur).

### Critères d'acceptation
- CA1 : ✅ menu (côté, bas, « Menu »), lignes de P5 (rechargement complet), P7 et P8 : barre mesurée entre 100 et 200 ms, annonce `common.loading` une seule fois après 1 s, zone `role="status"` unique et vide au repos (e2e T046-01 à 03, 09). Lignes de P9 : même composant `ProgressLink`, vérifiées par lecture.
- CA2 : ✅ « Voir plus » garde la liste, recherche sans barre ni squelette, fiche introuvable en 404 ; aucun `loading.tsx` dans l'espace.
- CA3 : ✅ même ligne appuyée trois fois (clic, clic, Entrée) = une seule requête ; autre ligne = la dernière compte (point PO de la maquette, à confirmer en recette).
- CA4 : ✅ sans JavaScript, aucune barre dans le HTML, menu utilisable.
- CA5 : ✅ e2e réseau ralenti sur P7 et P8, fr et ar, Chromium et WebKit ; ⚠️ essai sur le téléphone Android du porteur en 3G **non fait**.

### Conditions de vérification
- Barre jamais bloquée : « retour » du navigateur ✅, coupure du réseau ✅, erreur 500 du serveur ✅ (QA), lien vers l'écran affiché ✅ (QA : ni barre ni annonce), lien arrêté par un script (« Supprimer ce client ») ✅.
- Mouvement réduit ✅ ; RTL ✅ (trait parti de la droite) ; 320 px et police 200 %, fr et ar, trois thèmes ✅ (axe pendant l'attente) ; barre fixée en haut même page défilée ✅ (QA).
- Contrastes (calculés par la QA sur les variables des thèmes) : trait sur rail 5,1:1 (Argile), 7,9:1 (Nuit et safran), 16,3:1 (Encre) ; trait sur blanc 6,3 / 9,3 / 18,0 ; seuil 3:1 ✅.
- Pas de fuite : page de présentation et page publique d'un professionnel sans barre ni zone d'annonce ✅ (QA) ; `NavigationProgress` n'est rendu que dans la mise en page de l'espace.
- Captures `docs/captures/046/` (12 images du développeur) relues : barre visible en haut, fr et ar, téléphone et ordinateur, trois thèmes ; l'écran d'avant reste affiché.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `apps/web/src/navigation/navigation-progress.tsx` (`followPlainLink`) — un lien `<a>` ordinaire dont la navigation ne quitte pas la page (téléchargement, réponse 204, arrêt par la touche Échap du navigateur) laisserait la barre jusqu'au prochain appui. Aucun lien de ce genre dans l'espace aujourd'hui ; à garder en tête si un export de fichier arrive.
- Un lien de Next.js ajouté plus tard dans l'espace sans `ProgressLink` n'aurait pas de barre (point déjà noté par le développeur). Suggestion : une règle de lint `no-restricted-imports` sur `next/link` dans `apps/web/src/app/(app)/pro/(espace)/` et `apps/web/src/pro-*`. Vérifié aujourd'hui : plus aucun import de `next/link` dans `apps/web/src` hors de `progress-link.tsx`.
- Retour par le serveur sur l'adresse de départ : barre jusqu'à l'appui suivant (noté par le développeur ; aucun cas connu).
- Ordre des imports : `ProgressLink` (import relatif) est glissé entre `next/link` et `next/navigation` dans plusieurs pages ; sans effet, la mise en forme et le lint passent.

Sécurité et vie privée : rien de nouveau (aucune donnée lue ni envoyée ; texte d'annonce par clé existante). Architecture : logique sans React ni DOM dans un fichier testé à part, composant unique placé dans la mise en page, conforme à la maquette et au point « architecte » de sa partie 13.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
Dans `e2e/tests/indicateur-de-chargement.spec.ts`, bloc « cas limites (QA 046) », quatre projets :
- « Voir plus » en bas d'une longue liste : la barre reste collée en haut de la fenêtre (page défilée).
- Lien vers l'écran affiché (« Clients » depuis « Vos clients ») : aucune barre, aucune annonce.
- Erreur 500 du serveur pendant l'attente : la barre ne reste pas, la fiche finit par s'afficher.
- Pages hors de l'espace du professionnel (présentation, page publique) : ni barre ni zone d'annonce.

### Contre-épreuves
Trois mutations temporaires en même temps, site reconstruit, tests rejoués (chromium-desktop, sans nouvel essai) :
- `navigation-progress-store.ts`, `isDuplicate` qui rend toujours faux → « même ligne appuyée deux fois » échoue (3 requêtes au lieu d'une).
- `navigation-progress-store.ts`, `navigationTargetOf` sans la règle « même écran » → « lien vers l'écran affiché » échoue (barre vue, puis bloquée).
- `navigation-progress.tsx`, `fixed` remplacé par `absolute` → « Voir plus en bas d'une longue liste » échoue (barre hors de y = 0).
Annulées (`git checkout` des deux fichiers), site reconstruit, `git diff` du code vide ; les 16 cas QA repassent sur les quatre projets.

### Non vérifié
- **Non vérifié sur appareil** : téléphone Android du porteur en 3G (CA5), appli Android, plein soleil, assombrissement forcé par le téléphone.
- Lecteurs d'écran réels (TalkBack, VoiceOver) : ordre de « Chargement… » et du titre du nouvel écran.
- Vrai Safari d'iPhone (WebKit de Playwright seulement).

## Recette PO

**18/12/2026 — verdict : accepté.** Recette **sur dossier** (fiche, maquette `indicateur-de-chargement.md`, 12 captures de `docs/captures/046/` relues, dont Argile fr téléphone et Nuit et safran ar ordinateur). **Non vérifié sur l'appareil de test** (téléphone Android du porteur en 3G, plein soleil, TalkBack) : à faire à l'installation qui suit la fusion ; un défaut trouvé alors fera l'objet d'un bug.

**Point 1 — annonce `common.loading` seulement après 1 s : confirmé.** Le CA1 se lit désormais : « annoncé au lecteur d'écran (`common.loading`) si l'attente dépasse 1 s, une seule fois par changement d'écran ». Raison : au bureau les écrans arrivent en quelques centaines de millisecondes ; une annonce à chaque appui couperait la lecture du titre du nouvel écran, qui reste la vraie information. Une zone `role="status"` polie, vide au repos et remplie seulement quand l'attente devient perceptible, est conforme à l'esprit des messages d'état (WCAG 2.2, critère 4.1.3). Valeurs 100 ms (barre) et 1 s (annonce) : **[P]**, choix du projet, sans enjeu de sécurité pour l'utilisateur.

**Point 2 — CA3 précisé : confirmé.** Le CA3 se lit désormais : « un second appui sur le **même** lien pendant l'attente est sans effet (une seule navigation) ; un appui sur **un autre** lien est un changement d'avis : c'est le dernier appui qui compte, la barre continue ». C'est le comportement attendu d'un professionnel qui s'est trompé d'entrée sur un réseau lent ; le bloquer le punirait.

**Textes** : aucun texte nouveau ; `common.loading` (« Chargement… » / « جارٍ التحميل… ») et `common.offline` existants, inchangés. Rien de contraire aux principes produit (un seul signe, pas de texte en plus, l'écran d'avant reste lisible : règle « un écran, une action principale » respectée).

**Suggestion de la QA (lint sur `next/link`)** : oui, elle mérite un petit ticket technique **052** (taille XS, sans recette PO) : règle `no-restricted-imports` interdisant `next/link` dans l'espace du professionnel (`apps/web/src/app/(app)/pro/(espace)/` et `apps/web/src/pro-*`), avec un message qui renvoie vers `ProgressLink`. Raison : sans elle, un futur lien oublié ferait revenir en silence le problème « j'appuie et rien ne bouge » que ce ticket corrige ; aucun test ne le verrait. Non bloquant pour 046 ; à faire avant le pilote, à la convenance du chef de projet.

**Autres mineurs de la QA** (téléchargement ou réponse 204, retour du serveur sur l'adresse de départ, ordre des imports) : sans cas réel aujourd'hui, pas de ticket ; le premier à rouvrir si un export de fichier arrive dans l'espace.

## PR
