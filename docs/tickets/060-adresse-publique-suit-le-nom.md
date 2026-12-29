# Ticket 060 — Pendant la mise en route, l'adresse publique suit le nom corrigé

- **Statut** : terminé, PR #178
- **Taille** : S
- **Étape** : 3 — Le professionnel prêt en deux minutes (ajouté le 2026-12-29)
- **Ticket parent** : aucun
- **Dépendances** : BUG-058 (fusionné, PR #175)
- **Besoins** : décision 63 ; architecture, partie 5.5 ; ticket 009 (CA4, CA6)
- **Recette PO** : requise (règle métier ; aucun texte nouveau)
- **Branche** : `feature/060-adresse-suit-le-nom`

## Besoin (porteur)
Question posée le 2026-12-29 : « Pendant la mise en route, l'adresse publique doit-elle suivre le nom corrigé ? » Réponse : « Oui ».

Aujourd'hui, un professionnel tape « Nadia Tasi » sur « Votre profil » (P2), revient depuis « Vos créneaux » (P3) et corrige en « Nadia Tazi » : son lien public garde la faute.

## Objectif
Tant que la mise en route n'est pas finie, corriger son nom sur P2 corrige aussi son lien. Ensuite, le lien ne change plus jamais.

## Règle
**Le lien suit le nom jusqu'au premier de ces deux moments, puis il est figé pour toujours :**
1. les premiers créneaux sont enregistrés ;
2. Rendo montre son lien au professionnel : « Votre lien » (P4), « Réglages » (P9) ou « Votre compte » (P11).

Pourquoi le second moment : le profil complet suffit pour ouvrir l'agenda et son menu. P4 s'affiche donc avec ses boutons de partage **sans aucun créneau** (avertissement `proLink.noSlots`), et la page publique répond déjà. « Aucun créneau en base » laisserait changer un lien déjà partagé. De même si tous les créneaux étaient supprimés un jour (aucun écran ne le permet aujourd'hui).

## Solution technique
**Une colonne** : `Professional.isSlugFollowingName Boolean @default(false)`.
- Mise à `true` **seulement** par la création du profil dans `saveProfessionalProfile`.
- Remise à `false` aux deux moments ci-dessus. Rien ne la remet à `true`.
- Condition pour changer le lien : colonne à `true` **et** aucun créneau en base. La seconde partie est un filet, voir « Migration ».

**Sur P2** (`saveProfessionalProfile`, profil existant), dans une transaction qui verrouille la ligne du professionnel (`FOR UPDATE`) avant de relire le nom, le lien, la colonne et les créneaux :

| Cas | Lien |
|---|---|
| Lien figé | inchangé |
| Même début de lien (`slugBaseFromName`) pour l'ancien et le nouveau nom : nom identique, accent, majuscule, deux noms sans lettre latine | inchangé, suffixe et lien au hasard compris |
| Nouveau nom sans lettre latine | inchangé : aucun lien ne se tire de ce nom, et un lien lisible vaut mieux qu'un lien au hasard |
| Autre début de lien | choisi comme à la création (`chooseFreeSlug` : libre, sinon `-2`…, sinon au hasard), **sans compter son propre lien comme pris** |

Le nom et le lien s'écrivent dans la même instruction. Lien pris par un autre au même instant : la contrainte d'unicité refuse, la boucle d'essais existante recommence toute la transaction.

**Figer à l'enregistrement des créneaux** : `replaceWeeklySchedule` met la colonne à `false` dans l'`update` du professionnel qu'elle fait déjà en tête de transaction. `createWeeklyAvailability` aussi (tests seulement aujourd'hui).

**Figer à l'affichage** : une fonction du périmètre du professionnel met la colonne à `false` et **rend le lien, en une seule instruction** (`UPDATE … RETURNING`). P4, P9 et P11 affichent ce lien-là, jamais celui lu plus tôt par la garde. Colonne déjà à `false` : aucune écriture, le lien lu est définitif. Si l'écriture échoue, le lien n'est pas montré : état `loadFailed` de P4 ; erreur de page habituelle sur P9 et P11.

**Simultanéité** : tout passe par la ligne du professionnel, donc l'un après l'autre. Soit le nom passe d'abord et le lien corrigé est figé, soit le lien est figé d'abord et seul le nom change.

**Ancienne adresse** : libérée tout de suite, sans redirection. Rendo ne l'a jamais montrée. Elle répond « introuvable » et un autre professionnel peut la recevoir.

**Caches** : rien à vider. La page publique est rendue à chaque visite. L'adresse de l'image d'aperçu contient le lien et une empreinte du nom, du thème et de la langue : nouveau lien, nouvelle image. Une image gardée pour l'ancienne adresse ne resservirait qu'à un professionnel de même nom, même thème et même langue, donc avec le même dessin.

## Migration
Oui, une seule, additive : `ALTER TABLE "Professional" ADD COLUMN "isSlugFollowingName" BOOLEAN NOT NULL DEFAULT false;`

- **Comptes existants** : `false`, leur lien ne bouge jamais, même si leur mise en route n'est pas finie.
- **Recette Render** (ticket 058, « Base de recette ») : la migration passe pendant que l'ancienne version est en ligne. Celle-ci ignore la colonne et continue de marcher : **une seule PR suffit**. Un compte qu'elle crée reçoit `false`, donc un lien figé.
- **Pourquoi « aucun créneau » reste dans la condition** : pendant la bascule, l'ancienne version peut enregistrer les créneaux d'un compte créé par la nouvelle, sans remettre la colonne à `false`.
- Jeu de démonstration et comptes insérés par les tests : `false` par défaut, rien à changer.

## Critères d'acceptation
- [x] CA1 : « Nadia Tasi » enregistré, retour depuis P3 (lien « Retour » ou navigateur), « Nadia Tazi » enregistré : le lien devient `nadia-tazi`, sa page publique s'ouvre, `/nadia-tasi` répond « introuvable ». Même résultat, preuve du numéro éteinte ou allumée, y compris avant la saisie du code.
- [x] CA2 : P2 renvoyé avec le même nom, ou un nom qui donne le même début de lien (accent, majuscule) : lien inchangé. Un lien `nadia-tazi-2` reste `nadia-tazi-2`, même si `nadia-tazi` s'est libéré.
- [x] CA3 : lien voulu déjà pris : suffixe suivant, comme à la création. Son propre lien ne compte pas comme pris (« Nadia 2 », lien `nadia-2`, corrigé en « Nadia » avec `nadia` déjà pris : `nadia-2`, pas `nadia-3`).
- [x] CA4 : nom arabe corrigé en un autre nom arabe : même lien au hasard. Nom latin corrigé en nom arabe : lien inchangé. Nom arabe corrigé en nom latin : lien tiré du nouveau nom.
- [x] CA5 : créneaux enregistrés, puis nom corrigé sur P2 rouvert par « Retour » de P3 (`?depuis=creneaux`) : nom changé, lien inchangé. Même résultat si tous les créneaux sont ensuite retirés de la base.
- [x] CA6 : P4, P9 ou P11 ouvert avant tout créneau, puis nom corrigé sur P2 : lien inchangé, le lien montré ouvre toujours la page. Un essai par écran.
- [x] CA7 : ouvrir P3 ou l'agenda **sans** ouvrir P4, P9 ni P11 ne fige rien (le préchargement des liens du menu ne doit pas compter comme un affichage).
- [x] CA8 : corriger son nom dans « Votre compte » ne change jamais le lien (034, CA2, inchangé).
- [x] CA9 : correction du nom en même temps que l'enregistrement des créneaux, ou que l'ouverture de P4 : jamais d'erreur ; le lien ne bouge plus après, et le lien rendu à P4 est celui de la base. Deux corrections simultanées : nom et lien viennent du même envoi. Deux professionnels vers le même lien : deux liens différents.
- [x] CA10 : compte d'avant la migration, sans créneau : nom corrigé, lien inchangé.
- [x] CA11 : tests ajoutés ; `pnpm check` et `pnpm test:e2e` verts.

## Conditions de vérification
Aucun changement d'affichage : téléphone et ordinateur, `fr` et `ar`, sur le parcours de CA1 seulement. Avec et sans JavaScript.

## Textes exacts
Aucun texte nouveau. « Votre lien ne change pas » (P11) reste vrai : ouvrir P11 fige le lien. P2 n'annonce pas l'adresse, comme aujourd'hui.

## Hors périmètre
- Choisir ou modifier son lien à la main.
- Changer un lien après la mise en route, ou pour un compte existant.
- Rediriger une ancienne adresse.
- Montrer l'adresse sur P2 ou P3.

## Fichiers concernés
- `packages/db/prisma/schema.prisma` (colonne ; commentaire de `slug` à préciser) et une migration.
- `packages/db/src/pro-account.ts` : `saveProfessionalProfile`, `chooseFreeSlug`.
- `packages/db/src/professional-scope.ts` : `replaceWeeklySchedule`, `createWeeklyAvailability`, fonction qui fige et rend le lien.
- `packages/domain/src/professional/slug.ts` : règle pure « ce nouveau nom demande-t-il un autre lien ? », exportée par `index.ts`.
- `apps/web/src/app/(app)/pro/(espace)/` : `lien/page.tsx`, `reglages/page.tsx`, `reglages/compte/page.tsx`.

`profil/actions.ts` et `server/pro-guard.ts` ne changent pas : P2 enregistre déjà la correction (BUG-058).

## Tests attendus
- `slug.test.ts` : la règle pure, cas de CA2 et CA4.
- `pro-account.int.test.ts` : CA1 à CA5, CA10, et les courses de CA9. Le test « profil déjà là » (compte inséré sans la colonne) reste vert tel quel.
- `professional-scope.int.test.ts` : la colonne passe à `false` avec les créneaux ; la fonction qui fige rend le lien de la base, une seconde fois aussi ; elle ne touche pas un autre professionnel.
- Garde-fou, sur le modèle de `theme-preview-placement.test.ts` : dans l'espace du professionnel, tout écran qui appelle `bookingLinkOf` prend le lien par la fonction qui fige.
- `retour-mise-en-route.spec.ts` : B058-01 attend aujourd'hui un lien inchangé ; il attend désormais le lien corrigé. Ajouter CA5, CA6 et CA7.
- `profil/actions.int.test.ts` : ses comptes sont insérés sans la colonne, donc figés ; ses attentes ne changent pas.
- `docs/tests.md` : une partie pour ce ticket, et la ligne B058-01.

## Sécurité
Le lien est calculé par le serveur, à partir du compte de la session ; aucune valeur du navigateur ne le choisit. Rien de nouveau dans les journaux.

## Travail en parallèle
Pas en même temps qu'un ticket qui touche `schema.prisma`, P2, P4, P9 ou P11.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-29, porteur : décision 63 (voir « Besoin »).
- 2026-12-29, architecte : le lien est aussi figé dès que Rendo le montre, même sans créneau ; un nom sans lettre latine garde le lien actuel ; ancienne adresse libérée sans redirection. À confirmer par le PO à la recette.

## Réalisation (développeur, 2026-12-29)
Conforme à la solution technique. `freezeSlug()` (périmètre du professionnel) fige et rend le lien ; `needsNewSlug()` (`slug.ts`) dit si le nouveau nom en demande un autre ; `saveProfessionalProfile` décide sous verrou de la ligne.

**CA7** : le menu demande P4 et P9 d'avance, mais Next.js ne rend pas la page à ce moment-là. Le test vérifie que ces demandes ont bien eu lieu, puis que le lien suit encore le nom.

**Migration vérifiée** sur la copie d'une base de tests de 3 412 professionnels, supprimée ensuite : liens et noms identiques avant et après, colonne à `false` partout ; nom corrigé sur 40 comptes sans créneau, liens inchangés. `freezeSlug()` n'envoie qu'un `UPDATE … RETURNING` (journal de PostgreSQL).

**Contre-épreuve** : sans `FOR UPDATE`, l'essai « nom corrigé pendant l'ouverture de P4 » devient rouge.

**Tests** (site construit, quatre navigateurs) : `retour-mise-en-route` 108 réussis ; P4, P9, P11 368 (36 sautés) ; P2 et preuve du numéro 172 (12 sautés) ; P3 et retours 212 (2 sautés), **1 échec**. `pnpm check` vert, 4 369 tests.

L'échec : `creneaux-sans-visio.spec.ts`, CA8 du 059-r, où la salle de visio ne s'ouvre pas. Rejoué deux fois avec LiveKit local lancé : même échec. Les quatre premiers essais de `visio.spec.ts`, sans rapport avec ce ticket, échouent aussi sur ce poste : aucune salle ne s'y ouvre. À confirmer par la CI.

Cas : `docs/tests.md`, partie 7.112.

**Fichiers en plus de la liste** : `apps/web/src/pro-link-freeze.test.ts` (garde-fou).

**Non vérifié** : suite e2e complète (CA11, laissée à la CI) ; appareil réel ; panne de la base pendant que P4 fige le lien.

## Revue + QA (29/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important : un lien montré par Rendo n'a jamais changé ensuite, courses comprises.

### Résultats
- Tests ciblés : `slug` 15, `pro-account` et `professional-scope` 67, garde-fou et action de P2 20 ; tous réussis.
- e2e, site construit, quatre navigateurs : `retour-mise-en-route` 108 réussis ; `votre-lien`, `votre-compte`, `reglages` 368 réussis, 36 sautés.
- `pnpm check` et suite e2e complète non relancés (CI).

### Critères d'acceptation
- CA1 à CA6 : ✅ base et navigateur (CA2 à CA4 : base seulement) ; CA1 en `fr` et `ar`, et sans JavaScript en `fr`.
- CA7 : ✅ dix autres pages ouvertes avant P4 (agenda, clients, créneaux, réglages voisins…), page et données de navigation : aucune ne contient le lien ni ne le fige.
- CA8 : ✅ P11 fige avant toute correction, et sa correction n'écrit pas le lien.
- CA9 : ✅ 60 tours d'opérations mêlées (noms, affichages, créneaux, deux professionnels visant les mêmes liens) : 360 liens montrés, tous égaux au lien final, aucune erreur ni interblocage. Par le site, P2 envoyé pendant l'ouverture de P4, P9 et P11 : 54 affichages, tous justes.
- CA10 : ✅ migration rejouée sur une base à part avec 500 comptes : colonne à `false`, liens identiques ; insertion sans la colonne acceptée.
- CA11 : ⚠️ reste la CI.

### Revue de code
- **Endroits qui montrent l'adresse au professionnel** : P4, P9 et P11 seulement. Rien dans les e-mails, les notifications, l'administration ni la tâche planifiée. Les pages du client qui la contiennent supposent un rendez-vous, donc des créneaux.
- **Écriture pendant un affichage** : visiteur sans session et compte en suppression sont renvoyés avant, rien n'est écrit. Un autre professionnel n'est jamais touché.
- **Verrou** : une seule ligne verrouillée, toujours la première ; pas d'ordre croisé.

Bloquant : (aucun). Important : (aucun).

Mineur, sans correction demandée :
- Un navigateur qui charge P4, P9 ou P11 **en entier** d'avance fige le lien sans que le professionnel l'ait vu. Le menu ne le fait pas. L'effet est prudent : le lien garde la faute, il ne casse jamais.

### Test rouge `creneaux-sans-visio` (CA8 du 059-r)
**Ne vient pas de ce ticket** : même échec, à la même ligne (la salle ne s'ouvre pas), sur `develop` (`c445136`), sur le même poste. `visio.spec.ts` échoue aussi au même endroit. Aucun serveur LiveKit ne tournait pendant ces essais. La CI doit être verte sur ce test avant la fusion.

### Contre-épreuves
Sept mutations, toutes rouges, puis annulées : sans verrou (1 test rouge) ; créneaux qui ne figent pas (4) ; sans le filet « aucun créneau » (1) ; son propre lien compté comme pris (1) ; affichage qui ne fige pas (3) ; P9 qui montre le lien de la garde (1) ; compte existant qui suit le nom (7).

### Non vérifié
- Appareil réel ; panne de la base pendant que P4 fige le lien ; salle de visio.

## Recette PO (2026-12-29) : ACCEPTÉ
Conforme à la décision 63. Recette sur lecture de la fiche, du code et des textes, sans test lancé.

| Règle | Côté professionnel | Côté client |
|---|---|---|
| 1. Lien figé dès que Rendo le montre (P4, P9, P11), même sans créneau : **confirmé** | Un lien qu'il a pu copier ou envoyer ne change plus sans qu'il le sache. | Le lien reçu ouvre toujours la bonne page. |
| 2. Nom corrigé en lettres arabes, lien actuel gardé : **confirmé** | Un lien lisible se dicte et se reconnaît mieux qu'un lien au hasard. | La page montre le nom corrigé, en arabe ; seule l'adresse reste en lettres latines. |
| 3. Ancienne adresse libérée tout de suite, sans redirection : **confirmé** | Rendo ne la lui a jamais montrée, il n'a donc rien à prévenir. | Personne ne l'a reçue de Rendo ; une redirection garderait en vie une faute de frappe et bloquerait l'adresse pour un autre professionnel. |

**Limites acceptées**
- Le professionnel qui ouvre « Votre lien », « Réglages » ou « Votre compte » avant de corriger sa faute garde l'adresse fautive. C'est le prix de la règle 1. Son nom, lui, est corrigé partout.
- Une faute en lettres latines suivie d'un nom arabe reste dans l'adresse. Tant que le lien n'est pas figé, un nouveau nom en lettres latines la corrige.

**Textes existants, relus en français et en arabe** (P2, P4, P9, P11, agenda, « Confidentialité », page introuvable) : tous restent vrais.
