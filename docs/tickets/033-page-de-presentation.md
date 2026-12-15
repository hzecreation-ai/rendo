# Ticket 033 — Page de présentation du produit

- **Statut** : à faire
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
| Clé | Texte | Relu PO |
|---|---|---|
| `landing.meta.title` / `landing.meta.description` | à fixer par le PO (fr, ar ; dépend du nom du produit) | ☐ |
| `landing.hero.title` (accroche au vouvoiement) / `landing.hero.subtitle` | à fixer par le PO | ☐ |
| `landing.cta.createAccount` / `landing.cta.openSpace` | à fixer par le PO | ☐ |
| `landing.section.*` (blocs de présentation, fixés avec la maquette) | à fixer par le PO | ☐ |
| `landing.footer.privacy` / `landing.footer.language` | à fixer par le PO | ☐ |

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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
