# Ticket 059-o — Inscription, suppression du compte et « Confidentialité »

- **Statut** : en cours
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-e ; maquettes validées
- **Besoins** : US-P1 ; besoin 10.8 (suppression) et 10.9 (point 3)
- **Recette PO** : requise
- **Branche** : `feature/059-o-inscription-confidentialite`

## Objectif
Les pages existantes disent la vérité sur l'abonnement, et n'en parlent pas tant qu'il n'est pas réglé.

## Critères d'acceptation
- [ ] CA1 : abonnement ouvert : `proLogin.trialNotice` sur la page de connexion du professionnel, sans prix ni lien. Aucune étape ni champ de plus à l'inscription.
- [ ] CA2 : suppression du compte (P11) : `proAccount.deleteConfirm.subscription` seulement si l'état est actif.
- [ ] CA3 : page « Confidentialité », en français et en arabe : les lignes de l'avis PO, partie 6, **dès que les sept réglages sont complets, même si la date d'ouverture est à venir** ; date de mise à jour changée avec elles. Cette page lit les réglages à la construction du site : sans cela, elle ne changerait pas le jour de l'ouverture.
- [ ] CA4 : réglages absents : les trois pages sont identiques à aujourd'hui.
- [ ] CA5 : `docs/play-store/securite-des-donnees.md` relu : ce que l'appli demande et ce qu'elle garde sur les paiements. Le porteur saisit lui-même dans la Play Console.
- [ ] CA6 : page de présentation inchangée.
- [ ] CA7 : suite complète verte ; captures validées par le porteur.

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
- [ ] Français et arabe, téléphone et ordinateur, police à 200 %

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
