# BUG-057 — Après « Enregistrer », le retour du navigateur montre les anciennes valeurs, et un nouvel envoi les remet

- **Statut** : revue + QA verte, à fusionner
- **Gravité** : majeure (des valeurs enregistrées sont remplacées par les anciennes, avec le message de réussite ; il faut faire « retour » puis « Enregistrer »)
- **Trouvé le** : 28/12/2026, par le développeur puis la QA du BUG-056
- **Tickets liés** : 034 (P11), 020 (« Vos créneaux » depuis les Réglages), BUG-056 (indépendant : même résultat sans sa correction, mesuré par le développeur)
- **Branche** : `fix/BUG-057-retour-apres-enregistrement`

## Étapes pour reproduire
1. Réglages → « Votre compte ». Remplacer « Professionnel e2e » par « Nadia Tazi », puis « Enregistrer » : retour aux Réglages, message de réussite.
2. Faire « retour » (navigateur ou téléphone).
3. Changer seulement le métier, puis « Enregistrer ».

## Attendu
Au retour, le champ montre « Nadia Tazi ». L'étape 3 ne change que le métier.

## Obtenu
Reproduit sur un site construit, pas sur un appareil réel.

| Écran | Au retour | Après un nouvel « Enregistrer » | Navigateurs |
|---|---|---|---|
| P11, nom | ancien nom | **ancien nom enregistré**, message de réussite | les quatre |
| P11, métier seul changé | ancien nom | nouveau métier, **ancien nom** | les quatre |
| « Vos créneaux » (Réglages), début passé de 9 h à 9 h 15 | 9 h | **9 h enregistré** | Chromium (téléphone, ordinateur), WebKit téléphone |

- Sans nouvel envoi, rien n'est perdu : la base garde les nouvelles valeurs.
- Recharger la page, ou rouvrir « Votre compte » par le lien des Réglages, montre la bonne valeur.
- Même résultat si « Votre compte » est ouvert directement par son adresse.

**Risque réel** : le retour est un geste courant, surtout sur téléphone (« j'ai oublié le métier »). L'ancienne valeur est visible, mais rien ne la signale. Le nom et les créneaux sont vus par les clients : un créneau fermé peut être rouvert à la réservation.

## Cause
Établie pour P11. Au retour, Next.js réaffiche la page gardée en mémoire dans le navigateur, sans rien demander au serveur (aucune requête relevée) : le formulaire repart des valeurs d'avant l'enregistrement. `saveAccountAction` (`reglages/compte/actions.ts`) redirige sans déclarer la page périmée. Le serveur compare ensuite l'envoi à la base, y voit un changement et l'enregistre.

Prouvée aussi pour « Vos créneaux », avant la correction, dans les quatre navigateurs et depuis les deux adresses (Réglages et mise en route) : la réponse de l'action ne porte pas `x-action-revalidated`, aucune requête de la page au retour, 9 h affiché, et 9 h remis en base quand seule la durée change. Le tableau ci-dessus ne citait pas WebKit ordinateur ; il est touché aussi.

Le thème appelle déjà `revalidatePath`.

## Piste
Dans `saveAccountAction`, avant la redirection : `revalidatePath` sur « Votre compte ».

Essayé puis retiré, quatre navigateurs : au retour, la page est redemandée au serveur et montre « Nadia Tazi » ; changer le métier garde le nouveau nom. Faire de même pour « Vos créneaux » (non essayé), et vérifier P2, P3 de la mise en route et « Connexion par WhatsApp », qui redirigent aussi sans `revalidatePath`.

Tests à écrire, rouges avant la correction : pour P11 et « Vos créneaux », enregistrer, `page.goBack()`, vérifier la nouvelle valeur, puis enregistrer un autre champ et lire la base. Taille : XS à S.

Non couvert par cette piste : deux onglets ou deux appareils ouverts en même temps ; le dernier envoi l'emporte.

## Correction
`revalidatePath` sur l'adresse de l'écran, juste avant la redirection. Au retour, la page est redemandée au serveur.

**Next.js 16.5.1** (documentation installée, `revalidatePath.md`, et code du routeur) : appelé dans une action serveur, il fait oublier au navigateur **toutes** les pages gardées, pas seulement celle nommée. La documentation annonce ce comportement comme provisoire, limité plus tard à l'adresse donnée : chaque action nomme donc son propre écran. Un cookie posé par l'action a le même effet.

### Inventaire des actions qui enregistrent puis redirigent

| Écran | Au retour, avant | Suite |
|---|---|---|
| P11 « Votre compte » | ancien nom | **corrigé** |
| « Vos créneaux », Réglages et mise en route (P3) | ancienne heure | **corrigé**, les deux adresses |
| P2 rouvert depuis P3 (`?depuis=creneaux`), numéro prouvé ou non | ancien nom | **corrigé** |
| « Connexion par WhatsApp » | ancien numéro affiché ; rien à remettre en base sans un nouveau code | **corrigé** (affichage) |
| P2, première saisie | champs vides ; un second envoi n'écrit rien et mène à l'agenda | non corrigé, voir ci-dessous |
| P2, numéro déclaré à prouver une fois (`?retour=`) | non mesuré ; compte prêt, l'action renvoie à l'agenda sans rien écrire | rien à faire (lecture du code) |
| Langue | nouvelle langue | rien à faire : cookie posé ; test ajouté |
| Thème | pas de redirection | rien à faire : `revalidatePath` déjà là |
| Annulation d'un rendez-vous (P6) | agenda à jour (mesuré sur ordinateur, Chromium et WebKit) | rien à faire : l'entrée est remplacée, l'agenda redemande ses données |
| Suppression d'un client, d'un compte | l'entrée est remplacée | rien à faire (lecture du code) |
| Client : ajout de l'adresse ou du numéro (C7) | non mesuré ; un numéro ou une adresse déjà prouvés renvoient à C7 sans rien changer | rien à faire (lecture du code) |
| Réservation (C2) | renvoi à C3 | rien à faire : cookie posé, test existant (`reserver-sans-compte`) |
| Réponse du client (C4) | l'entrée est remplacée ; aucun champ | rien à faire (lecture du code) |
| Connexions, déconnexions, code de l'administration | aucune valeur enregistrée à remontrer | sans objet |

**P2, première saisie** : défaut voisin, laissé tel quel. Au retour depuis P3, les champs sont vides ; ce qui est retapé est perdu sans message (mesuré, quatre navigateurs). Redemander la page renverrait à l'agenda sans passer par P3 : c'est un choix de parcours, à trancher.

## Tests
`e2e/tests/retour-apres-enregistrement.spec.ts`, quatre navigateurs, 28 essais. Pour chaque écran prérempli : enregistrer, `page.goBack()`, vérifier la nouvelle valeur, changer un autre champ, enregistrer, lire la base.
- **Avant** : 24 rouges (ancienne valeur au retour) ; la langue, 4 verts.
- **Après** : 28 verts.
- Écrans touchés, sans échec : `votre-compte`, `reglages`, `preuve-du-numero` (327 réussis, 25 sautés) ; `vos-creneaux`, `votre-profil`, `reglages-whatsapp` (320 essais : 299 réussis et 14 sautés avant la limite de temps du lancement, les 7 derniers repris avec `reglages-whatsapp` sur WebKit ordinateur, 21 réussis).
- `pnpm check` : vert (3 981 tests).

Non vérifié : appareil réel, suite e2e complète (CI).

## Comment tester
- Test ciblé : `pnpm test:e2e retour-apres-enregistrement`
- Sur l'appareil de test : les trois étapes ci-dessus, avec le geste de retour du téléphone.

## Fichiers modifiés
Dans `apps/web/src/app/(app)/pro/(espace)/` :
- `reglages/compte/actions.ts`
- `creneaux/actions.ts`
- `reglages/whatsapp/actions.ts`
- `profil/actions.ts`

Et `e2e/tests/retour-apres-enregistrement.spec.ts` (nouveau), `docs/tests.md` (partie 7.105).

## Revue + QA (28/12/2026)

**Verdict : vert.** Les écrans corrigés montrent la valeur enregistrée au retour, et un nouvel envoi ne remet plus l'ancienne. Aucun défaut bloquant ni important ; quatre remarques mineures. La perte de saisie sur P2 a sa fiche : BUG-058.

### Suite complète
- `pnpm check` : vert, 3 992 tests, avec les tests de la QA.
- `retour-apres-enregistrement` : 28 réussis sur la correction seule, puis 44 réussis avec les tests de la QA (quatre navigateurs).
- Écrans touchés, avec la correction : `votre-compte` 156 réussis, 16 sautés ; `votre-profil` 92 et 12 ; `vos-creneaux` 126 et 2 ; `reglages` 91 et 9 ; `reglages-whatsapp` et `preuve-du-numero` 168. Aucun échec, aucun délai dépassé.

### Contre-épreuves
Chaque `revalidatePath` retiré seul, site reconstruit, 28 essais, puis fichier remis (`git diff` vide) :

| Retiré de | Rouges | Verts |
|---|---|---|
| `reglages/compte/actions.ts` | 4 (P11) | 24 |
| `creneaux/actions.ts` | 8 (Réglages et mise en route) | 20 |
| `reglages/whatsapp/actions.ts` | 4 | 24 |
| `profil/actions.ts` | 8 (numéro déclaré et prouvé) | 20 |

Tous échouent sur l'ancienne valeur au retour, dans les quatre navigateurs.

### Inventaire
Toutes les actions serveur relues. Mesuré sur Chromium (téléphone ou ordinateur) et WebKit téléphone :

| Écran | Au retour | Ancienne valeur remise en base ? |
|---|---|---|
| P2 rouvert depuis P3, codes suspendus (**absent de l'inventaire** : enregistre sans rediriger) | nouveau nom ; l'écran mène à P3 par un lien ordinaire, la page est rechargée | non ; test ajouté |
| P2, numéro déclaré à prouver une fois (`?retour=`) | **ancien nom** | non, mais la nouvelle saisie est perdue sans message : « rien à faire » était inexact, voir BUG-058 |
| Client : ajout du numéro (C7) | champ vide | non, renvoi à C7, numéro inchangé ; test ajouté |
| Client : ajout de l'adresse (C7) | C7 | non |
| Réponse du client (C4) | page d'avant C4 | non, le rendez-vous reste annulé |
| Suppression d'un client | « Vos clients », sans lui | non |
| Suppression du compte | page de connexion | non |
| Annulation d'un rendez-vous (P6) | agenda, « Annulé par vous » | non |
| Thème | nouveau thème coché | non |

**Administration** : sur cette branche, seul le code de vérification redirige ; il n'enregistre aucune valeur à remontrer. Les paiements (059-m) sont entrés dans `develop` pendant cette revue et ne sont donc pas mesurés ici. Par lecture : un envoi porte l'effet montré, recontrôlé par le serveur, et le retour après un paiement a déjà son test (`administration-paiements`).

### Effets de bord
- Message de réussite : affiché, avec le focus, haut de page. Il est encore là en revenant en avant.
- Double appui sur « Enregistrer » : un seul envoi.
- Mise en route P2, P3, agenda : le retour rouvre P3 avec les créneaux enregistrés ; un second retour mène à l'agenda.
- Enregistrement coupé après un retour : encadré d'échec, saisie gardée, base inchangée ; le nouvel envoi passe.

### Revue de code
Bloquant : aucun. Important : aucun.

Mineur, conséquences de la page redemandée au serveur ; rien à corriger avant la fusion :
1. **Réseau lent** : au retour, l'adresse change mais l'écran d'avant reste affiché jusqu'à la réponse, sans barre de chargement (mesuré avec 3 s d'attente). Avant, l'affichage était immédiat, avec l'ancienne valeur. La barre ne suit que les liens (`navigation-progress.tsx`).
2. **Défilement** : au retour sur « Vos créneaux », la page repart du haut ; avant, elle gardait sa position (500 px, quatre navigateurs).
3. **Hors ligne** : au retour, « Pas de connexion internet », puis l'écran s'ouvre seul avec la bonne valeur quand le réseau revient (Chromium, service worker actif). Avant, l'écran s'affichait avec l'ancienne valeur. Service worker bloqué, WebKit reste sur les Réglages ; WebKit avec service worker non mesuré.
4. **Prochaines versions de Next.js** : le jour où `revalidatePath` n'oubliera que l'adresse nommée, enregistrer le nom sur P11 ne rafraîchira plus P2, ni les créneaux d'une adresse l'autre. À revoir à la montée de version ; aucun test ne le verrait.

### Tests ajoutés par la QA
Dans `retour-apres-enregistrement.spec.ts`, quatre navigateurs : enregistrement coupé après un retour ; mise en route complète ; P2 avec codes suspendus ; numéro du client.

### Non vérifié
- Appareil réel, suite e2e complète (CI).
- Fusion avec le `develop` du moment : la branche n'est plus à jour depuis l'arrivée du 059-m. Aucun conflit d'après `git merge-tree`.
- P2 avec preuve par e-mail (compte ouvert par WhatsApp) : lecture du code seulement.

### Avis PO sur les remarques mineures (2026-12-28) : acceptées pour la première version
1. Réseau lent, écran d'avant affiché jusqu'à la réponse : accepté, une valeur juste un peu plus tard vaut mieux qu'une valeur fausse tout de suite.
2. « Vos créneaux » repart du haut de la page : accepté, rien n'est perdu.
3. Hors ligne, « Pas de connexion internet » puis l'écran se rouvre seul : accepté.
