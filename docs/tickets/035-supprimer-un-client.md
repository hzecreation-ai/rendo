# Ticket 035 — Supprimer un client (depuis sa fiche, écran P8)

- **Statut** : en cours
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
