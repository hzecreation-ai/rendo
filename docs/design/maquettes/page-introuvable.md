# Maquette — Page « introuvable » (ticket 032-b, CA9 ; réutilisée par le ticket 014)

*Version 1 du 2026-12-15, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** (ticket 032-b, « Textes exacts ») ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `page-introuvable.html`. Sources : ticket 032-b (CA3, CA9, décision de l'architecte du 2026-12-15) ; ticket 014 (CA1) ; `identite-du-produit.md` (« Carnet ») ; `logo.md` (décision 29) ; `themes.md` partie 5 ; ADR 007 ; `principes.md`.*

---

## 1. Problème
Quelqu'un ouvre une adresse qui ne mène à rien : une faute de frappe, un vieux lien, ou le lien d'un professionnel qui a supprimé son compte. Le plus souvent c'est **un client**, sur son téléphone, qui a touché un lien reçu sur WhatsApp. Il doit comprendre en un coup d'œil que **ce n'est pas sa faute**, savoir quoi faire, et ne pas tomber sur une page technique en anglais (aujourd'hui, la page provisoire du ticket 039).

Contrainte technique (ticket 032-b, décision de l'architecte) : pour une adresse qui ne correspond à rien, la page est préparée à l'avance et **ne connaît pas la langue du visiteur**. Elle doit donc parler les deux langues à la fois, sans lui demander de choisir.

## 2. Proposition
- Page à l'**identité du produit** (« Carnet » : crème, prune, titres à empattements), **jamais un thème** : on ne sait pas à quel professionnel le visiteur voulait aller, et la page ne doit rien en révéler (CA3).
- **En-tête** réduit au logo validé (le « jour entouré » + « Rendo »), qui mène à l'accueil.
- Au centre, un **dessin** : le trait de stylo du logo qui entoure… un jour vide (le point est remplacé par un petit cercle en pointillé). Il dit « rien ici » sans mot et sans code. Décoratif, caché au lecteur d'écran.
- **Un titre, une phrase, un bouton** :
  - titre : « Cette page est introuvable » ;
  - phrase : ce qui a pu se passer, puis quoi faire, sans accuser : « L'adresse a peut-être changé, ou la page n'existe plus. Si un professionnel vous a envoyé ce lien, demandez-lui le bon. » ;
  - bouton : « Aller à l'accueil ».
- **Cas 1, adresse qui ne correspond à rien** (`app/global-not-found.tsx`) : **français puis arabe** sur la même page. Sur ordinateur, côte à côte (français à gauche, arabe à droite, séparés par un trait fin) ; sur téléphone, l'un sous l'autre. Le bloc arabe porte `lang="ar" dir="rtl"`. Chaque bloc a son bouton : le bouton français mène à l'accueil en français (`/`), le bouton arabe à l'accueil en arabe (`/ar`).
- **Cas 2, lien de professionnel inconnu ou supprimé, page masquée** (`app/(app)/not-found.tsx`) : même page, **une seule langue**, celle du visiteur. En arabe, l'en-tête montre le symbole et « روندو » (décision 29).
- **Aucun « 404 »** ni code technique à l'écran (règle de `principes.md`, 3.1). L'adresse tapée n'est jamais reprise dans la page.

## 3. Justification
- **Deux langues sans choix à faire** : un visiteur arabophone voit son texte sans chercher un lien de langue ; un choix de langue sur une page d'erreur serait une action de plus pour rien.
- **Côte à côte sur ordinateur** : les deux langues ont le même poids, chacune dans son sens de lecture ; c'est une mise en page familière au Maroc.
- **La phrase parle du professionnel** : c'est le cas le plus fréquent (lien partagé). Elle donne la seule solution utile au client — redemander le lien — puisque l'appli n'a pas d'annuaire (règle 3 de « ce que le produit ne fait pas ») et ne peut pas lui proposer de chercher.
- **L'accueil comme sortie** : c'est ce que demande le ticket, et c'est l'unique page sûre pour tous (client comme professionnel).
- **Un dessin issu du logo** plutôt qu'une illustration : léger (quelques lignes de code, aucune image à charger), propre au produit, lisible sur réseau faible.

## 4. Action principale (une seule)
**Aller à l'accueil.** Sur la page bilingue, le même geste est proposé **une fois par langue** (deux boutons, même allure) : ce n'est pas un second choix, c'est la même action, chacune menant à l'accueil dans sa langue. Le logo de l'en-tête mène aussi à l'accueil (secondaire, comme partout).

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Adresse inconnue (langue inconnue) | Français puis arabe | 1a, 1b |
| Lien de professionnel inconnu, en cours de suppression, page masquée (visio ou compte client pas encore ouverts) | Une langue, celle du visiteur | 2a, 2b |
| Chargement | Aucun : page légère, servie d'un bloc | — |
| Vide, valeurs très longues | Sans objet : aucune donnée du visiteur ni du professionnel n'est affichée | — |
| Hors ligne | Ce n'est pas cette page : le navigateur (ou la page « hors ligne » de l'appli) s'affiche à sa place | — |
| Police à 200 %, 320 px | Titre sur plusieurs lignes, boutons pleine largeur, dessin plus petit, page qui défile | 1c |
| Appli Android | Même page, dans l'appli | — |

## 6. Clavier et lecteur d'écran
- Ordre : logo (« Rendo, accueil ») → bouton français → bouton arabe (cas 1) ; logo → bouton (cas 2).
- Titres : cas 1, le titre français est le `h1`, le titre arabe un `h2` du même aspect (traduction du premier) ; cas 2, un seul `h1`. Chaque bloc est une `section` reliée à son titre.
- Le bloc arabe porte `lang="ar"` : le lecteur d'écran change de voix. Le dessin est `aria-hidden`.
- `<title>` de la page : cas 1 « Page introuvable · الصفحة غير موجودة — Rendo » ; cas 2 dans la langue du visiteur.

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** (`data-theme="brand"`), dans les deux cas, quelle que soit la session (CA3, CA7).
- Contrastes (`identite-du-produit.md`) : texte encre prune sur crème 14,7:1 ; texte secondaire 6,7:1 ; bouton prune, texte blanc 10,7:1 ; focus prune 9,5:1 sur le crème. Le pointillé du dessin est décoratif.
- **Polices** : titre français en Fraunces, titre arabe en Noto Naskh Arabic (la page bilingue charge donc les deux ; page rare, coût accepté) ; textes et boutons en police du système.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil quand le téléphone assombrit les pages.
- **320 px et 200 %** : aucun défilement horizontal ; boutons d'au moins 48 px de haut.
- Sur ordinateur, sous 900 px de large (ou 56 em), les deux langues passent l'une sous l'autre.

## 8. Critères d'acceptation (pour le développeur)
1. Une adresse qui ne correspond à rien répond **404**, avec `noindex`, et affiche la page à l'identité du produit (`data-theme="brand"`), même pour un professionnel connecté.
2. Cas 1 : la page contient les deux blocs dans cet ordre, français (`lang="fr"`) puis arabe (`lang="ar" dir="rtl"`) ; le bouton français mène à `/`, le bouton arabe à `/ar`. Aucun import d'un chemin interne de Next.js (`next/dist/…`).
3. Cas 2 (lien de professionnel inconnu, en cours de suppression, page masquée) : 404, `noindex`, un seul bloc dans la langue du cookie ; en `ar`, `dir="rtl"` sur la page et logo arabe dans l'en-tête.
4. Le cas 2 ne révèle rien : même page, même texte, que le professionnel n'ait jamais existé ou soit en cours de suppression ; ni thème, ni nom, ni l'adresse tapée.
5. Aucun « 404 », aucun texte anglais, aucun code technique visible.
6. Ordinateur (1280 px) : les deux blocs côte à côte ; sous 56 em, l'un sous l'autre.
7. À 320 px et police à 200 %, `fr` et `ar` : aucun texte coupé, aucun défilement horizontal, boutons d'au moins 48 px de haut.
8. Au clavier : logo → bouton(s), focus visible ; axe sans violation critique ou sérieuse, `fr` et `ar` (tests e2e de chaque cas ; le test `adresse-inconnue` du 039 est adapté).

## 9. Textes proposés (à fixer par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `notFound.title` | Cette page est introuvable | هذه الصفحة غير موجودة |
| `notFound.text` | L'adresse a peut-être changé, ou la page n'existe plus. Si un professionnel vous a envoyé ce lien, demandez-lui le bon. | ربما تغيّر العنوان، أو لم تعد الصفحة موجودة. إذا أرسل إليكم مهنيّ هذا الرابط، اطلبوا منه الرابط الصحيح. |
| `notFound.home` | Aller à l'accueil | الذهاب إلى الصفحة الرئيسية |
| `notFound.metaTitle` *(proposée en plus, pour l'onglet du navigateur)* | Page introuvable | الصفحة غير موجودة |
| `product.logo.homeLabel` *(existante, `logo.md`)* | Rendo, accueil | روندو، الصفحة الرئيسية |

Règles suivies : vouvoiement ; phrases de 15 mots au plus ; on dit ce qui a pu se passer puis quoi faire, sans rejeter la faute sur le visiteur ; pas de point d'exclamation. « Retour à l'accueil » (`pro.login.backHome`) n'est pas repris : le visiteur arrive souvent de WhatsApp, il ne « revient » pas.

## 10. Points pour l'équipe
- **Deux boutons sur la page bilingue** : même action dans deux langues (partie 4). Autre choix possible si le PO préfère : un seul bouton, en français, et un simple lien en arabe. Je recommande deux boutons : l'arabe ne doit pas paraître secondaire.
- **Accueil en arabe à `/ar`** : adresse à confirmer par l'architecte (c'est celle des maquettes P1 et P2).
- **Le ticket 014** réutilise le cas 2 sans le modifier.
- **Lien expiré** (CA3, même identité) : page voisine, à maquetter avec son ticket ; elle pourra reprendre cette mise en page.

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Lisibilité du dessin « jour vide » à petite taille (à 200 %, il est réduit).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer), à la demande du ticket 032-b (CA9). Statut : à valider par le porteur.
