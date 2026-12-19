# Ticket 055 — Un seul formulaire « adresse puis code e-mail »

- **Statut** : en cours
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : aucun (suite de la revue + QA et de la recette PO du 027-e)
- **Dépendances** : 027-d et 027-e fusionnés dans `develop`
- **Besoins** : trois règles de conception (`CLAUDE.md`) ; maquette C7 validée (« même composant » pour l'ajout du numéro et de l'adresse) ; architecte, 2026-12-19 (fiche 027-e, « Décisions »)
- **Recette PO** : sans objet (aucun texte ni comportement visible ne change), sauf écart constaté par la QA
- **Branche** : `feature/055-formulaire-code-email-commun`

## Besoin (porteur)
Aucun besoin nouveau. Suite de la revue + QA du 027-e (19/12/2026) : `client-account/add-email-form.tsx` (027-e) est une copie à 90 % de `auth-code/email-code-form.tsx` (027-d). Deux copies de la logique « double appui, hors ligne, focus » finiront par diverger : le même geste (saisir une adresse, puis le code reçu) se comporterait alors différemment selon l'écran.

## Objectif
Un seul composant sert à C6 (entrée par e-mail, 027-d) et au sous-écran « Ajouter votre adresse e-mail » (027-e) ; il pourra servir au 040-b (P2, professionnel entré par WhatsApp) sans nouvelle copie.

## Critères d'acceptation
- [ ] CA1 : `AddEmailForm` repose sur le composant de `auth-code/email-code-form.tsx` (ou les deux sur un composant commun) ; plus de copie de la logique double appui, hors ligne (`useSendFailureSafeAction`), focus sur le titre du second temps.
- [ ] CA2 : comportement et textes **inchangés** sur C6 et sur `/mes-rendez-vous/ajouter-adresse`, en fr et en ar (mêmes clés `authCode.*` et `clientAccount.addEmail.*`) ; marche toujours sans JavaScript.
- [ ] CA3 : tests existants (unitaires, Playwright `ajouter-adresse`, `compte-client-email`, `compte-client-connexion`, Chromium et WebKit, axe) verts sans changer leurs attentes ; suite complète verte.
- [ ] CA4 : captures avant/après identiques sur les deux écrans (téléphone, 320 px à 200 %, fr et ar) ; une différence visible est signalée au PO avant la PR.

## Conditions de vérification
- [ ] Thème clair et thème sombre (sans objet : identité du produit)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, qui passe à sa messagerie pour lire le code

## Textes exacts
Aucun texte nouveau : les clés existantes sont reprises telles quelles.

## Hors périmètre
- Le formulaire du numéro WhatsApp (027-d, ajout du numéro) : ne le toucher que si la mise en commun le demande, sans changer son comportement.
- Le texte de l'e-mail du code d'ajout d'adresse (`email.addEmailCode.*`) : reporté au 027-z (recette PO du 027-e).

## Questions au porteur
Aucune.

## Décisions
- 19/12/2026, PO (recette du 027-e) : ticket créé à la demande de la revue + QA du 027-e ; ne bloque ni la fusion du 027-e ni le 027-z ; à faire de préférence avant le 040-b, qui aurait sinon une troisième copie.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé :
3. Sur l'appareil de test :

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
