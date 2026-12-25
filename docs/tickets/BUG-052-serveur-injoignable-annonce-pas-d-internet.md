# BUG-052 — La page hors connexion annonce « Pas de connexion internet » quand c'est Rendo qui ne répond pas

- **Statut** : en cours
- **Gravité** : mineure (cas rare, message trompeur)
- **Trouvé le** : 25/12/2026, par le porteur sur son téléphone Android (appli installée, essai local)
- **Tickets liés** : 023 (page hors connexion)
- **Branche** : `fix/BUG-052-serveur-injoignable`

## Étapes pour reproduire
1. Installer Rendo sur le téléphone depuis un site local et ouvrir l'appli.
2. Arrêter le site, en laissant le Wi-Fi du téléphone connecté.
3. Ouvrir une page de l'appli, puis toucher « Réessayer ».

## Attendu
Quand le téléphone se dit connecté, la page dit que Rendo ne répond pas et invite à réessayer. Elle n'affirme pas que la connexion de l'utilisateur est en cause ; un conseil au conditionnel est permis (PO, 25/12/2026).

## Obtenu
« Pas de connexion internet », « Vérifiez votre Wi-Fi ou vos données mobiles », puis « Toujours pas de connexion ». Reproduit sur l'appareil.

## Portée
Le service worker n'affiche cette page que si la requête échoue sans réponse (serveur injoignable, coupure, DNS). Une erreur renvoyée par le serveur ou par l'hébergeur (500, 502, 503) passe telle quelle et n'est pas concernée (ticket 023, CA2).

## Piste
- Choisir le texte selon `navigator.onLine`, à l'ouverture de la page et à chaque « Réessayer » : faux → textes actuels ; vrai → nouveaux textes.
- `navigator.onLine` reste vrai sur un Wi-Fi sans internet (BUG-011). Dans ce cas, on ne sait pas d'où vient la panne : le nouveau texte ne doit donc pas affirmer que la connexion de l'utilisateur marche.
- Garder la page sans cache et le retour automatique quand la connexion revient. Vérifier ce que devient la phrase « Elle s'ouvrira toute seule… » : si le téléphone est déjà connecté, l'événement `online` ne viendra pas.
- Fichiers : `apps/web/src/installable/`, `packages/i18n/src/messages/{fr,ar}/offline.json`.

## Textes exacts
Fixés par le PO le 25/12/2026. Cas « injoignable » : `navigator.onLine` vrai, mais la page n'a pas pu être chargée. Arabe : relecture native avec le reste de l'interface, avant la publication publique.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `offline.unreachablePageTitle` (onglet) | Page indisponible · الصفحة غير متاحة — Rendo | (la même) | ☑ 2026-12-25 |
| `offline.unreachableTitle` | Rendo ne répond pas pour le moment | لا يستجيب Rendo حاليًا | ☑ 2026-12-25 |
| `offline.unreachableBody` | Cette page n'a pas pu s'afficher. Réessayez dans un instant. Si d'autres sites ne s'ouvrent pas non plus, vérifiez votre connexion. | تعذّر عرض هذه الصفحة. أعيدوا المحاولة بعد قليل. إذا كانت مواقع أخرى لا تُفتح أيضًا، فتحقّقوا من الاتصال بالإنترنت. | ☑ 2026-12-25 |
| `offline.stillUnreachable` (après un « Réessayer » raté) | Toujours pas de réponse. Réessayez dans un instant. | لا توجد استجابة بعد. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-25 |

- `offline.retry` et `offline.retrying` servent dans les deux cas.
- `offline.auto` n'est **pas affichée** dans le cas « injoignable », et rien ne la remplace.
- Les textes du cas hors connexion (`pageTitle`, `title`, `body`, `auto`, `stillOffline`) ne changent pas.
- En arabe, « Rendo » reste en lettres latines, comme le logo de cette page, et isolé dans `<bdi>`.

## Réponse du PO (25/12/2026)
- **« Rendo ne répond pas pour le moment » convient** : c'est ce que le téléphone constate, sans dire d'où vient la panne. Même tournure que `video.serverUnavailable`.
- **Conseil sur la connexion : oui, en dernier et au conditionnel.** Sur un Wi-Fi sans internet, c'est la seule piste utile ; « si d'autres sites ne s'ouvrent pas non plus » laisse l'utilisateur vérifier sans l'accuser.
- **« Elle s'ouvrira toute seule… » : supprimée dans ce cas.** Aucun nouvel essai automatique n'est ajouté.
- **Titre d'onglet : il change dans ce cas**, car « Hors ligne » serait faux ou non prouvé.
- **Icône de l'encadré gris** : le Wi-Fi barré met en cause la connexion. Dans ce cas, utiliser l'icône d'information déjà présente dans les éléments de base (`InfoIcon`), dans le même encadré gris. Le grand dessin en pointillé ne change pas.

### Si l'état change pendant que la page est ouverte
- **La connexion revient** (événement `online`) : la page demandée se recharge une seule fois, comme aujourd'hui. Si Rendo reste injoignable, la page revient avec les textes « injoignable ».
- **La connexion se coupe** : rien ne bouge tout de suite. Les textes se mettent à jour au « Réessayer » suivant.
- **« Réessayer » raté** : `navigator.onLine` est relu **après** l'échec. Titre d'onglet, titre, corps, phrase « Elle s'ouvrira toute seule… » et message passent ensemble au cas constaté, dans les deux langues. Le message ne s'affiche que dans le bloc touché et le focus reste sur le bouton.
- **« Réessayer » réussi** : la page se recharge, quelle que soit la valeur de `navigator.onLine`.

### À savoir pour les tests
`/hors-ligne` ouverte avec du réseau affichera les textes « injoignable ». Les tests et captures qui y attendent les textes hors connexion doivent simuler `navigator.onLine` faux.

## Critères d'acceptation
Ajustés par le PO le 25/12/2026.
- [x] CA1 : téléphone connecté et serveur injoignable → textes « injoignable » du tableau, en français et en arabe, à l'ouverture (titre d'onglet compris) et après un « Réessayer » raté.
- [x] CA2 : téléphone hors connexion → textes actuels, inchangés, titre d'onglet et icône compris.
- [x] CA3 : dans le cas « injoignable », la phrase « Elle s'ouvrira toute seule… » est absente à l'écran et pour le lecteur d'écran ; aucun nouvel essai automatique.
- [x] CA4 : toujours aucun cache, et les erreurs du serveur passent telles quelles.
- [ ] CA5 : captures des deux cas validées par le porteur.
- [x] CA6 : si l'état a changé, un « Réessayer » raté met à jour tous les textes des deux langues, dans les deux sens ; l'événement `online` recharge toujours la page une seule fois.
- [x] CA7 : dans le cas « injoignable », l'encadré n'affiche pas le Wi-Fi barré ; rien n'est coupé à 320 px avec la police à 200 %, dans les deux langues.

## Correction
- Les textes des deux cas sont dans la page, repérés par `data-when`. L'attribut `data-state` de `<html>` dit lequel afficher ; l'autre est en `display: none`, donc absent aussi pour le lecteur d'écran.
- Un court script dans l'en-tête lit `navigator.onLine` et pose l'état et le titre d'onglet **avant** que le corps de la page existe : pas de clignotement. Le même script est rappelé après un « Réessayer » raté.
- Un seul `h1` et un seul `h2`, mêmes identifiants : `aria-labelledby` donne le titre du cas affiché. « Rendo » et « Wi-Fi » sont mis dans `<bdi>` à la fabrication ; le script ne réécrit pas ces textes.
- Encadré gris : dessin d'`InfoIcon` dans le cas « injoignable », Wi-Fi barré sinon.
- Sans JavaScript, la page affiche le cas « hors connexion », comme avant.
- `service-worker.ts` n'est pas modifié. La politique de sécurité (CSP) autorise déjà les scripts en ligne, sans empreinte : rien à changer.

## Tests
**Rouge avant la correction** (site d'avant, Chromium téléphone) : 6 échecs, dont le serveur réellement arrêté ; les tests du cas hors connexion, adaptés, étaient déjà verts.

| Critère | Test |
|---|---|
| CA1, CA3 | `site-installable` : service worker réel, site joint par un relais que le test arrête ; `navigator.onLine` reste vrai. Sous Chromium |
| CA2 | `site-installable` : coupure réelle (`setOffline`) et `/hors-ligne` avec `navigator.onLine` faux |
| CA3 | dix minutes d'horloge simulée sans aucune requête |
| CA4 | `service-worker.test.ts` (inchangé) et `caches.keys()` vide |
| CA6 | changement d'état dans les deux sens, `navigator.onLine` lu après l'échec, deux événements `online` pour un seul rechargement |
| CA7 | icône de l'encadré ; 320 px à 200 %, encadré compris, dans les deux langues et les deux cas |

Résultats du 25/12/2026 : format, lint, types et build verts ; `@rdv/web` 1565 tests verts, `@rdv/i18n` 239 ; `site-installable` sur 4 projets : 66 verts, 10 sautés (service worker, Chromium seulement), 0 échec. Suite e2e complète non lancée.

Sous WebKit, un clic ne donne pas le focus à un bouton (comportement de Safari, déjà vrai avant) : le test y appuie au clavier.

**Non vérifié sur appareil.**

Test à écrire d'abord (rouge avant) : `navigator.onLine` vrai et navigation en échec → nouveaux textes. Non-régression : `offline-page.test.ts`, `service-worker.test.ts`, `site-installable.spec.ts`.

## Comment tester
- Test ciblé : `offline-page.test.ts`, puis `site-installable.spec.ts`.
- Sur l'appareil de test : étapes ci-dessus, puis la même chose en mode avion.

## Fichiers modifiés
- `apps/web/src/installable/offline-page.ts`, `offline-page.test.ts`
- `packages/i18n/src/messages/{fr,ar}/offline.json`
- `e2e/tests/site-installable.spec.ts`, `captures-023.spec.ts` (simule le hors connexion), `captures-bug052.spec.ts` (nouveau), `support/offline-page.ts` (nouveau)

Captures : `docs/captures/BUG-052/` (hors du dépôt).

## Revue + QA
