# BUG-058 — Mise en route : au retour du navigateur depuis « Vos créneaux », « Votre profil » est vide, et ce qui est retapé est perdu sans message

- **Statut** : terminé, fusionné le 28/12/2026 (PR #175)
- **Gravité** : majeure (une correction faite pendant la mise en route est perdue en silence, et l'étape « Vos créneaux » est sautée ; ce qui est déjà en base reste intact)
- **Trouvé le** : 28/12/2026, par le développeur du BUG-057 ; reproduit par sa QA
- **Tickets liés** : 009 (P2, CA6), 010 (P3), 040-a (preuve du numéro, CA5), BUG-057
- **Branche** : `fix/BUG-058-profil-vide-au-retour`

## Étapes pour reproduire
1. Créer un compte. Sur « Votre profil » (P2), taper « Nadia Tasi » (faute de frappe), un métier et un numéro, puis « Continuer » : « Vos créneaux » (P3) s'ouvre.
2. Faire « retour » avec le navigateur ou le téléphone, pas avec le lien « Retour » de l'écran.
3. Retaper le profil avec « Nadia Tazi », un autre métier et un autre numéro, puis « Continuer ».

## Attendu
**Tranché par le PO : option A** (avis ci-dessous). Dans tous les cas, une saisie n'est jamais perdue sans le dire.

| Option | Au retour depuis P3 | Pour | Contre |
|---|---|---|---|
| **A (conseillée par la QA)** | P2 rempli avec ce qui est enregistré, modifiable ; « Continuer » enregistre et mène à P3 | même résultat que le lien « Retour » de P3 ; la faute se corrige sur place | la garde de P2 doit accepter un profil complet tant que la mise en route n'est pas finie |
| B | l'agenda | aucun champ vide, correction très courte | P3 est sautée ; le professionnel ne peut pas corriger sur place |
| C | P3 de nouveau | la mise en route continue | le retour semble sans effet ; pour corriger, il faut trouver le lien « Retour » |

Second cas, tranché aussi (point 5) : P2 ouvert une seule fois pour prouver un numéro déclaré (`?retour=`). La mise en route est déjà finie : la QA conseille de rouvrir la page demandée au départ.

### Avis PO (2026-12-28) : option A
**Raison** : le retour du navigateur doit faire la même chose que le lien « Retour » de P3. Corriger une faute dans son nom, que les clients verront, est un geste courant. B et C empêchent de le faire, et une saisie ne doit jamais être perdue sans message.

**Comportement attendu**
1. Mise en route non finie (aucun créneau enregistré), retour depuis P3 : P2 s'affiche **rempli avec les valeurs enregistrées**, modifiable. « Continuer » enregistre et mène à P3.
2. Numéro changé : même parcours de preuve qu'à la première saisie. Numéro ou adresse déjà prouvé et inchangé : pas de nouveau code.
3. Codes suspendus : même résultat, et P3 n'est pas sautée.
4. Des créneaux sont enregistrés : P2 renvoie à l'agenda, comme aujourd'hui. On corrige dans les Réglages.
5. Cas `?retour=` : une fois le numéro prouvé, revenir en arrière rouvre la page demandée au départ.
6. Dans tous les cas, un envoi refusé parce que la page est périmée ne jette pas la saisie en silence.

CA6 du ticket 009 à préciser : un profil complet n'est plus réécrit par P2 **une fois la mise en route finie**. Aucun texte nouveau.

## Obtenu
Reproduit sur un site construit, pas sur un appareil réel.

| Cas | Au retour | Après « Continuer » | Navigateurs |
|---|---|---|---|
| Première saisie, preuve du numéro éteinte | nom, métier et numéro vides | agenda, sans message ; en base : « Nadia Tasi », l'ancien métier, l'ancien numéro, aucun créneau | Chromium (téléphone, ordinateur), WebKit téléphone |
| Première saisie, preuve du numéro allumée | nom, métier et numéro vides | idem, aucun code envoyé pour le nouveau numéro | Chromium ordinateur, WebKit téléphone |
| Numéro déclaré à prouver une fois (`?retour=`), nom changé avant la preuve | **ancien nom**, avant le changement | agenda, sans message ; le nouveau métier est perdu, le nom enregistré reste | Chromium ordinateur, WebKit téléphone ; les deux autres sans la correction du BUG-057 |
| Première saisie, codes suspendus | agenda tout de suite, P3 sautée | sans objet | Chromium et WebKit téléphone |

Le développeur a mesuré le premier cas dans les quatre navigateurs.

- Champs laissés vides : « Continuer » affiche les deux erreurs habituelles, rien n'est envoyé.
- L'agenda dit « Vous n'avez pas encore de créneaux » et propose « Indiquer vos créneaux » : P3 se rattrape. Rien ne dit que la correction du profil est perdue.
- Le lien « Retour » de P3 marche : P2 rempli, et « Continuer » enregistre.
- Compte ouvert par WhatsApp, à qui P2 demande une adresse e-mail : même chemin par lecture du code, non reproduit.

**Risque réel** : corriger une faute juste après « Continuer » est un geste courant, surtout sur téléphone. Le professionnel croit l'avoir corrigée ; ses clients voient l'ancien nom, et l'ancien numéro reste déclaré. Tout se corrige ensuite dans les Réglages.

## Piste
Deux causes, dans `apps/web/src/` :
- `leaveProfile` (`app/(app)/pro/(espace)/profil/actions.ts`) ne déclare pas la page périmée à la première saisie. Le navigateur réaffiche la page gardée d'avant l'enregistrement. C'est voulu depuis le BUG-057 : la page redemandée renverrait à l'agenda.
- `requireProfileStep` (`server/pro-guard.ts`) voit un profil complet au second envoi et redirige vers l'agenda avant de lire la saisie.

Pour l'option A : déclarer P2 périmée dans tous les cas, et faire accepter par la garde un profil complet tant qu'aucun créneau n'est enregistré, à l'affichage comme à l'envoi. À confirmer par l'architecte : le CA6 du ticket 009 dit qu'un profil complet n'est pas réécrit.

Tests à écrire, rouges avant la correction, preuve du numéro éteinte puis allumée : première saisie, `page.goBack()`, puis l'attendu choisi ; après un second « Continuer », lire la base. Même chose pour `?retour=`. Taille : S.

## Correction
Une seule règle nouvelle : profil complet et **aucun créneau enregistré** = mise en route pas finie. P2 se comporte alors comme s'il était rouvert par « Retour » de P3.

- **Garde de P2** (`server/pro-guard.ts`) : profil complet sans créneau → P2 rempli ; avec créneaux → agenda ; avec `?retour=` → la page demandée. Une lecture des créneaux en plus à chaque ouverture ou envoi de P2.
- **Action de P2** (`profil/actions.ts`) : la page est toujours déclarée périmée avant de passer à la suite, et la saisie est enregistrée tant que la mise en route n'est pas finie.
- **Page périmée** (`pro-profile/unsaved-input.ts`) : l'envoi est comparé à ce qui est enregistré. Rien de différent : écran suivant. Sinon, si P2 ne peut plus l'enregistrer : rien n'est écrit, saisie gardée, message existant `proProfile.error.saveFailed`.
- **Codes suspendus puis rétablis avant tout créneau** : après la preuve du numéro, P3 au lieu de l'agenda (`profile-next-path.ts`).

Inchangé : lien `?depuis=creneaux` (il ouvre P2 même avec des créneaux), refus d'un numéro pris par un autre compte, lien de réservation créé une seule fois.

### Points à confirmer
1. **PO, point 2 de l'avis** : un numéro **déjà prouvé** reste en lecture seule sur P2 (040-a, CA6 : le changer passe par les Réglages), comme par le lien « Retour ». L'avis peut se lire autrement ; la règle écrite est gardée. Un numéro seulement déclaré, ou dont le code n'a pas été saisi, se change sur P2 avec le parcours normal.
2. **PO, point 6** : le message réemployé dit « Réessayez dans un instant ». Mise en route finie dans un autre onglet, réessayer ne suffit pas : il faut passer par les Réglages. Aucun message existant ne le dit mieux.
3. **PO, lien de réservation** : corriger « Nadia Tasi » en « Nadia Tazi » ne change pas l'adresse publique, qui garde la faute (architecture, partie 5.5).

### Avis PO sur les points à confirmer (2026-12-28) : acceptés
1. **Numéro déjà prouvé** : d'accord, il reste en lecture seule sur P2 et se change dans les Réglages (040-a, CA6). Le point 2 de l'avis ne vise que le numéro déclaré, ou dont le code n'a pas été saisi.
2. **Mise en route finie dans un autre onglet** : `proProfile.error.saveFailed` est accepté, sans texte nouveau. Limite connue : « Réessayez dans un instant » ne suffit pas, la correction se fait dans les Réglages.
3. **Adresse publique inchangée après une correction du nom** : accepté, c'est la règle écrite (architecture, partie 5.5). Hors de ce bug.
4. **Numéro déclaré pendant la suspension des codes, puis prouvé avant tout créneau** : d'accord, P3 et non l'agenda.

## Tests
- **Avant** : `retour-mise-en-route`, téléphone Chromium, 14 essais : 12 rouges ; 2 verts (agenda une fois les créneaux enregistrés ; page rouverte avant la saisie du code), qui gardent un comportement déjà bon.
- **Après** : 56 réussis (quatre navigateurs ; preuve éteinte, allumée, codes suspendus ; un passage en arabe ; sans JavaScript).
- Unitaires et intégration : `unsaved-input.test.ts`, `profile-next-path.test.ts`, `profil/actions.int.test.ts` (garde et action sur une vraie base : numéro d'un autre compte, envois simultanés, numéro ou adresse prouvés jamais remplacés).
- Specs rejouées, aucun échec, aucun délai dépassé :

| Specs | Réussis | Sautés |
|---|---|---|
| `retour-apres-enregistrement`, `preuve-du-numero` | 124 | 0 |
| `votre-profil`, `connexion-whatsapp-pro` | 156 | 12 |
| `vos-creneaux` | 126 | 2 |
| `suivi-envoi-et-code-email`, `theme-du-professionnel`, `session-glissante`, `logo-espace-pro` | 146 | 10 |
| `parcours-reservation`, `parcours-corriger-supprimer`, `axe-tous-les-ecrans`, `site-installable`, `compte-client-connexion` | 149 | 13 |
| `pro-connexion`, `reglages-whatsapp` | 236 | 0 |

- Trois tests existants supposaient la mise en route finie sans créneau (`votre-profil`, `vos-creneaux`, `preuve-du-numero`) : ils en enregistrent maintenant un, leurs vérifications sont inchangées.
- `pnpm check` : vert (4 111 tests).

Non vérifié : appareil réel ; page gardée telle quelle par Safari au retour (cache de navigation) ; suite e2e complète (CI).

## Comment tester
- Test ciblé : `pnpm test:e2e retour-mise-en-route`
- Sur l'appareil de test : les trois étapes ci-dessus, avec le geste de retour du téléphone.

## Fichiers modifiés
Dans `apps/web/src/` :
- `server/pro-guard.ts`, `server/whatsapp/auth-code-senders-hidden.test.ts`
- `app/(app)/pro/(espace)/profil/` : `page.tsx`, `actions.ts`, `actions.int.test.ts` (nouveau)
- `pro-profile/` : `unsaved-input.ts` et son test (nouveaux), `profile-next-path.ts` et son test

Dans `e2e/tests/` : `retour-mise-en-route.spec.ts` (nouveau), `votre-profil.spec.ts`, `vos-creneaux.spec.ts`, `preuve-du-numero.spec.ts`. Et `docs/tests.md` (partie 7.109), ticket 009 (CA6).

## Revue + QA (28/12/2026)

**Verdict : rouge**, un seul point à corriger : sans JavaScript, l'envoi d'une page périmée finit sur une page brute en anglais. Tout le reste est vert, sécurité comprise.

### Suite complète
- `pnpm check` : vert, 4 228 tests, 0 échec. Lancé seul, avant l'ajout des essais de la QA (seuls des fichiers e2e et de documentation ont changé depuis ; format, lint et types repassés ensuite).
- e2e, site reconstruit, quatre navigateurs, aucun délai dépassé :

| Specs | Réussis | Sautés | Échecs |
|---|---|---|---|
| `retour-mise-en-route` (56 essais du développeur, 24 de la QA) | 72 | 0 | **8** (les deux essais du défaut) |
| `retour-apres-enregistrement`, `votre-profil` | 136 | 12 | 0 |
| `preuve-du-numero` | 80 | 0 | 0 |
| `vos-creneaux` | 126 | 2 | 0 |

### Points vérifiés
- Avis du PO, option A : ✅ avec JavaScript ; ⚠️ « une saisie n'est jamais perdue sans le dire » n'est pas tenu sans JavaScript (défaut ci-dessous).
- 009, CA6 : ✅ créneaux enregistrés, P2 mène à l'agenda et n'écrit plus rien, sauf par « Retour » de P3, comme avant.
- 040-a, CA6 : ✅ numéro prouvé en lecture seule, aucun nouveau code.
- Numéro ou adresse prouvés, page périmée ou envoi direct : ✅ jamais remplacés, au premier comme au second temps (une course déjà présente, voir « Mineur »).
- Identifiant d'un autre compte : ✅ refusé, prouvé ou déclaré, même avec deux envois simultanés.
- Garde assouplie : ✅ seul P2 change ; `requireReadyPro` et la garde des routes sont intactes.
- `?retour=`, `?depuis=creneaux`, codes actifs, éteints et suspendus : ✅ avec JavaScript.
- Première mise en route : ✅ inchangée.
- Créneaux tous retirés ensuite : le compte redevient « mise en route pas finie ». Sans danger : l'agenda et les clients restent ouverts, et P2 redevient seulement modifiable. Le cas ne se produit pas aujourd'hui : P3 refuse d'enregistrer zéro plage et aucun écran ne supprime la dernière.
- Trois e2e existants modifiés : ✅ un créneau est ajouté avant la vérification, aucune assertion n'est retirée ni affaiblie.

### Revue de code
Bloquant :
- (aucun)

Important :
- **Sans JavaScript, page périmée : page blanche « Server Action unavailable. »** `server/pro-guard.ts` (`requireProfileStep`) et `profil/actions.ts`. L'action refuse bien la saisie et rend le message, mais l'affichage qui suit repasse par la garde de la page, qui redirige. La redirection garde la méthode d'envoi (307), et l'écran suivant répond 409. Cas touchés : mise en route finie ailleurs ; `?retour=` avec un numéro prouvé ailleurs, sauf si seul le nom change et qu'aucun créneau n'existe (enregistré, puis P3). Rien n'est écrit en base, mais ni message ni saisie. **Régression** : sur `develop`, les mêmes envois menaient à l'agenda (saisie perdue en silence, mais écran normal). Rare : il faut à la fois pas de JavaScript et une page périmée. Correction proposée : que la page affichée en réponse à un envoi refusé ne redirige pas. Deux essais rouges l'attendent.

Mineur :
- **Déjà présent sur `develop`** : le même professionnel valide au même instant, dans deux onglets, les codes de deux numéros à lui. Les deux onglets réussissent et le dernier numéro reste. Les deux sont prouvés par un code et aucun autre compte n'est touché. À traiter à part si on veut une règle stricte.
- Le message « Réessayez dans un instant » ne convient pas à une page périmée : déjà dans « Points à confirmer », 2.

### Tests ajoutés par la QA
Six essais dans `retour-mise-en-route.spec.ts` (B058-13 à B058-17) :
- verts : deux onglets au code, deux numéros ; compte ouvert par WhatsApp, autre adresse prouvée pendant la saisie du code ; `?retour=` et numéro prouvé ailleurs ; sans JavaScript, autre numéro prouvé ailleurs ;
- **rouges, à garder** : sans JavaScript, mise en route finie ailleurs ; sans JavaScript, `?retour=` et numéro prouvé ailleurs.

### Contre-épreuves
Huit mutations, chacune annulée. Tests ciblés (85) et `retour-mise-en-route` sur téléphone Chromium (les 14 essais du développeur) :

| Mutation | Tests ciblés rouges | e2e rouges |
|---|---|---|
| garde fermée sans créneau | 7 | 8 |
| page jamais déclarée périmée | 1 | 6 |
| autre identifiant accepté en silence | 1 | 1 |
| envoi sur P2 fermé jeté en silence | 1 | 1 |
| agenda au lieu de P3 après la preuve | 1 | 1 |
| `?retour=` ignoré par la page | 1 | 2 |
| P2 jamais fermé | 4 | 2 |
| numéro prouvé traité comme non prouvé | 3 | 3 |

### Non vérifié
- Appareil réel, page gardée par Safari au retour, suite e2e complète (CI).

## Correction après la QA (28/12/2026)
Sans JavaScript, l'envoi refusé d'une page périmée montre maintenant P2 avec le message et la saisie, au lieu d'une page blanche.

- Le relais (`proxy.ts`) passe la méthode de la requête à la page, dans un en-tête interne qu'il écrase toujours (`server/pro-request-path.ts`). Affichée en réponse à un envoi (POST), P2 ne redirige plus (`requireProfileStep`). Une simple ouverture redirige comme avant.
- La garde n'est pas affaiblie : session, compte supprimé et compte seulement client sont contrôlés avant, sur toutes les requêtes. Un numéro prouvé s'affiche en lecture seule, et tout nouvel envoi repasse par l'action, dont les refus sont inchangés.
- Avec `?retour=` et un autre numéro prouvé ailleurs, la page se rafraîchit aussi et montre le numéro prouvé (avant, l'ancien champ restait).

Tests : les deux essais rouges de la QA sont verts ; un essai e2e (B058-18) et deux essais d'intégration (B058-19) ajoutés. Site reconstruit, quatre navigateurs : `retour-mise-en-route` 84 réussis ; `votre-profil` et `preuve-du-numero` 172 réussis, 12 sautés. `pnpm check` : vert, 4 230 tests. Non rejoués : les autres écrans (CI).

## Vérification des corrections (28/12/2026)
**Verdict : vert.** Le point important de la QA est corrigé (`16e82ef`), sans défaut nouveau.

- **Page périmée sans JavaScript** : ✅ les deux essais rouges sont verts ; message, saisie gardée, rien d'écrit.
- **En-tête interne** : ✅ toujours écrasé sur `/pro` et `/pro/…`, avec ou sans session, et si la session est illisible. Une ouverture avec cet en-tête forgé redirige comme avant. Autres écritures de l'adresse : redirigées ou page introuvable, jamais P2.
- **Envoi direct sur P2** : ✅ sans session, compte supprimé, en cours de suppression ou seulement client : connexion, comme avant. Compte prêt : il voit son propre profil, rien n'est écrit.
- **Envoi sans action, ou action inconnue** : ✅ rien d'exposé, rien d'écrit.
- **Avec JavaScript** : ✅ redirections après réussite inchangées ; avec `?retour=` et un numéro prouvé ailleurs, la page rafraîchie garde le message et la saisie.
- **Autres pages `/pro…`** : ✅ leur garde ne lit pas cet en-tête ; mise en route pas finie, elles renvoient toujours à P2.

Résultats, site reconstruit, quatre navigateurs, aucun délai dépassé : `retour-mise-en-route` 88 réussis ; `votre-profil` et `preuve-du-numero` 172 réussis, 12 sautés. Tests unitaires et d'intégration touchés : 285 réussis. `pnpm check` non relancé par la QA.

Tests ajoutés : `proxy.test.ts` (méthode toujours écrasée) et un essai e2e de requêtes directes (B058-20).

Contre-épreuves, annulées (e2e sur téléphone Chromium) :

| Mutation | Tests ciblés rouges | e2e rouges |
|---|---|---|
| la page redirige aussi après un envoi | 1 | 3 |
| en-tête du navigateur gardé | 2 | 1 |
| P2 ne redirige jamais | 3 | 4 |
| page non rafraîchie avec `?retour=` | 0 | 1 |

Non vérifié : appareil réel, page gardée par Safari au retour, suite e2e complète (CI).
