# Ticket 059-p — Page « Conditions de l'abonnement »

- **Statut** : revue + QA verte, recette PO acceptée, captures validées ; CI à passer
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : textes écrits par le PO ; maquette validée ; 059-o (`areSubscriptionSettingsComplete`), 059-j (« Votre abonnement »).
- **Besoins** : 10.9 (point 4)
- **Recette PO** : requise
- **Branche** : `feature/059-p-conditions`

## Besoin
Accord du porteur le 2026-12-28 (décision 58). Sans texte écrit, rien ne règle un désaccord sur un remboursement ou un arrêt en cours d'année.

## Objectif
Une page courte et publique, en français et en arabe, dit les règles de l'abonnement.

## Critères d'acceptation
- [x] CA1 : `/conditions` et `/ar/conditions`, sur le modèle de « Confidentialité ». « conditions » est ajouté aux liens réservés ; vérifier d'abord qu'aucun professionnel ne le porte. *(Jeu de démonstration vérifié ; recette et production à vérifier avant la mise en ligne, voir « Réalisation ».)*
- [x] CA2 : textes exacts du PO, avec la date de mise à jour. Aucun prix en dur.
- [x] CA3 : tant que les réglages de l'abonnement ne sont pas complets : « introuvable », et aucun lien vers la page. Réglages complets et date à venir : page déjà en ligne (même règle que « Confidentialité », 059-o).
- [x] CA4 : liens vers la page aux endroits fixés par le PO. Si « Votre abonnement » en fait partie, la règle de Google Play est relue avant : la page ne doit pas mener à un paiement. *(Liens posés, aucun ne mène à un paiement ; la règle n'a **pas** été relue à la source : à faire au 059-z.)*
- [ ] CA5 : suite complète verte ; captures validées par le porteur.
- [x] CA6 : `/suppression-compte` et `/ar/suppression-compte` : `accountDeletion.after.payments` entre `after.erase` et `after.backups`, dès que les sept réglages sont complets ; sinon, page identique à aujourd'hui.

## Fichiers concernés
- Nouveaux : `apps/web/src/app/(landing)/conditions/page.tsx`, `apps/web/src/app/ar/conditions/page.tsx`, `apps/web/src/terms/`
- `packages/domain/src/professional/slug.ts`, `apps/web/src/reserved-slugs.test.ts`, `apps/web/src/app/sitemap.xml/route.ts`
- `packages/i18n/src/messages/{fr,ar}/` : un fichier nouveau
- `apps/web/src/account-deletion/account-deletion-page.tsx`, `packages/i18n/src/messages/{fr,ar}/accountDeletion.json` (CA6)

## Tests attendus
Les deux langues, les deux positions de l'interrupteur, le lien réservé.

## Sécurité
Le nom du vendeur et son contact viennent des réglages existants, jamais du dépôt.

## Changement visible
Oui, une fois l'abonnement ouvert. Captures obligatoires.

## Travail en parallèle
Avec tout, sauf un ticket qui modifie les mêmes liens.

## Textes exacts
`docs/revues/2026-12-28-conditions-abonnement-po.md` (règles validées : décision 60). Maquette : `docs/design/maquettes/conditions-abonnement.md`, validée (décision 61).

## Hors périmètre
Relecture juridique (choix du porteur du 2026-12-14 : aucune).

## Questions au porteur
Aucune (page acceptée : décision 58.4).

## Décisions
- 2026-12-28, architecte (décision 59) : les textes du PO couvrent les deux formules (choix au paiement, changement au paiement suivant, visios déjà réservées maintenues). Le code ne change pas.
- 2026-12-28, PO : liens vers la page au pied de la page de présentation, en bas de « Votre abonnement », et dans les e-mails « abonnement ouvert », relances, grâce et suspension pour impayé. Ajouter ces e-mails aux fichiers et aux tests du ticket.
- 2026-12-28, porteur (décision 61) : maquette validée, phrase sur le paiement suivant gardée ; lien en bas de « Votre abonnement » (exception au critère 1 de `p12-votre-abonnement.md`) ; contact en texte simple.
- 2026-12-28, PO : le complément pour la visio n'est pas un « paiement suivant » (décision 60.2) ; phrase `terms.section.updates.videoAddOn` ajoutée après `terms` (avis du PO, partie 2).
- 2026-12-28, PO, CA6 (question de la QA du 059-o) : la page publique de suppression dit elle aussi que les paiements sont gardés sans le nom. `accountDeletion.after.payments` :
  - fr : « Si vous avez payé un abonnement, nous gardons seulement la date, le montant, la durée, la formule et le moyen de chaque paiement, sans votre nom. »
  - ar : « إذا سبق لكم أداء اشتراك، نحتفظ فقط بتاريخ كل أداء ومبلغه ومدته وصيغته وطريقته، دون اسمكم. »

## Réalisation (2026-12-28)
- **Page** : `apps/web/src/terms/`, routes `(landing)/conditions` et `ar/conditions`, rendues à chaque requête. En-tête, titre, encadré, parties et listes sont partagés avec « Confidentialité » (`components/reading-page.tsx`, sortis de `privacy-page.tsx` ; écran identique à la taille normale ; police agrandie : la marge de l'encadré « En bref » ne grandit plus, ce qui laisse plus de place au texte).
- **Une seule règle de publication** : `areTermsPublished()` (sept réglages complets, même date à venir) pour la page, les liens, le plan du site et la ligne du CA6.
- **Adresse** : `SUBSCRIPTION_TERMS_PATHS` dans `domain`, commune au site et à la tâche planifiée.
- **Pied de la page de présentation** : cette page est rendue à l'avance (ADR 007), les réglages sont lus au démarrage du serveur. Deux variantes sont préparées ; le relais (`proxy.ts`) sert à la même adresse celle avec le lien quand l'abonnement est réglé. `/conditions/presentation`, adresse interne, renvoie à la page de présentation. Conséquence : le relais passe désormais aussi devant `/` et `/ar`, sans base ni session. Raison et repli : ADR 007, complément du 2026-12-28.
- **E-mails** : ligne `email.subscriptionTerms.line` avant la dernière ligne des e-mails « abonnement ouvert », relances, grâce, suspension pour impayé. La tâche a donc besoin de **`SITE_URL`** : absente ou illisible, la partie « e-mails d'abonnement » échoue en la nommant, les rappels partent.
- **Vendeur** : nom ou contact absent, sa ligne est omise ; les deux absents, la partie entière disparaît (proposition de la maquette validée).

### Avant la mise en ligne
- **Date de mise à jour** (`terms.updatedOn`, fr et ar) : « 28 décembre 2026 », celle de la maquette ; à remplacer par le jour réel de publication.
- **Lien réservé** : vérifier en recette et en production qu'aucun professionnel ne porte « conditions » (aucune base distante consultée ici).
- **Google Play** : règle sur les paiements à relire à la source au 059-z.
- **Description de la page** pour les moteurs de recherche : aucun texte fourni, donc aucune, comme « Confidentialité ».

## Revue + QA (2026-12-28)
**Verdict : à corriger.** Un défaut important, correction courte. Le reste est conforme.

### Critères
- CA1 : ✅ deux adresses, modèle de « Confidentialité », lien réservé. Bases de recette et de production non vérifiées.
- CA2 : ✅ textes comparés mot pour mot à l'avis du PO (fr, ar) ; ni prix, ni consigne, ni `mailto:`, ni bouton.
- CA3 : ✅ réglages incomplets ou illisibles : 404 dans la langue, aucun lien. HTML de `/`, `/ar`, `/suppression-compte` et `/ar/suppression-compte` identique à celui d'avant le ticket (deux constructions comparées, scripts exclus).
- CA4 : ❌ liens bien placés, mais la page de présentation perd son image d'aperçu (défaut 1).
- CA5 : voir « Résultats » ; captures regardées, conformes à la maquette ; validation du porteur à venir.
- CA6 : ✅ une seule ligne ajoutée, au bon endroit ; page identique sinon.

### Défauts
1. **Important — l'aperçu du lien de la page de présentation disparaît dès que l'abonnement est réglé.** La variante `conditions/presentation/page.tsx` est dans un autre dossier que `opengraph-image.tsx`, et son `openGraph` remplace celui du dossier parent. `/` et `/ar` n'ont donc plus `og:image` ni `twitter:image`, et `twitter:card` passe à `summary` : un lien `rendo.ma` partagé sur WhatsApp n'a plus d'image (régression du 033, CA6). *Correction essayée hors du dépôt, concluante* : un `opengraph-image.tsx` dans chacun des deux dossiers `presentation/` (image servie, 200). Le test « l'image d'aperçu du lien partagé est gardée » (`conditions-abonnement.spec.ts`) est **rouge jusqu'à la correction**, dans 8 cas : quatre navigateurs, deux langues.
2. **Mineur — « Confidentialité » change un peu avec une police agrandie** : marge de l'encadré « En bref » passée de `px-5` à `px-[min(1.25rem,20px)]`. Identique à la taille normale, plus de place pour le texte à 200 %. À garder ; la phrase « sans rien changer à l'écran » de la « Réalisation » est à nuancer.
3. **Mineur — documentation** : l'ADR 007 (rendu de `/` et `/ar`) ne dit rien du relais ni des deux variantes. `docs/deploiement.md` dit `SITE_URL` « comme sur le site », alors que le site de recette n'en a pas : y saisir l'adresse `.onrender.com`, comme l'écrit `render.yaml`.

### Avis sur le relais (`proxy.ts`) devant `/` et `/ar` : accepté, une fois le défaut 1 corrigé
Il n'est pas indispensable, mais les autres choix sont moins bons :
- **Réglage lu à la construction** : plus simple (ni variante ni relais), prévu par l'ADR 007 pour « Mes rendez-vous ». Mais la page des conditions suit le réglage au redémarrage et le lien le suivrait à la reconstruction : lien absent, ou menant à une 404, après un « Save and deploy ». Le cas « avec le lien » ne serait pas testable dans le navigateur, les cinq serveurs partageant une construction. **C'est le repli** si l'architecte ne veut pas du relais.
- **Rendu à chaque requête** : contraire à l'ADR 007 et à ses tests.
- **Régénération périodique** : une ancienne version servie pendant le délai, tests instables.

Mesuré :
- cache : page toujours servie d'avance (`x-nextjs-cache: HIT`), mêmes en-têtes ; `ETag` propre à chaque variante, donc pas d'ancienne page après un changement de réglage ;
- langue : celle de l'adresse, quel que soit le cookie ;
- référencement : canonique et `hreflang` inchangés ; adresse interne jamais servie en 200 (307 vers la page, y compris `.rsc`, barre finale, paramètres ; 404 pour les autres écritures), absente du plan du site. Seul l'en-tête `x-middleware-rewrite` la nomme : sans conséquence ;
- vitesse : médiane d'environ 5 à 7 ms avec ou sans relais (300 requêtes, écart dans le bruit) ;
- robustesse : base injoignable, `DATABASE_URL` ou `BETTER_AUTH_SECRET` vides, prix illisible : `/` et `/ar` répondent 200 ;
- site installable et appli Android : départ sur `/pro`, non concernés ; leurs tests passent.

### Tâche planifiée sans `SITE_URL`
- Abonnement pas ouvert : jamais lue, rien ne change.
- Ouvert : les rappels, l'effacement des comptes et la purge passent **avant** ; puis la partie « e-mails d'abonnement » échoue en nommant le réglage. Rien n'est envoyé ni noté « envoyé » : les e-mails encore dus partent après correction. Le passage finit en erreur, donc visible chez Render.
- La variable est déjà prévue pour la tâche : `render.production.yaml` (`https://rendo.ma`), bloc commenté de `render.yaml`, tableau de `docs/deploiement.md`.

### Contre-épreuves
Douze modifications du code, toutes annulées ; chacune fait échouer au moins un test : page fermée avant la date, variante servie sans condition, variante ouverte directement, partie « Qui vend » (deux), contact en `mailto:`, texte arabe modifié, `SITE_URL` absente tolérée, ligne retirée d'un e-mail arabe, lien réservé retiré, plan du site sans les conditions, plan du site avec elles sans réglage. Les deux dernières n'étaient vues par aucun test : `sitemap.xml/route.test.ts` ajouté.

### Tests ajoutés
`terms-page.test.tsx` (vendeur ou contact absent), `sitemap.xml/route.test.ts`, aperçu du lien dans `conditions-abonnement.spec.ts`.

### Résultats
- `pnpm check` : vert (format, lint, types, 4 098 tests, construction).
- e2e, machine chargée, deux tests à la fois :
  - `conditions-abonnement`, `adresse-inconnue`, `presentation`, `home` : 260 réussis, 52 sautés, **8 échecs, tous le défaut 1** ;
  - `confidentialite`, `supprimer-son-compte`, `abonnement-pages-existantes`, `votre-abonnement` : 189 réussis, 2 sautés, 2 échecs (visio du compte suspendu) parce que le serveur LiveKit, partagé, a été arrêté pendant le passage ; relancés avec un serveur dédié : 2 réussis ;
  - `icones-du-site`, `site-installable`, `reseau-ferme`, `parcours-reservation`, `axe-tous-les-ecrans`, `apercu-du-lien`, `appli-android` : 158 réussis, 10 sautés ;
  - `indicateur-de-chargement`, `proposition-compte-client`, `ponctuation-arabe`, `reservations-fermees` : passage coupé à 10 minutes, au 204e test sur 227 ; `reservations-fermees` relancé en entier : 19 réussis. Un échec de délai dans `indicateur-de-chargement`, réussi relancé seul. Les 8 échecs connus de `ponctuation-arabe` (polices de cette machine) sont **les mêmes sur le code d'avant le ticket**.
- Specs qui lisent `/`, `/ar`, le pied de page ou le plan du site : relues ; sur les serveurs où l'abonnement est réglé, seules `parcours-reservation`, `abonnement-pages-existantes` et `conditions-abonnement` ouvrent la page de présentation. Seul rouge attendu à la CI : le défaut 1.

### Non vérifié
Appareil réel, lecteur d'écran, appli Android, aperçu dans WhatsApp, vraie messagerie, règle de Google Play (059-z), arabe par une personne de langue maternelle, garde de production en marche réelle, CI.

### Corrections (2026-12-28, développeur)
- Défaut 1 : `opengraph-image.tsx` dans les deux dossiers `presentation/`, qui réexporte celui de la page. Les 41 balises `title`, `meta` et `link` des deux variantes sont identiques, sauf l'adresse de l'image ; test étendu à toutes ces balises et à l'image demandée sans cookie ni redirection.
- Défaut 2 : phrase de la « Réalisation » nuancée. Défaut 3 : complément à l'ADR 007, consigne `SITE_URL` de la recette.
- Césure de la liste « En bref » (recette PO) : la même que celle des titres, seulement quand l'encadré est très étroit pour sa police (moins de 12 em). « Confidentialité » comparée au pixel, avant et après, à la taille normale, de 320 à 1 280 px, fr et ar : identique.

### Recette PO (2026-12-28) : accepté
Sous réserve de la vérification par la QA de l'image d'aperçu corrigée. Textes fr et ar identiques à l'avis du 28/12 ; aucun prix affiché.

- « Qui vend l'abonnement » absente si le nom et le contact manquent tous les deux : accepté, conforme à la maquette validée. En production, les deux réglages sont obligatoires.
- Pied de la présentation sur trois lignes au téléphone en français : accepté, liens entiers et faciles à toucher.
- Date « 28 décembre 2026 » / « 28 دجنبر 2026 » : gardée pour l'instant. **À remplacer au 059-z par le jour réel de publication**, en français et en arabe.
- Pas de description pour les moteurs de recherche : accepté, comme « Confidentialité ».
- Mineur : césure de la liste « En bref » à 320 px et 200 %, ajoutée avec la correction.

### Vérification des corrections (2026-12-28, QA)
**Verdict : vert.** Les trois défauts sont corrigés (`fab8204`) ; CA4 : ✅.

- **Image d'aperçu**, fr et ar, site construit avec une adresse publique fictive : `og:image` et `twitter:image` en adresse absolue, `summary_large_image`, PNG de 1200 × 630 conforme aux balises ; 200 sans cookie ni redirection, y compris avec les agents de WhatsApp et de Facebook. La variante demandée directement renvoie toujours vers la page (307).
- **Césure de « En bref »** : active à 320 px et 200 %, absente à la taille normale. « Confidentialité » identique au pixel avec et sans elle, à 320, 360, 768 et 1 280 px, fr et ar.
- **Documentation** : ADR 007 et `docs/deploiement.md` justes. Au 059-z, case du lien réservé précisée : le code empêche déjà de prendre « conditions » ; il reste à vérifier que personne ne le porte **déjà**.
- **Contre-épreuves** (quatre, annulées, toutes détectées) : image retirée de la variante française ; description changée dans la variante arabe ; césure retirée ; césure sans condition. Pour la dernière, contrôle ajouté à la taille normale.
- **e2e**, site reconstruit : `conditions-abonnement` et `presentation`, 184 réussis, 36 sautés, aucun échec. `pnpm check` non rejoué (vert chez le développeur).
- **Non vérifié** : vrai aperçu dans WhatsApp, CI, et les points déjà listés plus haut.

## Validation du porteur
2026-12-28 : captures validées (page en français et en arabe, liens, ligne de « Supprimer votre compte »).
