# BUG-046 — Test instable : « trop de codes demandés » échoue quand un quart d'heure d'horloge passe pendant le test

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : mineure (test seulement, le site fonctionne)
- **Trouvé le** : 24/12/2026, par la CI : PR #139 (partie 11/12, P1 en arabe, WebKit téléphone), puis PR #143 (partie 4/12, P1 en français, Chromium ordinateur)
- **Tickets liés** : 008, BUG-045
- **Branche** : `fix/BUG-045-tests-intermittents`

## Étapes pour reproduire
Lancer `pnpm test:e2e pro-connexion -g "trop de codes"` une minute avant un quart d'heure (12:00, 12:15…), avec assez de répétitions pour être en plein envoi à ce moment.

## Attendu
Le sixième code demandé pour la même adresse est refusé, quelle que soit l'heure du test.

## Obtenu
L'alerte « Trop de codes demandés » n'apparaît pas : le sixième envoi est accepté. Ni la langue ni le navigateur ne sont en cause.

## Piste
**Premier soupçon écarté** : un clic perdu parce que l'action précédente n'est pas finie. Les traces des deux échecs de la CI montrent que toutes les demandes sont parties et ont reçu une réponse 200.

**Cause** : la limite est de 5 codes par quart d'heure d'horloge. Dans les deux traces, le quart d'heure passe pendant les envois et le compteur repart de zéro :
- PR #139 : deux demandes juste avant 16:30:00, cinq juste après ;
- PR #143 : une demande à 17:44:59.952, cinq à partir de 17:45:00.079.

## Et pour une vraie personne ?
Pas de défaut du produit, et aucun clic perdu en silence :
- **Appui pendant l'envoi** : oui, un second appui à ce moment ne compte pas, et c'est voulu. Le premier envoi est déjà en cours ; le bouton « nouveau code » est volontairement inactif (`aria-disabled`, curseur d'attente), l'appui est ignoré, puis l'écran annonce le nouveau code. Playwright attend lui aussi que le bouton redevienne actif.
- **Passage du quart d'heure** : elle peut recevoir quelques codes de plus ; le plafond de 10 codes par jour et par adresse demeure.

## Correction
Aide `holdEmailCodeCount` (`e2e/tests/helpers/codes-cap.ts`) : après les cinq envois réels, le test vérifie dans la base que cinq envois sont comptés, tous quarts d'heure confondus, puis reporte ce total sur le quart d'heure en cours et le suivant. Le sixième envoi est alors jugé de la même façon à toute heure. Ni attente ni `retries`.

Appliquée aux deux seuls tests de bout en bout qui attendent ce refus (P1 en français et en arabe). C6 et C7 n'ont pas de boucle de ce genre.

## Tests
`docs/tests.md`, partie 7.81. Sous WebKit, téléphone et ordinateur :

| Essai | Ancienne version | Nouvelle version |
|---|---|---|
| Lot unique lancé à cheval sur 17:00:00 (12 workers) | 56 verts, **4 échecs** sur 60 | **60 verts** sur 60 |
| Passage du quart d'heure simulé au milieu des envois (fichier d'essai, non gardé) | **20 échecs** sur 20 | **20 verts** sur 20 |

## Comment tester
- Test ciblé : la commande ci-dessus avec `--project=webkit-phone --project=webkit-desktop --repeat-each=15 --workers=12`, lancée une minute avant un quart d'heure.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
`e2e/tests/helpers/codes-cap.ts`, `e2e/tests/pro-connexion.spec.ts`.

## Revue + QA (24/12/2026)

**Verdict : vert.** La cause tient, et le test garde sa valeur.

### Vérifié
- **Cause** : la limite se compte par quart d'heure d'horloge (`rate-limit.ts`). Les horaires des deux échecs de CI cités plus haut encadrent un quart d'heure.
- **Report du total** : l'aide additionne ce que le site a compté. Le test exige 5, puis le refus du sixième par le site.

### Contre-épreuves
Chromium ordinateur et WebKit téléphone, français et arabe, soit 4 tests par essai ; chaque changement a été annulé.

| Changement dans le produit | Résultat |
|---|---|
| Plafond par adresse retiré | 4 échecs : pas de message de refus |
| Limite de 6 au lieu de 5 | 4 échecs : pas de message de refus |
| Limite de 4 au lieu de 5 | 4 échecs : le cinquième code n'arrive pas |
| Aucun (témoin) | 4 verts |

### Autres tests liés à l'horloge
- Bout en bout : pas d'autre test de refus de débit exposé. Le plafond quotidien des codes WhatsApp couvre déjà minuit.
- Intégration : plusieurs tests comptent à l'heure réelle. Fiche BUG-051.

### Non vérifié
- Le passage réel d'un quart d'heure n'a pas été rejoué par la QA (mesures de l'auteur plus haut).
