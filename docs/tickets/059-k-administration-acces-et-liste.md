# Ticket 059-k — Administration : code de vérification et liste des professionnels

- **Statut** : à faire
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-f, 059-g ; maquettes validées
- **Besoins** : US-A1, US-A2, US-A9
- **Recette PO** : requise
- **Branche** : `feature/059-k-admin-liste`

## Objectif
Le porteur entre dans son administration avec un code et voit tous les professionnels et leur état.

## Critères d'acceptation
- [ ] CA1 : A1 `/admin/verification` : saisir un code ou un code de secours. Si la mise en place est permise : clé à recopier, lien `otpauth://`, codes de secours montrés une fois. Second facteur absent et mise en place non permise : `admin.setup.notAllowed`, sans champ. Bouton « Continuer ».
- [ ] CA2 : A2 `/admin` : nom, état en un mot, échéance (absente avant l'ouverture et pour un compte en suppression), date de suspension pendant la grâce ; ordre de US-A1, par nom avant l'ouverture ; un compte sans profil enregistré n'apparaît pas ; textes `admin.list.*` et `admin.status.*`. État jamais indiqué par la couleur seule.
- [ ] CA3 : recherche dans un seul champ, sur la liste chargée : nom, e-mail, numéro ; sans majuscules ni accents ; « 06… » et « +212 6… », avec ou sans espaces. Rien dans l'adresse de la page.
- [ ] CA4 : en tête : abonnement ouvert depuis telle date, ou pas ouvert et ce qui manque (noms en français, sans aucune valeur). Tout est réglé et la date est à venir : `admin.opening.scheduled`.
- [ ] CA5 : liste vide et recherche sans résultat ont leur texte.
- [ ] CA6 : visiteur, client, autre professionnel, ou `ADMIN_EMAIL` absent : « introuvable », même page et même code que toute adresse inconnue, pour toutes les adresses sous `/admin`.
- [ ] CA7 : pages `noindex` et `private, no-store`, absentes du plan du site ; aucun lien vers elles ailleurs dans le site.
- [ ] CA8 : un test parcourt `app/**/admin` et échoue si une page ou une action n'appelle pas `requireAdmin`, ou si `forAdmin` est utilisé ailleurs.
- [ ] CA9 : aucune donnée de client dans la réponse du serveur.
- [ ] CA10 : suite complète verte ; captures téléphone et ordinateur, en français, validées par le porteur.

## Fichiers concernés
- Nouveaux : `apps/web/src/app/(app)/(produit)/admin/` (mise en page, `page.tsx`, `verification/`), `apps/web/src/admin/` (textes en français, vue de la liste, recherche), `apps/web/src/admin-guard-placement.test.ts`
- `packages/domain/src/professional/pro-mobile.ts` : à réutiliser pour le numéro
- `e2e/tests/administration.spec.ts`, `captures-059k.spec.ts`, une aide `e2e/tests/helpers/admin-login.ts` (nouveaux) ; `e2e/playwright.config.ts` si un réglage est à poser
- « admin » est déjà un lien réservé (`packages/domain/src/professional/slug.ts`)

## Tests attendus
Parcours complet : connexion, mise en place, code, liste. Accès expiré. Chaque refus de CA6.

## Sécurité
Captures avec des comptes fictifs. Ni clé, ni code de secours sur une capture.

## Conditions de vérification
- [ ] Identité du produit ; téléphone et ordinateur
- [ ] Police à 200 %, clavier
- [ ] Longue liste, nom très long

## Changement visible
Oui, au porteur seul, une fois `ADMIN_EMAIL` posé. Captures obligatoires.

## Travail en parallèle
Avec 059-i et 059-j. Aucun fichier commun.

## Textes exacts
Avis PO, parties 7 et 7.1 (A1 : T1 à T8).

## Hors périmètre
Fiche (059-l), filtres, export, statistiques de revenus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : textes de l'administration en français, hors de `packages/i18n` (chaque clé y existe dans les deux langues).
