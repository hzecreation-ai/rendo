# Ticket 035 — Supprimer un client (depuis sa fiche, écran P8)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #73)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 019 ; maquette de la confirmation sur P8 validée
- **Besoins** : décision 20.3 (« le professionnel [...] supprime un client ») ; loi 09-08, droit d'effacement (avis du PO) ; architecture parties 5.5, 7.2 (P8), 9.3
- **Recette PO** : requise (textes de la confirmation, règle pour les rendez-vous à venir)
- **Branche** : `feature/035-supprimer-un-client`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). C'est aussi ce que le professionnel fera quand un client lui demande d'effacer ses données (avis du PO).

## Objectif
Sur la fiche d'un client, le professionnel peut supprimer ce client après une confirmation qui redit l'effet ; la fiche, ses rendez-vous et leurs messages disparaissent.

## Critères d'acceptation
- [ ] CA1 : action secondaire « Supprimer ce client » sur P8 ; confirmation sur le même écran qui dit ce qui sera effacé (nombre de rendez-vous, dont à venir) ; jamais en un seul clic.
- [ ] CA2 : effet dans une seule transaction : fiche `Client`, ses rendez-vous, leurs messages (`Reminder`) et liens personnels (`AccessLink`) supprimés ; les `UsageEvent` restent ; le compte du client, s'il existe, n'est pas touché.
- [ ] CA3 : rendez-vous à venir : supprimés **sans message** au client (règle confirmée par le porteur le 2026-12-18, décision 50 ; la confirmation le dit) ; leurs créneaux redeviennent libres ; un lien personnel déjà envoyé mène à la page « lien expiré ».
- [ ] CA4 : seul le professionnel de la fiche peut la supprimer (test « A ne supprime rien chez B ») ; double envoi → un seul effet.
- [ ] CA5 : après la suppression, retour à la liste des clients (P7) avec un message de confirmation annoncé au lecteur d'écran ; les compteurs du professionnel sont recalculés.
- [ ] CA6 : un client supprimé qui réserve de nouveau est une nouvelle fiche, sans historique.
- [ ] CA7 : tests automatiques (transaction, cloisonnement, Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007) ; bouton qui détruit bien distinct de l'action principale, en particulier dans le thème A
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : suppression envoyée deux fois
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : client avec 200 rendez-vous ; client sans rendez-vous
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p8-fiche-client.md` (maquette validée, décision 50). **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038 (dans les JSON). Pluriels en ICU, formes arabes comme `proAgenda.dayCount`. L'arabe évite le possessif (« البطاقة » plutôt que « بطاقته ») pour ne pas choisir entre masculin et féminin.

Clés renommées par rapport à la maquette : `proClient.delete` → `proClient.delete.action` et `proClient.deleteHelp` → `proClient.delete.help` (un groupe `delete`). `proClient.deleteConfirm.noUpcoming` est **supprimée** : sans rendez-vous à venir, l'encadré n'a pas de ligne sur ce point, en français comme en arabe.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proClient.delete.action` | Supprimer ce client | حذف هذا الزبون | ☑ 2026-12-18 |
| `proClient.delete.help` | Efface sa fiche et tout son historique. | يحذف البطاقة وكل السجل. | ☑ 2026-12-18 |
| `proClient.deleteConfirm.question` | Supprimer la fiche de {client} ? | حذف بطاقة {client}؟ | ☑ 2026-12-18 |
| `proClient.deleteConfirm.effect` (n = tous ses rendez-vous, annulés compris) | {n, plural, =0 {Sa fiche et son numéro seront effacés.} one {Sa fiche, son numéro et son rendez-vous seront effacés.} other {Sa fiche, son numéro et ses {n} rendez-vous seront effacés.}} | {n, plural, =0 {ستُحذف البطاقة والرقم.} one {ستُحذف البطاقة والرقم وموعد واحد.} two {ستُحذف البطاقة والرقم وموعدان.} few {ستُحذف البطاقة والرقم و{n} مواعيد.} many {ستُحذف البطاقة والرقم و{n} موعدًا.} other {ستُحذف البطاقة والرقم و{n} موعد.}} | ☑ 2026-12-18 |
| `proClient.deleteConfirm.upcoming` (seulement si au moins un rendez-vous à venir) | {n, plural, one {Son rendez-vous à venir sera supprimé, et son créneau redeviendra libre.} other {Ses {n} rendez-vous à venir seront supprimés, et leurs créneaux redeviendront libres.}} | {n, plural, one {سيُحذف الموعد القادم، ويصبح وقته متاحًا من جديد.} two {سيُحذف الموعدان القادمان، وتصبح أوقاتهما متاحة من جديد.} few {ستُحذف {n} مواعيد قادمة، وتصبح أوقاتها متاحة من جديد.} many {سيُحذف {n} موعدًا قادمًا، وتصبح أوقاتها متاحة من جديد.} other {سيُحذف {n} موعد قادم، وتصبح أوقاتها متاحة من جديد.}} | ☑ 2026-12-18 |
| `proClient.deleteConfirm.noMessage` (avec `.upcoming`, seulement dans ce cas) | {client} ne recevra aucun message. Pensez à prévenir ce client vous-même. | لن تُرسل أي رسالة إلى {client}. لا تنسوا إخبار هذا الزبون بأنفسكم. | ☑ 2026-12-18 |
| `proClient.deleteConfirm.final` | Cette suppression est définitive. | هذا الحذف نهائي. | ☑ 2026-12-18 |
| `proClient.deleteConfirm.yes` | Oui, supprimer ce client | نعم، حذف هذا الزبون | ☑ 2026-12-18 |
| `proClient.deleteConfirm.no` | Non, garder ce client | لا، الإبقاء على هذا الزبون | ☑ 2026-12-18 |
| `proClient.deleting` | Suppression… | جارٍ الحذف… | ☑ 2026-12-18 |
| `proClient.error.deleteFailed` | La fiche n'a pas pu être supprimée. Vérifiez votre connexion, puis réessayez. | تعذّر حذف البطاقة. تحقّقوا من الاتصال ثم أعيدوا المحاولة. | ☑ 2026-12-18 |
| `proClient.deleted` (message vert sur P7) | La fiche de {client} est supprimée. | تم حذف بطاقة {client}. | ☑ 2026-12-18 |

Ordre des lignes de l'encadré : question, `effect`, `upcoming` et `noMessage` (s'il y a des rendez-vous à venir), `final`, puis les deux boutons. Clés existantes réutilisées : `common.offline`.

## Hors périmètre
- Exporter les données d'un client (non prévu).
- Supprimer un seul rendez-vous (l'annulation existe, ticket 018).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : proposition pour les rendez-vous à venir d'un client supprimé : supprimés sans message (le client a souvent demandé lui-même l'effacement) ; la confirmation le dit. **À confirmer par le PO** avant le développement ; l'autre possibilité est d'annuler d'abord avec le message WhatsApp habituel.
- 2026-12-18, porteur (décision 50, point 2) : maquette de la confirmation sur P8 validée ; **supprimer un client supprime ses rendez-vous à venir sans message WhatsApp, et un encadré le dit avant**. CA3 est donc confirmé. Les critères 7 à 13 de la partie 8 de `docs/design/maquettes/p8-fiche-client.md` complètent CA1 à CA7.
- 2026-12-18, PO : règle [P] (S-058) — tout est effacé en une fois (fiche, numéro, tous les rendez-vous, annulés compris, leurs messages et liens) ; les rendez-vous à venir sont supprimés sans message, même quand WhatsApp est branché ; la confirmation donne les vrais nombres et dit « ne recevra aucun message » ; un rendez-vous déjà commencé compte parmi les rendez-vous effacés, pas parmi les « à venir ». Raison : le cas courant est un client qui a demandé l'effacement (loi 09-08, art. 8, S-016) ; un message d'annulation automatique dans ce cas serait déroutant ; le professionnel reste libre de prévenir lui-même.
- 2026-12-18, PO : bouton **à contour framboise avec une corbeille**, en bas de la fiche, jamais plein (maquette P8, 2.2) ; seule l'étape de confirmation a un bouton plein.

## Réalisation (développeur, 18/12/2026)

Ce qui est fait :
- **P8** : « Supprimer ce client » (contour framboise, corbeille, jamais plein) avec « Efface sa fiche et tout son historique. », tout en bas : sur téléphone après l'historique, séparé par un trait ; sur ordinateur collé en bas de la carte de gauche par la grille, mais **après les rendez-vous dans l'ordre du clavier** (maquette, partie 6). Un appui remplace le bouton par l'encadré (question focalisée, lignes `effect`, puis `upcoming` et `noMessage` seulement s'il y a des rendez-vous à venir, `final`, « Oui » plein, « Non » à contour). Échap ou « Non » referment et rendent le focus au bouton. Sans JavaScript : lien vers `?supprimer`, formulaire ordinaire. Pendant l'envoi : `proClient.deleting`, `aria-busy`, second appui sans effet. Hors ligne : `error.deleteFailed` dans l'encadré resté ouvert.
- **Données** : `deleteClient` (couche d'accès) fait un seul `DELETE … RETURNING` dans une transaction ; la cascade de la base efface rendez-vous (annulés compris), `Reminder` et `AccessLink` ; aucun message créé ; `UsageEvent` et compte du client (`User`) intacts. Le verrou des réservations du professionnel (BUG-004) est pris d'abord : une réservation simultanée du même numéro passe avant (effacée avec la fiche) ou après (fiche neuve, CA6). Fiche inconnue, déjà supprimée ou d'un autre professionnel : `RecordNotFoundError` (rien ne change).
- **Après « Oui »** : redirection vers `/pro/clients?supprime=1` ; le nom voyage dans un témoin `rdv_client_deleted` (HttpOnly, `Path=/pro/clients`, 60 s), **jamais dans l'adresse** ; P7 montre `proClient.deleted` (`role="status"`, focalisé) seulement si l'adresse et le témoin sont là. Second envoi d'un double appui : même retour, sans message, rien de plus effacé.

### Fichiers modifiés
- `packages/db/src/professional-scope.ts` (`deleteClient` : transaction, verrou, rend le nom)
- `packages/db/src/client-deletion.int.test.ts` (nouveau, 8 tests)
- `apps/web/src/app/(app)/pro/(espace)/clients/[id]/actions.ts` (nouveau, action serveur)
- `apps/web/src/app/(app)/pro/(espace)/clients/[id]/page.tsx` (zone de suppression, encadré, grille ordinateur)
- `apps/web/src/app/(app)/pro/(espace)/clients/page.tsx` (message après suppression)
- `apps/web/src/pro-clients/delete-client-controls.tsx`, `delete-client-flow.ts`, `delete-client-flow.test.ts` (nouveaux)
- `packages/i18n/src/messages/fr/proClient.json`, `ar/proClient.json` (clés exactes de la fiche)
- `e2e/tests/supprimer-un-client.spec.ts` (nouveau), `e2e/tests/captures-035.spec.ts` (nouveau)

### Comment tester
- `pnpm check` ; `E2E_PORT=3401 pnpm --filter @rdv/e2e test:e2e supprimer-un-client vos-clients`.
- Captures : `docs/captures/035/` (ignoré par Git), produites par `CAPTURES_DIR=… pnpm exec playwright test captures-035 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` : thème A fr et ar, téléphone et ordinateur (bouton, encadré avec et sans rendez-vous à venir, P7 après suppression), encadré dans B et C, 320 px à 200 %. Les captures « avant » sont celles du ticket 019 (`p8-fiche-*`).
- À la main : `pnpm db:seed`, `pnpm dev`, ouvrir un client depuis « Vos clients », « Supprimer ce client ».

### Points d'attention pour la revue
- **Visio en cours** : si un rendez-vous est en cours de visio au moment de la suppression, les personnes déjà dans la salle LiveKit y restent jusqu'à la fin de leur jeton court ; plus personne ne peut entrer (lien et rendez-vous effacés). Fermer la salle demanderait un appel LiveKit (`deleteRoom`), hors du périmètre ; à trancher par l'architecte si besoin.
- **Rappel en cours d'envoi** : la tâche planifiée tient la ligne du rendez-vous (`FOR SHARE`) ; la suppression attend la fin de cet envoi (le message déjà parti est parti). Un rappel pas encore pris n'est jamais envoyé. Les accusés de WhatsApp arrivés ensuite tombent sur « message inconnu » (déjà prévu par le webhook).
- **Témoin `rdv_client_deleted`** : nouveau témoin de une minute contenant le nom de la fiche supprimée, sur le navigateur du professionnel ; à citer dans la page « confidentialité » (ticket 037).
- **Défaut du 019 repéré, non corrigé ici** : sur P8, à 320 px avec la police à 200 % en français, la plage horaire des lignes de rendez-vous déborde de sa ligne (`layoutProblems` : « texte qui déborde » sur les liens). Le test 320 px du 035 écarte ces lignes et ne vérifie que la carte, le bouton et l'encadré. À ouvrir en bug.
- **BUG-011** (coupure pendant l'envoi alors que le navigateur se croit en ligne) vaut aussi pour cet encadré.
- Sur ordinateur, la carte de gauche n'a plus d'ombre (deux morceaux de grille : carte puis zone de suppression, bordures raccordées).
- Non vérifié sur l'appareil de test (téléphone Android, appli) ni en mode sombre forcé ; arabe non relu par un locuteur natif depuis la fiche.

### Correction après revue (18/12/2026)
- **Mots coupés à 320 px et 200 %** (bloquant) : sous 20 em de largeur, l'encadré est moins rembourré (`p-3`) et déborde un peu sur la marge de la page (`-mx-2`) ; les corbeilles du bouton « Supprimer ce client » et de « Oui » sont masquées et les trois boutons moins rembourrés (`px-2`). Les 2 tests « aucun mot coupé » de la QA sont réactivés et verts (fr et ar, 4 projets). Leur découpage accepte désormais un passage à la ligne **après un trait d'union** (« rendez- / vous », « vous- / même »), coupure normale en typographie française ; chaque morceau doit tenir sur sa ligne.
- **Message relu au rechargement** (mineur) : une fois le message affiché sur P7, `?supprime=1` quitte l'adresse (`history.replaceState`, sans recharger) et le témoin est effacé par une nouvelle route `POST /api/pro/clients/message-supprime` (ne lit rien, ne touche qu'à ce témoin). Sans JavaScript, le témoin s'éteint seul au bout d'une minute. Test e2e : témoin absent puis rechargement sans message ; le test QA des réglages du témoin bloque cette route pour les lire.
- Captures 320 px refaites dans `docs/captures/035/`.

## Revue + QA (18/12/2026)

**Verdict : rouge**. Le fond est solide (effacement complet en une transaction, aucun message, cloisonnement, double envoi, verrou, témoin sûr), mais à 320 px avec la police à 200 % l'encadré coupe des mots en deux, en français comme en arabe : critère 12 de la maquette P8 (« aucun texte coupé ») non tenu. Correction de mise en page courte, puis nouvelles captures.

### Suite complète
- `pnpm check` : vert (format, lint, types, build) ; unitaires et intégration 1 837 tests, 0 échec (domain 525, web 653, db 261 avec l'ajout QA, i18n 157, integrations 130, jobs 40, autres 71).
- e2e liés (`E2E_PORT=3411`, `supprimer-un-client` et `vos-clients`, 4 projets) : 120 réussis, 0 échec (avec le test ajouté sur le nom arabe et le témoin) ; 8 désactivés (`test.fixme`, mots coupés, voir plus bas).

### Critères d'acceptation
- CA1 : ✅ e2e (bouton à contour, encadré, vrais nombres 0, 2, 4, 200 ; lignes « à venir » et « aucun message » seulement s'il y en a ; jamais en un clic).
- CA2 : ✅ intégration (fiche, rendez-vous annulés compris, `Reminder`, `AccessLink` effacés ; `UsageEvent` et `User` intacts ; fiche du même compte chez un autre professionnel intacte).
- CA3 : ✅ intégration + e2e (aucun message créé ni restant ; créneau reprenable ; lien déjà envoyé → « Ce lien n'est plus valable »).
- CA4 : ✅ intégration (A ne supprime rien chez B ; deux envois simultanés = un effet) + e2e sans JavaScript à deux onglets.
- CA5 : ✅ e2e (P7, `role="status"` focalisé, nombres recalculés).
- CA6 : ✅ intégration (fiche neuve sans historique).
- CA7 : ⚠️ tests et axe dans les trois thèmes verts ; **condition « 320 px et 200 % » non tenue** (voir Bloquant) ; captures pas encore validées par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ (axe encadré ouvert) ; police agrandie et petit écran : ❌ mots coupés (voir Bloquant) ; hors ligne : ✅ ; états vide / erreur / envoi : ✅ ; 0 et 200 rendez-vous : ✅ ; fr et ar : ✅ textes conformes à la fiche, mot pour mot ; téléphone et ordinateur : ✅ ; clavier : ✅ (focus, Échap, retour du focus) ; sans JavaScript : ✅.

### Revue de code
Bloquant :
- `apps/web/src/pro-clients/delete-client-controls.tsx` (encadré `p-5` + `border-2`, dans la page déjà rembourrée) : à 320 px et 200 %, la colonne de texte de l'encadré ne fait que quelques caractères ; `overflow-wrap: anywhere` coupe alors les mots : « Supprime / r la fiche », « redeviendro / nt », « vous- / même. », bouton « Oui, sup / prim / er ce clien / t » ; en arabe « حذ / ف », « الزبو / ن » (visible aussi sur les captures `p8-confirmation-police-200-320px-*`). Le test du 035 à 320 px ne le voit pas : `layoutProblems` ne cherche que les débordements. Correction proposée : sous `@max-[20em]/frame`, rembourrage réduit de l'encadré (par ex. `p-3`) et corbeille masquée dans « Oui » (comme les icônes des lignes) ; puis réactiver les deux tests `test.fixme` « aucun mot coupé » de `e2e/tests/supprimer-un-client.spec.ts` et refaire les captures 320 px.

Important :
- (aucun)

Mineur :
- `apps/web/src/app/(app)/pro/(espace)/clients/page.tsx` : le témoin `rdv_client_deleted` n'est pas effacé après lecture (une page serveur ne peut pas écrire de témoin) ; recharger P7 dans la minute remontre le message. Sans gravité ; à laisser ou à effacer par un petit gestionnaire de route si on y tient.
- Encadré sur ordinateur : la colonne de gauche (20 rem au plus) fait passer « Oui, supprimer ce client » sur deux lignes (capture `p8-confirmation-a-venir-A-argile-fr-ordinateur`), alors que la planche 3d de la maquette le montre sur 560 px, sur une ligne. Ni coupure de mot ni défaut d'accès : avis QA, acceptable ; à montrer au porteur avec les captures. S'il gêne, le même rembourrage réduit que pour le bloquant (ou `pb`/`px` de l'encadré à 4) suffit sans élargir la colonne.
- Les nombres de l'encadré sont ceux de l'affichage : une réservation arrivée entre l'ouverture et « Oui » est effacée aussi, sans être annoncée. Cas rare, conforme à l'esprit de la décision 50 ; pas de changement demandé.

Avis sur les points ouverts du développeur :
- **Visio en cours** : acceptable pour la V1 (personne ne peut plus entrer ; les présents restent jusqu'à la fin de leur jeton court). Effet de bord à connaître : les minutes de cette visio ne sont plus comptées (`recordLiveKitEventForWebhook` → `UNKNOWN_ROOM`, le rendez-vous n'existe plus). Pas un défaut pour le 035 ; à noter pour le ticket du plafond mensuel si un jour on veut fermer la salle (`deleteRoom`) ou compter quand même.
- **Rappel en cours d'envoi** : lu dans `reminder-dispatch.ts` : la tâche relit le message sous verrou et sort sans rien écrire s'il a disparu. Correct.
- **Témoin à citer dans la page « confidentialité » (037)** : d'accord.
- **Défaut 019 à 320 px (plage horaire qui déborde)** : déjà connu du 019 ; à ouvrir en bug par le chef de projet si ce n'est pas fait (non ouvert ici pour éviter un doublon).
- Sécurité : professionnel pris de la session, identifiant lié côté serveur puis revérifié par la couche d'accès ; action serveur protégée par le contrôle d'origine de Next ; aucun nom dans l'adresse ni dans les journaux (seul le nom de l'erreur est journalisé). Rien à redire.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `client-deletion.int.test.ts` « attend le verrou des réservations du professionnel » : tant qu'une réservation tient le verrou, la fiche n'est pas supprimée ; ensuite elle l'est.
- `supprimer-un-client.spec.ts` « nom en lettres arabes… témoin HttpOnly… » : nom arabe rendu intact sur P7, absent de l'adresse ; témoin HttpOnly, `Path=/pro/clients`, `SameSite=Lax`, 60 s au plus.
- `supprimer-un-client.spec.ts` « 320 px et police à 200 %, aucun mot coupé » (fr, ar), avec l'aide `brokenWords` : **désactivé (`test.fixme`)** en attendant la correction du bloquant ; activé, il échoue aujourd'hui sur « Supprimer, redeviendront, vous-même., supprimer, client » et « حذف, الزبون ».

### Contre-épreuves
- Verrou retiré de `deleteClient` (`professional-scope.ts`) → le test du verrou échoue ; annulée, `git diff` vide.
- Filtre `"professionalId"` retiré du `DELETE` → « A ne supprime rien chez B » échoue ; annulée, `git diff` vide.
- Retour du focus au bouton retiré (`delete-client-controls.tsx`) → les deux tests e2e Échap et « Non » échouent (`toBeFocused`) ; annulée, `git diff` vide.
- Test « aucun mot coupé » activé sur le code actuel → échoue (fr et ar), ce qui prouve qu'il voit le défaut ; la zone du bouton fermé, elle, passe.

### Non vérifié
- Appareil de test (téléphone Android, appli), police système réelle, mode sombre forcé.
- Visio réellement en cours pendant la suppression (lu dans le code seulement).
- Arabe non relu par un locuteur natif.

### Recontrôle du 18/12/2026

**Verdict : vert.** Le bloquant et le premier point mineur sont corrigés (commits 9ae16b8, 26eb882, 7c3c9b3).

- Suite complète : `pnpm check` vert, 1 838 tests unitaires et d'intégration, 0 échec (web 654) ; e2e `supprimer-un-client` et `vos-clients` (`E2E_PORT=3411`, 4 projets) : 128 réussis, 0 échec, 0 désactivé (les tests « aucun mot coupé » sont réactivés).
- **Mots coupés à 320 px et 200 %** : corrigé (encadré `p-3` et `-mx-2`, corbeilles masquées et boutons moins rembourrés sous 20 em). Captures `p8-confirmation-police-200-320px-*` relues : « Oui, supprimer / ce client », « نعم، حذف هذا / الزبون », plus aucun mot coupé. Contre-épreuve : correction retirée → les deux tests échouent (« Supprimer, redeviendront, supprimer, client » et « حذف, الزبون ») ; annulée, `git diff` vide.
- **Changement de `brokenWords`** (passage à la ligne accepté juste après un trait d'union : « rendez- / vous », « vous- / même. ») : acceptable. C'est la coupure normale des mots composés en typographie française, le texte reste entier et lisible ; une coupure au milieu d'un mot reste détectée (contre-épreuve ci-dessus). Sans effet sur l'arabe (pas de trait d'union).
- **Route `POST /api/pro/clients/message-supprime`** : ne lit rien (ni session, ni base, ni corps ; le témoin n'est d'ailleurs pas envoyé à ce chemin) et n'écrit qu'un `Set-Cookie` qui expire `rdv_client_deleted` (mêmes réglages, `Max-Age=0`) ; réponse 204 vide, `no-store`. Hors du relais `/pro` (pas de session prolongée). Appelée depuis un autre site, elle ne peut qu'effacer ce message d'une minute chez le professionnel : sans danger, rien à lire en retour. L'annonce `?supprime=1` quitte aussi l'adresse (`history.replaceState`) ; recharger ne remontre pas le message (e2e).
- Reste mineur, sans changement demandé : nombres de l'encadré figés à l'affichage ; « Oui, supprimer ce client » sur deux lignes sur ordinateur (à montrer au porteur avec les captures) ; minutes d'une visio en cours non comptées après la suppression.
- Non vérifié, inchangé : appareil de test (Android, appli), police système réelle, mode sombre forcé, visio réellement en cours, arabe non relu par un locuteur natif. Captures encore à valider par le porteur.

## Recette PO (18/12/2026)

**Verdict : accepté avec une réserve** (ticket de suite décrit au point 1, non bloquant). Recette **sur dossier** : lecture de la fiche (Réalisation, Revue + QA, recontrôle), de la décision 50, de S-058 et des captures `docs/captures/035/` (confirmation avec et sans rendez-vous à venir, fr et ar, téléphone et ordinateur ; P7 après suppression). Écrans déjà validés par le porteur. Non vérifié sur l'appareil de test.

### Règles métier
- **Rendez-vous à venir supprimés sans message WhatsApp** (décision 50, point 2 ; S-058) : conforme. Aucun message créé ni restant (CA3, intégration + e2e) ; un rappel pas encore pris n'est jamais envoyé ; un lien déjà envoyé mène à « Ce lien n'est plus valable ».
- **Avertissement avant** : conforme. L'encadré donne les vrais nombres (capture : 2 + 9 + 1 = « ses 12 rendez-vous », « Ses 2 rendez-vous à venir ») et dit « Youssef El Idrissi ne recevra aucun message. Pensez à prévenir ce client vous-même. » ; sans rendez-vous à venir, les lignes `upcoming` et `noMessage` sont absentes (capture Hind Berrada), comme prévu.
- **Compte du client intact** : conforme (CA2, `User` intact ; la fiche du même compte chez un autre professionnel aussi). Compteurs anonymes (`UsageEvent`) gardés.
- Jamais en un clic, bouton à contour en bas, seul « Oui » est plein : conforme dans les trois thèmes.

### Textes visibles
- Français et arabe conformes mot pour mot au tableau « Textes exacts » (QA, et relu sur les captures). Formes plurielles arabes justes sur les captures : « و12 موعدًا » (many), « سيُحذف الموعدان القادمان، وتصبح أوقاتهما » (two).
- Message de P7 : « La fiche de Youssef El Idrissi est supprimée. » ; compteurs recalculés.
- La coupure « rendez- / vous » à 320 px et 200 % est une coupure normale après trait d'union : acceptée.
- Arabe toujours à faire relire par un locuteur natif (comme pour toute l'étape 7) ; ne bloque pas la fusion.

### Points tranchés
1. **Réservation arrivée entre l'ouverture de l'encadré et « Oui »** : effacée sans être annoncée. Cas rare (quelques secondes à quelques minutes), mais c'est le seul où l'encadré ne dit pas la vérité, et le client vient de recevoir la confirmation de sa réservation : il peut se présenter ou attendre la visio sans que personne ne l'ait prévenu. **Non bloquant pour le 035** ; ticket de suite à créer par le chef de projet (taille XS) :
   - Titre : « Supprimer un client : vérifier les nombres au moment du “Oui” ».
   - CA1 : l'encadré envoie avec « Oui » le nombre de rendez-vous à venir qu'il affichait ; le serveur le recompte sous le verrou des réservations, dans la même transaction.
   - CA2 : si le nombre a changé, **rien n'est supprimé** ; l'encadré reste ouvert avec les nouveaux nombres et une ligne en tête, annoncée au lecteur d'écran : `proClient.deleteConfirm.changed` = « Un rendez-vous vient d'être réservé. Vérifiez, puis confirmez de nouveau. » / « تم حجز موعد للتو. تحقّقوا ثم أكّدوا من جديد. » (arabe à relire par un locuteur natif).
   - CA3 : sans JavaScript, même règle (la page de confirmation se réaffiche avec les nouveaux nombres).
   - CA4 : un rendez-vous passé, annulé ou terminé entre-temps ne bloque pas (seul le nombre « à venir » est comparé) ; double envoi toujours sans effet en plus.
   - CA5 : test d'intégration (réservation insérée entre l'affichage et l'envoi → rien d'effacé) et e2e fr et ar.
2. **« Oui, supprimer ce client » sur deux lignes sur ordinateur** : accepté tel quel. Aucun mot coupé, bouton bien lisible et assez grand, écrans validés par le porteur. Pas de ticket.
3. **Minutes d'une visio en cours non comptées après la suppression** : accepté. Aucun effet pour le professionnel ni pour le client aujourd'hui (rien n'est facturé au client ; le plafond mensuel n'est pas fixé). À reprendre dans le ticket qui fixera le plafond de visio après le pilote : compter ces minutes ou fermer la salle à la suppression. Pas de ticket maintenant.
4. **Témoin `rdv_client_deleted`** : la page « confidentialité » est le bon endroit (liste des cookies nécessaires). Ajouté aux décisions de la fiche du ticket 037, avec un texte proposé.

### Registre des sources
S-058 inchangée ; elle couvre la règle livrée.

## PR
