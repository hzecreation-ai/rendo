# BUG-037 — En arabe, le titre d'onglet de P1 à P6 finit par « Rendo » au lieu de « روندو »

- **Statut** : ne sera pas corrigé (choix du porteur, 2026-12-24)
- **Gravité** : cosmétique
- **Trouvé le** : 24/12/2026, pendant le ticket 029-b
- **Tickets liés** : 029-b, 008, 009, 010, 011, 016, 018, 020
- **Branche** : `fix/BUG-036-contrastes-et-titres-arabes` (avec le BUG-036, un commit par sujet)

## Étapes pour reproduire
1. Passer le site en arabe.
2. Ouvrir la connexion du professionnel (P1), puis son profil, ses créneaux (mise en route et Réglages), son lien, son agenda et un rendez-vous.
3. Lire le titre de l'onglet.

## Attendu
« … · روندو », comme sur les autres pages en arabe (Réglages, Vos clients, Thème, Mes rendez-vous…).

**Choix du PO (2026-12-24)** : « روندو » dans tous les titres d'onglet arabes, français inchangé (décision 29).

## Obtenu
« … · Rendo ». Reproduit par les tests, Chromium et WebKit.

## Piste
« Rendo » est écrit en dur dans six `generateMetadata` (P1 à P5 et P3 depuis les Réglages), et dans deux textes arabes : `proAppointment.pageTitle` (P6) et `sampleElements.metaTitle` (page d'exemple interne).

## Décision du porteur (2026-12-24)
Question posée : « Tu valides « روندو » dans les titres d'onglet des pages arabes du professionnel ? » Réponse : « Non, garder Rendo ».

- Les titres d'onglet de P1 à P6 restent « … · Rendo » en arabe. Cette décision l'emporte sur le choix du PO ci-dessus.
- La correction, faite puis relue dans la PR #145, a été retirée avant la fusion : aucun changement dans le produit.
- Les autres pages en arabe, dont l'onglet porte déjà « روندو », ne changent pas.
