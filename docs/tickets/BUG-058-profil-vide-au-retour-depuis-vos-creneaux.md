# BUG-058 — Mise en route : au retour du navigateur depuis « Vos créneaux », « Votre profil » est vide, et ce qui est retapé est perdu sans message

- **Statut** : à corriger, une fois le comportement attendu tranché par le PO
- **Gravité** : majeure (une correction faite pendant la mise en route est perdue en silence, et l'étape « Vos créneaux » est sautée ; ce qui est déjà en base reste intact)
- **Trouvé le** : 28/12/2026, par le développeur du BUG-057 ; reproduit par sa QA
- **Tickets liés** : 009 (P2, CA6), 010 (P3), 040-a (preuve du numéro, CA5), BUG-057
- **Branche** : `fix/BUG-058-profil-vide-au-retour-depuis-vos-creneaux`

## Étapes pour reproduire
1. Créer un compte. Sur « Votre profil » (P2), taper « Nadia Tasi » (faute de frappe), un métier et un numéro, puis « Continuer » : « Vos créneaux » (P3) s'ouvre.
2. Faire « retour » avec le navigateur ou le téléphone, pas avec le lien « Retour » de l'écran.
3. Retaper le profil avec « Nadia Tazi », un autre métier et un autre numéro, puis « Continuer ».

## Attendu
**À trancher par le PO.** Dans tous les cas, une saisie n'est jamais perdue sans le dire.

| Option | Au retour depuis P3 | Pour | Contre |
|---|---|---|---|
| **A (conseillée par la QA)** | P2 rempli avec ce qui est enregistré, modifiable ; « Continuer » enregistre et mène à P3 | même résultat que le lien « Retour » de P3 ; la faute se corrige sur place | la garde de P2 doit accepter un profil complet tant que la mise en route n'est pas finie |
| B | l'agenda | aucun champ vide, correction très courte | P3 est sautée ; le professionnel ne peut pas corriger sur place |
| C | P3 de nouveau | la mise en route continue | le retour semble sans effet ; pour corriger, il faut trouver le lien « Retour » |

Second cas, à trancher aussi : P2 ouvert une seule fois pour prouver un numéro déclaré (`?retour=`). La mise en route est déjà finie : la QA conseille de rouvrir la page demandée au départ.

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

## Tests

## Comment tester
- Test ciblé : `pnpm test:e2e retour-apres-enregistrement`
- Sur l'appareil de test : les trois étapes ci-dessus, avec le geste de retour du téléphone.

## Fichiers modifiés

## Revue + QA
