# Identité du produit : trois pistes à choisir

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **validé par le porteur le 2026-12-14** : piste 1 « Carnet » retenue, accroche au « vous » acceptée (« Je valide tout », décision 22 de `docs/decisions.md`).*
*Sources : décision 19 de `docs/decisions.md`, `CLAUDE.md` (périmètre, ton), `themes.md`, `principes.md`, `nom-du-produit.md`.*
*Nom du produit : **Rendo** (décision 28 du 2026-12-14). Le logo est proposé dans `logo.md` ; les planches `identite/produit-*.html` gardent le nom de travail de l'époque.*

---

## En bref (pour toi)

- Le produit a besoin de **sa propre identité**, différente des trois thèmes, pour : la **page de présentation**, la page de **connexion et d'inscription** du professionnel, les **pages communes** (connexion du client, « Mes rendez-vous », confidentialité, erreurs sans professionnel connu), l'**icône de l'appli**, les e-mails.
- Trois pistes, une planche chacune (double-clic sur le fichier pour l'ouvrir) :
  - **1 « Carnet »** (je la recommande) : papier crème, encre prune, grands titres élégants comme dans un livre. `identite/produit-a.html`
  - **2 « Vitrine »** : page sombre, texte ivoire, une police large et moderne. `identite/produit-b.html`
  - **3 « Trois fils »** : page blanche, police arrondie, trois fils de couleur qui relient le professionnel, son client et le rendez-vous. `identite/produit-c.html`
- **Ces planches ne sont pas la page finale** : elles servent à choisir un style. Un bandeau jaune le dit en haut de chacune. Les textes et le contenu sont des exemples ; la vraie page sera dessinée une fois le style choisi.
- **Les thèmes n'apparaissent pas** sur ces pages (ta remarque du 2026-12-14). La page montre l'outil lui-même : un exemple de page de réservation et le rappel WhatsApp avec « Je confirme / J'annule ».
- Trois questions pour toi à la fin, chacune avec une réponse par défaut.

## Ce que montre chaque planche

1. Le haut de la page de présentation sur **ordinateur** : la promesse, une phrase d'explication, le bouton « Créer votre compte », un exemple de l'outil au travail (une page de réservation et le rappel reçu sur WhatsApp), puis trois points du périmètre.
2. La même page sur **téléphone**, en français.
3. La même page sur **téléphone, en arabe**, de droite à gauche.
4. La page de **connexion et d'inscription** du professionnel sur ordinateur (sur téléphone, seule la colonne du formulaire reste).

## Ce que la page dit, et ce qu'elle ne dit pas

- **Seulement ce qui est décidé** : le lien à partager, la réservation par le client sans rien installer, le rappel WhatsApp pour confirmer ou annuler, la visio en un geste, le français et l'arabe.
- **Rien d'inventé** : pas de prix (il n'est pas décidé), pas de « gratuit », pas de témoignage, pas de chiffre d'utilisateurs, pas de logo de client, pas de fonction hors du périmètre.
- **Pas de thèmes** : ni vitrine, ni phrase, ni mention à l'inscription. Le professionnel les découvre dans son espace, au menu « Thème ». Le thème Argile lui est attribué d'office, sans que la page le dise.
- L'exemple de page de professionnel est celui d'une personne inventée (« Nadia Tazi, coach en prise de parole »). Le rappel montré est un **exemple** : son texte exact sera fixé au ticket des rappels (021-c) et validé par Meta.
- L'en-tête porte un lien discret **« Mes rendez-vous »** pour un client qui arrive sur le site et veut retrouver ses rendez-vous (point laissé par le product-owner, voir `principes.md`).

## Les trois pistes

### Piste 1 — « Carnet » (recommandée)

**L'idée** : un beau carnet de rendez-vous. Papier crème, encre prune, grands titres à empattements (comme dans un livre ou un magazine), boutons en pilule. Calme, soigné, chaleureux sans être folklorique.

**Ce qu'elle fait ressentir** : « c'est sérieux et c'est beau » ; donne envie d'ouvrir son compte.

| Couleur | Hex | Rôle | Contraste |
|---|---|---|---|
| Prune | `#5B2A63` | Bouton principal, liens, focus | Texte blanc dessus **10,7:1** ; sur le crème 9,5:1 |
| Prune foncée | `#45204B` | Survol | Texte blanc dessus 13,5:1 |
| Encre prune | `#2A1830` | Texte | Sur blanc 16,5:1 ; sur le crème 14,7:1 |
| Texte secondaire | `#5E4F63` | Phrases d'appui | Sur blanc 7,6:1 ; sur le crème 6,7:1 |
| Crème | `#F6F1E9` | Fond | — |
| Lilas pâle | `#EFE4F0` | Sélection douce | Texte prune dessus 8,7:1 |
| Bord des champs | `#8E8293` | Champs, boutons à contour | Sur blanc 3,6:1 ; sur le crème 3,2:1 |
| Erreur | `#B0144A` | Comme dans l'appli | Sur blanc 6,9:1 ; sur le crème 6,1:1 |

**Jetons propres à l'appli** *(ajout du 2026-12-15, designer, après le ticket 032-a ; aucune couleur nouvelle, rien à revalider par le porteur)* : pour que l'identité du produit ait la même liste de jetons que les thèmes (`themes.md`, partie 3) :

| Jeton | Valeur | Contraste |
|---|---|---|
| Accent `--color-accent` / `--color-on-accent` | lilas pâle `#EFE4F0` / prune `#5B2A63` (comme Argile : accent = sélection douce) | 8,7:1 |
| Jour en cours `--color-today-bg` / `-text` / `-border` | prune plein `#5B2A63` / blanc / aucun bord (comme Argile) | texte 10,7:1 ; pastille sur le crème 9,5:1 |
| Désactivé (fond / texte) | `#ECE6EE` / `#6E6072` | 4,8:1 |
| Arrondis | boutons, créneaux, étiquettes en pilule ; champs 12 px ; cartes 18 px ; pastille 12 px | — |

Aucune page du produit n'a d'agenda aujourd'hui : le jour en cours ne sert que si une page du produit montre un jour un calendrier. Avis : `docs/revues/2026-12-15-032a-points-visuels-designer.md`.

**Typographie** : grands titres en **Fraunces** 600 (latin) et **Noto Naskh Arabic** 600 (arabe), deux polices libres (OFL). Tout le reste dans la **police du téléphone ou de l'ordinateur** : rien à télécharger pour le texte courant.
**Symbole d'intention** (pas un logo) : un carnet prune au coin replié.
**Distinct des thèmes** : aucun thème n'a de titres à empattements ni de prune ; aucun outil de rendez-vous connu n'utilise ce mélange (les leurs sont bleus et en police droite).
**Risques** : les titres à empattements arabes (style naskh) sont moins lisibles en petit : on ne les utilise que pour les grands titres.

### Piste 2 — « Vitrine »

**L'idée** : une vitrine de nuit. Fond presque noir, texte ivoire, une seule police large (**Alexandria**, latin et arabe, OFL) ; l'exemple de l'outil est éclairé au centre comme un objet en vitrine.

**Ce qu'elle fait ressentir** : moderne, spectaculaire, « produit haut de gamme ».

| Couleur | Hex | Rôle | Contraste |
|---|---|---|---|
| Nuit | `#15131A` | Fond | Texte ivoire dessus **16,0:1** |
| Surface | `#201D27` | Formulaires, bandeaux | Texte ivoire 14,4:1 |
| Ivoire | `#F3EEE6` | Texte, bouton principal (texte nuit dessus), focus | Bouton : 16,0:1 ; survol blanc 18,4:1 |
| Texte secondaire | `#B9B2C2` | Phrases d'appui | Sur la nuit 9,0:1 ; sur la surface 8,1:1 |
| Bord des champs | `#8C8597` | Champs | Sur la surface 4,7:1 ; sur la nuit 5,2:1 |
| Erreur sur fond sombre | `#FF8FA8` | Messages d'erreur | Sur la surface 7,7:1 ; sur la nuit 8,5:1 |

**Symbole d'intention** : deux cercles qui se rejoignent (une rencontre).
**Risques** : une page sombre se lit moins bien **en plein soleil** sur un téléphone ; le passage d'une page sombre à un espace clair est brutal ; il faut une deuxième couleur d'erreur (le framboise de l'appli n'atteint que 2,7:1 sur fond sombre) ; le style « page sombre » est très répandu chez les produits techniques.

### Piste 3 — « Trois fils »

**L'idée** : trois fils de couleur (terre cuite, indigo, safran) qui relient le professionnel, son client et le rendez-vous. Page blanche et franche, police arrondie très lisible (**Tajawal**, latin et arabe, OFL), un trait souligné safran sur « en un seul endroit ».

**Ce qu'elle fait ressentir** : joyeuse, accessible, directe.

| Couleur | Hex | Rôle | Contraste |
|---|---|---|---|
| Encre | `#1D1B20` | Texte, bouton principal, focus | Sur blanc **17,1:1** ; sur la zone grise 15,6:1 |
| Survol | `#3A3840` | Bouton survolé | Texte blanc dessus 11,5:1 |
| Texte secondaire | `#5A5760` | Phrases d'appui | Sur blanc 7,1:1 ; sur la zone grise 6,5:1 |
| Zone grise | `#F5F5F3` | Bandeaux, boutons secondaires | — |
| Bord des champs | `#85828C` | Champs | Sur blanc 3,8:1 |
| Trois fils | `#A63D1F`, `#3A35A8`, `#E8A317` | Décor seulement | Jamais pour du texte ni un bouton |

**Symbole d'intention** : trois barres de couleur décalées.
**Risques** : ses trois couleurs sont celles des thèmes, donc le produit a moins de couleur « à lui » ; le bouton principal noir ressemble à celui du thème Encre.

## Tableau de comparaison

| Critère | 1 « Carnet » | 2 « Vitrine » | 3 « Trois fils » |
|---|---|---|---|
| Impression | Élégante, calme | Spectaculaire, moderne | Joyeuse, directe |
| « Très bien designée » | Très | Très | Bien |
| Distincte des trois thèmes | Oui (prune, titres à empattements) | Oui (sombre) | Moyennement (mêmes couleurs) |
| Lisible en plein soleil | Oui | Moins bien | Oui |
| Passage vers l'espace du professionnel (clair) | Doux | Brutal | Doux |
| Contraste du bouton principal | 10,7:1 | 16,0:1 | 17,1:1 |
| Arabe | Bon pour les titres (naskh) ; texte courant en police du système | Très bon (une seule police pour tout) | Très bon (une seule police pour tout) |
| Polices à télécharger | 2 familles, 1 poids, titres seulement | 1 famille, 2 poids | 1 famille, 2 poids |
| Risque de ressembler à un concurrent | Faible | Faible | Faible |

## Ma recommandation : la piste 1 « Carnet »

1. C'est celle qui répond le mieux à « très bien designée » sans en faire trop : les grands titres élégants marquent les esprits, et aucun outil de rendez-vous connu ne ressemble à ça.
2. Elle reste **claire et lisible en plein soleil**, et le passage vers l'espace du professionnel (lui aussi clair) est naturel.
3. Elle est nettement **différente des trois thèmes**, ce qui distingue bien « le produit » de « la page du professionnel ».
4. Elle est **légère** : le texte courant utilise la police déjà présente sur le téléphone.

Si tu préfères quelque chose de plus spectaculaire, la piste 2 est une bonne alternative, en acceptant une page sombre moins confortable dehors.

## Textes des planches, avec leur clé (pour relecture par le product-owner)

Ces textes sont des exemples ; les textes définitifs viendront avec la maquette de chaque page. **L'arabe est à faire relire par un locuteur natif.** Pas de point d'exclamation (règle de `principes.md`) ; « ... » de l'accroche du porteur devient « ou autre ».

| Clé | Français | Arabe |
|---|---|---|
| `product.nav.myAppointments` | Mes rendez-vous | مواعيدي |
| `product.nav.login` | Se connecter | تسجيل الدخول |
| `product.nav.language` | العربية (sur la page en français) / Français (sur la page en arabe) | — |
| `product.home.kicker` | Pour tous les professionnels qui reçoivent sur rendez-vous | لجميع المهنيين الذين يعملون بالمواعيد |
| `product.home.headline` | Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. | سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد. |
| `product.home.explanation` | Partagez votre lien : vos clients choisissent leur créneau. Le rappel part tout seul sur WhatsApp, et la visio s'ouvre en un geste. | شاركوا رابطكم: يختار زبائنكم الموعد الذي يناسبهم. يُرسَل التذكير تلقائيًا عبر واتساب، وتُفتح مكالمة الفيديو بلمسة واحدة. |
| `product.home.createAccount` | Créer votre compte | أنشئوا حسابكم |
| `product.home.alreadyAccount` | Vous avez déjà un compte ? | لديكم حساب؟ |
| `product.home.example.caption` | Exemple : la page de réservation d'une professionnelle, et le rappel reçu par son client. | مثال: صفحة الحجز لدى مهنية، والتذكير الذي يتلقاه زبونها. |
| `product.home.example.reminderLabel` | Rappel sur WhatsApp | تذكير عبر واتساب |
| `product.home.example.reminderText` | Votre rendez-vous avec Nadia Tazi est demain, mardi 22 décembre, à 11 h 15. | موعدكم مع نادية التازي غدًا، الثلاثاء 22 دجنبر، على الساعة 11:15. |
| `product.home.example.confirm` / `.cancel` | Je confirme / J'annule | أؤكد الموعد / أُلغي الموعد *(corrigé par le ticket 043 (2026-12-17) : mêmes mots que les boutons du rappel, `whatsapp.button.confirm` / `.cancel`)* |
| `product.home.point.link` | Un lien à partager. Vos clients n'installent rien. | رابط تشاركونه. لا يحتاج زبائنكم إلى تثبيت أي شيء. |
| `product.home.point.reminder` | Un rappel sur WhatsApp, pour confirmer ou annuler. | تذكير عبر واتساب للتأكيد أو الإلغاء. |
| `product.home.point.video` | La visio s'ouvre depuis le rappel, en un geste. | تُفتح مكالمة الفيديو من التذكير بلمسة واحدة. |
| `pro.login.sideTitle` | Tous vos rendez-vous clients, en un seul endroit. | جميع مواعيد زبائنكم في مكان واحد. |
| `pro.login.sideText` | Créez votre lien, partagez-le, et vos clients réservent. | أنشئوا رابطكم وشاركوه، ويحجز زبائنكم. |
| `pro.login.title` | Votre espace professionnel | فضاؤكم المهني |
| `pro.login.intro` | Première visite ou retour : le chemin est le même. | زيارة أولى أو عودة: الطريق نفسه. |
| `pro.login.google` | Continuer avec Google | المتابعة باستخدام Google |
| `pro.login.or` | ou | أو |
| `pro.login.email.label` | Votre adresse e-mail | بريدكم الإلكتروني |
| `pro.login.email.send` | Recevoir un code par e-mail | تلقي رمز عبر البريد الإلكتروني |
| `pro.login.backHome` | Retour à l'accueil | العودة إلى الصفحة الرئيسية |
| `common.privacy` | Confidentialité | الخصوصية |

Les phrases « Le rappel part tout seul » et « en un geste » décrivent le périmètre validé ; le product-owner vérifie qu'elles ne promettent pas plus que les tickets (par exemple, le navigateur demande une fois l'accès à la caméra).

## Règles communes aux trois pistes

- **Une seule action principale** par page : « Créer votre compte » sur la présentation ; « Continuer avec Google » sur la connexion. Ce bouton Google suit les **règles de Google** (fond blanc ou sombre, logo officiel, libellé imposé) : il ne prend pas la couleur du produit. Le code par e-mail est un bouton secondaire.
- **Téléphone** : une colonne, bouton sur toute la largeur ; l'exemple de l'outil passe sous le texte.
- **Arabe** : page entière de droite à gauche ; le nom du produit en lettres latines est isolé (`<bdi>`).
- **Accessibilité « courante »** : contrastes ci-dessus ; zones à toucher de 48 px ; focus visible de 3 px ; l'exemple de l'outil est une image pour le lecteur d'écran, avec un texte de remplacement ; lisible à 200 % (le titre passe sur plus de lignes, rien n'est coupé, pas de défilement horizontal à 320 px).
- **Réseau faible** : l'exemple de l'outil est fait en code (pas en image lourde) ou en image légère chargée après le texte ; la promesse et le bouton s'affichent d'abord.
- **États à dessiner dans la maquette** : connexion en cours (bouton « Connexion… »), e-mail mal écrit (« Cette adresse e-mail semble incomplète. Vérifiez-la. »), code non reçu, hors ligne (`commun.horsLigne`), refus de Google. Pas d'état « vide » sur ces pages.
- **Icône de l'appli** : elle reprendra le symbole de la piste choisie, une fois le nom du produit choisi (voir `nom-du-produit.md`). *Mise à jour du 2026-12-14 : le produit s'appelle **Rendo** (décision 28) ; logo et icône proposés dans `logo.md`.*

## Questions pour toi (une réponse par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **Quelle piste pour l'identité du produit ?** Ouvre les trois planches ; dis ce qui te plaît ou te déplaît, même en vrac.
   **Par défaut : la piste 1 « Carnet ».**
2. **L'accroche au « vous »** : « Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. » (« ... » devient « ou autre », et pas de point d'exclamation, comme partout dans l'appli.)
   **Par défaut : oui, cette phrase.**
3. **Les pages communes à tous** (connexion du professionnel, connexion et « Mes rendez-vous » du client, confidentialité, erreurs sans professionnel connu) prennent **l'identité du produit**, et non un thème.
   **Par défaut : oui** (détail dans `themes.md`, partie 5).

*Si aucune piste ne te convient : dis-moi ce qui te plaît et ce qui te déplaît (couleurs, police, impression générale), et je proposerai une nouvelle série.*

## Ce qui n'a pas pu être vérifié

- Contrastes **calculés à la main** (formule WCAG 2), à revérifier par un outil au premier ticket d'interface.
- Planches **non ouvertes sur un vrai téléphone** ni à 200 % de police.
- **Poids des polices** non mesuré ; Fraunces n'a pas d'arabe, d'où la paire avec Noto Naskh Arabic.
- **Textes arabes** non relus par un locuteur natif.
- **Ressemblance avec des concurrents** : jugée sur leurs couleurs et leur style connus (bleu et police droite pour les principaux outils de rendez-vous), sans recherche systématique des sites marocains.

## Décisions du porteur

- **2026-12-14 — Piste 1 « Carnet » retenue.** « Je valide tout » : la piste 1 « Carnet » devient l'identité du produit, et l'accroche au « vous » est acceptée (décision 22 de `docs/decisions.md`).

- **2026-12-14 — Le produit a sa propre identité.** « Je pense à avoir une page qui représente notre outil, qui est très bien designée... Ensuite quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) pour ensuite donner au pro [la possibilité] de modifier le thème. » (décision 19 de `docs/decisions.md`)
- **2026-12-14 — Pas de thèmes sur la page de présentation.** En ouvrant la première version de la planche 1 : « faut pas parler de theme sur la page ! c'est quoi d'ailleurs ce que je vois, c'est la maquette finale ? » Conséquences : la page de présentation et la page de connexion et d'inscription ne mentionnent jamais les thèmes ; elles présentent l'outil lui-même (lien, réservation, rappel WhatsApp, visio) ; les thèmes n'apparaissent que dans l'espace du professionnel, au menu « Thème » ; le thème A reste attribué d'office sans que la page le dise. Et chaque planche porte désormais en haut un bandeau bien visible qui dit, en mots simples, qu'elle sert à choisir un style et n'est pas la page finale.

## Historique
- 2026-12-14 — création (designer) : trois pistes, planches `produit-a.html`, `produit-b.html`, `produit-c.html` ; recommandation « Carnet ».
- 2026-12-14 — correction après la remarque du porteur : la vitrine des trois thèmes, la phrase « Votre page, à votre image : trois thèmes au choix. », la légende des thèmes et la mention du thème Argile à l'inscription sont retirées des trois planches ; elles sont remplacées par un exemple de page de réservation et de rappel WhatsApp ; bandeau « ce n'est pas la page finale » ajouté.
- 2026-12-14 — nom du produit (designer) : le produit s'appelle Rendo (décision 28) ; renvoi vers `logo.md` pour le logo et l'icône. Les planches de cette étape (`identite/produit-a.html`, `-b`, `-c`) sont gardées telles quelles, avec l'ancien nom de travail.
- 2026-12-15 — jetons propres à l'appli (designer, ticket 032-a) : accent et jour en cours confirmés (lilas pâle / prune ; prune plein / blanc), désactivé et arrondis notés ici ; aucune couleur nouvelle.
