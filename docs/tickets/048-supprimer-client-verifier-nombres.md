# Ticket 048 — Supprimer un client : vérifier les nombres au moment du « Oui »

- **Statut** : en revue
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

## Revue + QA

## Recette PO

## PR
