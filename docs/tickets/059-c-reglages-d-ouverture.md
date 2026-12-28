# Ticket 059-c — Réglages d'ouverture de l'abonnement et de l'administration

- **Statut** : à faire
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : aucune (besoin 10 et ADR 010 validés)
- **Besoins** : 10.4, US-A9 ; ADR 010, parties 4 et 7
- **Recette PO** : sans objet
- **Branche** : `feature/059-c-reglages-abonnement`

## Objectif
Le site et la tâche savent, par la même fonction, si l'abonnement est ouvert et, sinon, ce qui manque.

## Critères d'acceptation
- [ ] CA1 : `readSubscriptionSettings(environnement, aujourd'hui)` rend : ouvert, avec date, prix et consignes ; ou pas ouvert, avec la liste des réglages manquants ou illisibles. Date future : pas ouvert, rien ne manque.
- [ ] CA2 : les cinq réglages sont `SUBSCRIPTION_STARTS_ON` (`AAAA-MM-JJ`, date réelle), `SUBSCRIPTION_MONTHLY_PRICE_CENTIMES` et `SUBSCRIPTION_YEARLY_PRICE_CENTIMES` (entiers positifs), `SUBSCRIPTION_INSTRUCTIONS_FR` et `_AR` (non vides).
- [ ] CA3 : une valeur illisible n'arrête ni le site ni la tâche. Elle est nommée au journal, **sans sa valeur**.
- [ ] CA4 : `readAdminSettings` : adresse de l'administrateur (`ADMIN_EMAIL`, comparée sans majuscules ni espaces autour, ou `null`) et mise en place permise (`ADMIN_SETUP_ALLOWED` égal à `true`). Avertissement au journal tant que la mise en place est permise.
- [ ] CA5 : production, abonnement ouvert et `EMAIL_MODE` différent de `real` pour la tâche : les rappels WhatsApp partent quand même ; la partie « e-mails d'abonnement » échouera de façon visible (059-h).
- [ ] CA6 : les réglages sont déclarés dans `render.production.yaml` (site et tâche) et `render.yaml`, en `sync: false`, et dans `.env.example`, sans valeur. La tâche reçoit aussi `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY`, `CONTACT_EMAIL` et `SITE_URL`.
- [ ] CA7 : `docs/deploiement.md` dit : quoi saisir, sur quels services ; ne plus changer la date une fois passée ; ne jamais la poser dans le passé ; retirer `ADMIN_SETUP_ALLOWED` après usage. Saisie de consignes sur plusieurs lignes chez Render vérifiée dans sa documentation, avec la date.
- [ ] CA8 : aucun réglage posé : comportement du site et de la tâche inchangé ; `pnpm check` vert.

**Complément « formules » (décision 59) et retour de QA, avant la fusion**
- [ ] CA9 : quatre prix remplacent les deux de CA2, qui passe donc à **sept réglages** : `SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES`. Un seul absent ou illisible : abonnement fermé, réglage nommé. Les anciens noms disparaissent partout (code, `render*.yaml`, `.env.example`, `docs/deploiement.md`, tests).
- [ ] CA10 : ouvert, la fonction rend les prix rangés par formule (`WITHOUT_VIDEO`, `WITH_VIDEO`) puis par durée (1 ou 12 mois). Pas encore ouvert, elle rend de même les prix lisibles, et `null` pour les autres : le 059-k les affiche avant l'ouverture. Aucun autre appelant ne s'en sert.
- [ ] CA11 : `MAX_SUBSCRIPTION_AMOUNT_CENTIMES` = 10 000 000 (100 000 DH), exportée par `domain`. Un prix au-delà est illisible. Testé à la borne et juste après.
- [ ] CA12 : `docs/deploiement.md` dit que les prix se saisissent en centimes et se contrôlent ensuite, en DH, dans l'administration.

## Fichiers concernés
- Nouveau : `packages/domain/src/subscription/subscription-settings.ts` et son test (reçoit des chaînes, ne lit pas l'environnement) ; `packages/domain/src/index.ts`
- Nouveaux : `apps/web/src/server/subscription-config.ts`, `apps/web/src/server/admin-config.ts`, `apps/jobs/src/subscription-config.ts`, avec leurs tests
- `render.yaml`, `render.production.yaml`, `tests/render-blueprint.test.ts`, `tests/render-production-blueprint.test.ts`
- `.env.example`, `docs/deploiement.md`
- `apps/web/src/server/production-config.ts` n'importe pas `@rdv/*` : ne pas y dupliquer la lecture.

## Tests attendus
Chaque réglage absent, vide, illisible ; plusieurs à la fois ; veille, jour et lendemain de l'ouverture ; aucune valeur dans les messages.

## Sécurité
Les consignes de paiement et l'adresse de l'administrateur n'apparaissent ni dans le dépôt, ni dans un journal, ni dans un message d'erreur.

## Changement visible
Non. Aucune capture. La fusion peut relancer une construction de la recette.

## Travail en parallèle
Avec 059-a et 059-b. Seul point commun : une ligne d'export dans `packages/domain/src/index.ts`.

## Textes exacts
Aucun.

## Hors périmètre
Afficher ce qui manque (059-k) ; saisir les vraies valeurs (059-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : une valeur illisible ferme l'abonnement au lieu d'arrêter le site. Une faute de frappe ne doit ni suspendre un professionnel ni couper le service.
- 2026-12-28, architecte : les quatre prix entrent ici, pas dans une fiche à part. Fusionner d'abord deux prix obligerait à renommer aussitôt des réglages déclarés à cinq endroits. La QA ne repasse que sur la différence.
- 2026-12-28, QA puis architecte : un prix saisi en dirhams au lieu de centimes reste lisible, aucune borne ne le détecte sûrement. Parade : affichage en DH (059-k) et contrôle (059-z).
