# Maquette — P9 Réglages (ticket 020, avec les entrées des tickets 032-z et 034)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `p9-reglages.html`. Sources : ticket 020 (CA1 à CA6 ; décisions du PO du 2026-12-15 sur « Votre lien » et de l'architecte sur P3 sous les Réglages) ; 032-z et 034 (entrées « Thème » et « Votre compte ») ; 024, 037, 040-c (entrées futures) ; `architecture.md` 7.2 (P9) ; `elements-de-base.md` partie 5 (langue changée dans les Réglages, menu) ; maquettes P3 (planche 3, depuis les Réglages) et P4.*

---

## 1. Problème
Après la mise en route, le professionnel doit pouvoir **retrouver et changer** ce qu'il a réglé en deux minutes (créneaux, lien) et ce qui le présente (nom, métier, thème), **changer de langue**, et **se déconnecter** (téléphone prêté, ordinateur partagé). Il ne vient ici que de temps en temps : il doit trouver du premier coup, sans lire.

## 2. Proposition
- **Une liste en deux groupes**, puis la déconnexion à part :
  - **Votre activité** (ce que voient vos clients) : **Votre compte** (affiche « {nom} · {métier} », ouvre P11), **Vos créneaux** (ouvre P3), **Votre lien** (affiche l'adresse, ouvre P4), **Thème** (affiche le nom du thème, ouvre P10).
  - **Préférences** : **Langue** (affiche la langue actuelle et, au bout de la ligne, l'autre langue écrite dans sa langue : « العربية » ou « Français ») ; puis la place des futures entrées « Notifications » (024), « Connexion par WhatsApp » (040-c), « Confidentialité » (037).
  - **Se déconnecter**, avec l'adresse e-mail du compte en dessous.
- **Changer de langue = un geste** : l'interface bascule aussitôt, la langue est enregistrée sur le compte (aperçu du lien et message prérempli, ticket 020 CA4), le focus revient sur le titre.
- **Sous-écrans** (P3, P4, P10, P11 ouverts d'ici) : sur téléphone, barre du haut avec la flèche « Retour aux réglages » et le titre, sans menu du bas ; sur ordinateur, lien « Réglages » avec une flèche au-dessus du titre, menu de côté conservé. Après un enregistrement, retour ici avec un message vert (« Vos créneaux sont enregistrés. Les rendez-vous déjà pris ne changent pas. » ; « Vos changements sont enregistrés. »).
- **Déconnexion** : sans confirmation (se reconnecter ne coûte qu'un code) ; ramène à la page de connexion (P1).
- **Le bas du menu de côté** (ordinateur) : le lien provisoire « Se déconnecter » du ticket 008 disparaît (020 CA5) ; les initiales et le nom deviennent un lien vers « Votre compte ». *Question 3 au porteur.*

## 3. Justification
- **La valeur actuelle sur chaque ligne** (nom, adresse du lien, thème) : le professionnel sait ce qu'il trouvera, et voit d'un coup d'œil une faute dans son nom.
- **Deux groupes** : « ce que voient mes clients » d'un côté, « mon usage » de l'autre ; la liste s'allonge à l'étape 8 et 9 sans être refaite (020, « conçue pour recevoir »).
- **Langue au bout de la ligne, sans sous-écran** : deux langues seulement ; un sous-écran ajouterait deux gestes. Le lien suit la règle des éléments de base (autre langue écrite dans sa langue, police du système).
- **Déconnexion à part, en dernier, sans couleur de danger** : rien n'est perdu en se déconnectant.
- **Pas de bouton plein** : l'écran est un menu ; son « action » est d'ouvrir une ligne (règle « une action principale » respectée).
- **Pas de ligne « Abonnement »** : pas de paiement dans l'appli (« ce que le produit ne fait pas »).

## 4. Action principale (une seule)
Ouvrir un réglage (chaque ligne). Pas de bouton plein.

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal | Deux groupes, déconnexion | 1a (Argile fr), 2a |
| Après passage en arabe | Tout l'écran en arabe, focus sur le titre ; lien « Français » | 2b (Nuit et safran ar) |
| Retour d'un sous-écran après enregistrement | Message vert en haut, focus dessus | 2c (Encre fr) |
| Métier vide | La ligne « Votre compte » n'affiche que le nom | — |
| Sous-écran ouvert d'ici | Flèche « Retour aux réglages », pas de menu du bas | 3a |
| Chargement | ~~Squelette~~ *Remplacé le 2026-12-18 (ticket 046)* : l'écran d'avant reste affiché, fine barre du thème en haut (`indicateur-de-chargement.md`) | 3b |
| Hors ligne / erreur en changeant de langue | Encadré gris ou framboise ; langue inchangée | 3c |
| Police à 200 % | Icônes de début masquées, textes sur plusieurs lignes, « Menu » en haut | 3d |
| 320 px, nom et métier très longs, lien long | Tout en entier, sur plusieurs lignes | 3e |
| Session expirée | Renvoi à P1 (comportement commun à l'espace) | — |

## 6. Clavier et lecteur d'écran
- Ordre : menu → titre (`h1`) → groupe « Votre activité » (`h2`) et ses 4 liens → groupe « Préférences » (`h2`) → lien de langue → « Se déconnecter ».
- Chaque ligne est un lien lu en entier : « Votre compte, Nadia Tazi, Coach en prise de parole ». Icônes décoratives.
- Lien de langue : `lang="ar"` et `hreflang="ar"`, texte caché « (passer en arabe) » en français (et « (التحويل إلى الفرنسية) » dans l'autre sens).
- Message de retour d'un sous-écran : `role="status"`, reçoit le focus.
- Adresse du lien et e-mail : `dir="ltr"` isolés.
- Titre de l'onglet : « Réglages · Rendo ».

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 3a, 3c, 3e), **Nuit et safran** (2b, 3b), **Encre** (2c, 3d) : mêmes places. Icônes de début en `--color-primary-text` ; aucune information portée par la couleur.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : icônes de début masquées sous 20 em ; « Menu » en haut sous 26 em.
- **320 px** : aucun défilement horizontal.

## 8. Critères d'acceptation (pour le développeur)
1. Entrée « Réglages » du menu → P9 ; les quatre lignes de « Votre activité » ouvrent P11, P3, P4 et P10 ; chacune affiche la valeur actuelle (nom et métier, rien après « · » si le métier est vide ; adresse du lien ; nom du thème dans la langue de l'interface).
2. P3 ouvert d'ici : pas d'étape « 2 sur 3 », `proSlots.existingUnchanged` visible ; « Enregistrer » revient à P9 avec `proSlots.saved` dans `role="status"` (020, décision de l'architecte du 2026-12-15).
3. Lien de langue : un appui bascule tout l'espace dans l'autre langue sans autre geste, enregistre `Professional.locale` (ou équivalent) et pose le cookie de langue ; le focus est sur le titre ; l'aperçu du lien et le message prérempli de P4 suivent la nouvelle langue (020 CA4). En cas d'échec : `common.offline` ou `proSettings.language.error`, langue inchangée.
4. « Se déconnecter » ferme la session sans confirmation et ouvre P1 ; un retour arrière du navigateur ne rouvre pas l'espace.
5. Le lien « Se déconnecter » du bas du menu de côté n'existe plus ; le nom en bas du menu ouvre P11.
6. Sous-écrans ouverts d'ici : flèche `proSettings.backLabel` (téléphone) ou lien `proSettings.back` (ordinateur) ; pas de menu du bas sur téléphone.
7. La liste accepte de nouvelles lignes (024, 037, 040-c) sans changer de mise en page (un composant « ligne de réglage » réutilisable).
8. À 320 px et à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement horizontal.
9. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `proSettings.pageTitle` *(onglet)* | Réglages · Rendo | الإعدادات · روندو |
| `proSettings.title` | Réglages | الإعدادات |
| `proSettings.group.activity` | Votre activité | نشاطكم |
| `proSettings.group.preferences` | Préférences | التفضيلات |
| `proSettings.account` *(034)* | Votre compte | حسابكم |
| `proSettings.slots` | Vos créneaux | أوقاتكم المتاحة |
| `proSettings.slots.hint` | Jours, heures, visio ou sur place | الأيام والساعات، فيديو أو حضوريًا |
| `proSettings.link` | Votre lien | رابطكم |
| `proSettings.theme` *(032-z)* | Thème | المظهر |
| `proSettings.language` | Langue | اللغة |
| `proSettings.language.hint` *(ordinateur, et lu partout)* | Elle sert aussi au message envoyé avec votre lien. | تُستعمل أيضًا في الرسالة المرسلة مع رابطكم. |
| `proSettings.language.switchLabel` *(lu seulement)* | (passer en arabe) | (التحويل إلى الفرنسية) |
| `proSettings.language.error` | La langue n'a pas pu être changée. Réessayez dans un instant. | تعذّر تغيير اللغة. أعيدوا المحاولة بعد قليل. |
| `proSettings.logout` | Se déconnecter | تسجيل الخروج |
| `proSettings.logout.hint` | Compte : {email} | الحساب: {email} |
| `proSettings.back` *(ordinateur)* | Réglages | الإعدادات |
| `proSettings.backLabel` *(flèche, téléphone)* | Retour aux réglages | العودة إلى الإعدادات |
| `proSlots.saved` + `proSlots.existingUnchanged` | *(existants, P3)* | |
| `proAccount.saved` *(034, affiché ici)* | Vos changements sont enregistrés. | تم حفظ تغييراتكم. |
| `proNav.accountLabel` *(nom en bas du menu, lu)* | {nom}, votre compte | {nom}، حسابكم |
| `common.language.fr`, `common.language.ar`, `common.offline` | *(existants)* | |

Noms des thèmes affichés sur la ligne « Thème » : `theme.clay.name`, `theme.nightSaffron.name`, `theme.ink.name` (`themes.md` partie 6).

## 10. Questions et points pour l'équipe
- **Porteur — « Se déconnecter » seulement dans les Réglages**, le nom en bas du menu ouvrant « Votre compte » (question 3 du `LISEZMOI.md`). *Par défaut : oui.*
- **PO — déconnexion sans confirmation** : proposé ; à confirmer.
- **PO — ordre des futures entrées** (Notifications, Connexion par WhatsApp, Confidentialité) : proposé dans le groupe « Préférences », dans cet ordre.
- **Architecte — où ranger la langue du professionnel** (`Professional.locale` ?) et lien avec le cookie de langue ; adresse `/pro/reglages` et sous-adresses (`/pro/reglages/compte`, `/pro/reglages/theme`, `/pro/reglages/creneaux`).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Polices des thèmes (police du système dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-18 — création (designer).
- 2026-12-19 — étape 8 (designer) : les places réservées « Notifications » (024) et « Confidentialité » (037) sont dessinées dans `notifications.html` (planches 1a, 1b) ; détail dans `notifications.md` et `confidentialite.md`. « Connexion par WhatsApp » (040-c) reste réservée.
