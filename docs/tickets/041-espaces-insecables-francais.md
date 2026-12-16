# Ticket 041 — Français : espaces insécables avant « : ; ! ? » et dans les guillemets

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #36) ; recette PO à faire
- **Taille** : S
- **Ticket parent** : aucun
- **Dépendances** : aucune (à faire quand aucun autre ticket ne modifie les fichiers `packages/i18n/src/messages/fr/` en même temps, sinon petite fusion à prévoir ; le test attrapera de toute façon les textes ajoutés ensuite)
- **Besoins** : ENF (qualité des textes, langue française) ; principe « Simplicité d'usage avant tout »
- **Recette PO** : requise (texte visible ; sur dossier)
- **Branche** : `feature/041-espaces-insecables-francais`

## Besoin (porteur)
Constat de la revue + QA du ticket 015 (16/12/2026) : sur téléphone, « Numéro étranger » finit une ligne et « : remplacez… » commence la suivante. En français, une ligne ne doit jamais commencer par un signe de ponctuation. Proposition du PO validée par le porteur le 2026-12-16 : une espace insécable partout avant ces signes, règle fixée par le PO, dans un petit ticket séparé.

## Objectif
Dans tous les textes français du produit, le navigateur ne peut plus couper la ligne juste avant « : », « ; », « ! », « ? », « » » ni juste après « « ». Un test automatique refuse tout nouveau texte français qui ne suit pas la règle.

## Règle (PO, 2026-12-16 ; registre `docs/sources.md`, S-038)
Français seulement. L'arabe n'est pas concerné (il n'a pas d'espace avant ses signes).

| Signe | Ce qui le précède ou le suit | Caractère | Exemple (`·` = l'espace insécable) |
|---|---|---|---|
| `:` deux-points | une espace insécable **avant**, une espace ordinaire après | U+00A0 (espace insécable normale) | `Exemple·: la page…` |
| `;` point-virgule | une espace fine insécable **avant** | U+202F (espace fine insécable) | `vos jours·; vos heures` |
| `!` point d'exclamation | une espace fine insécable **avant** | U+202F | `Merci·!` |
| `?` point d'interrogation | une espace fine insécable **avant** | U+202F | `Vous avez déjà un compte·?` |
| `«` guillemet ouvrant | une espace insécable **après** | U+00A0 | `«·Je confirme·»` |
| `»` guillemet fermant | une espace insécable **avant** | U+00A0 | idem |

Précisions :
- Seuls ces deux caractères sont admis à ces places ; une espace ordinaire (U+0020), l'autre espace insécable, ou aucune espace sont refusés.
- Exceptions : un `:` suivi de `//` (adresse web, `https://`) ; un signe collé à un autre signe de la liste (`?!`) : seul le premier porte l'espace.
- Un repère de variable avant le signe suit la même règle (`{day}·: une heure manque.`).
- Dans les fichiers JSON, écrire le caractère lui-même ou sa forme `\u00A0` / `\u202F` ; les deux donnent le même texte. Le développeur choisit une forme et s'y tient dans tous les fichiers (recommandation : la forme `\u00A0` / `\u202F`, visible à la relecture).
- Les guillemets mis par la mise en forme (`<q>` du ticket 011, `quotes: '«\a0' '\a0»'`) suivent déjà la règle : rien à changer.
- Les tableaux « Textes exacts » des tickets restent écrits avec des espaces ordinaires (plus lisibles) ; c'est le fichier JSON qui fait foi, et le test l'impose.

## Critères d'acceptation
- [ ] CA1 : tous les textes de `packages/i18n/src/messages/fr/*.json` suivent la règle. État au 2026-12-16 : 29 endroits dans 9 fichiers (`booking`, `email`, `landing`, `proLink`, `proLogin`, `proProfile`, `proSetup`, `proSlots`, `proSpace`). **Aucun mot ne change** : seule l'espace devant le signe (ou ajoutée là où il n'y en a pas).
- [ ] CA2 : `packages/i18n/src/messages/ar/*.json` ne change pas (`git diff` vide sur ce dossier).
- [ ] CA3 : nouveau test dans `packages/i18n` (à côté de `messages.test.ts`), sur chaque texte de chaque fichier français : il échoue si un `:` n'est pas précédé de U+00A0, si un `;`, `!` ou `?` n'est pas précédé de U+202F, si un `«` n'est pas suivi de U+00A0 ou si un `»` n'est pas précédé de U+00A0 (exceptions de la règle comprises). Le message d'échec donne le fichier, la clé et un extrait du texte.
- [ ] CA4 : contre-épreuve dans le même test, sur des textes inventés : refusés `"Exemple : x"` (espace ordinaire), `"Exemple: x"` (sans espace), `"Exemple : x"` (fine devant les deux-points), `"Un compte ?"`, `"Un compte ?"`, `"« oui »"` (espaces ordinaires) ; acceptés `"Exemple : x"`, `"Un compte ?"`, `"« oui »"`, `"Voir https://rendo.ma"`, `"Vraiment ?!"`. Et preuve que le test est utile : remettre une espace ordinaire dans un vrai texte le fait passer au rouge (noté dans « Réalisation », puis annulé).
- [ ] CA5 : les tests unitaires et de bout en bout qui citent un de ces textes français en dur sont mis à jour ; suite complète verte (`pnpm check` puis `pnpm test:e2e`).
- [ ] CA6 : la règle est ajoutée telle quelle (tableau et précisions ci-dessus) à `docs/design/principes.md`, partie sur l'écriture, avec un renvoi à S-038.
- [ ] CA7 : captures (Chromium, téléphone 320 px, police à 200 %, thème « Argile » et « Nuit et safran ») de C2 (« Numéro étranger·: remplacez… ») et de P3 (un message d'erreur « Le {day}·: … ») : aucune ligne ne commence par un signe ; l'espace fine se voit comme une petite espace, jamais comme un carré ni collée au mot (les polices des thèmes peuvent ne pas avoir ce caractère ; le navigateur prend alors celui de la police du système, ce qui est acceptable).
- [ ] CA8 : sur le téléphone du porteur : P4, « Partager sur WhatsApp » ; le message préparé (« Bonjour, vous pouvez prendre rendez-vous ici·: {lien} ») s'affiche normalement dans WhatsApp, et le lien reste cliquable. Si non fait : « Non vérifié sur appareil » écrit ici.

## Conditions de vérification
- [x] Thème clair et thème sombre : deux thèmes dans les captures (CA7)
- [x] Police agrandie (taille de texte maximale du système) : 200 % (CA7)
- [x] Petit écran : 320 px (CA7)
- [ ] Hors ligne / réseau lent : sans objet
- [ ] États vide, chargement, erreur : messages d'erreur de P3 dans la capture
- [ ] Valeurs extrêmes : sans objet
- [x] Conditions d'usage réelles du `CLAUDE.md` : téléphone du client (C2), message WhatsApp (CA8)

## Textes exacts
Aucun texte nouveau, aucun mot changé : seules les espaces devant les signes changent (CA1).
| Clé | Texte | Relu PO |
|---|---|---|
| (toutes les clés françaises existantes) | inchangé, sauf l'espace devant le signe | ☐ |

## Hors périmètre
- Les textes arabes.
- Les autres règles de typographie (espace avant `%`, séparateur des milliers, tirets, apostrophe courbe) : non demandées ; à proposer plus tard si un défaut se voit.
- Les heures (« 9 h 30 ») : déjà écrites avec des espaces insécables par `packages/domain` (ticket 010).
- Les textes construits dans le code hors des fichiers de traduction (il ne doit pas y en avoir : règle du `CLAUDE.md`).
- Les modèles des rappels WhatsApp enregistrés chez Meta (ticket 021-c) : ils suivront la même règle s'ils sont tirés de `packages/i18n` (le test les couvrira) ; vérifier au ticket 021-z que Meta les accepte et les affiche avec ces espaces.

## Questions au porteur
Aucune (règle validée le 2026-12-16).

## Décisions
- 16/12/2026, porteur : d'accord pour une espace insécable partout en français avant « : » (et « ? ! ; », guillemets) pour qu'une ligne ne commence jamais par un signe ; petit ticket séparé.
- 16/12/2026, PO : règle fixée (tableau ci-dessus) : espace insécable normale (U+00A0) avant le deux-points et à l'intérieur des guillemets, espace fine insécable (U+202F) avant le point-virgule, le point d'exclamation et le point d'interrogation. Raison : c'est l'usage typographique de France, rapporté par les références citées en S-038 (le Québec, lui, ne met pas d'espace avant « ; ! ? ») ; le deux-points garde une espace plus large, comme dans la plupart des guides. Le Maroc francophone suit l'usage de France.

## Réalisation (développeur, 16/12/2026)

Ce qui a été fait :
- **CA1** : 35 endroits dans 9 fichiers français (le compte du ticket, 29, datait d'avant 016-b, 016-c et BUG-005 ; les textes de l'agenda sont passés de `proSpace` à `proAgenda`). Tous des deux-points (34 × U+00A0) sauf « Vous avez déjà un compte ? » (U+202F). Aucun `;`, `!`, `«` ni `»` dans les textes français actuels. Répartition : `booking` 4, `email` 2, `landing` 8, `proAgenda` 7, `proLink` 3, `proLogin` 1, `proProfile` 1, `proSetup` 1, `proSlots` 8. Aucun mot changé. Forme choisie dans les JSON : `\u00A0` / `\u202F` partout. Changements faits par un petit script qui vérifie, après coup, que chaque fichier relu donne exactement le texte attendu.
- **CA2** : `packages/i18n/src/messages/ar/` inchangé (`git diff` vide).
- **CA3** : nouveau test `packages/i18n/src/messages/french-spacing.test.ts`, un cas par fichier français ; message d'échec : fichier, clé, extrait avec les espaces rendues visibles (`[U+00A0]`, `[U+202F]`).
- **CA4** : contre-épreuve dans le même test (6 textes refusés, 6 acceptés : ceux du ticket plus `{day}·: une heure manque.`). Preuve d'utilité faite puis annulée : espace ordinaire remise dans `booking.details.phoneHelp` → le test passe au rouge avec `fr/booking.json, details.phoneHelp : « : » sans U+00A0 avant : « us. Numéro étranger : remplacez +212 par »`.
- **CA5** : 41 lignes de test mises à jour (3 tests unitaires, 9 fichiers e2e), toujours avec l'échappement `\u00A0`. Le sujet inventé de `fake-email-sender.test.ts` suit aussi la règle (même texte que le vrai) ; le « : » du journal factice (`[e-mail factice] à … : …`), écrit par le code et non par une clé, est laissé tel quel.
- **CA6** : règle ajoutée à `docs/design/principes.md`, partie 3.5, avec renvoi à S-038.
- **CA7** : nouvelle spécification `e2e/tests/captures-041.spec.ts` (ne tourne qu'avec `CAPTURES_DIR`) ; 8 captures dans `docs/captures/041/` (non versionné) : C2 (sans et avec l'erreur « Vérifiez ce numéro : … ») et P3 (page entière et gros plan de l'encadré « Le mardi : … », « Le mercredi : … »), Chromium, 320 px, police à 200 %, « Argile » et « Nuit et safran ». Aucune ligne ne commence par un signe ; l'espace se voit comme une espace normale, sans carré.
- **CA8** : **non vérifié sur appareil** (téléphone du porteur, message WhatsApp de P4).

### Fichiers modifiés
- `packages/i18n/src/messages/fr/` : `booking.json`, `email.json`, `landing.json`, `proAgenda.json`, `proLink.json`, `proLogin.json`, `proProfile.json`, `proSetup.json`, `proSlots.json`
- `packages/i18n/src/messages/french-spacing.test.ts` (nouveau)
- `apps/web/src/auth/login-code-email.test.ts`, `apps/web/src/pro-link/booking-link.test.ts`, `packages/integrations/src/email/fake-email-sender.test.ts`
- `e2e/tests/` : `agenda-jour`, `agenda-mois`, `agenda-semaine`, `choisir-un-creneau`, `pro-connexion`, `reserver-sans-compte`, `vos-creneaux`, `votre-lien`, `votre-profil` (`.spec.ts`) ; `captures-041.spec.ts` (nouveau)
- `docs/design/principes.md` (partie 3.5 et historique)

### Tests (poste, décision 43)
- `pnpm check` : vert (i18n 100, domain 396, db 148, web 291, integrations 8, racine 55 ; build réussi).
- e2e ciblés (`agenda-jour`, `agenda-mois`, `agenda-semaine`, `choisir-un-creneau`, `pro-connexion`, `reserver-sans-compte`, `vos-creneaux`, `votre-lien`, `votre-profil`, `presentation`, tous les projets) : 1004 réussis, 222 sautés, 2 dépassements de temps (WebKit, `agenda-jour.spec.ts:597`, test axe CLAY et INK, poste chargé par d'autres agents) ; rejoués seuls : 3 sur 3 réussis. Suite complète laissée à la CI.

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/i18n test french-spacing.test.ts`
3. Captures : depuis `e2e/`, `CAPTURES_DIR=…/docs/captures/041 pnpm exec playwright test captures-041 --project=chromium-phone`.
4. Sur l'appareil de test : CA8.

### Points d'attention pour la revue
- **Débordement dans « Nuit et safran » à 320 px et 200 %** : dans l'encadré des erreurs de P3, « Le mercredi : » ne peut plus se couper avant le signe et dépasse un peu du bord droit de l'encadré (la police de ce thème est plus large) ; « chevauchent. » dépassait déjà avant ce ticket. Le test de débordement de `vos-creneaux` reste vert (la page ne défile pas de côté). Défaut de mise en page de l'encadré à ce réglage extrême, hors du périmètre du ticket : à trancher (bug séparé ?).
- **Objet de l'e-mail du code** : il contient maintenant une espace insécable. Il n'y a pas encore de vrai service d'envoi (seulement le factice) : quand il sera branché, vérifier que l'objet est bien encodé (UTF-8) et s'affiche correctement dans les messageries.
- Playwright traite déjà U+00A0 et U+202F comme des espaces dans `getByText` et `toHaveText` avec une chaîne : les anciens textes auraient souvent continué à passer ; ils sont quand même mis à jour pour citer le texte exact.
- Branche nommée `feature/041-espaces-insecables` (consigne du lancement) et non `…-francais` comme écrit plus haut dans la fiche.
- Le ticket 017 (en cours en parallèle) ajoutera des textes : le nouveau test les attrapera s'ils ne suivent pas la règle.

## Revue + QA (16/12/2026)

**Verdict : vert**. Les 35 textes suivent la règle, aucun mot ne change, l'arabe est intact, et le nouveau test attrape bien une mauvaise espace. Reste un défaut de mise en page plus ancien, que le ticket n'aggrave pas (BUG-007).

### Tests (sur le poste, décision 43)
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (racine 55, i18n 100, domain 396, db 148, integrations 8, web 291 ; build réussi).
- E2e touchés par le ticket (`E2E_PORT=3300`, tous les projets) : `pro-connexion`, `votre-profil`, `choisir-un-creneau`, `reserver-sans-compte`, `votre-lien` : 556 réussis, 104 sautés ; `vos-creneaux`, `agenda-jour`, `agenda-mois`, `agenda-semaine` : 333 réussis, 74 sautés, 1 dépassement de temps (WebKit ordinateur, `agenda-mois.spec.ts:765`, test axe des trois thèmes, limite de 300 s, poste chargé par d'autres agents). Ce test ne vérifie aucun texte : rejoué seul 2 fois, il réussit les 2 fois. Il n'est pas lié au ticket.
- Suite complète laissée à la CI.

### Critères d'acceptation
- CA1 : ✅ comparaison par script entre `develop` et la branche : mêmes clés dans les 16 fichiers `fr`, 35 textes changés dans 9 fichiers. Une fois les espaces retirées, chaque texte est identique : aucun mot ne change. 34 × U+00A0 avant `:` et 1 × U+202F avant `?`. Forme ` ` / ` ` partout dans les JSON.
- CA2 : ✅ `git diff develop -- packages/i18n/src/messages/ar` vide.
- CA3 : ✅ un cas par fichier, dont la liste est lue à l'exécution. Le message d'échec donne le fichier, la clé et un extrait (voir les contre-épreuves).
- CA4 : ✅ 6 cas refusés et 6 acceptés, ceux de la fiche plus `{day}·: …`. Preuve d'utilité refaite par la QA (voir plus bas).
- CA5 : ✅ les 41 lignes de test changées : seule l'espace devant le signe passe de U+0020 à ` `. Aucune assertion retirée ni rendue plus souple (pas de `exact: false` ni de regex ajoutés), mêmes sélecteurs. La regex `/^Dernière mise à jour : /` est maintenant plus stricte qu'avant. Tests verts (voir plus haut).
- CA6 : ✅ partie 3.5 de `principes.md` : tableau et précisions repris tels quels, renvoi à S-038.
- CA7 : ✅ les 8 captures du développeur ont été regardées (C2 et P3, Argile et Nuit et safran, 320 px, 200 %). Aucune ligne ne commence par un signe (« Numéro étranger : », « Vérifiez ce numéro : il faut », « Le mardi : »), aucun carré. L'espace insécable normale se voit comme une espace ordinaire ; l'espace fine (« compte ? ») n'est pas dans ces captures.
- CA8 : ⚠️ **non vérifié sur appareil** (téléphone du porteur, message WhatsApp de P4). Le test unitaire vérifie seulement que `wa.me/?text=` garde l'espace insécable (encodée `%C2%A0`) et que le texte relu est identique.

### Conditions de vérification
- Deux thèmes, 320 px, police à 200 % : ✅ (captures, et mesure de la QA dans les trois thèmes) ; état d'erreur de P3 et de C2 : ✅ ; hors ligne et valeurs extrêmes : sans objet.

### Débordement de l'encadré d'erreurs de P3 (point signalé par le développeur)
Confirmé, mais **le ticket ne l'aggrave pas**. Mesure de la QA (Chromium téléphone, 320 px, 200 %), bord droit de l'encadré à 288 px :
- Nuit et safran : « Le mercredi : » à 316, « deux plages » à 301, « chevauchent. » à 317 ;
- Encre : 302, 289 et 308 ;
- Argile : seul « chevauchent. » dépasse, de 2 px.

Avec des espaces ordinaires à la place des insécables, les chiffres sont identiques au pixel près. La colonne prend déjà la largeur de « chevauchent. », le plus long mot qu'on ne peut pas couper, et « Le mercredi : » tient dans cette largeur. La page ne défile pas de côté, donc le test de `vos-creneaux` reste vert. Fiche séparée : `BUG-007-p3-encadre-erreurs-deborde.md` (cosmétique, sans test reproducteur pour l'instant ; la piste et le test à écrire y sont décrits).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `french-spacing.test.ts` : une heure écrite « 10:30 » serait refusée, car la règle ne prévoit pas cette exception. C'est cohérent avec l'usage français (« 10 h 30 », déjà produit par `packages/domain`) et aucun texte n'en contient : rien à faire, c'est noté dans `docs/tests.md`.
- `french-spacing.test.ts` : l'exception des signes collés vaut pour tout signe qui suit `: ; ! ?`, `»` compris (« oui ?» serait accepté). C'est conforme à la règle telle qu'elle est écrite ; à préciser par le PO si un tel texte apparaît un jour.
- `captures-041.spec.ts` (hors CI) écrit les espaces insécables en caractère brut, pas en ` `. Sans effet, laissé tel quel.
- Objet de l'e-mail du code avec une espace insécable : déjà signalé par le développeur ; à vérifier quand le vrai service d'envoi sera branché.

### Petites corrections faites par la QA (commit séparé)
- Les constantes `NO_BREAK_SPACE` et `NARROW_NO_BREAK_SPACE` du test contenaient le caractère invisible lui-même ; elles s'écrivent maintenant `" "` et `" "`. Dans `principes.md` 3.5 et dans cette fiche, « la forme ` ` / ` ` » s'affichait aussi comme deux espaces invisibles, ce qui rendait la consigne illisible : corrigé.

### Contre-épreuves
Toutes annulées ensuite, `git diff` vide.
- Espace ordinaire remise dans `landing.cta.alreadyAccount`. Échec : `fr/landing.json, cta.alreadyAccount : « ? » sans U+202F avant : « avez déjà un compte ? »`.
- Espace fine devant le `:` de `proSlots.error.summary.overlap`. Échec : `« Le {day}[U+202F]: deux plages se che »`.
- Aucune espace dans `proLink.preparedMessage`. Échec.
- Exception `//` retirée du test : « accepte : adresse web » échoue.
- Exception des signes collés retirée : « accepte : signes collés » échoue.

### Non vérifié
- CA8 sur le téléphone du porteur (WhatsApp).
- Rendu de l'espace fine U+202F sur une capture (le seul texte qui la porte est sur la page de présentation) ; vrai téléphone Android et iPhone.
- Suite e2e complète (laissée à la CI, décision 43).

## Recette PO (JJ/MM/AAAA)

## PR
