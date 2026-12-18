# Ticket 034 — Votre compte : corriger le nom affiché et le métier (écran P11)

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 009, 020 ; maquette de l'écran P11 validée
- **Besoins** : décision 20.3 (« le professionnel corrige son nom et son métier ») ; loi 09-08, droit de rectification (avis du PO) ; architecture parties 5.5, 7.2 (P11)
- **Recette PO** : requise (textes, règle du lien inchangé)
- **Branche** : `feature/034-votre-compte`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). Sans cette correction, une faute de frappe dans le nom resterait dans tous les rappels WhatsApp du professionnel (avis du PO).

## Objectif
Depuis ses Réglages, le professionnel ouvre « Votre compte », corrige son nom affiché et son métier, et enregistre. Son lien de réservation ne change pas.

## Critères d'acceptation
- [ ] CA1 : entrée « Votre compte » dans P9 ; écran P11 conforme à la maquette : nom affiché (obligatoire) et métier (facultatif, texte libre), mêmes règles de saisie que P2 (ticket 009) ; une action principale « Enregistrer ». La place de « Supprimer mon compte » est prévue en bas de l'écran (ticket 036), absente ici.
- [ ] CA2 : le lien (`slug`) **ne change pas** quand le nom change ; le texte de l'écran le dit.
- [ ] CA3 : effets : la page du lien, l'aperçu du lien (pour les nouveaux partages) et les messages WhatsApp **à venir** prennent le nouveau nom ; les messages déjà envoyés restent tels quels.
- [ ] CA4 : seul le professionnel connecté modifie son propre profil (test « A ne modifie rien chez B »).
- [ ] CA5 : erreurs claires au vouvoiement (nom vide, trop long).
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long, nom en arabe, métier effacé
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p11-votre-compte.md` (maquette validée, décision 50). **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038 (dans les JSON). Les clés de la suppression du compte (`proAccount.delete.*`, `proAccount.deleteConfirm.*`…) sont dans la fiche 036.

**Champs : pas de nouvelles clés.** P11 réutilise directement celles de P2 (`proProfile.nameLabel`, `.nameHint`, `.professionLabel`, `.professionHint`, `.counter`, `.error.nameRequired`, `.error.nameTooShort`, `.error.nameTooLong`, `.error.professionTooLong`) : un seul texte, une seule règle. `proAccount.nameLabel` et `proAccount.professionLabel` (ancienne version de cette fiche) ne sont donc pas créées.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proSettings.account.label` (ligne des Réglages ; valeur affichée : « {nom} · {métier} », ou le nom seul si le métier est vide) | Votre compte | حسابكم | ☑ 2026-12-18 |
| `proNav.accountLabel` (nom en bas du menu de côté, devenu un lien ; lu) | {name}, votre compte | {name}، حسابكم | ☑ 2026-12-18 |
| `proAccount.pageTitle` (onglet) | Votre compte · Rendo | حسابكم · روندو | ☑ 2026-12-18 |
| `proAccount.title` | Votre compte | حسابكم | ☑ 2026-12-18 |
| `proAccount.intro` | Vos clients voient votre nom et votre métier sur votre page et dans leurs rappels. | يرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم. | ☑ 2026-12-18 |
| `proAccount.linkUnchanged` (encadré d'information) | Votre lien ne change pas : {link}. Les messages déjà envoyés à vos clients gardent l'ancien nom. | رابطكم لا يتغير: {link}. الرسائل المرسلة سابقًا إلى زبائنكم تحتفظ بالاسم القديم. | ☑ 2026-12-18 (« messages » plutôt que « rappels » : vaut aussi pour les messages d'annulation et le lien déjà partagé) |
| `proAccount.save` | Enregistrer | حفظ | ☑ 2026-12-18 |
| `proAccount.saved` (message vert sur P9) | Vos changements sont enregistrés. | تم حفظ تغييراتكم. | ☑ 2026-12-18 |
| `proAccount.error.saveFailed` | Vos changements n'ont pas pu être enregistrés. Réessayez dans un instant. | تعذّر حفظ تغييراتكم. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-18 |
| `proAccount.login.title` | Pour vous connecter | لتسجيل دخولكم | ☑ 2026-12-18 |
| `proAccount.login.email` | Adresse e-mail | البريد الإلكتروني | ☑ 2026-12-18 |
| `proAccount.login.phone` | Numéro WhatsApp | رقم واتساب | ☑ 2026-12-18 |
| `proAccount.login.private` | Vos clients ne les voient pas. | لا يراهما زبائنكم. | ☑ 2026-12-18 |

`{link}` : l'adresse sans `https://` (« rendo.ma/nadia-tazi »), isolée de gauche à droite dans la page arabe. Clés existantes réutilisées : `proProfile.*` (ci-dessus), `common.optional`, `common.saving`, `common.offline`, `proSettings.back` et `proSettings.backLabel`.

## Hors périmètre
- Changer son lien, son adresse e-mail ou son compte Google (non prévus).
- Supprimer son compte (ticket 036).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : le lien reste celui créé à l'inscription, même si le nom change, parce qu'il a déjà été partagé (partie 5.5).
- 2026-12-18, porteur (décision 50) : maquette P11 validée (`docs/design/maquettes/p11-votre-compte.md`). Point 3 : le **nom en bas du menu de côté ouvre « Votre compte »** (clé `proNav.accountLabel`) ; « Se déconnecter » n'est plus que dans les Réglages (ticket 020). Les critères 1 à 6 de la partie 8 de la maquette complètent CA1 à CA6.
- 2026-12-18, PO : la carte **« Pour vous connecter »** (adresse e-mail et numéro WhatsApp, en lecture seule, « Vos clients ne les voient pas. ») fait partie de ce ticket. Rien n'y est modifiable : le numéro le sera au ticket 040-c, l'adresse n'est pas prévue. Cohérent avec P2, qui dit déjà du numéro « Il sert à vous connecter ».
- 2026-12-18, PO : enregistrer **sans changement** revient aux Réglages sans message ; avec un changement, `proAccount.saved`. Le texte « Votre lien ne change pas » est toujours visible, même avant une modification (c'est la crainte n° 1).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
