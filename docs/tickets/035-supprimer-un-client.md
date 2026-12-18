# Ticket 035 — Supprimer un client (depuis sa fiche, écran P8)

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
