# Ticket 011 — Votre lien de réservation à partager (écran P4)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 010 ; identité visuelle validée ; maquette de l'écran P4 validée
- **Besoins** : périmètre points 1 et 2 ; règle de conception 1 ; architecture partie 7.2 (P4, chronométrage P1 → P4)
- **Recette PO** : requise (texte du message partagé, chronométrage « deux minutes »)
- **Branche** : `feature/011-votre-lien`

## Besoin (porteur)
« Lien de réservation à partager : indispensable dès la première version » (décision 13.8) ; « Il reçoit son lien de réservation à partager » (décision 16.2).

## Objectif
Le professionnel voit son lien de réservation et le partage sur WhatsApp en un geste (ou le copie). Le parcours complet P1 → P4 tient en deux minutes.

## Critères d'acceptation
- [ ] CA1 : écran P4 conforme à la maquette ; action principale « Partager sur WhatsApp », action secondaire « Copier le lien » avec confirmation visible et annoncée au lecteur d'écran.
- [ ] CA2 : « Partager sur WhatsApp » ouvre WhatsApp (appli sur téléphone, WhatsApp Web sur ordinateur) avec un message prérempli contenant le lien, dans la langue du professionnel ; sur téléphone, le partage natif du système est proposé s'il existe (choix du designer).
- [ ] CA3 : le lien affiché est l'adresse complète de la page C1 du professionnel (`/{slug}`), construite à partir de l'adresse du site (variable d'environnement), jamais en dur.
- [ ] CA4 : depuis P4, accès à l'agenda (écran provisoire si 016 n'est pas fusionné).
- [ ] CA5 : test de bout en bout « prêt en deux minutes » : P1 → P2 → P3 (proposition prête cochée) → P4 sans erreur, en `fr` et `ar` (garde-fou automatique) ; **chronométrage à la main par le porteur ou un proche qui découvre l'appli**, sur la recette, en `fr` puis en `ar`, du premier appui sur P1 (ou sur « Créer mon compte » de la page de présentation si le ticket 033 est fusionné) jusqu'à l'affichage de P4 ; objectif : moins de 2 minutes ; les deux temps, la date et l'appareil (sans identifiant) sont notés dans ce ticket par le chef de projet ; le PO relit les temps lors de sa recette. Si l'objectif n'est pas tenu : fiche `BUG-NNN` décrivant l'étape qui a coûté du temps.
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : copie refusée par le navigateur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : lien long
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Arabe : pluriel poli, mots du Maroc, chiffres occidentaux ; **à faire relire par un locuteur natif** avant la publication publique (ne bloque pas ce ticket). Titre de l'onglet : `{proLink.title} · Rendo` au premier passage comme depuis le menu (pas de clé à part). `{link}` = adresse complète de la page C1, avec `https://` ; toujours de gauche à droite, aussi en arabe.

| Clé | Texte | Relu PO |
|---|---|---|
| `proSetup.step` (existante, ticket 009) + `proSetup.stepName.link` | fr : « votre lien » (→ « Étape 3 sur 3 : votre lien ») ; ar : « رابطكم » (→ « الخطوة 3 من 3: رابطكم ») | ☑ (2026-12-15) |
| `proLink.titleReady` (premier passage) | fr : « Votre lien est prêt » ; ar : « رابطكم جاهز » | ☑ (2026-12-15) |
| `proLink.title` (depuis le menu, et titre de l'onglet) | fr : « Votre lien » ; ar : « رابطكم » | ☑ (2026-12-15) |
| `proLink.intro` | fr : « Partagez-le avec vos clients. Ils choisiront leur créneau, sans rien installer. » ; ar : « شاركوه مع زبائنكم. سيختارون موعدهم دون تثبيت أي شيء. » | ☑ (2026-12-15) |
| `proLink.linkLabel` | fr : « Votre lien de réservation » ; ar : « رابط الحجز الخاص بكم » | ☑ (2026-12-15) |
| `proLink.shareWhatsApp` | fr : « Partager sur WhatsApp » ; ar : « مشاركة عبر واتساب » | ☑ (2026-12-15) |
| `proLink.shareWhatsAppHint` (lu seulement) | fr : « s'ouvre dans WhatsApp » ; ar : « يُفتح في واتساب » | ☑ (2026-12-15) |
| `proLink.copy` | fr : « Copier le lien » ; ar : « نسخ الرابط » | ☑ (2026-12-15) |
| `proLink.copied` (bouton après la copie, et annonce `role="status"`) | fr : « Lien copié » ; ar : « تم نسخ الرابط » | ☑ (2026-12-15) |
| `proLink.copyFailed` | fr : « Le lien n'a pas pu être copié. Sélectionnez-le, puis copiez-le. » ; ar : « تعذّر نسخ الرابط. حدّدوه ثم انسخوه. » | ☑ (2026-12-15) |
| `proLink.shareMessage` (message prérempli dans WhatsApp et dans le partage du téléphone) | fr : « Bonjour, vous pouvez prendre rendez-vous ici : {link} » ; ar : « مرحبًا، يمكنكم حجز موعد من هنا: {link} » | ☑ (2026-12-15) |
| `proLink.preparedMessage` | fr : « Message préparé : » ; ar : « الرسالة المُعدّة: » | ☑ (2026-12-15) |
| `proLink.shareOther` (téléphone seulement) | fr : « Partager autrement » ; ar : « مشاركة بطريقة أخرى » | ☑ (2026-12-15) |
| `proLink.tip` | fr : « Vous pouvez aussi le mettre dans votre bio Instagram ou votre statut WhatsApp. » ; ar : « يمكنكم أيضًا وضعه في نبذتكم على إنستغرام أو في حالتكم على واتساب. » | ☑ (2026-12-15) |
| `proLink.goToAgenda` (premier passage) | fr : « Aller à votre agenda » ; ar : « الذهاب إلى جدول مواعيدكم » | ☑ (2026-12-15) |
| `proLink.noSlots` | fr : « Vous n'avez pas encore indiqué vos créneaux : vos clients ne peuvent pas réserver pour l'instant. » ; ar : « لم تحدّدوا أوقاتكم بعد: لا يمكن لزبائنكم الحجز الآن. » | ☑ (2026-12-15) |
| `proLink.addSlots` | fr : « Indiquer vos créneaux » ; ar : « تحديد أوقاتكم » | ☑ (2026-12-15) |
| `proLink.loadFailed` | fr : « Votre lien n'a pas pu s'afficher. Réessayez dans un instant. » ; ar : « تعذّر عرض رابطكم. أعيدوا المحاولة بعد قليل. » | ☑ (2026-12-15) |
| `common.retry` (nouvelle clé commune, maquette des éléments de base) | fr : « Réessayer » ; ar : « إعادة المحاولة » | ☑ (2026-12-15) |
| `common.loading` (existante, réutilisée) | fr : « Chargement… » ; ar : « جارٍ التحميل… » | ☑ (2026-12-15) |
| `common.offline` (existante, réutilisée) | fr : « Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. » ; ar : « يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. » | ☑ (2026-12-15) |

## Hors périmètre
- Code QR, partage Instagram dédié : non prévus dans le périmètre.
- Aperçu du lien dans WhatsApp (ticket 017).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO (décision 34 du porteur) : le chronométrage du CA5 inclut la saisie du numéro WhatsApp sur P2 (ticket 009). Estimation : + 10 à 15 secondes ; chemin Google ≈ 45 à 75 s, chemin code e-mail ≈ 80 à 125 s (à la limite). Si le chemin e-mail dépasse 2 minutes, noter l'étape qui coûte et en parler au porteur avant toute fiche de bug sur le numéro lui-même.
- 2026-12-15, PO (textes et règles, à partir de la maquette P4 validée, décision 23) : table « Textes exacts » fixée ; elle reprend la maquette sauf les écarts ci-dessous.
  - **Message prérempli** [P] : `proLink.shareMessage`, dans la **langue de l'interface** au moment du partage ; le lien complet (avec `https://`) **en dernier**, seul après les deux-points, pour que WhatsApp le rende cliquable et en fasse l'aperçu (ticket 017). Ni nom du produit ni nom du professionnel : c'est lui qui écrit, et WhatsApp montre déjà l'expéditeur. Il peut modifier le message dans WhatsApp avant l'envoi. « Partager sur WhatsApp » ouvre `https://wa.me/?text=` suivi du message encodé en entier (`encodeURIComponent`) ; « Partager autrement » passe le même message au partage du téléphone. Le message affiché sous les boutons (`preparedMessage`) est exactement celui qui part.
  - **Écart 1, message** : « avec moi » retiré (« Bonjour, vous pouvez prendre rendez-vous ici : {link} ») : le nom affiché peut être celui d'une activité (« Votre nom, ou celui de votre activité », ticket 009), où « avec moi » sonne faux. Arabe aligné (« معي » retiré).
  - **Écart 2, clé** : `proLink.shareWhatsApp.srHint` devient `proLink.shareWhatsAppHint` (une clé ne peut pas être à la fois un texte et un groupe, comme l'écart 3 du ticket 009). Étape : `proSetup.stepName.link`, modèle du ticket 009. Paramètre `{link}` au lieu de `{lien}`.
  - **Écart 3, textes** : `intro` « Partagez-le avec vos clients » (« partager à » est familier) ; `noSlots` sans le double « encore » ; bouton arabe « مشاركة عبر واتساب » sans article, comme « نسخ الرابط » et « مشاركة بطريقة أخرى ».
  - **Réutilisées** : `common.loading`, `common.offline` ; `common.retry` est créée ici si elle n'existe pas encore (texte de la maquette des éléments de base).
  - **Hors périmètre confirmé** : le conseil `tip` (bio Instagram, statut WhatsApp) est un simple texte, pas un partage Instagram dédié ; pas de code QR.
  - **Chronométrage « deux minutes » (CA5), protocole** [P] : une personne qui n'a jamais vu l'appli (le porteur seulement s'il n'a pas encore fait le parcours lui-même) ; consigne unique, dite à voix haute : « Créez votre compte de professionnel et obtenez votre lien de réservation » ; aucune aide pendant l'essai. Sur la recette, d'abord sur le **téléphone Android du porteur** (cas le plus lent : saisie au doigt, passage par la messagerie pour le code), puis sur l'ordinateur si le temps le permet ; un essai en `fr`, un autre en `ar` (personne différente si possible, sinon le second temps est noté « deuxième essai »). Départ : premier appui sur P1 (ou sur « Créer mon compte » de la page de présentation si le ticket 033 est fusionné) ; arrivée : titre « Votre lien est prêt » affiché. Notés dans ce ticket : temps, langue, appareil (sans identifiant), chemin de connexion (Google ou code e-mail), temps d'attente du code e-mail s'il dépasse 30 secondes (compté dans le total, mais noté à part), et l'étape où la personne a hésité. Objectif : moins de 2 minutes. Au-delà : voir la décision du 2026-12-15 ci-dessus avant toute fiche `BUG-NNN`.
- 2026-12-14, PO : CA5 précisé — le chronométrage « deux minutes » est fait **par le porteur ou un proche qui découvre l'appli**, sur la recette, en `fr` puis en `ar` ; le temps est noté dans ce ticket. Le PO ne manipule pas d'appareil : il relit le temps noté lors de sa recette.
- 2026-12-14, architecte : CA5 réécrit pour être vérifiable (qui chronomètre, où, de quel geste à quel écran, où le temps est noté, que faire s'il dépasse).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
