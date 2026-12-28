# Ticket 059-o — Inscription, suppression du compte et « Confidentialité »

- **Statut** : terminé, PR #165
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-e ; maquettes validées
- **Besoins** : US-P1 ; besoin 10.8 (suppression) et 10.9 (point 3)
- **Recette PO** : requise
- **Branche** : `feature/059-o-inscription-confidentialite`

## Objectif
Les pages existantes disent la vérité sur l'abonnement, et n'en parlent pas tant qu'il n'est pas réglé.

## Critères d'acceptation
- [x] CA1 : abonnement ouvert : `proLogin.trialNotice` sur la page de connexion du professionnel, sans prix ni lien. Aucune étape ni champ de plus à l'inscription.
- [x] CA2 : suppression du compte (P11) : `proAccount.deleteConfirm.subscription` seulement s'il reste du temps payé (actif, ou suspendu à la main avant l'échéance).
- [x] CA3 : page « Confidentialité », en français et en arabe : les lignes de l'avis PO, partie 6, **dès que les sept réglages sont complets, même si la date d'ouverture est à venir** ; date de mise à jour changée avec elles. Cette page lit les réglages à la construction du site : sans cela, elle ne changerait pas le jour de l'ouverture.
- [x] CA4 : réglages absents : les trois pages sont identiques à aujourd'hui.
- [x] CA5 : `docs/play-store/securite-des-donnees.md` relu : ce que l'appli demande et ce qu'elle garde sur les paiements. Le porteur saisit lui-même dans la Play Console.
- [x] CA6 : page de présentation inchangée.
- [x] CA7 : suite complète verte ; captures validées par le porteur.

## Fichiers concernés
- `apps/web/src/app/(app)/(produit)/pro/connexion/page.tsx`
- `apps/web/src/pro-account/delete-account-controls.tsx`, `apps/web/src/app/(app)/pro/(espace)/reglages/compte/page.tsx`
- `apps/web/src/privacy/privacy-recipients.ts`, `privacy-page.tsx` et leurs tests
- `packages/i18n/src/messages/{fr,ar}/` : `proLogin.json`, `proAccount.json`, `privacy.json`
- `docs/play-store/securite-des-donnees.md` ; `e2e/tests/captures-059o.spec.ts`

## Tests attendus
Les deux positions de l'interrupteur sur chaque page ; combinaison avec le compte client allumé ou non (variantes existantes de la page).

## Sécurité
Vérifier que la page « Confidentialité » change bien après une nouvelle construction avec les réglages posés, et l'écrire dans la fiche.

## Conditions de vérification
- [x] Français et arabe, téléphone et ordinateur, police à 200 %

## Changement visible
Oui, une fois l'abonnement ouvert. Captures obligatoires.

## Travail en parallèle
Avec 059-l, 059-m ou 059-n. Pas en même temps qu'un ticket sur P1, P11 ou « Confidentialité ».

## Textes exacts
Avis PO, partie 3 (`proLogin`, `proAccount`) et partie 6.

## Hors périmètre
Conditions de l'abonnement (059-p).

## Questions au porteur
Aucune (paiements gardés sans le nom : décision 58.5).

## Décisions
- 2026-12-28, architecte (décision 59) : deux textes de « Confidentialité » citent la formule (`docs/revues/2026-12-28-deux-formules-po.md`, partie 7, qui remplace ceux de l'avis précédent). Aucun autre changement.
- 2026-12-28, PO : la ligne de l'abonnement s'affiche aussi pour un compte suspendu à la main, s'il y a un paiement valable et que l'échéance n'est pas passée (jour compris). Source : `docs/besoins.md`, 10.8 (temps payé restant) et 10.2 (l'échéance court pendant une suspension à la main) ; décision 60.4. Remplace « seulement si l'abonnement est actif » de l'avis `2026-12-28-admin-abonnement-po.md`.

## Réalisation (2026-12-28)

**Fait**
- **Connexion** : la mention est sous l'introduction des deux formulaires (e-mail et WhatsApp), seulement si l'abonnement est ouvert. Rien à l'étape du code.
- **Suppression du compte** : la ligne est la dernière avant « Cette suppression est définitive. », avec l'échéance en toutes lettres et l'icône de la maquette. L'abonnement n'est lu en base que s'il est ouvert.
- **« Confidentialité »** : quatre lignes ajoutées, texte de Resend et date changés dès que les sept réglages sont complets (`areSubscriptionSettingsComplete`, dans `@rdv/domain`). Le texte de Resend est le même avec ou sans compte client.
- **`securite-des-donnees.md`** : relu et complété. Aucune réponse de la console ne change.
- **Page de présentation** : aucun fichier touché.

**La page « Confidentialité » suit les réglages au démarrage, pas à la construction**
Le CA3 suppose une page construite à l'avance. Ce n'est pas le cas : `/confidentialite` et `/ar/confidentialite` sont rendues à chaque requête depuis le 037 (`ƒ` dans le résultat de `next build`). Vérifié avec deux constructions, l'une sans réglages, l'autre avec :

| Construction | Démarrage | Page |
|---|---|---|
| sans réglages | sans | identique à celle d'avant le ticket |
| sans réglages | avec, date en 2099 | lignes de l'abonnement |
| avec, date en 2099 | avec, date en 2099 | lignes de l'abonnement, même HTML |
| avec, date en 2099 | sans | identique à celle d'avant le ticket |

Un redémarrage avec les réglages suffit donc. La nouvelle construction demandée au 059-z (CA4) ne gêne pas.

**CA4, preuve** : HTML de P1, « Confidentialité » et présentation (`fr` et `ar`) relevé avant puis après le ticket, sans réglages, compte client éteint puis allumé : aucune différence, hors scripts et liens de fichiers. Même résultat avec un seul prix illisible. Des tests gardent ce comportement, P11 comprise.

**Fichiers** : `pro/connexion/` (`page`, `login-form`, `pro-login-methods`), `reglages/compte/page.tsx`, `delete-account-flow.ts`, `privacy-page.tsx`, `privacy-recipients.ts`, `subscription/subscription-date.ts` (nouveau), `icons.tsx`, `subscription-settings.ts`, six fichiers de textes, tests, `docs/tests.md` (7.99).

**Comment tester** : `pnpm test:e2e abonnement-pages-existantes confidentialite pro-connexion supprimer-son-compte`. Captures : `CAPTURES_DIR=<dossier hors du dépôt> pnpm test:e2e captures-059o`.

**Résultat** : `pnpm check` vert, 3 935 tests. e2e du ticket : 309 réussis, 2 sautés. e2e voisins (`parcours-*` de l'historique et de la suppression, `axe-tous-les-ecrans`, `votre-compte`, connexions WhatsApp et Google, `ponctuation-arabe`, `reservations-fermees`) : 327 réussis, 14 sautés, 6 échecs dans `votre-compte` (WebKit ordinateur seulement). `votre-compte` rejoué seul, sans rien changer : 138 réussis, 14 sautés, aucun échec. Cause non établie ; aucun refus de connexion dans le journal de la base. À surveiller en CI. **CA7 reste à cocher** : suite e2e complète en CI, captures à valider par le porteur.

**Points d'attention pour la revue et la recette PO**
- **Place de la ligne sur les paiements gardés** : juste après « Le compte d'un professionnel […] Tout est alors effacé », qu'elle précise. La ligne du compte client passe donc après elle, alors que la recette du 027-c la voulait juste après le compte du professionnel. À confirmer par le PO.
- **Date de mise à jour** : « 28 décembre 2026 », jour de l'écriture des textes ; l'avis du PO n'en donne pas. À remplacer au 059-z par le jour où les réglages sont posés.
- **Google Play** : *Purchase history* n'est pas déclaré, car les paiements ne partent pas de l'appli. Le porteur confirme dans la console.

**Non vérifié** : appareil réel, lecteur d'écran ; arabe non relu par une personne de langue maternelle.

## Reprise (2026-12-28)
- **« Confidentialité »** : `privacy.section.data.pro.2WithSubscription` remplace la ligne 2 dès que les sept réglages sont complets. Sinon la ligne d'avant, désormais vérifiée mot pour mot.
- **Suppression du compte** : `deleteConfirmLines` reçoit aussi `hasValidPayment` et suit la règle du PO. Un essai déjà payé est bien `ACTIVE` sans formule du jour : `plan` n'est pas lu.
- **BUG-056** : confirmé, antérieur à ce ticket, non corrigé ici (fiche `BUG-056-texte-tape-avant-les-scripts-efface.md`). Le test reste en `test.fixme`.
- **Captures** : refaites, avec la suppression en arabe sur ordinateur en plus.

**Fichiers** : `privacy-page.tsx`, `privacy-recipients.ts`, `privacy.json` (fr et ar), `delete-account-flow.ts`, `reglages/compte/page.tsx` (commentaire), tests, `docs/tests.md` (7.99).

**Résultat** : `pnpm check` vert, 3 941 tests. e2e : `abonnement-pages-existantes` et `confidentialite`, 67 réussis ; `pro-connexion`, `supprimer-son-compte` et `votre-compte`, 380 réussis, 20 sautés, aucun échec sur WebKit. Suite complète à la CI (CA7).

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important. Cette passe remplace celle qui avait été interrompue. Restent la suite e2e complète en CI et les captures à valider par le porteur (CA7).

### Tests
| Commande | Résultat |
|---|---|
| `pnpm check` | vert, 3 941 tests |
| e2e `abonnement-pages-existantes`, `confidentialite` | 67 réussis |
| e2e `pro-connexion`, `supprimer-son-compte`, `votre-compte` | 380 réussis, 20 sautés ; aucun échec sur WebKit |
| e2e `axe-tous-les-ecrans`, `ponctuation-arabe`, `reservations-fermees` | 51 réussis, 8 échecs, sans lien avec le ticket (ci-dessous) |

**Les 8 échecs** sont tous dans `ponctuation-arabe`, sur « Confidentialité » en arabe, à 320 px et 200 % : le point après l'adresse de contact passe seul à la ligne. Ils se reproduisent à l'identique sur un site construit depuis `develop`, alors que la CI de `develop` est verte (PR #162). Ils viennent donc de la machine de test ; les polices installées sont l'explication probable, non prouvée. À confirmer par la CI de ce ticket.

### Critères d'acceptation
- CA1 : ✅ mention sous l'introduction, e-mail et WhatsApp, sans prix ni lien, un seul champ. Absente à l'étape du code, par e-mail comme par WhatsApp.
- CA2 : ✅ onze cas joués sur la vraie page. Ligne affichée : suspendu à la main avec du temps payé, jour de l'échéance (actif ou suspendu), essai déjà payé, un paiement annulé et un valable. Aucune ligne : lendemain de l'échéance, seul paiement annulé, essai, impayé.
- CA3 : ✅ date d'ouverture en 2099 : même page que le jour de l'ouverture. Page rendue à chaque requête (`ƒ`), donc un redémarrage avec les réglages suffit.
- CA4 : ✅ HTML comparé à celui de `develop`, hors scripts et liens de fichiers, sur P1, P11 (compte avec un paiement noté), « Confidentialité » et présentation, `fr` et `ar` : identique sans réglages, et avec un seul prix illisible. Date à venir : P1 et P11 identiques aussi.
- CA5 : ✅ relu, conforme au code et à la décision 58.5.
- CA6 : ✅ HTML de la présentation identique, abonnement ouvert.
- CA7 : ⚠️ à cocher après la CI et la validation des captures.
- Textes : ✅ identiques aux avis du PO, en français et en arabe, espaces insécables comprises.
- Données envoyées au navigateur : ✅ ni prix, ni consignes, ni montant, note, motif, état ou formule, dans le HTML comme dans les données de navigation.
- Conditions : ✅ téléphone et ordinateur, Chromium et WebKit, 320 px, 200 %, clavier, axe ; aucune erreur dans la console.

### Contre-épreuves (toutes annulées)
| Code cassé | Tests en échec |
|---|---|
| suspension à la main oubliée | 2 |
| jour de l'échéance exclu | 1 |
| lendemain encore annoncé | 1 |
| paiement valable non vérifié | 2 |
| « Confidentialité » attend la date d'ouverture | 5 |
| réglages incomplets acceptés | 5 |
| usage du numéro non remplacé | 4 |
| espace insécable retirée | 1 |
| ensemble : mention toujours affichée, abonnement lu sans réglages, ligne avant « effacé », espace fine retirée | 10 e2e |

### Barre de côté sur les captures `2-suppression-*-ordinateur`
Effet de la capture en pleine page, pas un défaut. À 1280 × 720, en haut, au milieu et en bas de la page, la barre occupe toute la hauteur de la fenêtre et reste en place, en français et en arabe, dans Chromium et WebKit ; même mesure sur `develop`. La barre est fixée à la fenêtre (`sticky`, haute comme elle) ; la capture, plus haute que la fenêtre, la montre là où elle était au défilement du moment. Le décalage vient du focus mis sur le titre de l'encadré, qui fait défiler la page.

### BUG-056
Conclusion confirmée : rejoué sur `develop`, même résultat dans les quatre navigateurs. Le ticket n'est pas en cause. Avis sur la gravité dans la fiche du bug.

### Revue de code
Bloquant : aucun. Important : aucun.

Mineur :
1. **Page publique `/suppression-compte`, au PO de décider avant le 059-z.** Elle dit « Dans l'heure, tout est effacé » sans parler des paiements gardés sans le nom, alors que « Confidentialité » le dit. C'est l'adresse de suppression donnée à Google Play. Le PO a jugé que cette phrase restait vraie sur P11 et « Confidentialité » ; il n'a pas cité cette page.
2. **Date de « Confidentialité »** : `privacy.updatedOnWithSubscription` à changer au 059-z (déjà noté par le PO).

**Non vérifié** : appareil réel, lecteur d'écran ; arabe non relu par une personne de langue maternelle.

## Recette PO (28/12/2026) : **acceptée**
2026-12-28, PO : **accepté**, sur dossier (captures en français et en arabe, téléphone et ordinateur, textes lus dans le code).
- Correction demandée et faite, en français et en arabe : le numéro du professionnel sert « à vous connecter et à suivre votre abonnement », seulement quand les sept réglages sont complets.
- CA2 : la ligne de l'abonnement s'affiche s'il reste du temps payé (paiement valable, échéance non passée, jour compris), y compris pour un compte suspendu à la main. Textes inchangés. Ce dernier cas, sans capture, est jugé sur le code et ses tests.
- Place de la ligne sur les paiements gardés : confirmée.
- À faire au 059-z : `privacy.updatedOnWithSubscription` (fr et ar), avant ou avec la pose des réglages.
- Reste à faire : relecture de l'arabe par une personne de langue maternelle.

## Validation du porteur
2026-12-28 : captures validées. Reste, pour CA7, la suite complète verte à la CI.

## CI, PR #165 (28/12/2026)
Premier passage : un seul test en échec, dans les quatre navigateurs. `proposition-compte-client.spec.ts` (027-x) lit « Confidentialité » sur le quatrième serveur des tests, où l'abonnement est réglé, et attendait encore l'ancienne date. Attente adaptée à ce serveur (date et ligne de Resend) ; les autres serveurs gardent la leur. Rejoué : 170 réussis. Les huit échecs locaux de `ponctuation-arabe` n'existent pas à la CI.
Second passage : entièrement vert (18 réussies, 1 sautée). PR #165 fusionnée dans `develop` le 28/12/2026.
