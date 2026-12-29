# BUG-059 — « Vos créneaux » : les heures des propositions se coupent au milieu, à 320 px et police à 200 %

- **Statut** : revue + QA verte, corrections vérifiées ; PR #176, CI finale à passer
- **Gravité** : mineure
- **Taille** : S
- **Échéance** : avant la première version
- **Trouvé le** : 28/12/2026, par le développeur du ticket 059-r ; bug ouvert à la demande du PO
- **Tickets liés** : 010, 059-r
- **Branche** : `fix/BUG-059-heures-coupees`

## Étapes pour reproduire
1. Ouvrir « Vos créneaux » sur un écran de 320 px de large, police du navigateur à 200 %.
2. Regarder les cartes de « Pour aller vite, cochez une ou plusieurs propositions ».

## Attendu
En français et en arabe, la ligne des heures ne se coupe qu'après le tiret, jamais dans une heure. Aucun mot ne dépasse de la carte.

## Obtenu
« 18 h – 21 h » s'affiche « 18 h – 2 / 1 h ». Avec une police large, un mot des cartes « En semaine, en journée » et « En semaine, le soir » dépasse aussi. Reproduit dans Chromium et WebKit, avec et sans visio dans la formule ; pas essayé sur un appareil réel.

**À vérifier aussi**, aux mêmes réglages, dans l'agenda vide : le bouton « Votre lien de réservation » se coupe en « réserva / tion » (vu sur une capture du 059-r).

## Piste
- `formatTimeRange` (`packages/domain/src/slots/weekly-schedule.ts`) lie toute la plage par des espaces insécables et U+2060 ; trop large, elle se coupe n'importe où. Le 059-r autorise une coupure après le tiret pour les plages fermées : `breakableRange`, dans `slots-form.tsx`.
- Test qui doit échouer avant la correction : le test « heures les plus longues » de `e2e/tests/creneaux-sans-visio.spec.ts` tolère aujourd'hui ces mots (`presetProblems`) ; retirer cette tolérance.

## Correction
- **Propositions de « Vos créneaux »** : une plage passe toujours entière à la ligne ; seulement si elle est plus large que la carte, elle se coupe après le tiret (même règle que les plages fermées du 059-r, avec `<wbr>` : le texte, gluon compris, ne change pas). Les marges de la carte ne grandissent plus avec la police.
- **Agenda vide et agenda sans créneaux** : marges de la carte et de ses boutons réduites en très grande police. « réservation » tient, ainsi que « Indiquer vos créneaux », coupé lui aussi.
- **Écran d'annulation** (ajouté à la demande du chef de projet) : même solution, marges de l'encadré, du message et des boutons réduites, croix de « Oui, annuler le rendez-vous » cachée, sous 13 em de large.
- **Autres écrans mesurés**, sans défaut, donc non modifiés : agenda (Jour, Semaine, Mois), fiche d'un client, rendez-vous, avant la visio ; et, pour leurs boutons, clients, suppression d'un client, « Votre lien », thème, notifications, compte et sa suppression, WhatsApp, abonnement, pages introuvables.
- À taille normale, rien ne change (320 et 390 px, « Vos créneaux », agenda vide et annulation) : captures identiques au pixel près dans Chromium (à l'annulation, seuls diffèrent le numéro fictif et l'heure de réservation du jeu d'essai) ; dans WebKit, pages de même taille et mêmes textes.

**« Réponse du client : »**, carte « Messages WhatsApp » du rendez-vous, thème « Nuit et safran », 320 px et 200 % : mot coupé, corrigé par la QA (marges de côté réduites sous 13 em, `messages-card.tsx`), avec son test.

## Tests
- `e2e/tests/heures-entieres.spec.ts` : rouge avant la correction dans les quatre cas (fr et ar, Chromium et WebKit), vert après. Trois thèmes.
- `vos-creneaux.spec.ts` : la plage est maintenant dans son propre élément ; le test « une plage ne se coupe pas en fin de ligne » la mesure là, avec les mêmes attentes.
- `creneaux-sans-visio.spec.ts` : la tolérance sur les propositions, en police large, est retirée.

## Comment tester
- Test ciblé : `pnpm test:e2e heures-entieres creneaux-sans-visio vos-creneaux`
- Sur l'appareil de test : taille de police au maximum, « Vos créneaux », puis l'agenda sans rendez-vous

## Fichiers modifiés
- `apps/web/src/app/(app)/pro/(espace)/creneaux/slots-form.tsx`, `(menu)/agenda-screen.tsx`, `rendez-vous/[id]/page.tsx`
- `apps/web/src/pro-appointment/cancel-controls.tsx`
- `e2e/tests/heures-entieres.spec.ts` (nouveau), `creneaux-sans-visio.spec.ts`, `vos-creneaux.spec.ts`, `support/page-checks.ts` (`splitTexts`)

## Revue + QA

### 29/12/2026
**Verdict : à corriger**, un défaut important. Le reste est vert.

**Important : dans Chrome, le nom lu des propositions a perdu ses espaces.** La case s'annonce « En semaine, en journée Dulundiauvendredi, 9 h – 12 h… », et de même en arabe (« منالاثنينإلىالجمعة »). Avant : « Du lundi au vendredi ». Lu dans l'arbre d'accessibilité de Chrome ; les tests actuels ne le voient pas. Il vient du découpage mot par mot de `PresetDetail`.

Correctif essayé puis retiré (corps de `PresetDetail` ; l'import de `Fragment` ne sert plus) :

```tsx
// Les mots restent dans un seul texte : coupé mot par mot, Chrome les colle dans le nom lu de la case.
return text.split(/([^ ]*\u2060[^ ]*)/).map((part, index) => {
  const joiner = part.indexOf("\u2060");
  return joiner < 0 ? (
    part
  ) : (
    <span key={index} className="inline-block">
      {part.slice(0, joiner + 2)}
      <wbr />
      {part.slice(joiner + 2)}
    </span>
  );
});
```

Avec lui, le nom lu est correct en français et en arabe, et `heures-entieres` et « une plage ne se coupe pas en fin de ligne » restent verts. Test à ajouter : comparer le nom de la première case, lu par `Accessibility.getFullAXTree` (Chromium), au texte complet. Essayé : rouge sur le code actuel, vert avec le correctif.

**Mineurs**
1. Arabe, thème « Encre », taille normale, Chromium : les chiffres de certaines plages changent de police, d'autres non ; les deux dessins se côtoient dans la même carte. Même place, même taille de carte. « Rien ne change » n'est donc pas tout à fait exact.
2. `agenda-screen.tsx` : deux commentaires l'un sur l'autre avant `CARD_BUTTON_CLASSES`.

**Vérifié**
- Taille normale, avant et après, 320, 390 et 1 280 px, fr et ar, trois thèmes, 180 captures : mêmes tailles de page partout. Agenda vide et sans créneaux : identiques au pixel. « Vos créneaux » dans Chromium : identique, sauf le mineur 1 ; dans WebKit, petits écarts de rendu, et barre « Enregistrer » prise à une autre place sur des captures de page entière. Annulation et rendez-vous : les écarts sont aux endroits du numéro et de l'heure de réservation, différents à chaque essai.
- 320 px et 200 % : rien de coupé ni qui dépasse sur les écrans du test, dans les trois thèmes.
- Boutons : seules les marges de côté changent ; hauteur minimale de 52 px gardée (lu dans le code, non mesuré).
- `vos-creneaux` : test adapté, mêmes attentes (quatre plages comptées), non affaibli. Tolérance de `creneaux-sans-visio` retirée.
- Liens de l'encadré dans l'ordre de la semaine, puis des heures ; commentaires recoupés.
- Décision 62 : forme correcte.
- `docs/tests.md` : numéro 059R-15 en double, devenu 059R-21.

| e2e, site reconstruit | Résultat |
|---|---|
| `heures-entieres` | 6 réussis |
| `creneaux-sans-visio`, `rendez-vous-pro`, `agenda-jour` | 240 réussis, 7 sautés |
| `vos-creneaux` | 126 réussis, 2 sautés |
| `agenda-semaine`, `agenda-mois` | 111 réussis, 69 sautés |

**Contre-épreuves**, toutes rouges puis annulées : code de `develop` ; `<wbr>` retiré ; marges de la carte vide de l'agenda remises ; tri des liens retiré ; correction de « Réponse » retirée.

**Non vérifié** : appareil réel, lecteur d'écran réel, `pnpm check` (laissé à la CI).

### Corrections après la revue (29/12/2026)
- **Nom lu des propositions** : correctif de la QA appliqué. Test ajouté à `heures-entieres` (fr et ar, taille normale, puis 320 px et 200 %) : rouge avant, vert après.
- **Mineur 1** : corrigé à taille normale. Ce n'était pas une autre police : isolée dans son bloc, une plage n'avait plus de lettre arabe à côté d'elle, et la même police (« Encre ») dessinait d'autres chiffres. Les plages ne sont plus isolées que dans une carte étroite (moins de 10 em pour le texte). Cartes comparées au texte non découpé dans Chromium (320, 390 et 1 280 px, fr et ar, trois thèmes). En très grande police, la différence de dessin peut rester.
- **Mineur 2** : un seul commentaire.
- **Autres textes** : noms lus de l'agenda vide et de l'annulation vérifiés dans l'arbre d'accessibilité de Chrome, fr et ar : aucun mot collé (ces textes ne sont pas découpés, seules leurs marges changent).

### Vérification des corrections (29/12/2026)
**Verdict : vert** (commit `670660f`). Le défaut important et les deux mineurs sont corrigés.

- **Nom lu dans Chrome**, fr et ar : mots séparés, à taille normale comme à 320 px et 200 %. À taille normale, même nom qu'avant BUG-059 (320, 390 et 1 280 px, trois thèmes).
- **Heures entières** : rien de coupé ni qui dépasse dans les propositions, de 100 à 200 % par pas de 25, à 320, 360, 390 et 1 280 px, fr et ar, trois thèmes, Chromium et WebKit (essai non versionné).
- **Taille normale**, « Vos créneaux » comparé à `develop`, 36 captures : identiques au pixel dans Chromium ; dans WebKit, trois écarts sans lien avec la mise en page : lissage sur une capture, barre « Enregistrer » prise à une autre place sur deux.
- **e2e, site reconstruit** : `heures-entieres` 8 réussis ; test des plages de `vos-creneaux` 4 réussis.
- **Contre-épreuves sur l'ajout** : plages jamais isolées, `heures-entieres` rouge ; plages toujours isolées, l'écart de chiffres du thème « Encre » en arabe revient. Ce second cas n'est vu que par la comparaison de captures : aucun test versionné ne le garde (sans gravité, dessin des chiffres seulement).
- `docs/tests.md` : numéro B059-08 en double, devenu B059-09.
