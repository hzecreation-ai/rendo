# Ticket 048 — Supprimer un client : vérifier les nombres au moment du « Oui »

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #81)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 035 (fusionné)
- **Besoins** : PRO-6
- **Recette PO** : requise
- **Branche** : `fix/048-supprimer-client-verifier-nombres`

## Besoin (porteur)
Réserve de la recette PO du ticket 035 (18/12/2026) : une réservation arrivée entre l'ouverture de l'encadré et « Oui » est effacée sans être annoncée. Le client vient de recevoir la confirmation de sa réservation et personne ne l'a prévenu.

## Objectif
L'encadré dit toujours la vérité au moment où le professionnel confirme.

## Critères d'acceptation
- CA1 : l'encadré envoie avec « Oui » le nombre de rendez-vous à venir qu'il affichait ; le serveur le recompte sous le verrou des réservations, dans la même transaction.
- CA2 : si le nombre a changé, **rien n'est supprimé** ; l'encadré reste ouvert avec les nouveaux nombres et une ligne en tête, annoncée au lecteur d'écran : `proClient.deleteConfirm.changed` = « Un rendez-vous vient d'être réservé. Vérifiez, puis confirmez de nouveau. » / « تم حجز موعد للتو. تحقّقوا ثم أكّدوا من جديد. » (arabe à relire par un locuteur natif).
- CA3 : sans JavaScript, même règle (la page de confirmation se réaffiche avec les nouveaux nombres).
- CA4 : un rendez-vous passé, annulé ou terminé entre-temps ne bloque pas (seul le nombre « à venir » est comparé) ; double envoi toujours sans effet en plus.
- CA5 : test d'intégration (réservation insérée entre l'affichage et l'envoi → rien d'effacé) et e2e fr et ar.

## Réalisation (développeur, 18/12/2026)

Ce qui est fait :
- **Couche d'accès** : `deleteClient(clientId, shownUpcoming?)` reçoit le nombre de rendez-vous à venir affiché et l'instant ; après avoir pris le verrou des réservations du professionnel, dans la même transaction, il recompte les rendez-vous à venir de la fiche (non annulés, début après l'instant, même règle que les nombres de P8). **S'il a augmenté**, rien n'est supprimé : nouvelle erreur `UpcomingAppointmentsChangedError` (exportée par `@rdv/db`). S'il a baissé (rendez-vous annulé ou commencé entre-temps), la suppression se fait (CA4). Sans `shownUpcoming`, comportement du 035 inchangé.
- **Action serveur** : la page lie le nombre affiché au bouton « Oui » (`deleteClientAction.bind(null, id, upcomingCount)`, chiffré par Next, aussi sans JavaScript) ; une valeur qui n'est pas un entier positif vaut 0 (le plus prudent). En cas de refus : redirection vers `/pro/clients/{id}?supprimer&verifier=1`, qui réaffiche la fiche, nombres à jour, encadré ouvert (CA3 : même chemin avec ou sans JavaScript).
- **Encadré** : ligne `proClient.deleteConfirm.changed` en tête, avant la question (encadré « information », `role="alert"`, focalisé à l'arrivée). L'encadré est refait avec les nouveaux nombres et le nouveau « Oui » (sa clé React comprend le nombre à venir). `?verifier=1` quitte l'adresse aussitôt (`history.replaceState`) : recharger ne remontre pas la ligne ; « Non » puis rouvrir non plus. Sous 20 em, icône de la ligne masquée et marges réduites (sinon « confirmez » était coupé à 320 px et 200 %).
- Double envoi : le premier supprime, le second tombe sur « introuvable » (même retour à P7, rien de plus effacé), comme au 035.

### Fichiers modifiés
- `packages/db/src/professional-scope.ts`, `errors.ts`, `index.ts`, `index.test.ts` (liste des exports)
- `packages/db/src/client-deletion.int.test.ts` (7 tests ajoutés)
- `apps/web/src/app/(app)/pro/(espace)/clients/[id]/actions.ts`, `page.tsx`
- `apps/web/src/pro-clients/delete-client-controls.tsx`, `delete-client-flow.ts`, `delete-client-flow.test.ts` (4 tests ajoutés)
- `packages/i18n/src/messages/fr/proClient.json`, `ar/proClient.json` (clé `deleteConfirm.changed`, texte exact de la fiche)
- `e2e/tests/supprimer-un-client.spec.ts` (7 tests ajoutés), `e2e/tests/captures-048.spec.ts` (nouveau)

### Comment tester
- `pnpm check` ; `E2E_PORT=3521 pnpm --filter @rdv/e2e test:e2e supprimer-un-client vos-clients`.
- Captures : `docs/captures/048/` (ignoré par Git), depuis `e2e/` : `CAPTURES_DIR=… pnpm exec playwright test captures-048 --project=chromium-phone --project=chromium-desktop`. « Avant » : `p8-confirmation-avant-*` (encadré avant l'envoi, 12 rendez-vous dont 2 à venir) ; « après » : `p8-confirmation-nombres-changes-*` (ligne en tête, 13 dont 3 à venir), fr et ar, téléphone et ordinateur, plus 320 px à 200 %.
- À la main : ouvrir l'encadré sur une fiche, réserver un créneau pour ce même client par sa page publique dans un autre onglet (même numéro), puis « Oui ».

### Points d'attention pour la revue
- **Seule une hausse bloque** (lecture de CA1 + CA4) : un rendez-vous annulé ou commencé entre-temps fait baisser le nombre et ne bloque pas. Cas limite non détecté : dans le même intervalle, un rendez-vous commence **et** un autre est réservé (nombre inchangé) ; le nouveau est alors effacé sans annonce. Le détecter demanderait d'envoyer la liste des rendez-vous affichés plutôt que leur nombre ; écarté car la fiche demande le nombre.
- L'instant du recomptage est celui de l'envoi (`new Date()` dans l'action), comme pour l'affichage de P8.
- Ligne en tête **avant** la question (lu « en tête de l'encadré ») ; l'erreur `deleteFailed` reste sous la question comme au 035. À confirmer par le PO si l'ordre importe.
- Arabe (vu sur la capture ordinateur, déjà au 035) : « و13 موعدًا » s'affiche « 13و » au début de la ligne, effet de l'algorithme bidirectionnel sur « و » collé au nombre. Hors périmètre, texte du 035 ; à signaler au PO pour la relecture par un locuteur natif.
- Non vérifié sur l'appareil de test (téléphone Android, appli) ni avec la police système réelle ; arabe non relu par un locuteur natif.

## Revue + QA (18/12/2026)

**Verdict : vert.** Le recomptage se fait bien sous le verrou des réservations, dans la transaction de suppression ; les 5 critères sont tenus, avec et sans JavaScript, en fr et en ar, à 320 px et 200 %.

### Suite complète
- `pnpm check` : vert (format, lint, types, build). Tests : domain 529, db 269, web 683, i18n 165, integrations 130, jobs 40, racine 71 = **1 887 réussis, 0 échec**.
- e2e liés : `E2E_PORT=3541 pnpm --filter @rdv/e2e test:e2e supprimer-un-client vos-clients` : **160 réussis** sur les 4 projets (chromium et webkit, téléphone et ordinateur), 0 échec, aucun rejeu nécessaire.

### Critères d'acceptation
- CA1 : ✅ nombre lié au « Oui » (`bind(null, id, upcomingCount)`), recompté après `pg_advisory_xact_lock` (même verrou que `bookAppointment`, seule écriture qui crée un rendez-vous dans l'appli), même transaction ; même règle que `countClientAppointments` (non annulés, début > maintenant). Test d'intégration « recompte sous le verrou » + contre-épreuve.
- CA2 : ✅ rien d'effacé (fiche, rendez-vous, rappels comptés) ; encadré rouvert avec les nouveaux nombres, ligne `deleteConfirm.changed` en tête, `role="alert"`, focalisée ; textes fr/ar exacts de la fiche (e2e fr et ar, captures).
- CA3 : ✅ sans JavaScript, redirection vers `?supprimer&verifier=1`, nouveaux nombres et ligne affichés, second « Oui » supprime (e2e).
- CA4 : ✅ annulé ou commencé entre-temps, passé/annulé ajouté : ne bloque pas ; double envoi : un seul effet (intégration + e2e).
- CA5 : ✅ 7 tests d'intégration, 4 unitaires, 7 e2e (×4 projets).

### Conditions de vérification
- Trois thèmes : axe déjà couvert par le 035, encadré « Encre » en ar vérifié ici ; RTL : ✅ ; 320 px et police 200 % fr/ar : ✅ (aucun débordement, aucun mot coupé) ; sans JavaScript : ✅ ; lecteur d'écran : `role="alert"` + focus ✅ (vérifié par test, pas avec un vrai lecteur) ; hors ligne : inchangé depuis le 035.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- **Nombre envoyé par le navigateur** : il revient du navigateur avec « Oui » ; il peut donc être modifié par le professionnel lui-même. Négatif, décimal, chaîne, infini → 0 (bloque au moindre rendez-vous à venir, le plus prudent) : ✅. Un nombre trop grand ne fait que lever ce garde-fou, pour sa propre fiche, alors qu'il est connecté et pourrait de toute façon confirmer : **aucun enjeu de sécurité** (le cloisonnement par professionnel reste dans la requête). Le chiffrement des arguments liés par Next, annoncé dans la réalisation, n'a pas été vérifié ; il n'est pas nécessaire ici.
- **« A augmenté » plutôt que « a changé »** (CA2) : lecture cohérente avec CA4, notée par le développeur ; le cas limite (un rendez-vous commence **et** un autre est réservé dans le même intervalle) reste non détecté. Acceptable ; au PO de confirmer à la recette.
- `delete-client-controls.tsx` : la clé de l'encadré dépend du nombre à venir ; si, au retour du refus, un rendez-vous a commencé entre-temps et ramène le nombre à la valeur d'avant, l'encadré n'est pas refait et la ligne ne s'affiche pas (avec JavaScript seulement). Cas de quelques millisecondes, sans perte de donnée (rien n'a été supprimé) : pas de ticket.

### Point d'affichage arabe signalé par le développeur (« و13 موعدًا » vu « 13و »)
**Pas un défaut de sens d'écriture.** Dans une ligne de droite à gauche, « و » (écrit en premier) se place à droite et le nombre à sa gauche : vu de gauche à droite, on lit « 13و », ce qui correspond au bon ordre de lecture arabe « و13 ». Le texte du DOM est dans le bon ordre (e2e : « ستُحذف البطاقة والرقم و5 مواعيد. »). Seul effet visible : à certaines largeurs, « و13 » reste en fin de ligne et « موعدًا » passe à la ligne suivante (simple retour à la ligne, comme en français). **Pas de bug créé** ; à mentionner au locuteur natif qui relira l'arabe, s'il préfère garder le nombre avec son nom.

### Petites corrections faites par la QA (commit séparé)
- (aucune) ; `docs/tests.md` complété (T048-01 à T048-06).

### Tests ajoutés par la QA
- (aucun : la couverture du développeur suffit, contre-épreuves faites)

### Contre-épreuves
- `professional-scope.ts` : verrou déplacé **après** le recomptage → « recompte sous le verrou… » échoue ; annulée, `git diff` vide.
- `professional-scope.ts` : comparaison neutralisée (`> count + 1000`) → 2 tests d'intégration échouent ; annulée.
- `delete-client-controls.tsx` : focus sur la ligne retiré **et** classes « sous 20 em » retirées → 6 e2e échouent (focus fr/ar sur chromium téléphone et ordinateur, 320 px fr) ; annulée, `git diff` vide. Le test 320 px ar passe sans les classes (texte arabe plus court) : normal.

### Non vérifié
- **Non vérifié sur l'appareil de test** (téléphone Android, appli installée, police système réelle).
- Lecteur d'écran réel (seulement `role="alert"` et le focus, par test).
- Arabe de la ligne non relu par un locuteur natif.

## Recette PO

18/12/2026, product-owner. **Sur dossier** : fiche (Réalisation, Revue + QA verte) et captures `docs/captures/048/` (fr et ar, téléphone et ordinateur, 320 px à 200 %). Écrans validés par le porteur.

**Verdict : accepté.**

- **Seule une hausse bloque** : confirmé, c'est la bonne lecture. Le risque à couvrir est un client qui vient de recevoir sa confirmation et dont le rendez-vous serait effacé sans que le professionnel le sache ; seul un nouveau rendez-vous crée ce risque. Un rendez-vous annulé ou qui commence entre-temps ne change rien à ce que le professionnel a accepté de perdre. [P]
- **Cas limite non détecté** (un rendez-vous commence **et** un autre est réservé dans le même intervalle) : accepté sans ticket. Il faut qu'un rendez-vous de ce client commence pendant les quelques secondes où l'encadré est ouvert, et que ce même client réserve au même moment : très improbable. Envoyer la liste des rendez-vous ajouterait de la complexité pour un gain quasi nul. À rouvrir seulement si un cas réel est signalé.
- **Ligne placée avant la question** : confirmé, c'est l'ordre voulu. Le professionnel lit d'abord ce qui a changé, puis les nouveaux nombres, puis décide. L'erreur `deleteFailed` reste sous la question, comme au 035 : correct.
- **Textes** : `proClient.deleteConfirm.changed` conforme à la fiche en fr (vérifié sur capture) ; nouveaux nombres affichés (13 rendez-vous, 3 à venir), cohérents avec les compteurs de la fiche. Ton : vouvoiement, phrase courte, pas d'alarme : conforme.
- **Arabe « و13 »** : pas de ticket ; point ajouté à la liste de relecture par un locuteur natif (garder le nombre avec son nom si possible), avec le texte de la ligne `changed`.
- Restent écrits : **non vérifié sur l'appareil de test**, lecteur d'écran réel non essayé, arabe non relu par un locuteur natif.

## PR
