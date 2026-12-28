# BUG-056 — « Votre compte » : un nom corrigé avant la fin du chargement des scripts est remplacé par l'ancien

- **Statut** : à corriger
- **Gravité** : mineure (réseau lent seulement ; mais un nom faux peut être enregistré, voir « Obtenu »)
- **Trouvé le** : 28/12/2026, par la QA du ticket 059-o
- **Tickets liés** : 049 (origine), 034 (P11), 009 (P2), 013 (nom donné par Google)
- **Branche** : `fix/BUG-056-texte-tape-avant-les-scripts`

## Étapes pour reproduire
1. Réseau lent, première visite. Ouvrir « Votre compte » : le nom enregistré est dans le champ.
2. Le remplacer aussitôt, avant la fin du chargement des scripts.
3. Attendre la fin du chargement.

## Attendu
Le texte tapé reste, comme dans les autres champs.

## Obtenu
Reproduit dans les quatre navigateurs des tests (Chromium et WebKit, téléphone et ordinateur), scripts retenus par le test ; pas sur un appareil réel.

- L'ancien nom revient, sans message. Même chose pour le métier.
- **Si la personne continue à taper, la suite s'ajoute à l'ancien nom** : « Nadia T », puis « azi » donne « Professionnel e2eazi », et « Enregistrer » enregistre ce nom, que les clients voient.

### Champs touchés
| Champ | Au départ | Résultat |
|---|---|---|
| P11, nom et métier | rempli | **perdu** |
| P2, nom | rempli (nom donné par Google à la première connexion) | **perdu** |
| P11 métier, P2 nom | vide | gardé |
| P1, adresse e-mail | vide | gardé |
| P7, recherche d'un client | remplie | gardé |

Le défaut ne touche que `WrappingTextField`, seul `<textarea>` du site, utilisé pour le nom et le métier sur P2 et P11. Les autres champs sont des `<input>` ou des `<select>`, que React ne réécrit pas ; C2, C6, P9 et l'administration n'ont pas été essayés un par un (lecture du code).

### Un vrai utilisateur peut-il le subir ?
Oui, à la première visite sur un réseau lent. Temps entre le champ visible et la page prête, sur P11 (Chromium, réseau et processeur ralentis, une mesure par cas) :

| Réseau | Scripts à télécharger | Déjà en cache |
|---|---|---|
| sans limite | environ 0,03 s | environ 0,02 s |
| 1,6 Mbit/s, 150 ms | environ 1,3 s | environ 0,1 s |
| 400 kbit/s, 400 ms | environ 5,2 s | environ 0,1 s |

Le professionnel arrive le plus souvent sur P11 depuis les Réglages, scripts déjà chargés : le cas est rare. Sur P2 avec Google, c'est une première visite : plus probable.

## Cause
Établie. En prenant la main sur un `<textarea>` déjà rempli, React y réécrit la valeur du serveur (`initTextarea` dans `react-dom`, `element.value = textContent`) ; pour un `<input>`, il garde la valeur présente. Un champ vide au départ n'est pas réécrit.

Preuve : chaque écriture de `value` relevée dans la page. Sur le champ du nom, une seule, de « Nadia Tazi » vers « Professionnel e2e », faite par `react-dom` ; aucune par notre code.

**Antérieur au 059-o** : le `<textarea>` date du ticket 049 (18/12/2026). Les fichiers concernés et les versions des paquets sont identiques sur `develop` (`git diff` vide). Rejoué par la QA le 28/12/2026 sur un site construit depuis `develop` : même résultat dans les quatre navigateurs, y compris « Professionnel e2eazi ».

Le commentaire de `account-form.tsx` et de `profile-form.tsx` (« ce qui est tapé avant le chargement des scripts reste dans les champs ») est donc faux depuis le 049 pour un champ rempli. Le test T9-13 ne le voit pas : il part d'un nom vide.

**Échecs de `votre-compte` sur WebKit au 059-o** : cette cause est possible, car les tests attendent le calme du réseau et non la prise en main. Non prouvé.

## Piste
Dans `wrapping-text-field.tsx` seulement, environ 15 lignes :
- au premier rendu dans le navigateur, avant la prise en main (`useIsHydrated` faux), lire dans la page la valeur du champ et la sélection, si la valeur diffère de `defaultValue` ;
- les remettre dans un `useLayoutEffect`, donc avant l'affichage.

Ne pas le faire quand le champ est remis à neuf après une réponse du serveur : `useIsHydrated` est alors vrai.

Essayé puis retiré : les champs perdus sont gardés, « Nadia T » puis « azi » donne « Nadia Tazi », et `votre-compte` passe dans les quatre navigateurs, test du bug compris. Taille : XS.

Écarté : revenir à un `<input>`, qui rendrait le défaut corrigé au 049 (texte coupé à 320 px, police à 200 %).

Tests :
- `votre-compte.spec.ts`, « BUG-056 » : passer de `test.fixme` à `test` ; rouge avant, vert après ;
- à ajouter : frappe continue sur P11 ; P2 avec un nom prérempli ;
- remplacer le `waitForHydration` de `votre-compte.spec.ts` (calme du réseau) par `waitForHydratedField`.

## Correction

## Tests

## Comment tester
- Test ciblé : `pnpm test:e2e votre-compte votre-profil`
- Sur l'appareil de test : « Votre compte » en navigation privée, réseau ralenti.

## Fichiers modifiés

## Revue + QA
**Avis de la QA sur la gravité (28/12/2026)** : « mineure » convient à P11, cas rare où le nom affiché se voit avant d'enregistrer. P2 est plus gênant : première visite, souvent sur réseau mobile, et le nom enregistré est celui que voient les clients. À corriger avant d'ouvrir la connexion Google aux professionnels ; ne bloque pas le 059-o.
