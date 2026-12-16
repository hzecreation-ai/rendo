# Ticket 015 — Le client réserve sans compte (écrans C2 « Vos coordonnées » et C3 « Rendez-vous réservé »)

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #26)
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 002, 004, 014 (C2 et C3 héritent du thème du professionnel, ticket 032-b) ; identité visuelle validée ; maquettes des écrans C2 et C3 validées le 2026-12-15 (décision 40)
- **Maquettes de référence** : `docs/design/maquettes/c2-vos-coordonnees.html` et `.md`, `docs/design/maquettes/c3-rendez-vous-reserve.html` et `.md`, version 1 du 2026-12-15, **validées par le porteur le 2026-12-15** (décision 40 : « oui je valide tout »). En cas d'écart entre une fiche et ce ticket, **ce ticket l'emporte** pour les textes et les règles du numéro.
- **Besoins** : périmètre point 3 ; principe « deux types de comptes » (réserver sans compte la première fois) ; décisions 8, 16.3, 17.6 (deux rappels), 20.2 (page « confidentialité »), 20.4, 25, 26, 34, 40 ; architecture parties 5.2, 6.1 (réservation, fiche client), 7.1 (C2, C3), 9.1, 9.3, 10 ; ADR 005, 006
- **Recette PO** : requise (mention d'information, textes, règles du numéro, règle « créneau pris », annonce des rappels)
- **Branche** : `feature/015-reserver-sans-compte`

## Besoin (porteur)
« Le 1er point oui ça peut être une option pour un premier client ! » (décision 8) ; « Le client réserve par ce lien, sans compte la première fois, et le professionnel le voit aussitôt dans son agenda » (décision 16.3).

## Objectif
Après avoir appuyé sur une heure (C1), le client arrive directement sur « Vos coordonnées » (C2), donne son nom et son numéro WhatsApp, lit une courte phrase sur ce que deviennent ces données, réserve, et voit une page de confirmation (C3). Le rendez-vous est enregistré, sa fiche client est retrouvée ou créée chez ce professionnel, et ses rappels sont planifiés (envoyés plus tard, ticket 021).

## Critères d'acceptation

### C2 « Vos coordonnées »
- [ ] CA1 : écran C2 conforme à la maquette validée (fiche, parties 2, 5 et 6) : en-tête du professionnel comme sur C1 **sans lien de langue** (la langue est celle choisie sur C1) ; titre ; carte « Votre créneau » (jour du Maroc en entier, heure avec `time.oneZone`, mode en mot et icône) avec le lien « Changer » ; **deux champs et rien d'autre** (nom, numéro WhatsApp) ; mention d'information `booking.details.remindersNotice` au-dessus du bouton ; une action principale « Réserver » (en bas de l'écran sur téléphone, à la fin du formulaire sur ordinateur ; dans l'ordre du code, après la mention). Ouvert sans créneau valable (adresse tapée, créneau absent ou faux) → retour à C1 sans message.
- [ ] CA1 bis : « Changer » ramène à C1 sur le jour du créneau ; revenir ensuite à C2 remet le nom et le numéro déjà tapés. Après une erreur ou un retour « créneau pris », la saisie est aussi remise. Rien n'est gardé côté serveur avant la réservation (saisie gardée le temps de la visite seulement).
- [ ] CA1 ter, nom : obligatoire ; de 1 à ~~80~~ **60** caractères après suppression des espaces au début et à la fin (longueur JavaScript, comme `maxlength` ; réponse de l'architecte du 2026-12-15, question 1) ; toutes écritures acceptées (arabe, latin, mélange) ; `dir="auto"`, `autocomplete="name"` ; vide → `booking.error.nameRequired` ; trop long (possible seulement sans la limite du navigateur) → `booking.error.nameTooLong`.
- [ ] CA1 quater, numéro [P] (S-032) : obligatoire ; le champ contient « +212 » suivi d'une espace à l'arrivée ; `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"` ; espaces, tirets, points et parenthèses tolérés ; **chiffres arabes orientaux (٠ à ٩, ۰ à ۹) convertis en chiffres 0 à 9** (claviers arabes des téléphones) ; enregistré au format international (E.164). Règles :
  - **numéro marocain** (+212, 00212, ou 10 chiffres commençant par 0 tapés après avoir effacé « +212 ») : accepté seulement s'il est un **mobile** selon la même règle de forme que le numéro du professionnel (S-028 : 06 ou 07 suivi de 8 chiffres ; pas la classification « mobile » de `libphonenumber-js`, abandonnée au ticket 009) ; **le 0 tapé après « +212 » est retiré** (« +212 0612345678 », cas fréquent quand le client tape son numéro sans effacer « +212 ») ; fixes (05…) et autres préfixes refusés ;
  - **numéro étranger** : accepté si `libphonenumber-js` le juge valide pour son pays (`isValidNumber`), sans contrôle du type mobile (beaucoup de pays, dont le Canada et les États-Unis, ne distinguent pas mobile et fixe) ;
  - refus → `booking.error.invalidPhone` ;
  - **jamais refusé parce qu'un compte porte déjà ce numéro**, ni parce qu'il a déjà servi chez ce professionnel (décision 34, S-027).
- [ ] CA1 quinquies, vérification : au moment de « Réserver » seulement (sur le serveur, et dans le navigateur si le JavaScript est chargé), jamais pendant la frappe ; focus sur le premier champ en erreur ; erreur reliée au champ (`aria-describedby`, `aria-invalid="true"`), bord framboise et icône (jamais la couleur seule). Touche Entrée dans un champ = « Réserver ».
- [ ] CA2 : le créneau est revérifié sur le serveur ; insertion protégée par la contrainte anti-chevauchement ; deux clients sur le même créneau → le second revient à C1, même jour, avec `booking.error.slotTaken` (test d'intégration en parallèle) ; créneau qui n'est plus proposé (devenu trop proche, S-003, ou plage retirée par le professionnel) → retour à C1, même jour, avec `booking.error.slotUnavailable` ; mode différent de celui de la plage → `booking.error.slotUnavailable`.
- [ ] CA3 : double envoi impossible (clé d'idempotence par réservation) : double appui sur « Réserver », renvoi après une coupure réseau ou « Retour » du navigateur depuis C3 → un seul rendez-vous ; bouton en cours `booking.details.submitting` avec `aria-busy="true"`, second appui sans effet ; formulaire HTML ordinaire qui marche JavaScript coupé (envoi, erreurs, passage à C3) ; hors ligne : encadré `common.offline` (`role="status"`), saisie gardée, « Réserver » renvoie la même demande.
- [ ] CA4 : fiche `Client` retrouvée par (professionnel, numéro), sinon créée ; un client qui revient sans compte retrouve son historique chez ce professionnel. Si la fiche existe déjà, son nom **n'est pas remplacé** par le nom tapé (le nom de la fiche reste stable dans l'historique du professionnel, ticket 019) ; le nom tapé est gardé sur le rendez-vous (`Appointment.bookedName`, réponse de l'architecte du 2026-12-15, question 5).
- [ ] CA5 : fuseau du navigateur du client enregistré sur le rendez-vous s'il est connu (gardé pour plus tard, jamais affiché en V1, décision 25) ; langue du rendez-vous = langue de l'interface du client (sert aux rappels) ; mode du rendez-vous recopié de la plage du créneau choisi (décision 20.4), revérifié sur le serveur.
- [ ] CA6 : rappels `DAY_BEFORE` et `HOUR_BEFORE` créés en `PLANNED` ou `SKIPPED` (ticket 004) ; rien n'est envoyé dans ce ticket.
- [ ] CA8 : limitation de débit sur la réservation (par adresse IP et par numéro) ; dépassement → `booking.error.tooManyAttempts` (encadré en haut du formulaire, `role="alert"`) ; erreur imprévue du serveur → `booking.error.failed`. **Attention au partage d'adresse IP** : au Maroc, beaucoup de clients sur réseau mobile sortent par la même adresse IP de leur opérateur (traduction d'adresses chez l'opérateur) ; la limite par IP doit rester large, la limite par numéro est la vraie protection (elle protège aussi le plafond de 250 destinataires WhatsApp par 24 h, architecture 8.1, contre des réservations faites avec les numéros d'autres personnes). Valeurs fixées par l'architecte et notées dans « Décisions ».
- [ ] CA9 : journaux sans numéro complet (masqué `+2126••••12`).
- [ ] CA11 : mention d'information [P] (S-033) : `booking.details.remindersNotice` est affichée **avant** le bouton « Réserver », sans case à cocher (décision 40.2), contient le nom du professionnel et le nom du produit, et se termine par le lien `common.privacy` vers `/confidentialite` (lien ajouté par le ticket 037 ; avant, phrase sans lien).

### C3 « Rendez-vous réservé »
- [ ] CA7 : écran C3 (`/{slug}/merci`) conforme à la maquette validée : coche verte décorative (`aria-hidden`) et titre `booking.done.title` ; carte du rendez-vous (`booking.done.summaryLabel`) : jour du Maroc **en entier** (« mercredi 16 décembre », jamais « aujourd'hui » ni « demain »), heure avec `time.oneZone` (ticket 003), mode en mot et icône, et la phrase du mode : `booking.done.modeVideo` ou `booking.done.modeInPerson` (« À l'adresse convenue avec {name}. », décision 40.3 ; pas d'adresse dans le profil en V1) ; encadré des rappels ; action principale « Terminé ». La proposition de créer un compte n'apparaît pas encore (ticket 027-z). Pas de lien de langue.
- [ ] CA7 bis : annonce des rappels tirée de **l'état réel des rappels créés** (CA6), pas d'un calcul à part : `DAY_BEFORE` en `PLANNED` → `booking.done.remindersInfo` ; en `SKIPPED` → `booking.done.remindersInfoHourOnly`. Le numéro redit est celui enregistré, au format international groupé par des espaces (« +212 6 12 34 56 78 » pour un numéro marocain ; format international de `libphonenumber-js` pour les autres), dans un `<bdi dir="ltr">`, de gauche à droite aussi en arabe.
- [ ] CA7 ter : « Terminé » (`booking.done.finish`) ramène à C1 **du même professionnel** (`/{slug}`) (décision 40.4). À l'arrivée sur C3, le focus est sur le titre (`tabindex="-1"`), lu en premier. Titre de l'onglet `booking.done.pageTitle`. Recharger C3 n'envoie rien et affiche le même contenu ; C3 ouverte sans réservation valable (adresse tapée, ancien onglet) → C1 sans message. **L'adresse de C3 ne contient ni le numéro ni le nom du client** ; elle ne permet pas à un tiers d'afficher la réservation (voir « Questions à l'architecte »).
- [ ] CA7 quater : navigateur réglé sur `Europe/Paris` : même jour et même heure qu'au Maroc sur C2 et C3.

### Pour les deux écrans
- [ ] CA12 : toutes les zones à toucher ≥ 48 × 48 px ; à 320 px et police à 200 %, `fr` et `ar`, trois thèmes : aucun défilement horizontal, aucun texte coupé, « Réserver » et « Terminé » atteignables (la barre du bas n'est plus fixée quand l'écran est trop bas) ; numéro le plus long (« +212 6 12 34 56 78 », « +1 514 555 0199 ») visible en entier dans le champ ; au clavier seul, le parcours C1 → C2 → C3 se fait sans souris, focus visible ; « Changer » a le nom lu `booking.details.changeLabel`.
- [ ] CA10 : tests automatiques (réservation, créneau pris, créneau plus disponible, idempotence, fiche client, numéros du tableau ci-dessous, Playwright Chromium et WebKit `fr` et `ar`, axe sans violation critique ni sérieuse dans les trois thèmes, y compris avec les deux champs en erreur) ; suite complète verte ; captures validées par le porteur ; essai sur le téléphone du porteur en recette (clavier numérique réel, remplissage automatique de Chrome, lien ouvert depuis WhatsApp).

**Numéros à tester** (CA1 quater) :

| Saisie | Résultat |
|---|---|
| « +212 6 12 34 56 78 » | accepté → `+212612345678` |
| « 0612345678 » (après avoir effacé « +212 ») | accepté → `+212612345678` |
| « +212 0612345678 » | accepté → `+212612345678` |
| « 00212 612345678 » | accepté → `+212612345678` |
| « +212 7 01 23 45 67 » | accepté → `+212701234567` |
| « ٠٦١٢٣٤٥٦٧٨ » (chiffres arabes orientaux, après avoir effacé « +212 ») | accepté → `+212612345678` |
| « +33 6 45 12 98 70 » | accepté → `+33645129870` |
| « +1 514 555 0199 » | accepté si `libphonenumber-js` le juge valide ; sinon remplacer l'exemple par un numéro canadien de forme valide, noté dans « Réalisation » |
| « +212 6 12 34 » | refusé, `booking.error.invalidPhone` |
| « +212 5 22 12 34 56 » (fixe) | refusé, `booking.error.invalidPhone` |
| « abc » ; champ laissé à « +212 » | refusé, `booking.error.invalidPhone` |

## Conditions de vérification
- [ ] Thème clair et thème sombre : sans objet (thèmes clairs seuls, `color-scheme: light`) ; rendu quand le téléphone assombrit la page à vérifier sur l'appareil (sinon « non vérifié »)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite pour C2 et pour C3, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur (champs en erreur, trop d'essais, erreur du serveur, créneau pris)
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long en deux écritures, numéro avec espaces, `00212`, `+212 0…`, chiffres arabes orientaux, numéro français ou canadien
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, d'une main, clavier numérique pour le numéro, navigateur intégré de WhatsApp
- [x] Français et arabe (droite à gauche) : numéro de téléphone toujours affiché de gauche à droite
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-15 d'après les fiches des maquettes validées. **Tout l'arabe est à faire relire par un locuteur natif avant la recette** (capture à l'appui) ; le relecteur peut corriger l'arabe sans repasser par le PO, en le notant ici.

### C2
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `booking.details.pageTitle` *(onglet)* | Vos coordonnées · {name} | معلوماتكم · {name} | ☑ 2026-12-15 |
| `booking.details.title` | Vos coordonnées | معلوماتكم | ☑ 2026-12-15 |
| `booking.details.slotHeading` | Votre créneau | موعدكم | ☑ 2026-12-15 |
| `booking.details.change` | Changer | تغيير | ☑ 2026-12-15 |
| `booking.details.changeLabel` *(lu seulement)* | Changer de créneau | تغيير الموعد | ☑ 2026-12-15 |
| `booking.details.nameLabel` | Votre nom | اسمكم | ☑ 2026-12-15 |
| `booking.details.nameHelp` | {name} le verra dans son agenda. | سيظهر في جدول مواعيد {name}. | ☑ 2026-12-15 |
| `booking.details.phoneLabel` | Votre numéro WhatsApp | رقم واتساب الخاص بكم | ☑ 2026-12-15 |
| `booking.details.phoneHelp` | Vous y recevrez les rappels de ce rendez-vous. Numéro étranger : remplacez +212 par l'indicatif de votre pays. | ستصلكم تذكيرات هذا الموعد على هذا الرقم. رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. | ☑ 2026-12-15 |
| `booking.details.remindersNotice` *(mention d'information, suivie du lien `common.privacy`)* | Votre nom et votre numéro sont transmis à {name} et gardés par Rendo. Ils servent aussi à vous envoyer les rappels par WhatsApp (Meta). Vous pouvez les consulter, les corriger ou les faire effacer. | يُرسَل اسمكم ورقمكم إلى {name} وتحتفظ بهما روندو. ويُستعملان أيضًا لإرسال التذكيرات عبر واتساب (Meta). يمكنكم الاطلاع عليهما أو تصحيحهما أو طلب حذفهما. | ☑ 2026-12-15 |
| `booking.details.submit` | Réserver | حجز | ☑ 2026-12-15 |
| `booking.details.submitting` | Réservation… | جارٍ الحجز… | ☑ 2026-12-15 |
| `booking.error.nameRequired` | Indiquez votre nom. | اكتبوا اسمكم. | ☑ 2026-12-15 |
| `booking.error.nameTooLong` *(nouvelle)* | Raccourcissez votre nom : {max} caractères au plus. | اختصروا اسمكم: {max} حرفًا على الأكثر. | ☑ 2026-12-15 |
| `booking.error.invalidPhone` | Vérifiez ce numéro : il faut un numéro de mobile, avec l'indicatif du pays. | تحققوا من هذا الرقم: يجب أن يكون رقم هاتف محمول مع رمز البلد. | ☑ 2026-12-15 |
| `booking.error.slotTaken` *(partagé avec 014)* | Ce créneau vient d'être pris. Choisissez-en un autre. | تم حجز هذا الموعد للتو. اختاروا موعدًا آخر. | ☑ 2026-12-15 |
| `booking.error.slotUnavailable` *(nouvelle ; partagé avec 014)* | Ce créneau n'est plus disponible. Choisissez-en un autre. | هذا الموعد لم يعد متاحًا. اختاروا موعدًا آخر. | ☑ 2026-12-15 |
| `booking.error.failed` *(nouvelle)* | La réservation n'a pas abouti. Réessayez dans un instant. | لم يتم الحجز. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-15 |
| `booking.error.tooManyAttempts` *(nouvelle)* | La réservation n'a pas abouti. Réessayez dans quelques minutes. | لم يتم الحجز. أعيدوا المحاولة بعد بضع دقائق. | ☑ 2026-12-15 |
| `time.oneZone` | *(existant, ticket 003)* {time} (heure du Maroc, GMT) | {time} (بتوقيت المغرب، GMT) | ☑ 2026-12-14 |
| `booking.chooseSlot.mode.video` / `.inPerson` | *(ticket 014)* Visio / Sur place | فيديو / حضوريًا | ☑ 2026-12-15 |
| `common.privacy`, `common.offline` | *(existants)* | | — |

### C3
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `booking.done.pageTitle` *(onglet)* | Rendez-vous réservé · {name} | تم الحجز · {name} | ☑ 2026-12-15 |
| `booking.done.title` | Votre rendez-vous est réservé | تم حجز موعدكم | ☑ 2026-12-15 |
| `booking.done.summaryLabel` *(lu seulement)* | Votre rendez-vous | موعدكم | ☑ 2026-12-15 |
| `booking.done.modeVideo` | Le lien de la visio sera dans votre rappel WhatsApp. | سيكون رابط الفيديو في تذكير واتساب. | ☑ 2026-12-15 |
| `booking.done.modeInPerson` | À l'adresse convenue avec {name}. | في العنوان المتفق عليه مع {name}. | ☑ 2026-12-15 |
| `booking.done.remindersInfo` | Vous recevrez un rappel sur WhatsApp la veille, puis une heure avant, au {phone}. Vous pourrez y confirmer ou annuler. | ستتوصلون بتذكير على واتساب في اليوم السابق، ثم قبل ساعة، على الرقم {phone}. ويمكنكم تأكيد الموعد أو إلغاؤه من خلاله. | ☑ 2026-12-15 |
| `booking.done.remindersInfoHourOnly` *(nouvelle)* | Vous recevrez un rappel sur WhatsApp une heure avant, au {phone}. Vous pourrez y confirmer ou annuler. | ستتوصلون بتذكير على واتساب قبل ساعة، على الرقم {phone}. ويمكنكم تأكيد الموعد أو إلغاؤه من خلاله. | ☑ 2026-12-15 |
| `booking.done.finish` | Terminé | إنهاء | ☑ 2026-12-15 (arabe : « إنهاء » à confirmer par le relecteur natif ; « تم » se lirait aussi « c'est fait ») |
| ~~`booking.done.summary`~~ | remplacé par la carte du rendez-vous (`summaryLabel`, jour, `time.oneZone`, mode) | | — |

## Hors périmètre
- Compte client et connexion (ticket 027) ; proposition de créer un compte sur C3 (ticket 027-z).
- E-mail ou message WhatsApp de confirmation au client (partie 13.4 ; C3 est la seule confirmation).
- Motif du rendez-vous, notes (jamais gardés, partie 9.1).
- Adresse du professionnel dans son profil (décision 40.3 : à regarder aux entretiens).
- Corriger son numéro après la réservation (le client prévient le professionnel).
- « Ajouter à mon agenda », partage.
- Paiement.
- Heure du client à l'étranger (décision 25). Les numéros étrangers restent acceptés : un client hors du Maroc peut réserver, il lit l'heure du Maroc.

## Questions au porteur
Aucune ouverte dans ce ticket. La question de la case à cocher est tranchée par la décision 40.2 ; la réserve du PO est notée dans « Décisions » (2026-12-15) et remontée au chef de projet.

## Questions à l'architecte (posées par le designer et le PO le 2026-12-15 ; réponse notée et datée ici avant le développement)
1. **Longueur maximale du nom du client** : 80 caractères proposés (comme le nom du professionnel ?). Compter en caractères visibles (graphèmes) ou en unités de code ? Le besoin métier : un prénom et un nom, éventuellement « Maman de Yasmine », en arabe ou en latin ; 80 suffit largement. La valeur retenue remplace `{max}` dans `booking.error.nameTooLong`.
   - **Réponse (2026-12-15, architecte)** : **60 caractères**, comme le nom du professionnel (`DISPLAY_NAME_MAX_LENGTH`, ticket 009 ; le nom du professionnel est à 60, pas à 80). Un prénom et un nom, ou « Maman de Yasmine », tiennent en moins de 30 ; une seule limite pour tous les noms de personnes, et des noms de même longueur au plus dans l'agenda (016) et la fiche (019). **Comptés comme `maxlength` du navigateur** (longueur JavaScript), règle déjà prise au ticket 009 : le navigateur et le serveur comptent pareil, sans écart possible ; une lettre arabe ou latine compte pour un, un emoji pour deux (sans gêne réelle). Le nom passe d'abord par `normalizeProfileText` (`@rdv/domain` : contrôles retirés, suites d'espaces réduites, espaces retirés au début et à la fin), puis : vide → `nameRequired`, plus de 60 → `nameTooLong` ; pas de minimum de 2 (un client peut écrire une seule lettre). Nouvelle constante `CLIENT_NAME_MAX_LENGTH = 60` et fonction `checkClientName` dans `packages/domain` (pas `checkDisplayName`, qui exige 2 caractères) ; `maxLength={CLIENT_NAME_MAX_LENGTH}` sur le champ. `{max}` de `booking.error.nameTooLong` = 60. Le « 80 » de CA1 ter et de la planche (état 3f) est remplacé par 60 (ce ticket l'emporte sur la fiche).
2. **Comment `/{slug}/merci` retrouve la réservation** : jeton de courte durée, session ou autre. Besoins du PO : l'adresse ne contient ni le numéro ni le nom ; un tiers qui reçoit l'adresse (capture partagée, ordinateur commun) ne voit pas le numéro du client ; recharger la page dans la même visite montre le même contenu ; un ancien onglet sans réservation valable renvoie à C1 sans message ; « Retour » depuis C3 ne crée pas de second rendez-vous. Durée de validité proposée par le PO : le temps de la visite (au plus une heure).
   - **Réponse (2026-12-15, architecte)** : **un témoin (cookie) de réservation signé, valable une heure, et une clé de réservation enregistrée sur le rendez-vous.** Rien dans l'adresse : C3 reste `/{slug}/merci`, sans paramètre.
     - **Témoin `rdv_booking`**, posé par le serveur au moment où la réservation réussit (action serveur, puis redirection 303 vers `/{slug}/merci` ; marche aussi sans JavaScript). Valeur : `{appointmentId}.{expiresAt}.{signature}`, signature HMAC-SHA-256 avec une clé tirée de `BETTER_AUTH_SECRET` (même source que `rateLimitHashKey`, avec un préfixe propre, par exemple `booking-receipt:`), `expiresAt` = réservation + **1 heure**. Réglages : `HttpOnly`, `Secure` (hors poste local), `SameSite=Lax`, `Path=/{slug}` (seules les pages de ce professionnel le reçoivent), **sans `Max-Age`** (effacé à la fermeture du navigateur ; l'heure de la signature borne de toute façon la durée). Il ne contient ni nom ni numéro : seul le serveur, qui a la clé, peut l'utiliser.
     - **C3** lit le témoin, vérifie la signature et l'heure, puis lit le rendez-vous par son identifiant **et** le professionnel du `slug` (`findBookingReceipt…` dans `@rdv/db` : exception au cloisonnement du même type que `findAccessLink…`, architecture 9.3 ; ne renvoie que ce que C3 affiche : jour, heure, mode, numéro, état des deux rappels). Témoin absent, faux, expiré, d'un autre professionnel, ou rendez-vous annulé ou supprimé → redirection vers `/{slug}` sans message. Recharger C3 relit la même chose et n'écrit rien. Réponse de C3 avec `Cache-Control: private, no-store` (le numéro n'est gardé dans aucun cache). Un tiers qui reçoit l'adresse n'a pas le témoin : il arrive sur C1. Deux réservations dans la même visite chez le même professionnel : le témoin désigne la dernière (même personne, même navigateur : accepté).
     - **Clé de réservation** (`Appointment.bookingKey`, UUID, unique, vide possible ; nouvelle colonne, migration de ce ticket ; architecture 5.2) : C2 est rendue avec un champ caché `bookingKey` tiré au hasard par le serveur (`crypto.randomUUID()`). À l'envoi : si un rendez-vous de ce professionnel porte déjà cette clé **et le même numéro**, on ne crée rien, on repose le témoin et on va à C3 (double appui, renvoi après coupure, page remise par « Retour ») ; même clé avec un autre numéro → `booking.error.failed`. Après un conflit à l'insertion (contrainte anti-chevauchement ou unicité de la clé), on relit d'abord par la clé : si elle a gagné, c'est un double envoi (→ C3), sinon le créneau a été pris par un autre (→ `slotTaken`). Cette relecture se fait **hors de la transaction qui a échoué** (leçon du BUG-001, code `25P02`). Ces envois répétés ne comptent pas dans la limitation de débit (question 3).
     - **« Retour » depuis C3** quand le navigateur recharge C2 (nouvelle clé) : C2 voit un témoin valable dont le rendez-vous est chez ce professionnel au même instant que `creneau` → redirection vers C3. Un seul rendez-vous dans tous les cas.
3. **Valeurs de la limitation de débit** (CA8), en tenant compte des adresses IP partagées par les opérateurs mobiles marocains : limite par numéro d'abord, limite par IP large.
   - **Réponse (2026-12-15, architecte)** : outil du ticket 008 (`consumeRateLimit`, fenêtres fixes, empreinte HMAC du sujet, jamais de numéro ni d'adresse en clair) ; nouvelles règles `BOOKING_RATE_LIMITS` dans `packages/domain`, avec un test des valeurs comme pour `PRO_LOGIN_RATE_LIMITS`.

     | Règle (`name`) | Sujet | Limite | Fenêtre | Quand on compte |
     |---|---|---|---|---|
     | `booking-ip` | adresse IP (`clientIpFrom`) | 20 | 15 min | chaque envoi du formulaire, valable ou non |
     | `booking-ip-day` | adresse IP | 200 | 24 h | idem |
     | `booking-phone` | numéro E.164 (tous professionnels) | 5 | 1 h | envoi valable (champs justes, créneau proposé), juste avant l'insertion |
     | `booking-phone-day` | numéro E.164 | 10 | 24 h | idem |
     | `booking-professional` | identifiant du professionnel | 40 | 1 h | idem |

     - **Pourquoi** : par numéro, la vraie protection (un parent qui réserve pour deux enfants, ou qui se trompe et recommence après « créneau pris », reste loin de 5 par heure) ; elle limite aussi les rappels envoyés à une personne qui n'a rien demandé. Par IP, large : derrière la traduction d'adresses d'un opérateur, beaucoup de clients partagent une adresse ; 20 envois en 15 minutes et 200 par jour depuis une même adresse dépassent de loin le volume de tout le pilote, et arrêtent un script simple. Par professionnel : empêche de remplir l'agenda d'un professionnel avec de faux numéros depuis plusieurs adresses ; 40 par heure laisse passer un lien partagé dans un grand groupe.
     - Ordre : clé de réservation déjà connue (question 2) → C3 sans rien compter ; puis `booking-ip` et `booking-ip-day` ; puis vérification des champs et du créneau ; puis les trois autres règles. Dépassement → `booking.error.tooManyAttempts`, saisie gardée, rien d'écrit ; journal avec le seul nom de la règle (ni numéro ni adresse).
     - **Limite connue** : ces règles ne protègent pas à elles seules le plafond de 250 destinataires WhatsApp par 24 h **de toute la plateforme** (architecture 8.1) contre une attaque répartie sur beaucoup d'adresses et de numéros. Le plafond global d'envoi relève du ticket des rappels (021) ; à surveiller au pilote. Valeurs à revoir après le pilote d'après les refus journalisés.
4. **Passage du créneau de C1 à C2** (adresse de C2) : le créneau et son mode passent dans l'adresse sans donnée du client ; C2 ouverte avec un créneau faux ou expiré → C1 sans message.
   - **Réponse (2026-12-15, architecte)** : **C2 = `/{slug}/reserver?creneau=2026-12-16T09:00Z`** : le seul paramètre est l'**instant de début en UTC**, à la minute, de forme stricte `AAAA-MM-JJTHH:MMZ` (au Maroc, GMT, il se lit comme l'heure locale). **Le mode n'est pas dans l'adresse** : le serveur le retrouve à partir de l'instant (deux plages d'un même jour ne se chevauchent pas, architecture 5.2 : un instant appartient à une seule plage), ce qui évite un mode modifié à la main.
     - Rendu de C2 : le serveur recalcule les créneaux libres du professionnel (fonction du ticket 003, comme C1) ; `creneau` absent, mal formé ou absent de cette liste (pris, trop proche, plage retirée, hors horizon) → redirection vers `/{slug}` sans message (vers le jour du créneau si la date se lit, sinon le premier jour libre).
     - Le formulaire de C2 renvoie en champs cachés `startsAt` (le même instant), `mode` (celui **affiché** sur C2), `bookingKey` (question 2) et `clientTimeZone` (rempli par le navigateur s'il a JavaScript, `Intl.DateTimeFormat().resolvedOptions().timeZone`). À l'envoi, le serveur recalcule tout : créneau qui n'est plus proposé, ou mode qui n'est plus celui de la plage (le professionnel a changé sa plage entre l'affichage et l'envoi) → `slotUnavailable`. Fuseau du client accepté seulement s'il est un nom IANA connu (`Intl.DateTimeFormat` ne lève pas d'erreur) et de 64 caractères au plus ; sinon, ou sans JavaScript, **vide** : `Appointment.clientTimeZone` devient facultatif (migration de ce ticket ; CA5 « s'il est connu »).
     - Retours vers C1 (adresses communes avec le ticket 014) : jour choisi = `/{slug}?jour=2026-12-16` (date du calendrier du Maroc) ; « Changer » mène là ; créneau pris ou plus disponible → `/{slug}?jour=…&erreur=creneau-pris` ou `&erreur=creneau-indisponible` (aucune donnée du client ; un paramètre inconnu est ignoré).
     - Saisie gardée (CA1 bis) : dans le navigateur seulement, `sessionStorage` de l'onglet, une entrée par `slug` (nom et numéro), remise dans les champs à l'arrivée sur C2 et **effacée quand C3 s'affiche**. Sans JavaScript, seules les erreurs renvoyées par le serveur remettent la saisie ; après « Changer », les champs sont vides (limite acceptée).
5. **Nom tapé quand la fiche existe déjà** : le modèle (`Client.displayName`, pas de nom sur `Appointment`) ne garde qu'un nom par fiche. Cas réel : un parent réserve pour deux enfants avec son numéro (« Yasmine », puis « Adam ») ; avec la règle « on ne remplace pas », l'agenda montrerait « Yasmine » pour le rendez-vous d'Adam. Proposition du PO : garder le nom tapé sur le rendez-vous (petit champ texte), affiché à l'agenda à côté du nom de la fiche quand il diffère ; sinon, accepter la limite en V1 et la noter. À trancher par l'architecte (impact sur le modèle et sur les tickets 016 et 019).
   - **Réponse (2026-12-15, architecte)** : **proposition du PO retenue : le nom tapé est gardé sur chaque rendez-vous.** Nouvelle colonne `Appointment.bookedName` (texte, obligatoire, 1 à 60 caractères, `CHECK (char_length("bookedName") BETWEEN 1 AND 60)` : la base compte en points de code, jamais plus que JavaScript, donc jamais plus strict que le code) ; migration de ce ticket, les rendez-vous existants (démonstration, recette) reçoivent le nom de leur fiche. Architecture 5.2 mise à jour.
     - Règles : `bookedName` = le nom tapé sur C2, toujours ; fiche créée → `Client.displayName` = ce même nom ; fiche existante → `Client.displayName` **inchangé** (CA4). Aucune donnée en plus de ce que le client a donné (architecture 9.1 : « nom tel qu'il le saisit ») ; effacé avec le rendez-vous (suppression du client, du compte du professionnel, partie 5.5).
     - Affichage (règle technique ; la forme exacte revient au designer et au PO) : l'agenda (016) et le rendez-vous (P6) montrent `bookedName` (la personne attendue) ; la fiche client (019) a pour titre `Client.displayName`, et chaque ligne d'historique montre `bookedName` quand il diffère. Les rappels WhatsApp ne portent pas le nom du client.
     - Pourquoi pas « accepter la limite » : l'agenda montrerait « Yasmine » pour le rendez-vous d'Adam, sans moyen de corriger en V1 ; le coût est une colonne et une règle d'affichage. **À signaler au designer pour la maquette P5 (ticket 016) et au ticket 019.**

## Décisions
- 2026-12-14, PO : la mention d'information de C2 suit le guide de la CNDP pour les formulaires (responsable, finalité, destinataires dont Meta pour WhatsApp, droits d'accès, de rectification et d'opposition, numéro de récépissé CNDP une fois obtenu) [F] (S-014) ; texte court à l'écran et lien vers la page de confidentialité si le porteur accepte la question 3. La question d'une case à cocher, évoquée par ce guide, est tranchée dans ce ticket avant le développement.
- 2026-12-14, PO : aucun message WhatsApp ne part après la réservation ; C3 est la seule confirmation du client. Ses textes devront donc redire clairement le jour, l'heure et l'arrivée d'un rappel sur WhatsApp la veille.
- 2026-12-14, porteur : page « confidentialité » acceptée (décision 20.2) ; elle arrive au ticket 037, qui ajoute le lien depuis C2. Mode par plage horaire accepté (décision 20.4) : CA5 précisé par l'architecte.
- 2026-12-14, PO (recette du ticket 003) : l'heure du récapitulatif C3 (CA7) est écrite avec les textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` du ticket 003 (le Maroc toujours en clair, date du Maroc en entier si le jour diffère, aucun nom de fuseau d'`Intl`) ; la date est celle du calendrier du client [P] (S-019).
- 2026-12-14, PO : décision 25 du porteur appliquée ; elle remplace la ligne précédente. L'heure de C3 (CA7) est l'heure du Maroc, écrite avec `time.oneZone` (« 17 h 00 (heure du Maroc, GMT) ») ; la date est celle du Maroc ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » [P] (S-026). Le fuseau du navigateur reste enregistré (CA5) sans être affiché.
- 2026-12-14, chef de projet (leçon du BUG-001) : `findOrCreateClient` relit la fiche après une erreur d'unicité (`P2002`), mais cette relecture **ne marche pas dans une transaction PostgreSQL** (la transaction est interrompue après l'échec, code `25P02`). Si ce ticket crée la fiche client et le rendez-vous dans une même transaction, passer par une insertion qui ignore le doublon (`INSERT … ON CONFLICT DO NOTHING` ou `createMany({ skipDuplicates: true })`) puis une lecture, et ajouter un test simultané dans la transaction. Détail : `docs/tickets/BUG-001-fiche-client-simultanee.md`.
- 2026-12-15, PO (décision 34 du porteur : e-mail et numéro, identifiants uniques des **comptes**) : rien ne change dans ce ticket. Le numéro donné sur C2 **n'est pas un identifiant de compte** : aucune règle d'unicité ne s'y applique (un parent réserve pour deux enfants avec son numéro ; un même numéro est client de plusieurs professionnels) et il ne refuse jamais une réservation parce qu'un compte le porte déjà. Les rappels partent toujours vers le numéro donné à la réservation, avec ou sans compte (S-027).
- 2026-12-15, porteur (décision 40) : maquettes C2 et C3 validées ; **sur C2, une courte phrase d'information, sans case à cocher** (point 2) ; **sur place : « À l'adresse convenue avec {nom} »**, pas d'adresse dans le profil en V1 (point 3) ; **« Terminé » ramène à la page du professionnel** (point 4). Critères réécrits par le PO d'après les fiches.
- 2026-12-15, PO — **mention d'information sans case à cocher (décision 40.2), avis au regard de la loi 09-08** [P] (S-033) :
  - *Base du traitement* : la loi 09-08 dispense de consentement quand le traitement est nécessaire à l'exécution d'un contrat ou de mesures précontractuelles demandées par la personne (article 4, b) [F] (S-033, R6, R11). Ici le client **demande** le rendez-vous et les rappels qui vont avec : son nom et son numéro sont nécessaires au service qu'il demande. Une case serait d'ailleurs un faux consentement : sans la cocher, on ne pourrait pas réserver.
  - *Information* : l'article 5 impose une information préalable, expresse et précise ; le guide de la CNDP en donne la liste (responsable, finalités, destinataires, caractère obligatoire, droits et service où les exercer, numéro de récépissé) [F] (S-014, R5). Retenu : **information en deux niveaux** : la phrase courte de C2 (destinataires : le professionnel, Rendo, WhatsApp de Meta ; finalité : rendez-vous et rappels ; droits) et le lien « Confidentialité » (responsable, durée, service où exercer les droits, transfert hors du Maroc). Les deux champs sont obligatoires et visibles comme tels. Le PO a ajouté « et gardés par Rendo » au texte de la fiche pour nommer qui garde les données.
  - *Écart à connaître* : la page « Conformité des sites web » de la CNDP demande, dans sa présentation générale, une case d'acceptation non pré-cochée, et le numéro de récépissé **sur le formulaire** (R5). Ce guide est une recommandation pratique, pas la loi ; la case n'y est pas rattachée au cas d'une réservation demandée par la personne. **Risque jugé faible pour des professeurs et des coachs**, à réexaminer lors de la déclaration à la CNDP (le formulaire de déclaration demande la base du traitement : si la CNDP exige une case, on l'ajoute, non pré-cochée).
  - *À faire plus tard* : quand le récépissé de la CNDP sera obtenu, ajouter son numéro **sur C2**, sous la mention (« Déclaration CNDP n° {number} »), et sur la page « Confidentialité » (ticket 037 ou ticket de la déclaration).
  - *Limite* : cet avis ne vaut pas pour les **professionnels de santé** (psychologue, thérapeute, médecin) : un rendez-vous chez eux peut révéler un état de santé (donnée sensible, régime plus strict de la loi 09-08). C'est déjà la raison de la décision du porteur du 2026-12-14 (psychologues et thérapeutes démarchés après le volet données personnelles). Le PO n'a pas lu mot à mot les articles de la loi sur les données sensibles et le transfert à l'étranger (articles 43 et 44 : la dérogation « exécution d'un contrat » est rapportée par R11, non relue dans le texte officiel).
- 2026-12-15, PO — **numéro du client** [P] (S-032) : fixe marocain refusé (confirmé : les rappels partent sur WhatsApp, qui n'est pratiquement jamais installé sur un fixe ; mieux vaut refuser à la saisie qu'un rappel qui n'arrive pas) ; règle des mobiles marocains alignée sur celle du professionnel (S-028), pour ne pas refuser des numéros de blocs récemment attribués ; « +212 0… » et chiffres arabes orientaux acceptés (saisies fréquentes au Maroc). Message `booking.error.invalidPhone` réécrit par le PO : la fiche disait « Ce numéro semble incomplet », faux pour un fixe complet ; le nouveau texte dit quoi faire dans tous les cas.
- 2026-12-15, PO — **textes** : fixés (tableaux ci-dessus) ; variables nommées en anglais (`{name}`, `{phone}`, `{max}`, `{time}`) ; ajout de `booking.details.pageTitle` (titre de l'onglet de C2, absent de la fiche) et de `booking.error.nameTooLong`. `booking.done.modeVideo` suppose que le rappel WhatsApp contient le bouton « Rejoindre la visio » (règle 2, ticket 021-c) : si ce n'est pas le cas au ticket 021-c, ce texte devient « Le lien de la visio arrivera sur WhatsApp. » / « سيصلكم رابط الفيديو على واتساب. ». Le rappel « une heure avant » est toujours planifié (on ne réserve pas à moins de 4 heures, S-003) : il n'existe donc pas de cas « aucun rappel ».
- 2026-12-15, PO : nom donné sur C2 différent du nom de la fiche existante (même numéro) : la fiche n'est pas renommée (CA4) ; le sort du nom tapé est posé à l'architecte (question 5).
- 2026-12-15, architecte : réponses aux questions 1 à 5 (section « Questions à l'architecte »). En bref : nom limité à 60 caractères ; C3 retrouve la réservation par un témoin signé d'une heure, sans rien dans l'adresse ; clé de réservation sur le rendez-vous contre les doubles envois ; limites de débit (IP 20 par 15 min et 200 par jour, numéro 5 par heure et 10 par jour, professionnel 40 par heure) ; C2 = `/{slug}/reserver?creneau=…` (instant UTC seul, mode retrouvé par le serveur) ; nom tapé gardé sur le rendez-vous. **Migration de ce ticket** : `Appointment.bookingKey` (UUID unique, facultatif), `Appointment.bookedName` (obligatoire, 1 à 60), `Appointment.clientTimeZone` devient facultatif. Architecture 5.2, 7.1 et 9.3 mises à jour. Taille : reste M (la migration et le témoin sont petits ; si le ticket déborde, sortir la limitation de débit en sous-ticket).

## Réalisation (développeur, 16/12/2026)

C2 (`/{slug}/reserver?creneau=AAAA-MM-JJTHH:MMZ`) et C3 (`/{slug}/merci`) faits selon les maquettes validées et les réponses de l'architecte. Les deux correctifs de la recette PO du ticket 014 (R1 et R2) sont aussi faits sur cette branche (commit à part, fusion commune 014 + 015).

**Ce qui a été fait**
- **Migration** `20261216090000_booking_details` (nouvelle, aucune ancienne modifiée) :
  - ajout de `Appointment.bookedName` (obligatoire, 1 à 60 caractères, contrainte CHECK ; les lignes existantes reprennent le nom de la fiche client) ;
  - ajout de `Appointment.bookingKey` (UUID unique, facultatif) ;
  - `Appointment.clientTimeZone` devient facultatif (réservation sans JavaScript).
- **Numéro** (`packages/domain`, `client-phone.ts`) :
  - mobiles marocains 06/07 : même règle que le numéro du professionnel (`parseProMobile`), y compris « +212 0612… » et les chiffres arabes orientaux ;
  - fixes marocains refusés ;
  - numéros étrangers valides acceptés, par `libphonenumber-js` 1.13.18 (version exacte), utilisé seulement sur le serveur ;
  - enregistrement en E.164.
- **Nom** : nettoyé comme le nom du professionnel, 1 à 60 caractères.
- **Réservation sûre** (`apps/web/src/booking/booking-flow.ts`, `runBooking`) :
  - ordre des contrôles : clé déjà connue, limites par IP, champs, créneau revérifié, limites par numéro, par jour et par professionnel, puis réservation ;
  - la réservation se fait en une transaction (`bookAppointment` dans `professional-scope.ts`) : fiche client créée ou retrouvée (`createMany skipDuplicates`, leçon de BUG-001), rendez-vous et deux rappels ;
  - le chevauchement est refusé par la base, ce qui donne `SlotTakenError`, puis le retour à C1 avec « créneau pris » ;
  - un double envoi avec la même clé n'ajoute rien et mène à C3.
- **Rappels** : planifiés à la réservation, dans la langue du client. Le rappel de la veille est marqué « sauté » quand on réserve moins de 24 h avant, et C3 annonce alors seulement celui d'une heure avant. Aucun envoi réel (ticket 021).
- **Témoin signé** `rdv_booking` (HMAC, 1 h) :
  - attributs HttpOnly, SameSite=Lax, limité à `/{slug}`, sans durée, Secure en https ;
  - contenu : identifiant du rendez-vous et date d'expiration seulement, rien du client ;
  - C3 n'est montrée qu'avec ce témoin, sinon retour à C1 sans message.
- **Lectures cloisonnées** : tout passe par `forProfessional`, sauf la lecture nommée `findBookingReceipt`, qui contrôle aussi le professionnel.
- **Saisie gardée** dans `sessionStorage` (`rdv-c2:{slug}`) :
  - remise sur C2 après « Changer » ou après un retour « créneau pris » ;
  - effacée à l'arrivée sur C3.
- **Sans JavaScript** : tout le parcours marche, les erreurs viennent du serveur.
- **Hors ligne** : message `common.offline` avant l'envoi, saisie gardée.
- **Journaux** : numéro masqué (`+2126••••12`), aucune adresse IP.
- **Textes** : par clés, conformes aux tableaux du ticket (fr et ar). Nouvel espace de clés `time` (`time.oneZone`).

**Fichiers**
- Domaine :
  - `packages/domain/src/booking/client-details.ts`, `client-phone.ts`, `client-details.test.ts` ;
  - `rate-limit/rate-limit.ts` (`BOOKING_RATE_LIMITS`) et son test ;
  - `booking/slot-picker.ts` (`calendarDateOf`) et son test ;
  - `index.ts`, `package.json`.
- Base :
  - `packages/db/prisma/schema.prisma` et la migration ;
  - `src/professional-scope.ts` (`bookAppointment`, `findAppointmentByBookingKey`), `src/booking-receipt.ts`, `src/errors.ts`, `src/index.ts` et son test ;
  - `src/booking.int.test.ts` ;
  - `bookedName` ajouté dans `testing.ts`, `demo-data.ts`, `schema.int.test.ts`, `professional-scope.int.test.ts`.
- Web :
  - pages `apps/web/src/app/(app)/[slug]/reserver/page.tsx` et `actions.ts`, `apps/web/src/app/(app)/[slug]/merci/page.tsx` ;
  - dans `apps/web/src/booking/` :
    - `booking-flow.ts`, `booking-services.ts`, `booking-form.tsx`, `booking-header.tsx`, `appointment-summary.tsx`, `booking-done-title.tsx`, `booking-receipt-cookie.ts`, `booking-receipt.ts` ;
    - `free-slots-loader.ts` (`checkSlotAt`), `booking-paths.ts` ;
    - les tests correspondants.
- Traductions :
  - `packages/i18n/src/messages/{fr,ar}/booking.json` ;
  - `{fr,ar}/time.json` (nouveaux) ;
  - `messages/index.ts`.
- E2E :
  - `e2e/tests/reserver-sans-compte.spec.ts` (nouveau) ;
  - `e2e/tests/captures-015.spec.ts` (captures sur demande) ;
  - `e2e/tests/helpers/database.ts` (`readAppointments`, et `bookedName` dans `bookAppointment`).
- Recette 014 (R1, R2) :
  - `apps/web/src/booking/slot-picker.tsx`, `return-alert.tsx` ;
  - `apps/web/src/components/ui/message.tsx` ;
  - `apps/web/src/app/(app)/[slug]/page.tsx` ;
  - `e2e/tests/choisir-un-creneau.spec.ts`.

**Comment tester**
- `pnpm db:migrate`, `pnpm dev`, ouvrir la page d'un professionnel du jeu de démonstration, choisir une heure, remplir le nom et le numéro, « Réserver ». Essayer un fixe (05…), un numéro étranger, « +212 0612… », un double appui, et « Retour » depuis C3.
- Tests automatiques : `pnpm check`, puis `E2E_PORT=3262 pnpm test:e2e`.
- Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-015 --project=chromium-phone --project=chromium-desktop`, depuis `e2e/`. Elles sont faites dans `docs/captures/015/` (28 images, non versionnées) : matrice réduite C2 (arrivée, rempli) et C3, états (erreurs, fixe refusé, en cours, hors ligne, nom long et numéro canadien), et 320 px avec police à 200 %.

**Points d'attention pour la revue**
- **Autres branches** : `bookedName` est désormais obligatoire. Toute branche qui crée des rendez-vous (016-a notamment, données de test et SQL des e2e) doit le fournir après fusion.
- Le contrôle du numéro dans le navigateur est minimal (vide ou laissé à « +212 ») ; la vraie règle est sur le serveur, pour ne pas charger `libphonenumber-js` côté client.
- Le hors-ligne n'est détecté qu'au moment d'appuyer sur « Réserver ». Une coupure pendant l'envoi donne l'erreur générale `failed`, et la saisie reste gardée.
- La mention d'information n'a pas encore de lien vers la page « confidentialité » : il viendra avec le ticket 037.
- L'exemple canadien `+1 514 555 0199` est accepté (libphonenumber le juge valide).
- Le test d'intégration « 6ᵉ réservation du même numéro refusée » peut échouer s'il tombe pile à un changement d'heure de la fenêtre de comptage (risque faible).
- `Cache-Control` de C3 : c'est Next qui envoie `private, no-cache, no-store` sur cette page dynamique ; le test e2e le vérifie.
- Mise en page : à 320 px avec police à 200 %, le lien « Changer » passe sous « Votre créneau » (sinon ils se chevauchaient), et les titres se coupent avec un trait d'union.
- Arabe : textes repris du ticket ; relecture par un arabophone toujours souhaitable.
- **Non vérifié sur appareil** (téléphone Android du porteur, iPhone) : seulement dans les navigateurs de Playwright (Chromium et WebKit, téléphone et ordinateur).

## Revue + QA (16/12/2026)

**Verdict : vert.** Réservation sûre (aucun doublon, créneau revérifié, témoin de C3 solide), textes conformes, R1 et R2 du ticket 014 faits ; un bug mineur hors du tableau des numéros (BUG-003) et des remarques mineures. Passe faite sur `qa/015` (depuis 898d57d) ; code relu : `git diff 9dd9e4c..HEAD -- apps packages e2e`.

### Suite complète
- `pnpm install --frozen-lockfile`, `pnpm check` : vert. Tests : racine 55, i18n 49, domaine 307, intégrations 8, base 129, web 235 (= 783, 0 échec) ; build vert.
- `E2E_PORT=3282 pnpm test:e2e` : **1102 réussis, 522 sautés, 0 échec** (6,2 min). Fichier du ticket : 79 passages réussis sur les quatre navigateurs, aucun dépassement de délai.
- Après les ajouts de la QA : les 2 nouveaux tests e2e réussis (Chromium téléphone et ordinateur) ; domaine 7 réussis + 1 sauté (reproducteur BUG-003).
- Journal du serveur pendant les e2e : seul « Écran C1 : créneaux illisibles { name: 'RangeError' } », voulu par le test du fuseau abîmé du 014 ; aucun numéro ni adresse IP dans les journaux.

### Critères d'acceptation
- CA1 : ✅ e2e (parcours fr/ar, adresse de C2 sans créneau valable → C1) + captures (en-tête sans lien de langue, carte, deux champs, mention avant « Réserver »).
- CA1 bis : ✅ e2e (« Changer » → C1 sur le jour, saisie remise ; saisie remise après « créneau pris » ; `sessionStorage` effacé sur C3 : lecture de code).
- CA1 ter : ✅ unitaire (1 à 60, emoji = 2) + CHECK en base + e2e (`maxlength`, `dir="auto"`, `autocomplete="name"`).
- CA1 quater : ✅ tableau complet en unitaire et e2e ; essais QA en plus : `212612345678`, `+212 (0)6…`, `0033…`, tirets et points, chiffres persans (۰…۹) acceptés ; `+212 8…`, numéro trop long refusés. Voir BUG-003 (marques de direction invisibles d'un numéro collé).
- CA1 quinquies : ✅ e2e (focus sur le premier champ en erreur, `aria-invalid`, `aria-describedby`, Entrée = « Réserver ») + capture (bord framboise et icône).
- CA2 : ✅ intégration en parallèle (`booking.int.test.ts`, `booking-services.int.test.ts`) + e2e (pris, plage retirée) ; contrainte d'exclusion `Appointment_no_overlap` vérifiée dans la base.
- CA3 : ✅ intégration (même clé envoyée deux fois en même temps puis une troisième) + e2e (double appui, « Retour » depuis C3, sans JavaScript, hors ligne). La relecture après conflit se fait bien hors de la transaction (leçon BUG-001).
- CA4 : ✅ intégration (fiche retrouvée, nom inchangé, `bookedName` gardé).
- CA5 : ✅ unitaire + e2e (fuseau `Europe/Paris` enregistré, vide sans JavaScript ; langue des rappels ; mode de la plage, revérifié).
- CA6 : ✅ unitaire + intégration (`PLANNED` / `SKIPPED`), aucun envoi.
- CA7, CA7 bis : ✅ e2e + captures (jour en entier, `time.oneZone`, mode et phrase, numéro groupé dans `<bdi dir="ltr">`, lu de gauche à droite en arabe : vérifié à l'agrandi).
- CA7 ter : ✅ e2e (focus sur le titre, « Terminé » → `/{slug}`, recharger n'écrit rien, adresse sans donnée du client, autre navigateur → C1) ; ajouts QA : témoin rejoué chez un autre professionnel, signature changée, rendez-vous annulé → C1 sans message.
- CA7 quater : ✅ e2e (Paris).
- CA8 : ✅ unitaire (5 règles, ordre, rien compté pour une clé connue) + intégration (6ᵉ réservation du même numéro) ; valeurs conformes à la réponse de l'architecte.
- CA9 : ✅ unitaire (`+2126••••12`, ni IP ni message d'erreur dans le journal).
- CA10 : ✅ hors essai sur appareil et validation des captures par le porteur (voir « Non vérifié »).
- CA11 : ✅ phrase sans case à cocher (décision 41), avec le nom du professionnel et « Rendo », avant le bouton ; pas encore de lien `common.privacy` (ticket 037, prévu par le critère).
- CA12 : ✅ e2e (48 px, 320 px à 200 % trois thèmes fr/ar, numéro le plus long visible, clavier seul, nom lu « Changer de créneau ») + captures.
- R1 (014) : ✅ e2e (`aria-current` sur le jour touché pendant le chargement, un seul jour mis en avant). R2 (014) : ✅ e2e (encadré « aucun créneau » `role="alert"`, focalisé, sans « créneau pris »).

### Conditions de vérification
Thèmes A, B, C : ✅ (axe et 320 px à 200 % dans les trois, captures) ; police agrandie : ✅ (200 %) ; petit écran et ordinateur : ✅ ; hors ligne : ✅ ; états erreur, en cours, trop d'essais (unitaire), créneau pris : ✅ ; valeurs extrêmes : ✅ ; fr et ar, numéro de gauche à droite : ✅ ; clavier : ✅ ; thème sombre : sans objet ; sans JavaScript : ✅.

### Textes
Script QA : les 29 clés des tableaux « Textes exacts » (58 textes fr et ar) sont identiques aux fichiers `booking.json`, `time.json` et `common.json`.

### Sûreté et vie privée (revue de code)
- Témoin `rdv_booking` : HMAC-SHA-256 avec préfixe propre, comparaison à temps constant, longueur bornée, UUID et heure validés ; contient seulement l'identifiant et l'heure d'expiration ; C3 relit par identifiant **et** professionnel du lien, rendez-vous non annulé.
- Cloisonnement : tout passe par `forProfessional` ; seule exception nommée `findBookingReceipt`.
- Injection : requêtes Prisma paramétrées ; `creneau` lu par une forme stricte ; champs bornés avant tout (`BOOKING_FIELD_LIMITS`) ; React échappe la saisie renvoyée.
- `libphonenumber-js` n'arrive pas dans le JavaScript envoyé au navigateur (recherche dans `.next/static`).
- Migration : nouvelle seule, aucune ancienne touchée. Essayée par la QA sur une base jetable avec des rendez-vous existants : nom de la fiche nettoyé, coupé à 60 caractères, « ? » si la fiche n'a que des espaces ; contrainte et index unique posés. Non réversible (pas de retour en arrière avec Prisma ; `clientTimeZone` devenu facultatif) : normal ici.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun dans le périmètre)

Mineur :
- `apps/web/src/app/(app)/[slug]/reserver/actions.ts` (commentaire « jamais d'un champ du formulaire ») : le `slug` lié par `.bind` est renvoyé par le navigateur avec le formulaire et peut être changé. Sans conséquence : tout est revérifié pour le professionnel de ce `slug` (comme si le client ouvrait son lien). Commentaire à préciser au prochain passage.
- Double envoi simultané de la même clé : les limites par numéro et par professionnel sont comptées deux fois (une seule réservation). Sans gêne réelle (5 par heure).
- Français : aucune espace insécable avant « : » dans les textes ; sur téléphone, « Numéro étranger » finit une ligne et « : remplacez… » commence la suivante (capture C2). Vaut pour tous les textes du projet : à proposer au PO (règle de typographie générale), pas à corriger dans ce ticket.
- BUG-003 (hors du tableau du ticket, touche aussi P2) : un numéro **collé** depuis WhatsApp ou les contacts d'un téléphone en arabe porte souvent des marques de direction invisibles ; il est refusé. Correction d'une ligne dans `cleanPhoneInput` ; reproducteur désactivé ajouté.

### Petites corrections faites par la QA
- Aucune dans le code.

### Tests ajoutés par la QA
- e2e `reserver-sans-compte.spec.ts`, « témoin de C3 et champs piégés (revue + QA) » :
  - « témoin d'un professionnel rejoué chez un autre, signature changée, rendez-vous annulé : C1, sans message » ;
  - « nom avec balises et guillemets : gardé tel quel, jamais interprété ; créneau piégé dans l'adresse : C1 ».
- Unitaire désactivé `client-details.test.ts`, « BUG-003 : marques de direction invisibles… » (rouge si réactivé, vérifié).
- `docs/tests.md` : section 7.10 (cas T15-01 à T15-13).

### Contre-épreuves (toutes annulées, `git diff` du code vide ensuite)
- Vérification de signature du témoin retirée (`booking-receipt-cookie.ts`) → « refuse un témoin absent, abîmé, faux… » rouge.
- Relecture par la clé après conflit neutralisée (`booking-flow.ts`) → intégration « double appui… un seul rendez-vous (CA3) » rouge.
- Limite par numéro contournée (sujet rendu aléatoire, `booking-flow.ts`) → intégration « sixième réservation du même numéro… » rouge.
- `professionalId` retiré de la lecture de C3 (`packages/db/src/booking-receipt.ts`), site reconstruit → e2e QA « témoin rejoué chez un autre » rouge (C3 de l'autre professionnel affichée).
- `flex-wrap` retiré de la ligne « Votre créneau / Changer » (`reserver/page.tsx`), site reconstruit → e2e « clay, fr : … 320 px à 200 % » rouge (chevauchement détecté) ; l'arabe, plus court, reste vert.

### Captures
46 images régénérées par `captures-015` et `captures-014` (Chromium téléphone et ordinateur), hors dépôt ; relues : C2 arrivée, erreurs, C3 arabe ordinateur (numéro de gauche à droite à l'agrandi), C3 Encre, 320 px à 200 % arabe. Rien de visible n'a changé dans cette passe.

### Non vérifié
- **Non vérifié sur appareil** : téléphone Android du porteur (clavier numérique, remplissage automatique de Chrome, lien ouvert depuis WhatsApp), iPhone ; seulement les navigateurs de Playwright.
- Captures pas encore validées par le porteur ; arabe pas encore relu par un locuteur natif (dont « إنهاء »).
- Lecteur d'écran réel (seulement rôles, noms et focus en e2e) ; mode sombre forcé par le téléphone.
- Coupure du réseau **pendant** l'envoi (lecture de code : `failed`, saisie gardée, même clé au renvoi).
- Limites par IP et par professionnel en conditions réelles (unitaires seulement) ; adresse IP derrière Render toujours « non vérifiée » (ticket 008/028).

## Recette PO (16/12/2026)
Accepté avec réserves, sur dossier (ticket, textes fr et ar, captures C2 et C3) : textes, vouvoiement, mention « heure du Maroc, GMT », phrase d'information sans case (décision 41), règle du numéro, « À l'adresse convenue avec {name} » et « Terminé » conformes ; réserves : BUG-003 à corriger avant l'ouverture du pilote, ticket général pour les espaces insécables du français, relecture de l'arabe par un locuteur natif et essai sur le téléphone du porteur encore à faire ; à 320 px avec la police à 200 %, le début du numéro sort du champ (limite acceptée). Point mineur à observer sur le téléphone : pendant « Réservation… », une ancienne erreur du numéro peut rester affichée jusqu'à la réponse du serveur.

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
- 2026-12-16, développeur : CI de la PR #26 rouge sur deux tests de bout en bout de `reserver-sans-compte.spec.ts`, corrigés dans le test (pas de défaut de la page). (1) Police à 200 % à 320 px (Chromium) : la mesure partait avant le rendu qui retire la barre fixée de « Réserver » (l'écran passe sous 30 em de haut), d'où « Réserver » superposé au champ du nom ; le test attend maintenant que la barre ne soit plus fixée (`position: static`) avant de mesurer. (2) « Retour » depuis C3 (WebKit) : `goBack()` rend la main dès que l'adresse redevient celle de C2, puis le site est renvoyé vers C3 par le serveur, ce qui coupait la navigation suivante ; le test attend maintenant C3 après « Retour » (vérification ajoutée : « Retour » depuis C3 ramène à C3). Fichier rejoué 3 fois sur les 4 projets : 249 réussis, 99 sautés, 0 échec ; `pnpm check` vert.
