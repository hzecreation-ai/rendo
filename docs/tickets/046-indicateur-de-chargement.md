# Ticket 046 — Indicateur de chargement commun au menu du professionnel

- **Statut** : en revue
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

## Revue + QA

## Recette PO

## PR
