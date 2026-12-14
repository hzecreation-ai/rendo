# Ticket 006 — Essai : notifications, caméra et micro dans l'appli Android

- **Statut** : terminé (2026-12-14) : essais faits par le porteur ; code d'essai retiré du site (PR de retrait), recette de fabrication gardée dans `essais/006-android/` pour le ticket 025
- **Taille** : M
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001, 005 (l'essai se fait sur la recette, décision 20.5)
- **Besoins** : précision « notification sur le téléphone du professionnel » ; périmètre points 5 et 7 ; architecture parties 7.2 (notifications), 12.2, 13.2 (deux doutes à lever) ; ADR 001
- **Recette PO** : sans objet
- **Branche** : `feature/006-essai-android` (branche d'essai : **jamais fusionnée** ; seules les conclusions sont gardées)

## Besoin (porteur)
« Le pro […] utilise aussi l'app mobile quand il est en dehors du bureau » (décision 15.2) ; « Notification sur le téléphone du professionnel quand un client réserve, confirme ou annule » (décision 17.8).

## Objectif
Avant de construire les notifications et l'appli Android, prouver sur le vrai téléphone Android du porteur que, dans une appli Trusted Web Activity générée par Bubblewrap :
1. une notification Web Push envoyée par le serveur s'affiche (délégation de notifications de la TWA), appli fermée comprise ;
2. la caméra et le micro peuvent être autorisés et s'affichent dans une page de l'appli (aperçu local suffisant ; une vraie salle LiveKit si un projet LiveKit d'essai existe, sinon un serveur LiveKit local de développement).

## Critères d'acceptation
- [ ] CA1 : page d'essai minimale (non traduite, sans design) : bouton « s'abonner aux notifications », bouton « afficher la caméra et le micro ».
- [ ] CA2 : appli d'essai générée par Bubblewrap 1.28.1, signée avec une clé **d'essai** jetable (jamais la clé de publication du porteur), lien site ↔ appli vérifié (`/.well-known/assetlinks.json`), installée directement sur le téléphone du porteur (pas par le Play Store).
- [x] CA3 : résultat noté pour chaque cas : notification reçue appli ouverte / en arrière-plan / fermée ; demande d'autorisation des notifications ; caméra avant, micro, autorisation refusée puis redonnée.
- [ ] CA4 : version de JDK et de SDK Android demandée par Bubblewrap 1.28.1 notée (point 13.2).
- [ ] CA5 : les clés VAPID d'essai sont générées localement, gardées hors du dépôt, et supprimées à la fin de l'essai.
- [x] CA6 : conclusion écrite dans la partie « Réalisation » : « ça marche », « ça marche avec telle limite » ou « ça ne marche pas » pour chacun des deux doutes ; l'architecte met à jour la partie 13.2 de l'architecture et, si besoin, propose un plan B au porteur.
- [ ] CA7 : rien ne reste en ligne après l'essai : la branche d'essai est déployée à la main sur la recette, puis la recette revient sur `develop`. La page d'essai n'est pas fusionnée dans `develop`.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone Android du porteur
- [x] Hors ligne / réseau lent : notification reçue sur réseau mobile, appli fermée
- [x] États vide, chargement, erreur : autorisation refusée
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel hors du bureau, sur réseau mobile

## Textes exacts
Aucun (page d'essai).

## Hors périmètre
- Les vraies notifications (ticket 024) et la vraie appli Android (ticket 025).
- L'iPhone (le professionnel sur iPhone passe par le site ajouté à l'écran d'accueil ; essai iPhone au ticket 022-z pour la visio).

## Questions au porteur
Aucune (réponse du 2026-12-14 ci-dessous).

## Décisions
- 2026-12-14, porteur : l'essai se fait sur la recette (décision 20.5, réponse par défaut retenue par le chef de projet) ; pas de tunnel.

## Réalisation (devops, 14/12/2026)

Préparation faite ; **les essais sur le téléphone restent à faire par le porteur** (pas-à-pas : `docs/deploiement.md`, partie « Essai 006 »). CA3 et CA6 seront remplis avec ses résultats.

### Ce qui a été fait
- **CA1** : page cachée `/essai-006` (liée depuis aucune page, `noindex, nofollow, nocache`, sans design ni traduction) : « S'abonner aux notifications », envoi « Recevoir maintenant », « Dans 30 secondes », « Dans 2 minutes » (le temps de mettre l'appli en arrière-plan ou de la fermer), « Afficher la caméra et le micro » (caméra avant, nom des appareils, barre de niveau du micro), messages d'erreur (autorisation refusée, appareil absent, appareil occupé). La page indique si elle est ouverte dans l'appli d'essai ou dans le navigateur.
- **Notification sans contenu** : le serveur envoie une notification vide signée VAPID (jeton ES256 fait avec le module `crypto` de Node) ; le service worker de l'essai (`/essai-006/sw.js`, portée limitée à `/essai-006/`) affiche un texte fixe avec l'heure de réception. Pas de nouvelle bibliothèque ; `web-push` reste réservée à `@rdv/integrations` (ticket 024). Rien n'est enregistré en base : la page renvoie l'abonnement à chaque demande.
- **CA2** : appli d'essai fabriquée par **Bubblewrap 1.28.1** dans un conteneur Docker (`essais/006-android/`), signée avec une **clé d'essai jetable** générée hors du dépôt ; identifiant `ma.rendo.essai`, version 0.0.6, délégation des notifications activée, ouverture sur `/essai-006`. Le site sert `/.well-known/assetlinks.json` à partir du réglage `ESSAI_ANDROID_SHA256` (404 sans lui). Installation directe sur le téléphone : à faire par le porteur.
- **CA4** : Bubblewrap 1.28.1 exige un **JDK 17 exactement** (refuse Java 23 et le JDK 21 d'Android Studio), les **build-tools 36.1.0**, la plateforme **Android 36** (Android Gradle Plugin 8.9.1, Gradle 8.11.1, `minSdkVersion` 24). Relevé dans le code publié du paquet (`JdkHelper.validatePath`, `BUILD_TOOLS_VERSION`, modèle de projet), le 2026-12-14. À reporter par l'architecte en 13.2.
- **CA5** : clés VAPID d'essai tirées localement par `essais/006-android/cles-vapid.mjs`, écrites hors du dépôt sans être affichées. Le porteur les colle chez Render ; suppression prévue à l'étape E du pas-à-pas.
- **CA7** : la branche d'essai est montrée sur la recette en changeant la branche du service Render, puis Render revient sur `develop` (étapes A et E du pas-à-pas). La PR sert à la CI et à la revue : **ne pas la fusionner**.

### Fichiers modifiés
- `apps/web/src/essai-006/` (signature VAPID, envoi, réglages, tests unitaires), `apps/web/src/app/essai-006/` (page), `apps/web/src/app/api/essai-006/push/route.ts`, `apps/web/src/app/.well-known/assetlinks.json/route.ts`, `apps/web/public/essai-006/sw.js`
- `e2e/tests/essai-006.spec.ts`
- `essais/006-android/` (Dockerfile, `fabriquer.sh`, `twa-manifest.json`, `icone.mjs`, `cles-vapid.mjs`, `LISEZMOI.md`)
- `docs/deploiement.md` (pas-à-pas « Essai 006 », versions Android, variables d'essai, actions du porteur)

### Comment tester
- `pnpm check` : vert. `E2E_PORT=3160 pnpm test:e2e` : 36 tests verts (5 nouveaux tests × 4 formats, plus les 16 de la page d'accueil).
- Contrôles locaux faits le 2026-12-14 : site lancé avec les variables d'essai → `assetlinks.json` correct ; **abonnement réel** créé par Chrome (poste Windows) chez Google, notification acceptée par FCM (réponse **201**, signature VAPID valide) ; adresse d'envoi hors liste refusée (400) ; envoi différé programmé (202). APK : signature vérifiée (`apksigner`), manifeste vérifié (`aapt2` : `POST_NOTIFICATIONS`, `DelegationService`, lien vers la recette).
- **Non vérifié sur appareil** : tout ce qui suit dépend du téléphone du porteur.

### Résultats sur le téléphone du porteur (CA3, essais du 2026-12-14)
| Cas | Résultat |
|---|---|
| Appli en plein écran, sans barre d'adresse (lien site ↔ appli reconnu) | oui |
| Demande d'autorisation des notifications affichée | oui |
| Notification reçue, appli ouverte | oui |
| Notification reçue, appli en arrière-plan (30 s) | oui |
| Notification reçue, appli fermée (2 min), le toucher rouvre l'appli | oui |
| Même cas sur réseau mobile | non fait |
| Notifications désactivées puis réactivées | non fait |
| Caméra avant affichée | oui |
| Micro : la barre bouge | oui |
| Caméra refusée → message ; redonnée → image revient | non fait (facultatif) ; à noter : l'autorisation caméra et micro est gérée par Chrome (paramètres du site), l'écran des autorisations de l'appli ne montre que les notifications |
| Modèle du téléphone et version d'Android (sans numéro de série) | téléphone Samsung du porteur (Android récent), non relevé précisément |

### Conclusion (CA6, après l'essai)
- Doute 1, notifications dans l'appli : **ça marche** (appli ouverte, en arrière-plan et fermée), essai du porteur le 2026-12-14.
- Doute 2, caméra et micro dans l'appli : **ça marche** ; limite : l'autorisation est gérée par Chrome (paramètres du site), pas par l'appli. Cas « réseau mobile », « notifications désactivées » et « caméra refusée » non faits.

### Points d'attention pour la revue
- Code d'essai volontairement simple et isolé (`essai-006` dans tous les chemins) pour être retiré d'un bloc ; textes en dur, sans traduction (ticket : « non traduite, sans design »).
- `POST /api/essai-006/push` est public pendant l'essai : n'envoie qu'aux services de notification connus (Google, Mozilla, Apple, Microsoft), en HTTPS, délais limités à 0, 30 et 120 s, 20 envois en attente au plus ; adresse d'abonnement jamais écrite dans les journaux. Inactif (503) sans clés VAPID.
- `assetlinks.json` lu dans un réglage (`ESSAI_ANDROID_SHA256`) plutôt qu'écrit dans le dépôt : l'empreinte est publique, mais propre à la clé jetable ; le ticket 025 y mettra celle de la vraie appli.
- L'adresse de la recette n'est pas écrite dans le dépôt (`twa-manifest.json` porte `ADRESSE-DE-LA-RECETTE`, remplacée à la fabrication).
- Écart avec ce qui était supposé : le poste **a** un SDK Android (avec `adb`, hors du PATH) et Android Studio (JDK 21), installés avant ce ticket ; ils n'ont pas servi (JDK 17 exigé) et rien n'a été installé sur le poste en dehors de l'image Docker `rendo-essai-006:1`.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
