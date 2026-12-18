# Le système des thèmes

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **validé par le porteur le 2026-12-14** (« Je valide tout », décision 22 de `docs/decisions.md`).*
*Sources : décision 19 de `docs/decisions.md` (avec la correction du porteur du 2026-12-14 sur la page de présentation), `CLAUDE.md` (principe « multi site »), `identite-visuelle.md` (les trois directions de ce matin), `principes.md`.*
*Planches : `identite/direction-a.html` (Argile, par défaut), `identite/direction-b.html` (Nuit et safran), `identite/direction-c.html` (Encre), `identite/menu-theme.html` (le menu « Thème »).*

---

## 1. En bref (pour toi)

- Les trois directions de ce matin deviennent **trois thèmes** : **A « Argile »** (attribué d'office à chaque nouveau professionnel), **B « Nuit et safran »**, **C « Encre »**.
- Un thème change **l'habit** : les couleurs, la police, les arrondis, les ombres. Il ne change **jamais la place des choses** : un professionnel qui change de thème retrouve tous ses boutons et ses menus au même endroit.
- Le thème habille **tout l'espace du professionnel** et **les pages de ses clients**. Les pages qui ne concernent aucun professionnel en particulier (page de présentation, connexion, « Mes rendez-vous » du client) gardent **l'identité du produit** (voir `identite-du-produit.md`).
- **Les thèmes ne sont jamais présentés sur la page de présentation ni sur la page d'inscription** (ta remarque du 2026-12-14). Le professionnel les découvre dans son espace, au menu « Thème ».
- Le point faible d'Argile (sa terre cuite ressemblait au rouge des annulations) est **réglé pour les trois thèmes** : nouvelle couleur d'erreur framboise, statut « Annulé » en gris, bouton d'annulation toujours à contour avec une croix (partie 4).
- Le menu « Thème » est dans **Réglages** : trois cartes avec une miniature, un seul bouton « Appliquer ce thème ».

---

## 2. Ce qui est commun, ce qu'un thème change

### Commun à tous les thèmes (ne bouge jamais)
- **La structure des écrans** : le même code HTML, les mêmes blocs aux mêmes places, le même ordre de lecture, la même navigation.
- **Les composants** : boutons, champs, cases de jour, créneaux, cartes, étiquettes, menu, messages. Mêmes états (normal, survol, focus, désactivé, choisi).
- **Les tailles** : titres 28 px (ordinateur) et 24 px (téléphone), sous-titres 18 px, texte 16 px, texte secondaire 14 px ; 13 px seulement dans les petites cases (jours abrégés, compteurs). Boutons de 52 px de haut, zones à toucher de 48 × 48 px au moins.
- **Les espacements** : échelle 4, 8, 12, 16, 24, 32, 48 px.
- **Les icônes** : un seul jeu, au trait de 1,75 px, bouts arrondis, grille de 24 px. *(Ce matin : 2 px pour Argile, 1,5 px à bouts nets pour Encre ; c'est unifié.)*
- **Les couleurs d'état** (confirmé, en attente, annulé) et **la couleur d'erreur et de danger** : identiques dans les trois thèmes (partie 4).
- **Les règles d'accessibilité** de `principes.md`, partie 4 : chaque thème les respecte, contrastes calculés ci-dessous.

### Ce qu'un thème change (et rien d'autre)
- Les **couleurs** de marque, de texte, de fond et de bord.
- La **police**.
- Les **arrondis**.
- Les **ombres** (ou leur absence).
- Quelques **détails de composants** décrits par des valeurs : fond du menu, marque du menu actif, style du jour en cours dans l'agenda, bord des cartes.

Règle pour le développeur : **un thème est uniquement une liste de valeurs** (des variables CSS). Changer de thème = changer un attribut sur la page (`data-theme`). Aucun composant ne teste le nom du thème.

---

## 3. Tableau des valeurs par thème

Identifiants stables des thèmes : `clay` (Argile), `night-saffron` (Nuit et safran), `ink` (Encre). Valeur par défaut d'un nouveau compte : `clay`.

Contrastes calculés à la main avec la formule WCAG 2, arrondis au dixième (ceux de ce matin ont été recalculés par un script par le chef de projet, sans écart). « Fond » = fond de page du thème ; « blanc » = surface des cartes.

### Couleurs

| Rôle | Variable CSS | A Argile | B Nuit et safran | C Encre |
|---|---|---|---|---|
| Action principale (bouton plein, jour et créneau choisis) | `--color-primary` | `#A63D1F` — sur fond 5,9:1 | `#3A35A8` — sur fond 8,7:1 | `#16161D` — sur blanc 18,0:1 |
| Texte sur l'action | `--color-on-primary` | `#FFFFFF` — **6,3:1** | `#FFFFFF` — **9,3:1** | `#FFFFFF` — **18,0:1** |
| Survol de l'action | `--color-primary-hover` | `#83301A` — texte blanc 8,7:1 | `#2C2885` — 12,0:1 | `#3A3A46` — 11,2:1 |
| Sélection douce (menu actif, étiquettes, survol d'un créneau) | `--color-primary-soft` | `#F6E3DA` — texte de marque dessus 5,1:1 ; texte 13,1:1 | `#ECEBFB` — 7,9:1 ; texte 14,4:1 | `#F4F4F2` — texte 16,3:1 |
| Texte de marque (liens, menu actif) | `--color-primary-text` | `#A63D1F` — sur blanc 6,3:1 | `#3A35A8` — 9,3:1 | `#16161D` — 18,0:1 |
| Touche d'accent | `--color-accent` / `--color-on-accent` | `#F6E3DA` / `#A63D1F` — 5,1:1 | `#E8A317` / `#1B1A33` — 7,8:1 (le safran n'est **jamais** un texte ni un bord sur blanc : 2,2:1) | `#16161D` / `#FFFFFF` — 18,0:1 |
| Texte | `--color-text` | `#2B1D17` — sur blanc 16,3:1 ; sur fond 15,1:1 | `#1B1A33` — 16,9:1 ; 15,8:1 | `#16161D` — 18,0:1 |
| Texte secondaire | `--color-text-muted` | `#6B5348` — 7,1:1 ; 6,6:1 | `#55536E` — 7,4:1 ; 6,9:1 | `#5C5C66` — 6,6:1 ; sur papier 6,0:1 |
| Fond de page | `--color-bg` | `#FBF6F1` (sable) | `#F7F7FB` (brume) | `#FFFFFF` |
| Surface (cartes, barre du bas) | `--color-surface` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |
| Fond du menu latéral | `--color-nav-bg` | `#FBF6F1` | `#FFFFFF` | `#F4F4F2` (papier) |
| Bord des champs, cases, boutons à contour | `--color-border-input` | `#9A8478` — sur blanc 3,5:1 ; sur fond 3,3:1 | `#8C8AA3` — 3,3:1 ; 3,1:1 | `#8A8A93` — 3,4:1 ; sur papier 3,1:1 |
| Bord décoratif (séparations) | `--color-border` | `#EADFD6` | `#D6D5E3` | `#E2E2DF` |
| Désactivé (fond / texte) | `--color-disabled-bg` / `--color-disabled-text` | `#EDE4DE` / `#7A675E` — 4,3:1 | `#E4E3EE` / `#6E6C86` — 4,0:1 | `#E6E6E3` / `#6B6B73` — 4,2:1 |
| Contour du focus clavier (3 px, décalé de 3 px) | `--color-focus` | `#A63D1F` — sur fond 5,9:1 | `#3A35A8` — 8,7:1 | `#16161D` — 18,0:1 |
| Pastille d'initiales (fond / texte) | `--color-avatar-bg` / `--color-avatar-text` | `#F6E3DA` / `#A63D1F` — 5,1:1 | `#ECEBFB` / `#3A35A8` — 7,9:1 | `#16161D` / `#FFFFFF` — 18,0:1 |

Le texte désactivé n'a pas de seuil obligatoire (règle WCAG), mais il reste au-dessus de 4:1 dans les trois thèmes.

### Formes, ombres, police

| Rôle | Variable CSS | A Argile | B Nuit et safran | C Encre |
|---|---|---|---|---|
| Arrondi des champs, cases de jour | `--radius-control` | 16 px | 12 px | 6 px |
| Arrondi des boutons *(ajouté le 2026-12-14)* | `--radius-button` | 16 px (= `--radius-control`) | 12 px (= `--radius-control`) | 6 px (= `--radius-control`) |
| Arrondi des créneaux et du menu | `--radius-slot` | pilule (999 px) | 12 px | 6 px |
| Arrondi des étiquettes de statut | `--radius-tag` | pilule | pilule | 4 px |
| Arrondi des cartes | `--radius-card` | 20 px | 16 px | 8 px |
| Arrondi de la pastille d'initiales | `--radius-avatar` | 18 px | rond (50 %) | 6 px |
| Ombre des cartes | `--shadow-card` | `0 2px 6px rgba(43,29,23,.06), 0 10px 24px rgba(43,29,23,.07)` | `0 1px 2px rgba(27,26,51,.06), 0 4px 16px rgba(27,26,51,.06)` | aucune (`none`) : les cartes sont délimitées par un bord |
| Marque du menu actif | `--nav-active-mark` | aucune (fond doux) | aucune (fond doux) | trait de 3 px à gauche (à droite en arabe), couleur du texte |
| Jour en cours dans l'agenda | `--color-today-bg` / `--color-today-text` / `--color-today-border` | plein terre cuite / blanc / — | indigo clair / indigo / 2 px indigo | plein encre / blanc / — |
| Police du texte courant | `--font-body` | **Cairo** 400 et 600 | **Readex Pro** 400 et 600 | **IBM Plex Sans** et **IBM Plex Sans Arabic** 400 et 600 |
| Police des grands titres *(ajouté le 2026-12-14)* | `--font-heading` | = `--font-body` | = `--font-body` | = `--font-body` |
| Police de secours | (dans `--font-body`) | `system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", Arial, sans-serif` | idem | idem |

**Noms des jetons (2026-12-14, architecte, après le ticket 007 ; ADR 007, « Complément du 2026-12-14 », point 3)** : cette partie est la **liste de référence** du test de complétude du ticket 032-a ; chaque jeu (A, B, C et l'identité du produit) définit tous ces jetons. Trois changements par rapport à la version validée, **sans aucune valeur modifiée** :
- `--font-family` s'appelle **`--font-body`** (dans Tailwind, `--font-family` donnerait la classe ambiguë `font-family`) ;
- **`--radius-button`** et **`--font-heading`** sont ajoutés (proposés par la maquette « Éléments de base ») : dans les trois thèmes, ils reprennent `--radius-control` et `--font-body`, donc rien ne change à l'écran ; ils servent à l'identité du produit, qui a des boutons en pilule (champs à 12 px) et des titres en Fraunces / Noto Naskh Arabic, son texte courant restant en police du système (`identite-du-produit.md`) ;
- les jetons du jour en cours prennent le préfixe `--color-` (`--color-today-bg`…), comme dans le code du ticket 007.
Les couleurs communes de la partie 4 sont définies une seule fois pour tous les jeux.

Les trois polices sont sous licence libre (OFL) et couvrent le français et l'arabe.

---

## 4. Couleurs communes : statuts, erreur, annulation

### Le problème
Ce matin, Argile avait une terre cuite (`#A63D1F`) très proche du rouge des annulations et des erreurs (`#B3261E`) : même clarté, teintes séparées d'environ 10°. Un bouton « Annuler » se distinguait mal du bouton principal, et un agenda plein d'annulations aurait paru « en alerte » partout.

### La solution, la même dans les trois thèmes
1. **Le statut « Annulé » n'est plus rouge, il est gris.** Une annulation est un fait, pas une alerte : le professionnel doit voir un créneau libéré, pas un danger. Il garde toujours son mot (« Annulé par le client », « Annulé par vous ») et sa croix. La ligne de l'agenda passe aussi en texte secondaire.
2. **Le rouge devient un framboise** (`#B0144A`), nettement plus rose que la terre cuite : environ 34° d'écart de teinte au lieu de 10°. Il ne sert plus qu'aux **erreurs** et aux **actions qui détruisent**.
3. **Le bouton d'annulation a une forme à lui** : toujours **à contour** framboise de 2 px, avec une **croix** devant le mot, et jamais plein. Il n'est jamais de la même forme que le bouton principal, même quand les deux sont côte à côte (par exemple « Rejoindre la visio » et « Annuler » sur l'écran d'un rendez-vous).
4. **Le seul bouton framboise plein** est la confirmation (« Oui, annuler le rendez-vous »), qui est alors la seule action principale de l'étape : aucun bouton de la couleur du thème n'est à côté.
5. **Un message d'erreur** est toujours un encadré : fond framboise pâle, trait framboise de 4 px au début, icône « ! » framboise, et **texte de la couleur normale** (plus lisible qu'un texte rouge).

Ainsi l'annulation se reconnaît **par la forme et l'icône**, pas seulement par la couleur : utile aussi aux personnes qui distinguent mal les couleurs.

### Valeurs communes

| Rôle | Variable CSS | Texte | Fond | Contraste |
|---|---|---|---|---|
| Statut confirmé (coche) | `--color-success` / `--color-success-bg` | `#1E6B45` | `#E4F3EA` | 5,6:1 (sur blanc 6,5:1) — inchangé |
| Statut en attente (trois points) | `--color-pending` / `--color-pending-bg` | `#8A5300` | `#FDF0D5` | 5,6:1 — inchangé |
| **Statut annulé** (croix) | `--color-cancelled` / `--color-cancelled-bg` | **`#4F4F5A`** | **`#ECECEF`** | **6,9:1** (sur blanc 8,1:1) — nouveau |
| **Erreur, danger** | `--color-danger` / `--color-danger-bg` | **`#B0144A`** | **`#FCE8EE`** | **5,9:1** ; sur blanc 6,9:1 ; sur le sable d'Argile 6,4:1 ; sur la brume de B 6,5:1 — nouveau |
| Bouton de danger plein : texte blanc | `--color-on-danger` | `#FFFFFF` sur `#B0144A` | | 6,9:1 |
| Survol du bouton de danger plein | `--color-danger-hover` | `#FFFFFF` sur `#8E0F3B` | | 9,2:1 |
| Bord d'un champ en erreur (2 px) | `--color-danger` | | | 6,9:1 sur blanc (seuil 3:1) |

### Ce qui change par rapport à ce matin
- Rouge `#B3261E` sur `#FCE8E6` → framboise **`#B0144A` sur `#FCE8EE`** ; survol nouveau `#8E0F3B`.
- « Annulé » : n'est plus rouge, devient **gris `#4F4F5A` sur `#ECECEF`**.
- Bouton d'annulation : **contour + croix**, jamais plein sauf à l'étape de confirmation.
- Messages d'erreur : encadré avec icône, texte de couleur normale.
- Icônes : un seul jeu commun (1,75 px, bouts ronds).
- Encre : titres ramenés à 24 et 28 px comme les deux autres (ils étaient à 26 et 30 px).
- La terre cuite d'Argile **ne change pas** : le thème que tu as vu reste le même.

Ces changements sont visibles dans les trois planches (partie « Palette » et « Boutons et cases »).

---

## 5. Où le thème s'applique, et où il ne s'applique pas

**Règle unique : le thème suit le professionnel connu. Si aucun professionnel précis n'est concerné, c'est l'identité du produit.**

| Endroit | Habillé par | Pourquoi |
|---|---|---|
| Tout l'espace du professionnel (agenda, rendez-vous, clients, fiche client, réglages, menu « Thème », votre lien) | **Son thème** | Décision du porteur : « son outil en entier, tous ses menus ». |
| Pages de ses clients : choisir un créneau (C1), coordonnées (C2), rendez-vous réservé (C3), votre rendez-vous (C4) | **Thème du professionnel** | Décision du porteur : « ce thème est appliqué aussi à ses clients ». |
| Entrée de la visio (aperçu caméra et micro, bouton « Entrer ») | **Thème du professionnel** | On sait chez qui on entre. |
| **Salle de visio** elle-même | **Sombre, commune à tous** | L'image doit ressortir et les commandes (micro, caméra, raccrocher) être les mêmes pour tout le monde. Ses couleurs seront fixées dans sa maquette (le bouton « raccrocher » devra être plus clair que le framboise sur fond sombre, qui n'atteint que 2,7:1). |
| Page de présentation du produit | **Identité du produit** | Aucun professionnel. **Elle ne parle pas des thèmes** (décision du porteur du 2026-12-14). |
| Connexion et inscription du professionnel (P1) | **Identité du produit** | Avant la connexion, on ne sait pas qui il est. Elle **ne parle pas des thèmes**. Juste après l'inscription, il arrive dans son espace en Argile, sans étape de plus. |
| Connexion du client (C6) et « Mes rendez-vous » (C7) | **Identité du produit** | Le compte client regroupe ses rendez-vous **chez plusieurs professionnels** : aucun thème n'est « le bon ». Chaque rendez-vous de la liste ouvre ensuite C4 dans le thème de son professionnel. |
| Pages d'erreur | **Selon la règle** : thème du professionnel s'il est connu (lien de rendez-vous expiré, page d'un professionnel indisponible) ; sinon identité du produit (adresse inconnue, erreur générale) | Le client reste « chez » son professionnel tant qu'on le sait. |
| Page « Confidentialité » | **Identité du produit** | Elle est la même pour tous et engage le produit, pas le professionnel. |
| Aperçu du lien dans WhatsApp (titre, texte, petite image) | **Titre et texte du professionnel** ; image **aux couleurs de son thème**, fabriquée pour chaque professionnel, avec **ses initiales** dans sa pastille au centre (version A, décision 40.6 du 2026-12-15 ; maquette `maquettes/apercu-du-lien.html`, ticket 017) | Le client reconnaît la page en l'ouvrant, et chaque aperçu est propre au professionnel. *Modifié le 2026-12-15 (PO) : remplace « trois images préparées une fois, une par thème, sans texte », proposé ici le 2026-12-14.* |
| Icône de l'appli Android, icône de l'onglet, écran de démarrage, notifications | **Identité du produit** | Une seule appli pour tous les professionnels. L'icône sera dessinée avec le logo, une fois le nom choisi. *Nom choisi le 2026-12-14 : Rendo ; propositions de logo dans `logo.md`.* |
| Logo de Rendo dans l'en-tête de l'espace du professionnel (menu, barre du haut, mise en route) *(ajout du 2026-12-16)* | **Identité du produit**, posé sur le fond du thème | Le logo ne prend jamais les couleurs ni la police d'un thème (décision 29) ; tout le reste du menu suit le thème. Détail : `logo.md`, partie « Dans l'espace du professionnel ». |
| Couleur de la barre du navigateur sur téléphone (`theme-color`) | **Fond du thème** dans l'espace du professionnel et chez ses clients ; produit ailleurs | Petit détail qui rend la page « à son image ». |
| E-mails (code de connexion) | **Identité du produit**, texte simple | Envoyés avant de savoir qui se connecte. |
| Messages WhatsApp (rappels, annulation) | **Aucun habillage possible** | WhatsApp ne permet pas de les habiller. Le nom affiché est celui du produit (Rendo). |

---

## 6. Le menu « Thème »

Planche : `identite/menu-theme.html` (ordinateur en français, téléphone en français avant et après validation, téléphone en arabe).

- **Où** : Réglages > **Thème** (la ligne affiche le nom du thème actuel). Un lien discret « Changer le thème de votre page » peut aussi figurer sur l'écran « Votre lien », dans l'espace du professionnel.
- **Rien à l'inscription** : le thème Argile est attribué d'office, sans le dire et sans étape de plus, pour tenir « prêt en deux minutes ».
- **Comment il choisit** : trois cartes (un groupe de boutons radio). Chaque carte montre une **miniature de la page de ses clients** dans ce thème, le nom du thème (écrit dans sa propre police), une phrase, et l'étiquette « Thème actuel » sur le thème en cours. Sur ordinateur, un **aperçu plus grand** de la page client à droite ; sur téléphone, les miniatures suffisent.
- **Une seule action principale** : « Appliquer ce thème ». Elle n'apparaît que si le thème sélectionné n'est pas le thème actuel ; sinon la place du bouton dit « C'est votre thème actuel. »
- **Sélectionner ne change rien** au reste de l'espace. Quitter l'écran sans appliquer ne demande pas de confirmation.
- **Quand il valide** : le bouton dit « Application du thème… » ; puis **tout son espace change aussitôt, sans recharger**, et un message confirme « Thème « Nuit et safran » appliqué. Vos clients le verront à leur prochaine visite. » Les pages de ses clients prennent le nouveau thème à leur prochain affichage.
- **Si ça échoue** (réseau, serveur) : le thème reste le même, un message d'erreur s'affiche (« Le thème n'a pas pu être changé. Réessayez dans un instant. » ; hors ligne : `commun.horsLigne`).
- **Clavier et lecteur d'écran** : flèches pour passer d'un thème à l'autre, Tab pour aller au bouton ; chaque carte est annoncée avec son nom, « thème actuel » le cas échéant, et sa phrase. Les miniatures sont décoratives (cachées au lecteur d'écran) ; l'aperçu de l'ordinateur a un texte de remplacement.
- **Police à 200 % et 320 px** : la miniature passe au-dessus du texte dans chaque carte ; sur ordinateur, l'aperçu passe sous la liste. Rien n'est coupé.

### Textes (pour relecture par le product-owner ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `pro.settings.theme.row` | Thème | المظهر |
| `pro.theme.title` | Thème | المظهر |
| `pro.theme.intro` | Choisissez l'allure de votre espace et de la page de vos clients. | اختاروا مظهر فضائكم وصفحة زبائنكم. |
| `pro.theme.legend` | Thèmes disponibles | المظاهر المتاحة |
| `pro.theme.current` | Thème actuel | المظهر الحالي |
| `theme.clay.name` | Argile | صلصال |
| `theme.clay.description` | Chaleureux : terre cuite et formes rondes. | دافئ: لون الطين وأشكال مستديرة. |
| `theme.nightSaffron.name` | Nuit et safran | ليل وزعفران |
| `theme.nightSaffron.description` | Calme : indigo profond et touche de safran. | هادئ: نيلي عميق ولمسة زعفران. |
| `theme.ink.name` | Encre | حبر |
| `theme.ink.description` | Sobre : noir et blanc, lignes nettes. | بسيط: أبيض وأسود وخطوط واضحة. |
| `pro.theme.preview.title` | Aperçu de la page de vos clients | معاينة صفحة زبائنكم |
| `pro.theme.preview.note` | Vos menus et votre agenda prendront aussi ce thème. | ستأخذ قوائمكم ومواعيدكم هذا المظهر أيضًا. |
| `pro.theme.chosen` | Thème choisi : {nom} | المظهر المختار: {nom} |
| `pro.theme.apply` | Appliquer ce thème | تطبيق هذا المظهر |
| `pro.theme.applyHelp` | Vos clients le verront à leur prochaine visite. | سيراه زبائنكم في زيارتهم القادمة. |
| `pro.theme.applying` | Application du thème… | جارٍ تطبيق المظهر… |
| `pro.theme.success` | Thème « {nom} » appliqué. Vos clients le verront à leur prochaine visite. | تم تطبيق مظهر «{nom}». سيراه زبائنكم في زيارتهم القادمة. |
| `pro.theme.alreadyCurrent` | C'est votre thème actuel. | هذا هو مظهركم الحالي. |
| `pro.theme.error` | Le thème n'a pas pu être changé. Réessayez dans un instant. | تعذّر تغيير المظهر. أعيدوا المحاولة بعد قليل. |
| `pro.link.changeTheme` | Changer le thème de votre page | تغيير مظهر صفحتكم |

Les identifiants de clé sont en anglais (code en anglais, `CLAUDE.md`) ; le PO peut les renommer en fixant le ticket.

### Critères d'acceptation (pour le ticket)
1. Un nouveau professionnel a le thème `clay` sans aucun écran ni question en plus pendant l'inscription.
2. Réglages > Thème affiche trois cartes ; celle du thème actuel porte « Thème actuel » et est sélectionnée à l'ouverture.
3. Sélectionner une autre carte ne change ni le menu, ni l'agenda, ni la page des clients ; seul l'aperçu change.
4. « Appliquer ce thème » n'est visible que si la carte sélectionnée n'est pas le thème actuel.
5. Après « Appliquer » réussi, tout l'espace affiche le nouveau thème sans rechargement, et le message de réussite est annoncé par le lecteur d'écran (`role="status"`).
6. La page de réservation du professionnel (C1), ouverte ensuite dans un autre navigateur, affiche le nouveau thème.
7. En cas d'échec réseau, le thème affiché et le thème enregistré restent l'ancien, et le message d'erreur s'affiche.
8. Au clavier seul : Tab atteint le groupe, les flèches changent de carte, Tab atteint le bouton, Entrée applique ; le focus est visible à chaque étape.
9. À 320 px et police à 200 % : aucun défilement horizontal, aucun texte coupé, le bouton reste atteignable.
10. Le même écran en arabe s'affiche de droite à gauche, avec les noms arabes des thèmes.

---

## 7. Polices et réseau faible

Trois thèmes = trois familles de polices (quatre fichiers pour Encre, qui a une police latine et une arabe). Pour qu'un client ne télécharge **que celle du thème affiché** :

1. **Le serveur sait quel thème afficher** avant d'envoyer la page (il connaît le professionnel) : il écrit `data-theme="clay"` sur la page.
2. Les trois familles sont **déclarées** dans la feuille de style, mais un navigateur ne télécharge **que les polices réellement utilisées** par le texte affiché. Les deux autres ne partent donc jamais.
3. Seule la police du thème affiché est **préchargée**, et seulement dans l'alphabet de la page (latin pour une page en français, arabe pour une page en arabe), grâce au découpage par alphabet.
4. Deux poids seulement par famille (400 et 600), **servis par notre propre site** (pas par Google), ce qui évite aussi d'envoyer l'adresse des clients à Google.
5. Le texte s'affiche tout de suite dans la police du téléphone, puis bascule (`font-display: swap`), avec une police de secours aux mesures ajustées pour que la page ne « saute » pas (l'outil de polices de Next.js le fait).
6. **Exception, le menu « Thème »** : il a besoin des trois polices pour ses aperçus. ~~Il ne charge que le poids 600 des deux autres familles~~ *Corrigé le 2026-12-18 (architecte, ticket 032-z, `docs/revues/2026-12-18-032-z-avis-architecte.md`)* : il charge les familles des deux autres thèmes **dans les graisses que la page C1 utilise** (400 et 600 ; un seul fichier variable pour Cairo, Readex Pro et IBM Plex Sans, deux fichiers pour IBM Plex Sans Arabic), pour que les miniatures soient fidèles à la vraie page. Chargement à l'ouverture de l'écran, sans préchargement ; si elles tardent, l'aperçu s'affiche avec la police de secours. Mesuré le 2026-12-18 : 68 Ko en français, 177 Ko en arabe ; **plafond de cet écran : 200 Ko**. Cet écran n'est vu que par le professionnel, rarement, le plus souvent sur ordinateur. C'est la seule page qui charge plusieurs familles.
7. La page de présentation ne charge que la police de l'identité du produit.
8. **Encre en arabe : une seule famille** (2026-12-15, architecte, avec l'accord de la QA ; ticket 032-a) : les pages arabes d'Encre n'utilisent que **IBM Plex Sans Arabic**, qui contient aussi les lettres latines et les chiffres dessinés pour aller avec Plex Sans. Plex Sans n'est donc pas téléchargée sur une page arabe. Rendu identique sur les captures. Règle générale : **une seule famille de police par page**, dans les trois thèmes et l'identité du produit, en français comme en arabe.
9. **Nom de l'autre langue dans la police du système** (2026-12-15, designer et architecte ; mis en œuvre au ticket 032-b) : « العربية » sur une page française et « Français » sur une page arabe sont écrits avec la variable commune `--font-system` (`common.css`), pour ne pas télécharger tout un alphabet pour un seul mot.

Poids des fichiers (mesurés au ticket 032-a le 2026-12-15, page d'exemple, en-têtes compris) : Argile 64,2 Ko ; Nuit et safran 54,2 Ko ; Encre 40,0 Ko en français, 98,8 Ko en arabe (Plex Sans Arabic n'existe qu'en graisses fixes) ; identité du produit 18,4 Ko en français, 68,5 Ko en arabe. Budget de l'architecture : **100 Ko par page**, mesurés sur le corps des fichiers (ADR 007, complément du 2026-12-15).

---

## 8. Pour le développeur (rappel)

- Les variables de la partie 3 et de la partie 4 existent dès le premier écran ; aucune couleur ni police écrite en dur dans un composant.
- Le thème est **une valeur du profil du professionnel**, parmi `clay`, `night-saffron`, `ink`, par défaut `clay`. Son rangement dans la base est décidé par l'architecte.
- Valeur illisible ou absente : on affiche `clay`.
- Chaque maquette d'écran est vérifiée **dans les trois thèmes** (voir `principes.md`, partie 8). Les tests automatiques d'accessibilité (axe) tournent sur les écrans principaux dans les trois thèmes.

---

## 9. Ce qui est remis à plus tard

- **Choix libre des couleurs et des polices** : non (décision du porteur : « on va rester sur des thèmes pour l'instant »). Le système des variables le permettrait plus tard sans refaire les écrans.
- **Logo ou photo du professionnel** : non ; il reste représenté par ses initiales.
- **Thème sombre** : je maintiens **« thèmes clairs seuls »** dans la première version. Un thème sombre suivant le réglage du téléphone demanderait une version sombre de **chacun** des trois thèmes (trois palettes de plus, et chaque écran vérifié six fois). Plus simple, s'il est demandé un jour : un **quatrième thème** sombre, que le professionnel choisirait comme les autres. La palette sombre préparée ce matin (planche B) servirait de base. La salle de visio reste sombre dans tous les cas.
- Tant qu'il n'y a pas de thème sombre, la page déclare `color-scheme: light` ; le rendu quand le téléphone assombrit lui-même les pages reste à vérifier sur l'appareil de test.

---

## 10. Ce que tu valides (une réponse par défaut pour chacun ; tu peux tout accepter d'un coup)

1. **La solution pour l'annulation** (framboise pour les erreurs, gris pour « Annulé », bouton à contour avec croix). **Par défaut : oui.**
2. **Où le thème s'applique** : la règle « le thème suit le professionnel connu, sinon l'identité du produit » (partie 5). **Par défaut : oui.**
3. **L'aperçu du lien dans WhatsApp aux couleurs du thème** (trois images préparées une fois). **Par défaut : oui** ; sinon, une seule image aux couleurs du produit. *(Précisé le 2026-12-15 par la décision 40.6 : une image par professionnel, avec ses initiales ; voir partie 5.)*
4. **Thème sombre** : pas dans la première version, peut-être un quatrième thème plus tard. **Par défaut : oui.**

## 11. Ce qui n'a pas pu être vérifié

- Les contrastes nouveaux (framboise, gris « Annulé », survol) sont **calculés à la main** ; un contrôle automatique les revérifiera au premier ticket d'interface.
- Les planches n'ont **pas été ouvertes sur un vrai téléphone** ni à 200 % de police.
- Le **poids des polices** n'a pas été mesuré.
- Les **textes arabes** n'ont pas été relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer), après la décision 19 du porteur : trois thèmes, A par défaut, correction de l'annulation, menu « Thème », règle d'application ; correction du porteur du même jour intégrée (les thèmes n'apparaissent pas sur la page de présentation ni sur l'inscription).
- 2026-12-14 — nom du produit (designer) : le produit s'appelle Rendo (décision 28) ; renvois vers `logo.md`. Le logo ne contient aucune couleur ni police des thèmes. Les planches `identite/direction-*.html` et `menu-theme.html` gardent l'ancien nom de travail.
- 2026-12-14 — noms des jetons (architecte, après la revue du ticket 007) : `--font-family` → `--font-body` ; ajout de `--radius-button` et `--font-heading` ; `--today-*` → `--color-today-*`. Aucune valeur ni aucun rendu des trois thèmes ne change ; rien à revalider par le porteur.
- 2026-12-15 — partie 7 (architecte, après le ticket 032-a) : Encre en arabe en une seule famille (point 8) ; nom de l'autre langue en police du système (point 9) ; poids mesurés et budget confirmé.
- 2026-12-15 — partie 5, aperçu du lien (PO, ticket 017) : « trois images fixes sans texte » remplacé par l'image avec les initiales du professionnel (version A), choisie par le porteur (décision 40.6). Aucune couleur ni police des thèmes ne change.

## Validation du porteur
- **2026-12-14 — Système de thèmes validé.** « Je valide tout » : les trois thèmes, la solution pour l'annulation, la règle d'application du thème et « pas de thème sombre dans la première version » sont acceptés (décision 22 de `docs/decisions.md`).
