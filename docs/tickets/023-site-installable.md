# Ticket 023 — Site installable : icône, plein écran, page hors ligne (PWA)

- **Statut** : en cours (développeur, 19/12/2026)
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 007, 032-a ; identité du produit validée (icône de l'appli) ; nom du produit choisi (nom affiché sous l'icône) ; maquette de la page « hors ligne » validée
- **Besoins** : périmètre point 7 (appli mobile) ; décision « iPhone : le professionnel ajoute le site à son écran d'accueil » ; architecture parties 3.1, 5.3 (rien hors ligne), 7.2 ; ADR 001
- **Recette PO** : requise (nom, icône, texte hors ligne)
- **Maquette** : `docs/design/maquettes/site-installable.html` et `.md` (designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/023-site-installable`

## Besoin (porteur)
« Le pro […] utilise aussi l'app mobile quand il est en dehors du bureau » (décision 15.2) ; « le professionnel sur iPhone ajoute le site à son écran d'accueil » (décision 17.2).

## Objectif
Le site peut être ajouté à l'écran d'accueil (Android et iPhone) avec son icône et s'ouvre en plein écran ; sans réseau, une page simple l'explique. C'est aussi la base de l'appli Android (ticket 025) et des notifications (ticket 024).

## Critères d'acceptation
- [ ] CA1 : manifeste (nom, nom court, icônes à toutes les tailles demandées, y compris « masquable », couleurs, adresse de départ = agenda du professionnel, affichage plein écran) ; icônes Apple pour l'écran d'accueil de l'iPhone.
- [ ] CA2 : service worker **minimal** : page « hors ligne » seulement ; aucune donnée métier mise en cache (partie 5.3) ; mise à jour du service worker sans bloquer l'utilisateur.
- [ ] CA3 : la page de réservation C1 reste dans son budget de performance (le service worker n'alourdit pas le premier chargement).
- [ ] CA4 : critères d'installation de Chrome remplis (vérifiés par Lighthouse) ; essai : ajout à l'écran d'accueil sur le téléphone Android du porteur, et sur un iPhone si disponible (sinon noté).
- [ ] CA5 : tests automatiques (manifeste valide, page hors ligne) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit : manifeste, icônes, couleurs du manifeste et page « hors ligne » (une seule appli pour tous les professionnels, ADR 007) ; la couleur de barre de chaque page reste celle de son jeu (032-b)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (`docs/revues/2026-12-19-maquettes-etape-8-po.md`). Ils remplacent la partie 9 de la maquette `site-installable.md`. Arabe : **relecture native à faire avant la fusion** ; « Wi-Fi » isolé. Les textes de la page hors ligne sont tirés des fichiers de traduction au moment de la fabrication du site (page gardée hors ligne, les deux langues sur la même page).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `manifest.name` / `manifest.shortName` | Rendo | — (un seul manifeste, en français ; le nom est le même partout, décision 29) | ☑ 2026-12-19 |
| `manifest.description` | Vos rendez-vous clients en un seul endroit. | — (manifeste en français seulement) | ☑ 2026-12-19 |
| `offline.pageTitle` (onglet) | Hors ligne · غير متصل — Rendo | (la même) | ☑ 2026-12-19 |
| `offline.title` | Pas de connexion internet | لا يوجد اتصال بالإنترنت | ☑ 2026-12-19 |
| `offline.body` | Cette page a besoin d'internet pour s'afficher. Vérifiez votre Wi-Fi ou vos données mobiles. | تحتاج هذه الصفحة إلى الإنترنت لتظهر. تحقّقوا من الـ Wi-Fi أو من بيانات الهاتف. | ☑ 2026-12-19 |
| `offline.auto` | Elle s'ouvrira toute seule quand la connexion reviendra. | ستُفتح تلقائيًا عند عودة الاتصال. | ☑ 2026-12-19 |
| `offline.retry` | Réessayer | إعادة المحاولة | ☑ 2026-12-19 |
| `offline.retrying` | Nouvel essai… | محاولة جديدة… | ☑ 2026-12-19 |
| `offline.stillOffline` | Toujours pas de connexion. Réessayez dans un instant. | لا يزال الاتصال مقطوعًا. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-19 |

## Hors périmètre
- Données disponibles hors ligne (exclu, partie 5.3).
- Invitation à installer affichée au professionnel : non prévue dans le périmètre.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 2 ; ADR 009 proposée) : `display: standalone` confirmé ; manifeste servi par `/manifest.webmanifest` (gestionnaire de route), `id`/`start_url` `/pro`, `scope` `/`, relié seulement sur `/`, `/ar`, P1 et `/pro/…` (jamais sur C1 à C7 ni les pages communes) ; service worker `/sw.js` **sans aucun cache**, la page hors ligne étant écrite dans son code à la fabrication (aussi servie à `/hors-ligne` pour les tests) ; « Réessayer » = `HEAD /hors-ligne` sans cache ; CA4 sans Lighthouse (catégorie PWA retirée) : test du manifeste, onglet Application de Chrome et téléphone.
- 2026-12-19, PO (`docs/revues/2026-12-19-maquettes-etape-8-po.md`) : textes fixés. Page hors ligne à l'identité du produit, en français et en arabe sur la même page (S-066), sous réserve de la réponse du porteur à la question 1. Manifeste unique, en français (le nom « Rendo » est le même dans les deux langues). Aucune invitation à installer (hors périmètre, confirmé).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
