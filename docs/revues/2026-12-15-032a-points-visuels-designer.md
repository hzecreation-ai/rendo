# Avis designer — ticket 032-a, accent et jour en cours de l'identité du produit ; police du lien « العربية »

> designer-ux, 15/12/2026. Objet : les deux points visuels laissés par le développeur dans la partie « Réalisation » du ticket `docs/tickets/032-a-jetons-polices-themes.md` (« Points d'attention pour la revue »).
> **[F]** fondé sur une source publiée ; **[P]** choix du projet. Le porteur tranche.
> Pièces regardées : `apps/web/src/styles/themes/brand.css`, `docs/design/themes.md` (partie 3), `docs/design/identite-du-produit.md`, `docs/design/maquettes/elements-de-base.md`, captures `docs/captures/032-a/brand-*.png`.

## 1. Accent et jour en cours de l'identité du produit — validé

**Valeurs du développeur** (reprises du modèle d'Argile) :

| Jeton | Valeur | Contraste |
|---|---|---|
| `--color-accent` / `--color-on-accent` | `#EFE4F0` (lilas pâle) / `#5B2A63` (prune) | texte prune sur lilas pâle **8,7:1** (seuil texte 4,5:1) |
| `--color-today-bg` / `--color-today-text` / `--color-today-border` | `#5B2A63` / `#FFFFFF` / `transparent` | texte blanc sur prune **10,7:1** ; pastille prune sur le crème `#F6F1E9` 9,5:1 et sur blanc 10,7:1 (seuil d'un repère non textuel 3:1) |

**Diagnostic.** Ces valeurs sont justes et je les confirme telles quelles :
- elles n'introduisent **aucune couleur nouvelle** : uniquement des couleurs déjà validées par le porteur dans la piste « Carnet » (prune, lilas pâle, blanc) ;
- elles suivent **le même modèle qu'Argile** (accent = sélection douce ; jour en cours = plein de la couleur principale, texte blanc), ce qui garde une seule logique pour le développeur et le test de complétude ;
- tous les contrastes dépassent largement le niveau « courant » (texte ≥ 4,5:1, repère ≥ 3:1), y compris en plein soleil ;
- le texte du jour en cours est en blanc gras sur prune : lisible d'un coup d'œil.

**Portée réelle.** Aucune page du produit n'a d'agenda aujourd'hui (présentation, connexion, « Mes rendez-vous » du client, confidentialité). Ces deux jetons existent surtout pour que le jeu soit complet. Si une page du produit montre un jour un calendrier (par exemple « Mes rendez-vous » du client), ces valeurs s'appliquent sans nouvelle décision ; la maquette de cette page vérifiera seulement que le jour en cours ne se confond pas avec un jour choisi (même règle que dans les thèmes : le jour choisi garde son contour de focus et sa mention lue par le lecteur d'écran).

**Commentaire du code** : le commentaire de `brand.css` (« à confirmer par le designer ») peut être remplacé par « confirmé par le designer le 15/12/2026, docs/revues/2026-12-15-032a-points-visuels-designer.md ». À faire par le développeur ou la QA ; je ne touche pas au code.

**Documentation mise à jour** : `docs/design/identite-du-produit.md`, nouvelle partie « Jetons propres à l'appli » (accent, jour en cours, désactivé, arrondis), pour que la valeur ne vive plus seulement dans le CSS.

Aucune question au porteur : aucune couleur nouvelle, rien ne se voit sur les pages actuelles.

## 2. Lien de langue « العربية » sur les pages en français — police du système, au ticket 032-b

**Constat (mesure du développeur).** Dans Argile et Nuit et safran, ce seul mot fait télécharger le fichier arabe de la police du thème : +30,7 Ko (Argile), +22,8 Ko (Nuit et safran), soit environ la moitié du poids de police de la page, pour cinq lettres. Dans Encre et dans l'identité du produit, ce mot est déjà écrit en police du système (la police du thème n'a pas d'arabe, ou le texte courant est déjà en police du système).

**Recommandation : écrire le libellé du lien de langue dans la police du système, dans tous les jeux.**

Justification :
1. **Réseau faible** (`CLAUDE.md`, contexte d'usage) : la page de réservation du client (thème du professionnel) est ouverte depuis WhatsApp, souvent sur réseau mobile. Économiser 23 à 31 Ko pour un mot est un gain réel, et le texte de la page arrive plus vite dans sa police définitive.
2. **Différence visuelle très faible** : le lien est petit, discret, en bout d'en-tête ou en pied de page ; la police arabe du téléphone (Noto Sans/Naskh Arabic sur Android, police arabe du système sur iPhone, Segoe UI sur Windows) est lisible et soignée. Un lecteur arabophone lit le mot aussi bien ; aucun lecteur francophone ne remarque la différence.
3. **Cohérence** : c'est déjà le rendu dans Encre et dans l'identité du produit. La règle devient la même partout : « le nom de l'autre langue est écrit dans la police du système ».
4. **Symétrie** : on applique la règle aussi à « Français » sur les pages arabes. Le gain y est nul (le fichier latin de la police est déjà chargé pour les chiffres et les adresses), mais une seule règle est plus simple à tenir et à tester qu'une règle par sens.

**Règle à appliquer** (je l'ai ajoutée à `docs/design/maquettes/elements-de-base.md`, partie 5, « Choix de la langue ») :
- le libellé du lien de langue utilise la **pile de polices du système** déjà définie comme police de secours (`system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", Arial, sans-serif`), dans les quatre jeux ;
- même taille et même graisse qu'avant ; même couleur (texte de marque), même soulignement, même zone à toucher de 48 px ; `lang` et `hreflang` inchangés ;
- côté technique (à trancher par l'architecte, pas par moi) : je suggère une variable commune unique, définie une fois dans `common.css` (par exemple `--font-system`), plutôt qu'un nouveau jeton par thème, pour ne pas toucher la liste de référence de `themes.md` partie 3.

**Critères d'acceptation testables** (pour le ticket qui le fera) :
1. Sur une page en français, dans Argile et dans Nuit et safran, le test réseau ne compte **qu'un seul fichier de police** (le fichier latin) : 0 octet de police arabe téléchargé.
2. Le libellé « العربية » a pour police calculée la pile du système dans les quatre jeux ; « Français » aussi sur les pages arabes.
3. La zone cliquable du lien mesure toujours au moins 48 × 48 px ; `lang` et `hreflang` sont présents.
4. À 320 px et police à 200 %, rien n'est coupé, en français et en arabe, dans les quatre jeux.
5. Captures avant / après du lien dans Argile et Nuit et safran, en français, jointes au ticket.

**Dans quel ticket : 032-b.** 032-a est en revue : on n'y ajoute rien. 032-b pose le thème sur les mises en page et refait des captures de chaque jeu ; c'est là que le lien de langue apparaît dans de vraies pages. Le changement y est petit (une règle CSS, un test réseau resserré). Attendre plus tard ferait livrer les premières vraies pages client avec le poids en trop.

**Avis du porteur.** Ce n'est pas un vrai choix à lui soumettre en question séparée : la différence ne se voit presque pas. Je recommande de **l'en informer en une ligne** avec les captures du 032-b (« le mot العربية du lien de langue est écrit dans la police du téléphone, pour alléger la page ») ; s'il préfère l'ancien rendu, on revient en arrière sans coût. **Par défaut : police du système, au 032-b.**

## Question au porteur
Aucune question bloquante. Information à lui donner avec les captures du 032-b (point 2).

Sources : mesures du développeur (ticket 032-a, « Réalisation ») ; contrastes de `identite-du-produit.md` (formule WCAG 2, revérifiés par le test CA6 du ticket) [F] pour les seuils WCAG 2 (1.4.3 texte 4,5:1, 1.4.11 non-texte 3:1) ; règles du projet [P].
