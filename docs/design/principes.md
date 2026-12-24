# Principes de design — Rendo

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **proposé**, à valider par le porteur en même temps que l'identité visuelle (`identite-visuelle.md`).*
*Sources : `CLAUDE.md`, `docs/besoins.md`, `docs/decisions.md` (décisions 1 à 17), `docs/architecture.md` (parties 2, 3 et 7).*

Ces principes valent **dans les trois thèmes** (Argile, Nuit et safran, Encre ; voir `themes.md`) et pour l'identité du produit (`identite-du-produit.md`). Chaque maquette d'écran (jalon 3 bis, deuxième partie) doit les respecter et le dire.

---

## 1. Un écran, une action principale

Règle décidée par le porteur le 2026-12-14.

- Chaque écran a **un seul bouton principal**, plein, de la couleur principale. Tout le reste est secondaire : bouton à contour, lien ou icône.
- Sur téléphone, le bouton principal est **en bas de l'écran, sur toute la largeur**, à portée du pouce, et reste visible quand la page défile.
- Sur ordinateur, il est en haut à droite du contenu (en haut à gauche en arabe) ou à la fin du formulaire.
- Le libellé du bouton dit **ce qui va se passer** : « Réserver », « Continuer », « Rejoindre la visio ». Jamais « OK », « Valider » ou « Soumettre ».
- Une action qui détruit (annuler un rendez-vous) demande une confirmation courte, sur le même écran, qui redit l'effet (« Le client recevra un message WhatsApp »).
- Les trois règles de conception du 2026-12-14 servent de test : le professionnel est prêt en **deux minutes** (P1 à P4) ; la visio s'ouvre en **un geste** depuis le rappel ; **un écran, une action**.

## 2. Téléphone et ordinateur, aussi soignés l'un que l'autre

Décision du porteur du 2026-12-14 : « tout doit être soigné ».

| Public | Appareil principal | Largeurs de référence à dessiner |
|---|---|---|
| Client | Téléphone, dans le navigateur, depuis un lien WhatsApp ou Instagram | **360 px** (référence), **320 px** (petit téléphone, minimum), 412 px |
| Professionnel | Ordinateur ; téléphone par l'appli hors du bureau | **1280 px** (référence), 1440 px, et **360 px** pour l'appli |

- Le client est **pensé téléphone d'abord** : une colonne, gros boutons, rien à installer.
- Le professionnel est pensé **ordinateur d'abord**, mais chacun de ses écrans a aussi sa version téléphone, maquettée en même temps.
- Rien ne dépend du survol de la souris : sur téléphone, il n'existe pas.
- Pas de défilement horizontal de la page. Seule exception admise : une rangée de jours qu'on fait glisser, à condition que la suivante soit visible en partie (pour qu'on comprenne qu'il y en a d'autres) et qu'un bouton « Semaine suivante » fasse la même chose.

## 3. Ton et rédaction

### 3.1 Règles
- **Vouvoiement partout** (décision du porteur du 2026-12-14), pour le professionnel comme pour le client.
- **Phrases courtes** : 15 mots au plus, une idée par phrase.
- **Mots simples**, ceux du quotidien. Pas de jargon : on écrit « lien », pas « URL » ; « code », pas « OTP » ; « visio », pas « session WebRTC ».
- On parle **à la personne**, pas du système : « Vous recevrez un rappel la veille », pas « Un rappel sera envoyé ».
- Un message d'erreur dit **ce qui s'est passé**, puis **quoi faire**, sans accuser : « Ce créneau vient d'être pris. Choisissez-en un autre. »
- Jamais de code technique, jamais de majuscules entières, pas de point d'exclamation dans l'interface.
- **Heures** : en français « 14 h 30 » ; en arabe « 14:30 ». Toujours sur 24 heures.
- **Dates** : « mardi 22 décembre » (pas d'abréviation dans une phrase ; abréviations « mar. 22 » seulement dans les petites cases de jour).
- Le métier du professionnel n'est **jamais** utilisé pour adapter un texte : on écrit « rendez-vous », « séance » et « client » pour tous.

### 3.2 L'arabe
- Arabe **standard simple**, compréhensible au Maroc. La darija n'est pas utilisée dans l'interface, mais les saisies libres l'acceptent (en alphabet arabe ou latin).
- **Équivalent du vouvoiement** : la forme polie au pluriel (« اختاروا », « موعدكم ») quand il faut un verbe, sinon une forme nominale (« حجز », « متابعة ») pour les boutons. Les deux évitent aussi de choisir entre masculin et féminin.
- Noms des mois **en usage au Maroc** (يناير، فبراير، مارس، أبريل، ماي، يونيو، يوليوز، غشت، شتنبر، أكتوبر، نونبر، دجنبر).
- Chaque texte arabe est **relu par un locuteur natif** avant le code (relecture organisée par le `product-owner`).

### 3.3 Textes avec une clé
Chaque texte d'une maquette est donné avec **une clé** (identifiant), en français et en arabe, par exemple :

| Clé | Français | Arabe |
|---|---|---|
| `reservation.choisir.titre` | Choisissez un créneau | اختاروا موعدًا |

Les textes sont passés au `product-owner` pour relecture avant le ticket.

### 3.4 Accroche au vouvoiement (proposition à valider par le PO)
L'accroche du porteur, écrite au « tu », est réécrite au « vous » (décision du 2026-12-14) :
- « Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. »
- « سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد. »

## 4. Accessibilité, niveau « courant »

Niveau choisi par le porteur le 2026-12-14. Il s'applique au minimum aux parcours principaux (C1 à C5 et P1 à P8).

| Règle | Seuil retenu | Comment le vérifier |
|---|---|---|
| Contraste du texte | **4,5:1** au moins ; 3:1 pour le texte de 24 px et plus (ou 19 px en gras) | Calcul sur les couleurs de l'identité ; axe en test automatique |
| Contraste des bords de champs, cases, boutons à contour, icônes seules | **3:1** au moins contre le fond | Idem |
| Contour de focus clavier | Toujours visible, **3 px**, décalé de 2 à 3 px, contraste 3:1 au moins | Parcours au clavier |
| Zones à toucher | **48 × 48 px** au moins, 8 px d'écart entre deux zones | Mesure sur la maquette |
| Police agrandie | Utilisable à **200 %** sans texte coupé ni chevauchement ; tailles en `rem`, pas de hauteur fixe sur les blocs de texte | Zoom du navigateur à 200 % et police système au maximum |
| Petite largeur | Rien ne déborde à **320 px** | Essai à 320 px |
| Clavier | Tout se fait au clavier, dans l'ordre de lecture, sans piège | Essai Tab / Maj+Tab / Entrée / Espace |
| Lecteur d'écran | HTML sémantique (titres, listes, boutons, champs avec étiquette) ; erreurs et « créneau pris » annoncés (`aria-live`) ; langue déclarée (`lang="fr"` / `lang="ar"`) | TalkBack et VoiceOver sur les parcours principaux |
| Couleur | **Jamais seule** pour porter un sens : un statut a toujours un mot (« Confirmé ») et, si possible, une icône | Revue de maquette |
| Mouvement | Animations courtes ; aucune si le téléphone demande moins d'animations (`prefers-reduced-motion`) | Revue |
| Temps | Pas de délai court imposé ; si un code expire, le dire et proposer d'en recevoir un autre | Revue |

## 5. Règles pour l'arabe (droite à gauche)

- La page arabe porte `dir="rtl"` et `lang="ar"` sur la balise `html`. Toute la mise en page s'inverse : ce qui est à gauche en français est à droite en arabe.
- **Propriétés logiques** seulement : « début / fin » au lieu de « gauche / droite » (en CSS `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-align: start` ; en Tailwind `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`). Aucun `left` / `right` écrit en dur.
- **Chiffres occidentaux (0 à 9) aussi en arabe.** C'est l'usage au Maroc (papiers officiels, téléphones, horaires). Cela répond à la question laissée au designer par l'architecture (partie 6.2) : format `ar-MA` avec chiffres latins. *Proposition du designer, à confirmer par le porteur s'il le souhaite ; par défaut adoptée.*
- **Icônes à inverser** en arabe : celles qui indiquent un sens de lecture ou de déplacement : chevrons « suivant / précédent », flèche « retour », flèche « continuer ».
- **Icônes à ne pas inverser** : horloge, calendrier, caméra, micro, téléphone, coche, croix, cadenas, lieu, et les **logos de marques** (WhatsApp, Google).
- **Textes qui restent de gauche à droite** dans une page arabe : numéros de téléphone, adresses e-mail, liens, codes reçus. Le champ porte `dir="ltr"` et le texte est aligné au début du champ.
- **Mots latins dans une phrase arabe** (nom d'un client écrit en lettres latines, nom du produit) : isolés pour ne pas mélanger l'ordre des mots (`<bdi>` ou `unicode-bidi: isolate`).
- **Typographie arabe** : interligne plus grand (1,7 environ, contre 1,5 en français) ; jamais d'espacement entre les lettres (il casse les liaisons des lettres arabes) ; jamais d'italique ni de capitales ; si la police dessine l'arabe plus petit que le latin, l'arabe prend un cran de taille au-dessus.
- La semaine commence le **lundi**, comme au Maroc, **dans les deux langues et sur tous les écrans** (C1, P3, P5). Confirmé par le designer le 2026-12-14 à la demande du product-owner. Le lundi est fixé dans le code, sans dépendre de la langue du navigateur (certaines langues arabes font commencer la semaine le samedi ou le dimanche).

## 6. Réseau faible et téléphones modestes

- La page de réservation du client (C1) doit s'afficher vite sur un réseau mobile faible (objectif de l'architecture : affichage principal en 2,5 s au plus).
- **Deux graisses de police au plus** (normale et demi-grasse), servies par notre propre site, avec affichage immédiat du texte dans la police de secours (`font-display: swap`).
- Pas de photo obligatoire : le professionnel est représenté par **ses initiales** dans une pastille.
- Pas d'image décorative, pas de vidéo, pas d'animation lourde.
- Pendant un chargement : des blocs gris à la place du contenu (« squelette »), jamais un écran blanc.
- *Précisé le 2026-12-18 (ticket 046, à valider par le porteur)* : **quand on change d'écran dans l'espace du professionnel**, l'écran d'avant reste affiché et une fine barre de la couleur du thème court en haut de la fenêtre jusqu'à l'arrivée du suivant ; pas de squelette. Le squelette ne sert plus qu'à l'intérieur d'un écran déjà affiché. Détail : `maquettes/indicateur-de-chargement.md`.

## 7. Thèmes et identité du produit

Décision du porteur du 2026-12-14 (décision 19) ; détail dans `themes.md`.

- **Trois thèmes** au choix du professionnel : A « Argile » (par défaut, attribué d'office sans étape de plus), B « Nuit et safran », C « Encre ».
- **Un thème ne change que l'habit** : couleurs, police, arrondis, ombres, et quelques détails décrits par des valeurs. Jamais la structure, l'ordre, la place ou la taille des éléments : un professionnel qui change de thème retrouve tout au même endroit.
- **Tout passe par des variables** (`--color-primary`, `--radius-card`, `--font-body`…) dès le premier écran ; aucune couleur ni police écrite en dur ; aucun composant ne teste le nom du thème.
- **Communs à tous les thèmes** : icônes, tailles, espacements, couleurs d'état (confirmé, en attente, annulé en gris) et couleur d'erreur et de danger (framboise `#B0144A`).
- **Annulation** : bouton toujours à contour framboise avec une croix, jamais plein, sauf à l'étape de confirmation où il est la seule action principale. Message d'erreur : encadré avec icône, texte de couleur normale.
- **Où s'applique le thème** : le thème suit le professionnel connu (tout son espace, les pages de ses clients, l'entrée de la visio) ; sinon c'est l'identité du produit (page de présentation, connexion et inscription, connexion du client, « Mes rendez-vous », confidentialité, erreurs sans professionnel connu, icône, e-mails). La salle de visio est sombre et commune à tous.
- **Les thèmes n'apparaissent jamais sur la page de présentation ni sur la page de connexion et d'inscription** (remarque du porteur du 2026-12-14 : « faut pas parler de theme sur la page ! »). Ces pages présentent l'outil lui-même. Les thèmes ne se voient que dans l'espace du professionnel, au menu « Thème ».
- **Thème sombre** : pas dans la première version (proposition maintenue). S'il est demandé, il viendra plutôt comme un quatrième thème. Tant qu'il n'y en a pas, la page déclare `color-scheme: light` et chaque maquette vérifie le rendu quand le téléphone assombrit lui-même les pages (à vérifier sur l'appareil de test).

## 7 bis. Planches et maquettes montrées au porteur

Règle ajoutée le 2026-12-14, après que le porteur a pris une planche pour la page finale (« c'est quoi d'ailleurs ce que je vois, c'est la maquette finale ? ») :

- **Chaque planche et chaque maquette porte en haut un bandeau bien visible**, en mots simples, qui dit ce que c'est : par exemple « Planche pour choisir un style. Ce n'est pas la page finale : les textes et le contenu sont des exemples. » Une petite note discrète ne suffit pas.
- Le bandeau dit aussi **ce qu'on attend du porteur** quand c'est utile (choisir un style, valider un écran).
- Une maquette d'écran prête pour un ticket le dit aussi clairement (« Maquette de l'écran X, à valider avant de le construire »).

## 7 ter. Accès discret à « Mes rendez-vous » pour un client qui revient

Point laissé par le product-owner (`docs/revues/2026-12-14-ordre-des-etapes-po.md`, ticket 027-z). Proposition, sans fonction nouvelle : un **simple lien « Mes rendez-vous »**, en texte, jamais en bouton principal, à trois endroits :
1. sur **« Votre rendez-vous » (C4)**, en bas du contenu, juste au-dessus de la barre d'actions (planche 6c de `c7-mes-rendez-vous.html`, validée ; précisé le 2026-12-24) : « Voir tous mes rendez-vous » ;
2. sur **la page de réservation (C1)**, en bas, à côté de la signature « Rendez-vous gérés avec Rendo » : « Mes rendez-vous » ;
3. dans **l'en-tête de la page de présentation**, à côté de « Se connecter » (visible sur les planches de `identite-du-produit.md`).

Le lien mène à « Mes rendez-vous » (C7) si le client est connecté, sinon à sa connexion par code WhatsApp (C6). La page C3 garde sa proposition de créer un compte.

| Clé | Français | Arabe |
|---|---|---|
| `clientAppointment.myAppointments` *(C4, en bas)* | Voir tous mes rendez-vous | عرض جميع مواعيدي |
| `booking.footer.myAppointments` *(C1, en bas)* | Mes rendez-vous | مواعيدي |
| `booking.done.myAppointments` *(C3, client connecté avec le même numéro)* | Voir tous mes rendez-vous | عرض جميع مواعيدي |

Clés fixées par le PO le 2026-12-19 (fiche 027-z) ; elles remplacent `client.myAppointments.link` et `.linkAll` (l'espace `client.*` n'existe pas). Le lien de l'en-tête de la page de présentation (point 3) n'a pas encore de clé fixée : à fixer par le PO dans l'espace `landing.*`.

## 8. Ce que chaque future maquette doit contenir

Liste à cocher pour chaque écran :

1. **Problème** (ce que la personne veut faire), **proposition**, **justification**.
2. **L'action principale** de l'écran, et une seule.
3. **Tous les états** : normal ; **vide** (aucun créneau, aucun client) ; **chargement** ; **erreur** (dont « créneau pris ») ; **valeurs très longues** (nom de 60 caractères, métier sur deux lignes, nom en lettres arabes et latines mêlées) ; **hors ligne ou réseau lent**.
4. **Français et arabe** (droite à gauche), avec les textes et leurs clés.
5. **Téléphone 320 et 360 px**, et **ordinateur 1280 px** (et 1440 px pour le professionnel).
6. **Police agrandie à 200 %** : ce qui passe à la ligne, ce qui change de place.
7. **Clavier et lecteur d'écran** : ordre de passage, ce qui est annoncé.
8. **Vérifié dans les trois thèmes** (Argile, Nuit et safran, Encre) : mêmes places, contrastes tenus, rien qui dépende d'une couleur de thème ; ou, pour une page commune, **identité du produit** et pourquoi (`themes.md`, partie 5). Comportement quand le téléphone est en mode sombre.
9. **Critères d'acceptation testables** pour le développeur (par exemple : « À 320 px et police à 200 %, le bouton Continuer reste visible sans défilement horizontal » ; « axe ne signale aucune erreur de contraste dans les trois thèmes »).
10. Rien qui sorte du périmètre de `CLAUDE.md` (pas de paiement, pas d'annuaire, pas de messagerie, pas de fonction propre à un métier).
11. **Bandeau de statut** en haut de la maquette (partie 7 bis).

## 9. Décisions du porteur utiles au design (datées)

| Date | Décision | Source |
|---|---|---|
| 2026-12-13 | Simplicité d'usage avant tout ; aucun métier privilégié | `docs/decisions.md`, 4 et 7 |
| 2026-12-14 | Trois règles : prêt en deux minutes ; visio en un geste ; un écran, une action | `docs/decisions.md`, 13.2 |
| 2026-12-14 | Français et arabe dès le lancement | `docs/decisions.md`, 13.5 |
| 2026-12-14 | Téléphone et ordinateur aussi soignés l'un que l'autre | `docs/decisions.md`, 15.2 |
| 2026-12-14 | Vouvoiement partout | `docs/decisions.md`, 15.4 |
| 2026-12-14 | Inspiration Doctolib et Calendly pour l'idée seulement, sans rien copier | `docs/decisions.md`, 15.7 |
| 2026-12-14 | Accessibilité de niveau « courant » | `docs/decisions.md`, 15.8 |
| 2026-12-14 | Trois thèmes au choix du professionnel, A « Argile » par défaut ; le thème habille tout son espace et les pages de ses clients ; pas de choix libre des couleurs ni des polices ; le produit a sa propre identité | `docs/decisions.md`, 19 |
| 2026-12-14 | Visio ou sur place choisi par plage horaire ; le client voit le mode à côté de chaque heure | `docs/decisions.md`, 20.4 |
| 2026-12-14 | Pas de thèmes sur la page de présentation ni à l'inscription ; chaque planche dit clairement qu'elle n'est pas la page finale : « faut pas parler de theme sur la page ! c'est quoi d'ailleurs ce que je vois, c'est la maquette finale ? » | remarque du porteur, notée dans `identite-du-produit.md` |

| 2026-12-14 | Identité « Carnet », système de thèmes et accroche au « vous » validés | `docs/decisions.md`, 22 |
| 2026-12-14 | Le produit s'appelle **Rendo** ; domaine visé `rendo.ma` | `docs/decisions.md`, 28 |

**En attente du porteur** : le logo (`logo.md`) et l'écriture arabe du nom.

### 3.5 Espaces insécables du français (règle du PO du 2026-12-16, ticket 041 ; registre `docs/sources.md`, S-038)
En français, une ligne ne commence jamais par un signe de ponctuation. Français seulement : l'arabe n'est pas concerné (il n'a pas d'espace avant ses signes).

| Signe | Ce qui le précède ou le suit | Caractère | Exemple (`·` = l'espace insécable) |
|---|---|---|---|
| `:` deux-points | une espace insécable **avant**, une espace ordinaire après | U+00A0 (espace insécable normale) | `Exemple·: la page…` |
| `;` point-virgule | une espace fine insécable **avant** | U+202F (espace fine insécable) | `vos jours·; vos heures` |
| `!` point d'exclamation | une espace fine insécable **avant** | U+202F | `Merci·!` |
| `?` point d'interrogation | une espace fine insécable **avant** | U+202F | `Vous avez déjà un compte·?` |
| `«` guillemet ouvrant | une espace insécable **après** | U+00A0 | `«·Je confirme·»` |
| `»` guillemet fermant | une espace insécable **avant** | U+00A0 | idem |

Précisions :
- Seuls ces deux caractères sont admis à ces places ; une espace ordinaire (U+0020), l'autre espace insécable, ou aucune espace sont refusés.
- Exceptions : un `:` suivi de `//` (adresse web, `https://`) ; un signe collé à un autre signe de la liste (`?!`) : seul le premier porte l'espace.
- Un repère de variable avant le signe suit la même règle (`{day}·: une heure manque.`).
- Dans les fichiers JSON, on écrit la forme `\u00A0` / `\u202F` (choix du ticket 041, visible à la relecture) plutôt que le caractère lui-même ; les deux donnent le même texte.
- Les guillemets mis par la mise en forme (`<q>` du ticket 011, `quotes: '«\a0' '\a0»'`) suivent déjà la règle.
- Les tableaux « Textes exacts » des tickets restent écrits avec des espaces ordinaires (plus lisibles) ; c'est le fichier JSON qui fait foi, et le test `packages/i18n/src/messages/french-spacing.test.ts` l'impose.

## Historique
- 2026-12-14 — création (designer), statut proposé.
- 2026-12-14 — décision 19 du porteur (designer) : règles des thèmes (partie 7), bandeau de statut sur les planches (7 bis), accès discret à « Mes rendez-vous » (7 ter), semaine commençant le lundi confirmée, liste à cocher complétée (« vérifié dans les trois thèmes », bandeau), décisions datées ajoutées.
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » (décision 28) ; décisions 22 et 28 ajoutées au tableau ; « en attente » mis à jour (le logo).
- 2026-12-16 — espaces insécables du français (développeur, ticket 041) : partie 3.5, règle du PO (S-038).
