# Avis PO : initiales d'un nom arabe dans la pastille du professionnel

- Date : 2026-12-16
- Auteur : product-owner
- Tickets concernés : 017 (aperçu du lien, CA2 ter), 014 (page C1, déjà fusionné), 009 (écran P2, déjà fusionné)
- Registre : `docs/sources.md`, ligne S-039 [P]

## Constat

Deux fonctions de `packages/domain` calculent les initiales de la pastille, avec des règles différentes :

| Point | `initialsOf` (C1, C2, aperçu 017) | `getDisplayInitials` (aperçu de P2) |
|---|---|---|
| Article arabe « ال » | gardé : « نادية التازي » → « ن ا » | sauté : « ن ت » |
| Chiffres | sautés (« Studio 2 » → « S ») | pris (« S2 ») |
| Nom mêlant latin et arabe | collé : « Coach كريم » → « Cك » | séparé d'une espace : « C ك » |

Conséquence pour le professionnel : la pastille qu'il voit en remplissant son profil (P2) n'est pas celle que voient ses clients (C1) ni celle de l'aperçu WhatsApp (017). Et, avec la règle de C1, presque tous les noms de famille arabes à article (التازي، العلوي، الإدريسي، الفاسي…) donnent la même lettre « ا » : l'initiale ne dit plus rien du nom.

## Décision (2026-12-16, PO) : une seule règle, celle-ci

Une seule fonction pour toutes les pastilles (P2, C1, C2, menu de l'espace, image de l'aperçu 017). Règle **[P]** :

1. On découpe le nom affiché en mots (espaces). Un mot sans lettre (« - », « 2 », emoji) est sauté. **Les chiffres ne sont jamais pris** (règle actuelle de C1) : la pastille porte des initiales de nom.
2. **Article arabe collé « ال »** : si un mot en lettres arabes commence par « ال » et a au moins une lettre après, on prend la lettre qui suit l'article (« التازي » → « ت »). C'est l'usage : « ال » est l'article défini, écrit collé au nom ; on retient la lettre du nom lui-même. Sans cette règle, la moitié des noms de famille marocains écrits en arabe auraient « ا » pour initiale.
3. **« عبد » suivi d'un autre mot** : les deux mots forment un seul prénom (« عبد الله », « عبد الرحيم », « عبد الكريم ») ; ce prénom donne « ع », et le mot suivant fournit la seconde initiale. Sans cette règle, « عبد الله بنعلي » donnerait « ع ل » (le deuxième morceau du prénom) au lieu de « ع ب ».
4. On garde la première lettre des **deux premiers noms** ainsi obtenus ; une seule si le nom n'a qu'un mot (ou que « عبد X »).
5. **Écriture** : dès qu'une des deux initiales est arabe, elles sont séparées d'une espace (« ن ت », « C ك ») ; sinon, collées et en capitales (« NT »).
6. **Noms en lettres latines : aucune particule n'est sautée** (« El », « Al », « Ait », « Ben », « Ou », « Abdel »). Raisons : l'orthographe latine des noms marocains varie (« El Idrissi », « Elidrissi », « Al Idrissi ») et donne de toute façon un « E » ou un « A » ; c'est ainsi que les intéressés signent leurs initiales en français ; et « Ben » fait souvent partie du nom (« Bennani », « Ben Ali »). Sauter ces mots créerait plus d'erreurs qu'il n'en corrige.

### Exemples (attendus des tests)

| Nom affiché | Initiales |
|---|---|
| نادية التازي | ن ت |
| ياسمين العلوي | ي ع |
| عبد الله بنعلي | ع ب |
| عبد الرحيم | ع |
| سلمى | س |
| فاطمة الزهراء بناني | ف ز (limite acceptée, voir plus bas) |
| Nadia Tazi | NT |
| Salma El Idrissi | SE |
| Ahmed Ait Benhaddou | AA |
| Fatima-Zahra Bennani | FB |
| Coach كريم | C ك |
| Studio 2 | S |

### Limites acceptées

- **Prénom composé arabe écrit en deux mots** (« فاطمة الزهراء بناني ») : la machine ne peut pas savoir que « الزهراء » fait partie du prénom ; on obtient « ف ز ». Ce sont deux vraies lettres de son nom, rien de faux ni de gênant ; le professionnel voit la pastille dans l'aperçu de P2 avant de valider. Pas de liste de prénoms composés (trop longue, jamais complète).
- « أبو » et les autres préfixes de nom ne sont pas traités : rares comme prénom chez les professionnels visés ; à rouvrir si un retour du pilote le montre.
- Aucune lettre arabe n'est transformée (« أحمد » → « أ », pas « ا ») : on prend la lettre telle qu'écrite.

## Ce qu'il faut changer, et où

- **Un ticket de bug séparé, taille S** (proposé : `BUG-006-initiales-nom-arabe`) : `initialsOf` applique la règle ci-dessus ; `getDisplayInitials` disparaît et P2 appelle `initialsOf` ; tests du domaine mis à jour avec le tableau d'exemples. Écrans touchés : P2 (aperçu du profil), C1 et C2 (en-tête du client), image de l'aperçu (017). Recette PO sur dossier (tests + capture d'un nom arabe sur C1 et P2).
- **Ticket 017 : pas de changement de règle.** Le CA2 ter reste juste (« même fonction que la page, pas de seconde règle ») : l'image suivra d'elle-même la correction. Seule demande à 017 : ses tests ne doivent pas figer « ن ا » comme une valeur attendue (`preview-image-store.test.ts`, `link-preview.test.ts`) ; ils comparent au résultat de `initialsOf`, ou utilisent un nom arabe sans article (« نادية سلمي » → « ن س »). Sinon le bug cassera les tests de 017.
- Pourquoi pas dans 017 : la correction change deux écrans déjà fusionnés (C1, P2) ; elle mérite sa propre revue et sa propre ligne au journal des versions, et ne doit pas retarder l'aperçu.
- Ordre : 017 peut fusionner avant le bug ; le bug juste après, avant toute capture d'un professionnel arabe montrée au porteur ou à un professionnel du pilote.
