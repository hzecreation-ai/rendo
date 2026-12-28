# Ticket 059-c — Réglages d'ouverture de l'abonnement et de l'administration

- **Statut** : revue + QA verte, à fusionner
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : aucune (besoin 10 et ADR 010 validés)
- **Besoins** : 10.4, US-A9 ; ADR 010, parties 4 et 7
- **Recette PO** : sans objet
- **Branche** : `feature/059-c-reglages-abonnement`

## Objectif
Le site et la tâche savent, par la même fonction, si l'abonnement est ouvert et, sinon, ce qui manque.

## Critères d'acceptation
- [x] CA1 : `readSubscriptionSettings(environnement, aujourd'hui)` rend : ouvert, avec date, prix et consignes ; ou pas ouvert, avec la liste des réglages manquants ou illisibles. Date future : pas ouvert, rien ne manque.
- [x] CA2 : les cinq réglages sont `SUBSCRIPTION_STARTS_ON` (`AAAA-MM-JJ`, date réelle), `SUBSCRIPTION_MONTHLY_PRICE_CENTIMES` et `SUBSCRIPTION_YEARLY_PRICE_CENTIMES` (entiers positifs), `SUBSCRIPTION_INSTRUCTIONS_FR` et `_AR` (non vides).
- [x] CA3 : une valeur illisible n'arrête ni le site ni la tâche. Elle est nommée au journal, **sans sa valeur**.
- [x] CA4 : `readAdminSettings` : adresse de l'administrateur (`ADMIN_EMAIL`, comparée sans majuscules ni espaces autour, ou `null`) et mise en place permise (`ADMIN_SETUP_ALLOWED` égal à `true`). Avertissement au journal tant que la mise en place est permise.
- [x] CA5 : production, abonnement ouvert et `EMAIL_MODE` différent de `real` pour la tâche : les rappels WhatsApp partent quand même ; la partie « e-mails d'abonnement » échouera de façon visible (059-h).
- [ ] CA6 (**reste `.env.example`**, voir « Réalisation ») : les réglages sont déclarés dans `render.production.yaml` (site et tâche) et `render.yaml`, en `sync: false`, et dans `.env.example`, sans valeur. Précision du 2026-12-28 : `ADMIN_EMAIL` et `ADMIN_SETUP_ALLOWED` sur le **site seulement**, la tâche ne s'en sert pas (accepté). La tâche reçoit aussi `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY`, `CONTACT_EMAIL` et `SITE_URL`.
- [x] CA7 : `docs/deploiement.md` dit : quoi saisir, sur quels services ; ne plus changer la date une fois passée ; ne jamais la poser dans le passé ; retirer `ADMIN_SETUP_ALLOWED` après usage. Saisie de consignes sur plusieurs lignes chez Render vérifiée dans sa documentation, avec la date.
- [x] CA8 : aucun réglage posé : comportement du site et de la tâche inchangé ; `pnpm check` vert.

**Complément « formules » (décision 59) et retour de QA, avant la fusion**
- [ ] CA9 (**reste `.env.example`**, comme CA6) : quatre prix remplacent les deux de CA2, qui passe donc à **sept réglages** : `SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES`. Un seul absent ou illisible : abonnement fermé, réglage nommé. Les anciens noms disparaissent partout (code, `render*.yaml`, `.env.example`, `docs/deploiement.md`, tests).
- [x] CA10 : ouvert, la fonction rend les prix rangés par formule (`WITHOUT_VIDEO`, `WITH_VIDEO`) puis par durée (1 ou 12 mois). Pas encore ouvert, elle rend de même les prix lisibles, et `null` pour les autres : le 059-k les affiche avant l'ouverture. Aucun autre appelant ne s'en sert.
- [x] CA11 : `MAX_SUBSCRIPTION_AMOUNT_CENTIMES` = 10 000 000 (100 000 DH), exportée par `domain`. Un prix au-delà est illisible. Testé à la borne et juste après.
- [x] CA12 : `docs/deploiement.md` dit que les prix se saisissent en centimes et se contrôlent ensuite, en DH, dans l'administration.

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

## Réalisation (2026-12-28)
**Fait**
- `readSubscriptionSettings` (`@rdv/domain`) : lecture unique des réglages (cinq, puis sept avec le complément). Chaque problème est nommé `MISSING` (absent ou vide) ou `UNREADABLE`, sans valeur. Espaces autour ignorés ; dates admises de 2020 à 2099 (`parseAgendaDate`, réutilisée).
- `readSubscriptionConfig`, sur le site et dans la tâche : appelle cette fonction avec le jour du Maroc et écrit au journal chaque réglage illisible, une fois par processus. Un réglage seulement absent n'écrit rien.
- `readAdminSettings` et `isAdminEmail` (site). Une adresse mal écrite vaut `null` et se voit au journal, par le nom du réglage.
- Réglages déclarés dans les deux fichiers Render, tests des plans mis à jour, `docs/deploiement.md` (« Abonnement et administration »).

**Reste pour CA6 : `.env.example`, à poser par le porteur** (fichier hors des droits de l'agent). Lignes à ajouter (liste à jour des quatre prix, CA9) :

```
# Abonnement (ticket 059-c ; docs/deploiement.md, « Abonnement et administration »). Un seul absent = pas ouvert.
SUBSCRIPTION_STARTS_ON=
SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES=
SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES=
SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES=
SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES=
SUBSCRIPTION_INSTRUCTIONS_FR=
SUBSCRIPTION_INSTRUCTIONS_AR=
# Administration (ticket 059-c). Absente = pas d'administration.
ADMIN_EMAIL=
# `true` le temps de la mise en place du second facteur, puis à retirer.
ADMIN_SETUP_ALLOWED=
```

**Comment tester** : `pnpm --filter @rdv/domain test`, `pnpm --filter @rdv/web test admin-config`, `pnpm --filter @rdv/jobs test subscription-config`, `pnpm exec vitest run` (plans Render).
Résultat de `pnpm check` : vert, 3 299 tests. Pas d'e2e : rien n'est visible.

**Points d'attention pour la revue**
- Rien n'appelle encore ces fonctions : les avertissements au journal n'apparaîtront qu'avec les 059-e, 059-g et 059-h.
- `ADMIN_EMAIL` et `ADMIN_SETUP_ALLOWED` sont déclarés sur le site seulement : la tâche n'en a pas l'usage.
- Tâche de production : `EMAIL_MODE` et `SITE_URL` sont écrits en clair, comme sur le site ; le reste est en `sync: false`. En recette, le bloc de la tâche est toujours en commentaire : les réglages y sont ajoutés en commentaire.
- CA5 : `assertJobEnvironment` ne contrôle pas `EMAIL_MODE`, un test le fixe. L'échec visible des e-mails est à écrire au 059-h (CA9).
- Consignes sur plusieurs lignes : prises en charge d'après Render ; **pas essayé dans son écran**, à contrôler au 059-z.

### Complément « formules » (CA9 à CA12, 2026-12-28)
- Quatre prix à la place des deux : domaine, plans Render (site et tâche), `docs/deploiement.md`, tests. Les anciens noms ne restent que dans cette fiche (CA2 et texte de la QA).
- La lecture rend `pricesCentimes[formule][durée]` (`WITHOUT_VIDEO`, `WITH_VIDEO` ; 1 ou 12), ouvert ou non ; pas encore ouvert, un prix absent ou illisible vaut `null`.
- `domain` exporte aussi `SUBSCRIPTION_PLANS`, `SubscriptionPlan`, `SubscriptionPrices` et `MAX_SUBSCRIPTION_AMOUNT_CENTIMES`, à réutiliser au 059-q et au 059-m. La durée est écrite `1 | 12` : le type `SubscriptionMonths` vient du 059-a, pas encore fusionné ici.
- Tests de la QA gardés. La liste des prix mal écrits vaut maintenant pour les quatre prix ; ajoutés : la borne, un centime de plus, 2 147 483 648.
- `pnpm check` : vert, 3 308 tests.

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun réglage mal écrit n'ouvre l'abonnement ni n'arrête le site ou la tâche, et aucune valeur ne sort. CA6 reste ouvert pour `.env.example` seulement, à poser par le porteur.

### Suite complète
- `pnpm check` : vert, 3 303 tests, 0 échec (racine 182, domain 595, integrations 244, i18n 239, db 356, web 1 575, jobs 112), build compris.
- `pnpm test:e2e` : non lancé, rien n'est visible et aucune page n'appelle ces fonctions.

### Critères d'acceptation
- CA1, CA2 : ✅ `subscription-settings.test.ts` (absent, vide, illisible, plusieurs à la fois, veille, jour, lendemain).
- CA3 : ✅ `subscription-config.test.ts` du site et de la tâche : pas d'erreur, réglage nommé une fois, sans valeur.
- CA4 : ✅ `admin-config.test.ts`. L'avertissement n'apparaîtra qu'une fois la fonction appelée (059-g).
- CA5 : ✅ pour la moitié « rappels » : `assertJobEnvironment` passe avec `EMAIL_MODE` absent, vide ou `fake`. L'échec visible des e-mails est au 059-h.
- CA6 : ⚠️ les deux plans Render ✅ (tests et lecture). `.env.example` non fait et **non lu** (hors des droits de l'agent). La liste de « Réalisation » contient bien les sept nouveaux réglages, sans valeur.
- CA7 : ✅ relu contre le code ; les trois affirmations sur Render retrouvées dans ses pages le 28/12/2026.
- CA8 : ✅ rien n'appelle encore ces fonctions ; sans les réglages facultatifs, les gardes laissent démarrer les deux services (`render-production-blueprint.test.ts`).

### Conditions de vérification
Thème, police agrandie, petit écran, hors ligne : sans objet (aucun écran).

### Revue de code
Bloquant : aucun. Important : aucun.

Mineur (rien à reprendre ici) :
- **Date passée bien écrite** (par ex. mauvaise année) : elle ouvre aussitôt et peut suspendre les comptes anciens. Limite 1 de l'ADR 010, couverte par une consigne de `docs/deploiement.md` seulement. À contrôler au 059-z ; un avertissement dans l'administration (059-k) aiderait.
- **Prix plausible mais faux** : un prix saisi en dirhams au lieu de centimes est accepté, cent fois trop petit. Le relire au 059-z sur l'e-mail d'essai.
- **Prix énorme** : accepté jusqu'à 9 007 199 254 740 991 centimes, alors que la colonne `amountCentimes` du 059-b est un entier 32 bits (2 147 483 647 au plus). Sans effet aujourd'hui ; à borner là où un montant est enregistré.
- `subscription-config.ts` est écrit deux fois (site et tâche), à l'identique : voulu par la fiche, chaque copie a ses tests.
- Consignes sur plusieurs lignes : Render les annonce, mais un client dit le contraire en commentaire de la même page. L'essai du 059-z est nécessaire.

### Tests ajoutés par la QA (commit séparé)
- Dates : 31 février, 29 février d'une année ordinaire et bissextile, 2019 et 2100, espace ou heure dans la date, chiffres arabes. Prix : `000`, espace insécable, `0x10`, chiffres arabes.
- Site et tâche : ouverture à 0 h GMT en été aussi.
- `ADMIN_EMAIL` : deux adresses, ou « Nom <adresse> », refusées.

### Contre-épreuves
Huit, toutes rouges puis annulées (`git diff` vide) : ouverture le lendemain ; prix nul ou énorme admis ; valeur écrite au journal du site ; fuseau de Paris dans la tâche ; adresse vide reconnue comme administrateur ; `ADMIN_SETUP_ALLOWED` lu sans rigueur ; consignes en clair dans le plan de production ; erreur levée sur une valeur illisible.

### Non vérifié
- `.env.example`.
- Chez Render : saisie sur plusieurs lignes, champs laissés vides à la création, lecture des plans par Render.
- Avertissements dans un vrai journal (aucun appelant avant 059-e, 059-g et 059-h).

### Complément « formules » (28/12/2026) : seconde passe, sur la différence
**Verdict : vert.** Portée : commits `2760428` (code, plans Render) et `cca31a9` (documentation). Aucun défaut.
- CA9 : ✅ chacun des sept réglages, seul absent ou illisible, ferme l'abonnement et est nommé. Anciens noms : plus que dans cette fiche. ⚠️ `.env.example` non lu, à poser par le porteur ; la liste de « Réalisation » est complète (neuf réglages, sans valeur).
- CA10 : ✅ prix rangés par formule et durée, ouvert ou non. CA11 : ✅ 10 000 000 admis, 10 000 001 refusé ; le défaut « prix énorme » de la première passe est levé. CA12 : ✅ relu.
- Plans Render : lus avec un analyseur YAML ; sept réglages en `sync: false` sur chaque service, aucun doublon.
- `toEqual` devenu `toMatchObject` à quatre endroits (deux dans `domain`, un sur le site, un dans la tâche) : l'écart ne porte que sur `pricesCentimes`, comparé exactement par d'autres tests (ouvert, veille, aucun réglage, plusieurs problèmes). La liste `problems` reste comparée en entier.
- Contre-épreuves, toutes rouges puis annulées : formules croisées (ouvert) ; durées croisées (fermé) ; mauvais nom lu ; borne exclue ; borne plus un ; un prix absent qui n'empêche plus l'ouverture.
- Tests ciblés rejoués : domain 19, site 10, tâche 5, plans Render 50, tous verts. `pnpm check` non relancé : celui du développeur (3 308 tests, vert) couvre le code, inchangé depuis.
