# Ticket 029-b — Contrôle axe de tous les écrans, dans les trois thèmes

- **Statut** : terminé, PR #143
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 029
- **Dépendances** : 027-x, 040-y
- **Besoins** : accessibilité « courante » (`CLAUDE.md`) ; architecture partie 11 ; ADR 007
- **Recette PO** : sans objet
- **Branche** : `feature/029-b-axe-tous-les-ecrans`

## Besoin (porteur)
Accessibilité de niveau « courant » (choix du 2026-12-14).

## Objectif
On sait, écran par écran et thème par thème, que le contrôle automatique ne trouve aucune violation critique ou sérieuse. Réalisé par l'agent `qa`.

## Périmètre
Dresser l'inventaire des contrôles existants (une quarantaine de specs appellent déjà `blockingAxeViolations`), puis **combler les trous** seulement.

Écrans : C1 à C7, P1 à P11, page de présentation, « Confidentialité », `/suppression-compte`, écrans « introuvable » et « lien expiré ». Écrans à thème dans « Argile », « Nuit et safran » et « Encre ».

## Fichiers concernés
- `e2e/tests/axe-tous-les-ecrans.spec.ts` (nouveau, pour les trous)
- `e2e/tests/support/page-checks.ts` (`blockingAxeViolations`), lu et non modifié
- `docs/tests.md` : tableau écran × thème × langue → spec

## Critères d'acceptation
- [x] CA1 : le tableau couvre chaque écran, avec le nom de la spec ; aucune case vide sans raison écrite.
- [x] CA2 : chaque écran à thème contrôlé dans les trois thèmes ; `fr` et `ar` au moins une fois par écran ; téléphone et ordinateur quand la mise en page diffère.
- [x] CA3 : états contrôlés aussi : formulaire en erreur, encadré de confirmation ouvert, liste vide, C3 avec la proposition de compte, P2 avec le code.
- [x] CA4 : aucune violation critique ou sérieuse ; sinon fiche `BUG-NNN` et test reproducteur désactivé. Aucune règle d'axe désactivée pour faire passer un test.
- [ ] CA5 : `pnpm check` et `pnpm test:e2e` verts ; durée ajoutée à la CI notée.

## Tests attendus
Ceux du CA1 au CA3. `toHaveTitle` avant chaque analyse, police et thème chargés (`docs/tests.md`, partie 1.2). Contre-épreuve : un contraste abîmé exprès fait échouer le test.

## Sécurité
Sans objet (données fictives).

## Changement visible
Non. Aucune capture.

## Travail en parallèle
- Avec 029-a : ne pas toucher `e2e/playwright.config.ts` ; utiliser les marques existantes, ou celle du 029-a s'il est fusionné.
- `docs/tests.md` : partie propre.

## Conditions de vérification
- [x] Dans les trois thèmes (A, B, C) et l'identité du produit
- [x] États vide, chargement, erreur
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur

## Textes exacts
Aucun.

## Hors périmètre
- Clavier, police à 200 %, TalkBack, VoiceOver à la main (029). axe ne remplace pas ces essais.
- Corriger les défauts.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : reprend le CA2 du 029.

## Réalisation (agent qa, 24/12/2026)
Inventaire relevé à l'exécution, puis une spec pour les seuls trous : 8 tests, 100 analyses. Tableau complet : `docs/tests.md`, partie 7.76. Aucun code du produit modifié.

**Trous trouvés**
- Jamais contrôlés : page d'erreur imprévue, compte de professionnel supprimé, P6 et P8 introuvables, C1 sans créneau ou en erreur, C4 commencé ou passé, code faux, P11 en erreur, menu ouvert.
- Jamais en arabe : notifications de P9, « lien expiré » seul.
- Un thème manquant : P9 « Connexion par WhatsApp », code de P2, encadré d'annulation de C4, C4 ouvert depuis C7.

**Défauts**
- Produit : aucune violation critique ou sérieuse.
- Contrôle : axe ne lisait pas les contrastes de l'arabe en « Encre » et dans l'identité du produit, ni ceux de C1 sur ordinateur. Fiche **BUG-036**, trois tests désactivés. La nouvelle spec contourne le défaut ; les autres specs l'ont encore. Avec le contournement appliqué partout une fois : toujours aucune violation.

### Fichiers modifiés
- `e2e/tests/axe-tous-les-ecrans.spec.ts` (nouveau)
- `docs/tests.md` (7.76), `docs/tickets/BUG-036-contrastes-ignores-par-axe.md` (nouveau)

### Comment tester
`pnpm test:e2e axe-tous-les-ecrans`

### Résultats
- Mise en forme, lint, types : verts. Tests de la racine : 164 sur 164.
- Nouvelle spec : 8 sur 8, quatre lancements de suite ; 3 tests désactivés (BUG-036).
- Specs qui appellent l'aide, Chromium, aide modifiée le temps de la mesure : 1 797 réussis, 135 sautés, 1 échec, `presentation` « affichage principal ≤ 2,5 s », poste chargé ; vert rejoué ensuite.
- Contre-épreuve : 6 contrastes abîmés, 8 tests sur 8 échouent ; annulée.
- `pnpm check` et suite e2e complète : **non lancés en entier en local**, à lire en CI (CA5 ouvert).

### Temps de la CI
77 s de test en tout à deux navigateurs en parallèle, soit environ 3 s par partie (estimation, à mesurer sur la PR). `split-tests.mjs --check 12` : 5 603 tests, 0 perdu, 0 en double.

### Points d'attention pour la revue
- `judgeAllContrasts` remplace une fonction du navigateur (`getImageData`) pendant l'analyse et retire la bande décorative de C1. Il ajoute des textes à l'examen, il n'en retire pas.
- La page d'erreur est provoquée par un fuseau horaire inconnu en base : le journal du serveur montre donc deux `RangeError` attendues.
- Textes en partie sous une barre fixe et miniatures de P10 : axe ne conclut pas, et l'aide ne le signale pas.
- Vu en passant : en arabe, l'onglet de P1 à P5 finit par « Rendo » en lettres latines, celui des autres écrans par « روندو ». Hors périmètre, à trancher par le PO.

## Revue + QA (24/12/2026)

**Verdict : vert pour le ticket ; ne pas fusionner avant une CI verte.** Aucun bloquant, aucun important. La CI de la PR #143 est rouge à cause d'un test sans rapport avec ce ticket (BUG-046). Relecture indépendante de l'auteur ; 026-b non relu ici.

### Suite complète
- CI, commit `b6312ad` : `check`, `integration`, `build` et 11 parties e2e vertes. Partie 4 rouge : 1 échec, « trop de codes demandés » (`pro-connexion`), à cheval sur 17 h 45. La nouvelle spec y est verte : 8 réussis, 3 désactivés.
- En local : la spec, 8 sur 8, deux fois ; mise en forme, lint et types verts.

### Critères d'acceptation
- CA1 : ✅ tous les écrans de `apps/web/src/app` sont dans le tableau. Sondage dans les specs, thème, langue et état : C1, C2, C3, P3, P4, P7, P8, P9 « Notifications », P10, P11, pages d'état de C5, « introuvable ». Conforme, à une phrase près sur WebKit, corrigée.
- CA2 : ✅.
- CA3 : ✅ aucun état demandé n'est oublié. Chaque analyse attend l'état lui-même, puis le titre exact, le thème, la langue, les polices et la fin des transitions. Pas d'attente fixe. Le compte des 100 analyses est juste.
- CA4 : ✅ aucune règle d'axe coupée.
- CA5 : ⬜ **ouvert** : e2e à repasser au vert. Durée relevée : 7 min 22 en moyenne par partie, contre 7 min 19 sur la PR #142 ; la plus longue, 8 min 34 contre 8 min 49. Ajout imperceptible.

### BUG-036 et son contournement
- Reproducteurs activés : 3 sur 3 échouent ; avec `judgeAllContrasts`, 3 sur 3 passent.
- Mesuré avec et sans lui, sur C1 ordinateur, compte supprimé et lien expiré, trois thèmes, deux langues : **les résultats de toutes les autres règles sont identiques**. Contrastes réellement mesurés sur C1 : 0 sans lui, 86 avec. Pages en arabe : 0 sans lui, 2 et 4 avec, autant qu'en français.
- **À savoir pour la correction dans l'aide commune** : une fois la bande de C1 retirée, le lien de langue posé dessus est comparé au fond de la page, pas à la bande. C'est sans danger aujourd'hui : dans les trois thèmes, la bande est blanche et le fond est blanc ou un peu plus sombre, donc le calcul est aussi sévère ou plus. Ce ne serait plus vrai avec une bande plus sombre que le fond.

### WebKit
Ne pas y lancer la nouvelle spec est acceptable, et la raison est écrite dans `docs/tests.md`. Réserve : BUG-036 dépend du dessin des polices. Sa correction doit donc être vérifiée sous WebKit, comme l'architecte le demande.

### Revue de code
Bloquant : aucun. Important : aucun.
Mineur, laissé :
- L'ordre des titres n'est pas gardé : axe le classe « modéré », sous le seuil du CA4 (contre-épreuve ci-dessous).

### Petites corrections faites par la QA
- `docs/tests.md`, 7.76 : C2 n'est analysé que sous Chromium ; les messages « n'a pas pu s'afficher » de C7 et de P4 à P8 ajoutés aux cases laissées, avec la raison.

### Contre-épreuves (annulées, site reconstruit)
| Défaut posé | Résultat |
|---|---|
| bouton sans nom, compte de professionnel supprimé | 2 tests sur 2 échouent : `button-name` |
| case à cocher sans `aria-checked`, P8 introuvable | 3 sur 3 échouent : `aria-required-attr` |
| titre `h4` juste après le `h1`, P6 introuvable | aucun échec : gravité « modérée », attendu |

### Bug hors périmètre
- **BUG-046** : ce test échoue quand il passe un quart d'heure. Cause reproduite en local ; il n'a rien à voir avec axe.

### Non vérifié
- Clavier, lecteur d'écran, police à 200 % à la main (029).
- La nouvelle spec sous WebKit.

## Recette PO (JJ/MM/AAAA)

## PR
