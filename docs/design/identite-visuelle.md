# Identité visuelle : trois directions à choisir

> **Mise à jour du 2026-12-14 : les trois directions sont devenues trois thèmes.** Le porteur n'a pas choisi une direction : chaque professionnel choisira la sienne dans un menu « Thème », et **A « Argile » est le thème par défaut** (voir « Décisions du porteur » en bas). Ce document reste la description d'origine de chaque direction. **Les règles à jour sont ailleurs** :
> - `themes.md` : le système des thèmes (ce qui est commun, les valeurs par thème, la correction de l'annulation, où le thème s'applique, le menu « Thème »). **Les couleurs d'état ci-dessous sont remplacées** : erreur en framboise `#B0144A`, « Annulé » en gris `#4F4F5A`.
> - `identite-du-produit.md` : l'identité propre du produit (page de présentation, connexion, pages communes).
> - La recommandation « B » et la question 1 ci-dessous n'ont plus d'objet.

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **remplacé par `themes.md`** pour les règles ; décrit les trois thèmes d'origine.*
*Sources : `CLAUDE.md`, `docs/besoins.md`, `docs/decisions.md`, `docs/architecture.md` (parties 3 et 7), `docs/etude-marche.md`. Principes communs : `principes.md`. Nom : `nom-du-produit.md`.*

---

## En bref

- Trois directions : **A « Argile »** (chaleureuse), **B « Nuit et safran »** (calme et sûre), **C « Encre »** (sobre, noir et blanc).
- **Je recommande la B** : la plus neutre pour tous les métiers, la plus sûre pour les contrastes, et la plus simple à décliner en thème sombre plus tard.
- Pour comparer, ouvre les trois planches dans ton navigateur (double-clic sur le fichier) : elles montrent les **trois mêmes écrans** (le client choisit un créneau sur téléphone, en français puis en arabe ; l'agenda du professionnel sur ordinateur).
  - `docs/design/identite/direction-a.html`
  - `docs/design/identite/direction-b.html`
  - `docs/design/identite/direction-c.html`
- Trois questions pour toi à la fin, chacune avec une réponse par défaut.

## Ce qui a guidé les propositions

- **Le client** ouvre un lien reçu sur WhatsApp, sur son téléphone, souvent dehors, parfois avec un réseau faible. Il doit comprendre en un coup d'œil chez qui il réserve, choisir un jour, une heure, et continuer. Gros boutons, une seule colonne, une police légère à charger.
- **Le professionnel** est surtout devant son ordinateur, et sur son téléphone hors du bureau. Il veut voir sa journée d'un coup d'œil : qui, à quelle heure, en visio ou sur place, confirmé ou non.
- **Aucun métier ne doit être évoqué** : pas de vert ni de croix « santé », pas de jaune « école », pas d'orange « sport ».
- **Original** : aucune couleur, aucun nom, aucune mise en page reprise de Doctolib, Calendly ou d'un concurrent marocain. En particulier, on évite les **bleus clairs et vifs** de ces outils, et le **vert de WhatsApp** (le bouton « Partager sur WhatsApp » ne doit pas être confondu avec notre couleur).
- **Français et arabe** : chaque police couvre les deux alphabets ; la page arabe se lit de droite à gauche.
- **Accessibilité « courante »** : tous les contrastes sont calculés (voir « Comment lire les contrastes »).

### Comment lire les contrastes
Le rapport de contraste mesure la différence de clarté entre un texte et son fond. **4,5:1** est le minimum pour un texte normal ; **3:1** pour un gros titre, le bord d'une case ou le contour qui montre où l'on est au clavier. Plus le chiffre est grand, plus c'est lisible en plein soleil. Les rapports ci-dessous sont **calculés à la main** avec la formule officielle (WCAG 2) et arrondis au dixième.

### Couleurs d'état, communes aux trois directions
Les statuts d'un rendez-vous ont **toujours un mot et une icône**, jamais la couleur seule.

| Statut | Texte | Fond | Contraste |
|---|---|---|---|
| Confirmé | `#1E6B45` | `#E4F3EA` | 5,6:1 (6,5:1 sur blanc) |
| En attente de réponse | `#8A5300` | `#FDF0D5` | 5,6:1 |
| Annulé, message d'erreur | `#B3261E` | `#FCE8E6` | 5,5:1 (6,5:1 sur blanc) |

---

## Direction A — « Argile »

**L'idée** : la chaleur de l'accueil. Une terre cuite douce, un fond couleur sable, des formes rondes : on a l'impression d'être reçu, pas de remplir un formulaire.

**Ce qu'elle fait ressentir** : chaleureux, humain, proche ; une touche marocaine sans folklore (la couleur de la terre, une porte en arc comme symbole).

### Palette
| Couleur | Hex | Rôle | Contraste |
|---|---|---|---|
| Terre cuite | `#A63D1F` | Bouton principal, jour et créneau choisis, liens | Texte blanc dessus **6,3:1** ; sur le fond sable 5,9:1 |
| Terre cuite foncée | `#83301A` | Survol du bouton principal | Texte blanc dessus 8,7:1 |
| Rose argile | `#F6E3DA` | Sélection douce, étiquettes, menu actif | Texte terre cuite dessus 5,1:1 ; texte brun 13,1:1 |
| Brun encre | `#2B1D17` | Texte principal | Sur blanc **16,3:1** ; sur sable 15,1:1 |
| Brun doux | `#6B5348` | Texte secondaire | Sur blanc 7,1:1 ; sur sable 6,6:1 |
| Sable | `#FBF6F1` | Fond de page (cartes en blanc) | — |
| Bord des champs | `#9A8478` | Bord des cases, champs, boutons à contour | Sur blanc 3,5:1 ; sur sable 3,3:1 |
| Bord décoratif | `#EADFD6` | Séparations | décoratif, pas de seuil |
| Désactivé | texte `#7A675E` sur `#EDE4DE` | Bouton ou jour indisponible | 4,3:1 |

### Typographie
**Cairo** (Google Fonts, licence libre OFL), une seule famille pour le latin et l'arabe. Poids utilisés : 400 (normal) et 600 (demi-gras). Formes arrondies et amicales ; l'arabe est très lisible, dans un style coufique moderne. Le latin est un peu étroit et moins fin que celui des deux autres directions.

### Formes
Arrondis généreux : boutons 16 px, créneaux et menus en pilule, cartes 20 px. Ombres douces et chaudes. Fond sable, cartes blanches.

### Icônes
Au trait de 2 px, bouts et coins arrondis, grille de 24 px.

### Exemples de ton
| Français | Arabe |
|---|---|
| Choisissez le moment qui vous convient. | اختاروا الوقت الذي يناسبكم. |
| Bienvenue chez Nadia Tazi. | مرحبًا بكم عند نادية التازي. |
| À très bientôt. | إلى اللقاء قريبًا. |

### Points forts, points faibles
- **+** La plus chaleureuse et la plus « d'ici » ; très reconnaissable.
- **−** La terre cuite est **proche du rouge des erreurs et des annulations** : il faut toujours un mot et une icône, et le bouton « Annuler » se distingue mal du bouton principal.
- **−** Un thème sombre serait plus délicat à réussir (les terres cuites ternissent sur fond sombre).

---

## Direction B — « Nuit et safran » (recommandée)

**L'idée** : un outil calme et sûr de lui, comme un bon carnet de rendez-vous. Un indigo profond pour agir, beaucoup de blanc, et une petite touche safran pour la chaleur.

**Ce qu'elle fait ressentir** : confiance, sérieux sans froideur, calme ; le safran rappelle le Maroc par petites touches seulement.

### Palette
| Couleur | Hex | Rôle | Contraste |
|---|---|---|---|
| Indigo nuit | `#3A35A8` | Bouton principal, jour et créneau choisis, liens, contour du focus clavier | Texte blanc dessus **9,3:1** ; sur le fond de page 8,7:1 |
| Indigo foncé | `#2C2885` | Survol du bouton principal | Texte blanc dessus 12,0:1 |
| Indigo clair | `#ECEBFB` | Sélection douce, menu actif, jour en cours | Texte indigo dessus 7,9:1 ; texte encre 14,4:1 |
| Safran | `#E8A317` | Touche de chaleur : point du symbole, étiquette « Dans 12 min » | Texte encre dessus 7,8:1. **Jamais** en texte ni en contour sur blanc (2,2:1) |
| Encre | `#1B1A33` | Texte principal | Sur blanc **16,9:1** ; sur le fond 15,8:1 |
| Ardoise | `#55536E` | Texte secondaire | Sur blanc 7,4:1 ; sur le fond 6,9:1 |
| Brume | `#F7F7FB` | Fond de page (cartes et barre du bas en blanc) | — |
| Bord des champs | `#8C8AA3` | Bord des cases, champs, boutons à contour | Sur blanc 3,3:1 |
| Bord décoratif | `#D6D5E3` | Séparations | décoratif, pas de seuil |
| Désactivé | texte `#6E6C86` sur `#E4E3EE` | Bouton ou jour indisponible | 4,0:1 |

### Typographie
**Readex Pro** (Google Fonts, licence libre OFL), une seule famille pour le latin et l'arabe, dessinée dès le départ pour être lisible (lettres larges et ouvertes). Poids utilisés : 400 et 600. Latin et arabe sont bien accordés en taille.

### Formes
Arrondis moyens : boutons et cases 12 px, cartes 16 px, étiquettes en pilule. Ombre très légère sous les cartes. Initiales du professionnel dans un rond.

### Icônes
Au trait de 1,75 px, bouts arrondis, grille de 24 px.

### Exemples de ton
| Français | Arabe |
|---|---|
| Choisissez un créneau. | اختاروا موعدًا. |
| Votre rendez-vous est réservé. | تم حجز موعدكم. |
| Vous recevrez un rappel sur WhatsApp la veille. | ستصلكم رسالة تذكير عبر واتساب قبل يوم من الموعد. |

### Points forts, points faibles
- **+** Neutre pour tous les métiers ; l'indigo se distingue des bleus vifs des outils de rendez-vous connus, et du vert de WhatsApp.
- **+** Les contrastes les plus confortables avec une vraie couleur de marque ; le rouge des annulations se distingue bien de l'action principale.
- **+** Se décline facilement en thème sombre (palette prête, voir plus bas).
- **−** Moins surprenante que A : la personnalité vient surtout de la touche safran et de la typographie.

### Thème sombre prévu (pas pour la V1)
| Couleur | Hex | Contraste |
|---|---|---|
| Fond | `#12111F` | Texte `#ECEBF7` dessus 15,8:1 |
| Surface (cartes) | `#1C1B2E` | Texte 14,3:1 ; texte secondaire `#ABA9C6` 7,4:1 |
| Indigo lumineux (action) | `#8F8AF0` | Texte `#12111F` dessus 6,3:1 ; contre le fond 6,3:1 |

---

## Direction C — « Encre »

**L'idée** : rien que l'essentiel. Noir sur blanc, des lignes fines, des angles nets : seule l'information compte. Pas de couleur de marque ; la couleur ne sert qu'aux statuts.

**Ce qu'elle fait ressentir** : net, moderne, haut de gamme, très « outil professionnel ».

### Palette
| Couleur | Hex | Rôle | Contraste |
|---|---|---|---|
| Encre | `#16161D` | Texte, bouton principal, jour et créneau choisis, focus clavier | Sur blanc (et texte blanc dessus) **18,0:1** |
| Graphite | `#3A3A46` | Survol du bouton principal | Texte blanc dessus 11,2:1 |
| Gris ardoise | `#5C5C66` | Texte secondaire | Sur blanc 6,6:1 ; sur papier 6,0:1 |
| Papier | `#F4F4F2` | Zones secondaires (menu), survol | Texte encre dessus 16,3:1 |
| Blanc | `#FFFFFF` | Fond unique | — |
| Bord des champs | `#8A8A93` | Bord des cases et champs | Sur blanc 3,4:1 |
| Ligne décorative | `#E2E2DF` | Séparations | décoratif, pas de seuil |
| Désactivé | texte `#6B6B73` sur `#E6E6E3` | Bouton ou jour indisponible | 4,2:1 |

### Typographie
**IBM Plex Sans** et **IBM Plex Sans Arabic** (Google Fonts, licence libre OFL), une paire dessinée ensemble. Poids utilisés : 400 et 600. Caractère précis, un peu technique.

### Formes
Angles presque droits : boutons et cases 6 px, blocs 8 px, étiquettes rectangulaires. Aucune ombre, des lignes fines pour séparer.

### Icônes
Au trait fin de 1,5 px, bouts et angles nets, grille de 24 px.

### Exemples de ton
| Français | Arabe |
|---|---|
| Choisissez un créneau. On s'occupe du reste. | اختاروا موعدًا، والباقي علينا. |
| Rendez-vous réservé. | تم الحجز. |
| Rappel envoyé la veille sur WhatsApp. | يُرسَل التذكير عبر واتساب قبل يوم. |

### Points forts, points faibles
- **+** Contraste maximal, lisible partout ; la plus légère (deux familles de police, mais aucune couleur à gérer).
- **+** Neutre pour tous les métiers.
- **−** Peut paraître **froide et austère** : elle « donne envie » moins que les deux autres, alors que c'est le souhait du porteur.
- **−** Sans couleur de marque, le produit est **peu reconnaissable** (icône de l'appli, aperçu du lien dans WhatsApp).
- **−** Deux fichiers de police au lieu d'un.

---

## Tableau de comparaison

| Critère | A « Argile » | B « Nuit et safran » | C « Encre » |
|---|---|---|---|
| Ce qu'elle fait ressentir | Chaleur, accueil | Confiance, calme | Netteté, sérieux |
| Neutre pour tous les métiers | Oui | Oui | Oui |
| « Donne envie de l'utiliser » | Beaucoup | Bien | Moins |
| Reconnaissable (icône, aperçu WhatsApp) | Très | Bien | Peu |
| Contraste du bouton principal | 6,3:1 | 9,3:1 | 18,0:1 |
| Annulation bien distincte de l'action principale | Non (deux rouges proches) | Oui | Oui |
| Arabe | Très bon (Cairo) | Très bon (Readex Pro) | Bon (Plex Arabic) |
| Polices à charger | 1 famille, 2 poids | 1 famille, 2 poids | 2 familles, 2 poids |
| Thème sombre plus tard | Délicat | Facile (palette prête) | Facile |
| Risque de ressembler à un concurrent | Faible | Faible | Faible |

## Ma recommandation : la direction B « Nuit et safran »

1. Elle tient la promesse « simple et qui donne envie » sans pencher vers un métier : l'indigo inspire confiance, le safran apporte la chaleur.
2. Ses contrastes sont confortables en plein soleil, et l'annulation (rouge) ne se confond jamais avec l'action principale (indigo) : moins d'erreurs de geste.
3. Une seule police pour le français et l'arabe, bien accordée : moins de données à charger sur un réseau faible.
4. Le thème sombre est déjà préparé pour plus tard.

Si tu préfères plus de chaleur, la **A** est une très bonne alternative, à condition d'accepter des règles plus strictes sur les annulations.

## Thème sombre : clair seul en V1

Je recommande **le thème clair seul dans la première version**, pour trois raisons : chaque écran demanderait deux fois plus de maquettes et de vérifications ; ni le porteur ni l'étude n'en font une demande ; et l'écran de visio sera de toute façon sombre (c'est l'usage, et cela met en valeur l'image). Les couleurs seront écrites sous forme de variables dès le premier écran : ajouter le thème sombre plus tard ne demandera pas de refaire les écrans.

## Polices et réseau faible

- Deux poids seulement (400 et 600) par direction.
- En production, les polices seront **servies par notre propre site** (et non par Google), découpées par alphabet : un client en français ne télécharge pas l'arabe, et inversement. Cela évite aussi d'envoyer l'adresse IP des clients à Google.
- Le texte s'affiche tout de suite avec une police du téléphone, puis bascule sur la bonne police (`font-display: swap`).
- Poids exact des fichiers : **non mesuré** ; à vérifier au premier ticket d'interface (objectif de l'architecture : page de réservation affichée en 2,5 s au plus sur réseau lent).
- Les planches chargent les polices depuis Google Fonts ; **sans Internet, elles s'affichent avec une police de secours** (le rendu est alors moins fidèle).

## Textes des planches (avec leur clé, pour relecture du PO)

Ces textes servent d'exemple ; les textes définitifs viendront avec chaque maquette. **L'arabe est à faire relire par un locuteur natif.**

| Clé | Français | Arabe |
|---|---|---|
| `reservation.choisir.titre` | Choisissez un créneau | اختاروا موعدًا |
| `reservation.choisir.duree` | Séance de {duree} min | جلسة مدتها {duree} دقيقة |
| `reservation.mode.visio` | En visio | عبر الفيديو |
| `reservation.mode.surPlace` | Sur place | حضوريًا |
| `reservation.fuseau.maroc` | Heures du Maroc (GMT) | بتوقيت المغرب (GMT) |
| `reservation.semaine.precedente` | Semaine précédente | الأسبوع السابق |
| `reservation.semaine.suivante` | Semaine suivante | الأسبوع التالي |
| `reservation.choix.recap` | Votre choix : {date} à {heure} | اختياركم: {date} على الساعة {heure} |
| `reservation.continuer` | Continuer | متابعة |
| `reservation.vide` | Aucun créneau libre cette semaine. Regardez la semaine suivante. | لا توجد مواعيد متاحة هذا الأسبوع. اطّلعوا على الأسبوع التالي. |
| `reservation.erreur.creneauPris` | Ce créneau vient d'être pris. Choisissez-en un autre. | حُجز هذا الموعد للتو. اختاروا موعدًا آخر. |
| `commun.horsLigne` | Pas de connexion. Vérifiez votre réseau, puis réessayez. | لا يوجد اتصال. تحققوا من الشبكة ثم أعيدوا المحاولة. |
| `commun.signature` | Rendez-vous gérés avec {produit} | مواعيد تُدار عبر {produit} |
| `pro.agenda.titre` | Agenda | المواعيد |
| `pro.statut.confirme` | Confirmé | مؤكَّد |
| `pro.statut.enAttente` | En attente de réponse | في انتظار الرد |
| `pro.statut.annuleClient` | Annulé par le client | ألغاه الزبون |
| `pro.agenda.bientot` | Dans {minutes} min | بعد {minutes} دقيقة |

## Questions pour toi (une réponse par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **Quelle direction ?** Ouvre les trois planches et dis ce qui te plaît ou te déplaît dans chacune, même en vrac.
   **Par défaut : B « Nuit et safran ».**
2. **Thème sombre dès la première version ?**
   **Par défaut : non, thème clair seul en V1** (l'écran de visio reste sombre) ; le thème sombre viendra plus tard sans refaire les écrans.
3. **Nom du produit** : quelles 2 ou 3 pistes de `nom-du-produit.md` veux-tu vérifier (marque, nom de domaine) ?
   **Par défaut : Liqa en premier, Miâd en second.** Le logo sera dessiné une fois le nom choisi.

*Si aucune direction ne te convient : dis-moi ce qui te plaît et ce qui te déplaît (couleurs, formes, police, impression générale), et je proposerai une nouvelle série.*

## Ce qui n'a pas pu être vérifié
- Les contrastes sont **calculés à la main** (formule WCAG 2) et non mesurés par un outil ; un contrôle automatique (axe) les revérifiera au premier ticket d'interface.
- Les planches n'ont **pas été ouvertes sur un vrai téléphone** ni à 200 % de police : ce sont des planches d'intention.
- Le **poids des fichiers de police** n'a pas été mesuré.
- Les **textes arabes** n'ont pas été relus par un locuteur natif.
- Le rendu quand le **navigateur assombrit lui-même la page** (mode sombre automatique de certains téléphones Android) reste à vérifier sur l'appareil de test.

## Décisions du porteur

- **2026-12-14 — Les trois directions deviennent trois thèmes au choix du professionnel.** « Vu que l'app est une app multi domaine, que j'ai pas encore expliqué suite à ta demande, [ça] veut dire multi site, du coup chaque pro doit avoir sa propre identité en personnalisant sa page ! Du coup je pense [que] toutes ces directions proposées doivent être au choix via un menu thème. L'idée est présentée d'une manière simple ! On peut la rendre plus complexe en donnant la possibilité au user de sélectionner des couleurs et polices... mais je pense [qu']on va rester sur des thèmes pour l'instant ! » (décision 19 de `docs/decisions.md`)
- **2026-12-14 — Le thème habille tout.** « De son outil en entier, [...] tous ses menus ! Et ce thème est appliqué aussi à ses clients ! » (La proposition de l'équipe était de le limiter aux pages des clients.)
- **2026-12-14 — Thème par défaut : A « Argile » ; le produit a sa propre identité.** « Je pense à avoir une page qui représente notre outil, qui est très bien designée... Ensuite quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) pour ensuite donner au pro [la possibilité] de modifier le thème. »
- **2026-12-14 — Adresse** : la page du professionnel reste sous l'adresse du produit (`notre-site/nom-du-professionnel`).
- **2026-12-14 — Pas de thèmes sur la page de présentation.** « faut pas parler de theme sur la page ! c'est quoi d'ailleurs ce que je vois, c'est la maquette finale ? » (détail dans `identite-du-produit.md`).
- **En attente** : le thème sombre (proposition maintenue : thèmes clairs seuls en V1, voir `themes.md`, partie 9) et le nom du produit (`nom-du-produit.md`).

## Historique
- 2026-12-14 — création (designer) : trois directions, planches A, B, C ; recommandation B.
- 2026-12-14 — relecture du chef de projet : les 41 rapports de contraste de ce document ont été recalculés par un script avec la formule WCAG 2, sans aucun écart ; dans les trois planches, l'agenda sur ordinateur a été élargi pour que les noms des clients ne soient plus coupés (seul le nom très long l'est, exprès).
- 2026-12-14 — décision 19 du porteur (designer) : les trois directions deviennent trois thèmes, A par défaut ; décisions du porteur remplies ; planches renommées « Thème A — Argile (par défaut) », « Thème B — Nuit et safran », « Thème C — Encre » ; correction de l'annulation dans les trois (framboise `#B0144A`, « Annulé » en gris, bouton à contour avec croix), icônes et tailles de titre communes, bandeau « ce n'est pas l'écran final » en haut de chaque planche. Suite dans `themes.md` et `identite-du-produit.md`.
