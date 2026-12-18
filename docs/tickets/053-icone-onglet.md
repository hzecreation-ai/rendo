# Ticket 053 — Icône Rendo dans l'onglet du navigateur

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : logo validé (décision 29, `docs/design/logo.md`, proposition 3 « Le jour entouré ») ; `apps/web/src/components/product-logo.tsx`
- **Besoins** : identité du produit (décisions 22 et 29)
- **Recette PO** : non requise (captures validées par le porteur)
- **Branche** : `fix/053-icone-onglet`

## Besoin (porteur)
2026-12-18 : « n'oublie pas de rajouter l'icone rendo sur l'app web pour qu'elle apparaisse sur la fenetre ouverte ! c'est petit ». Aujourd'hui, l'onglet du navigateur montre une icône vide.

## Objectif
L'icône de Rendo (symbole seul, jamais aux couleurs d'un thème) apparaît dans l'onglet du navigateur sur toutes les pages, et sur l'écran d'accueil d'un iPhone si on y ajoute le site.

## Critères d'acceptation
- CA1 : petite icône d'onglet d'après `docs/design/logo.md` (« Petite icône d'onglet : SVG, plus 32 et 16 px, dessin simplifié, sur son petit carré crème »), servie par les conventions de fichiers de Next.js (`app/icon.svg`, `app/favicon.ico` ou équivalent), sur toutes les pages (présentation, connexion, espace du pro, page publique d'un pro, pages du client), en fr et en ar.
- CA2 : icône d'écran d'accueil d'iPhone 180 × 180 (fond plein prune, sans transparence).
- CA3 : `/favicon.ico` et les adresses d'icônes répondent sans passer par la page d'un professionnel `[slug]` et sans requête à la base (voir la note du ticket 032-b).
- CA4 : l'icône ne change pas avec le thème du professionnel.
- CA5 : test e2e : chaque page type déclare l'icône et son adresse répond 200 avec le bon type.
- Hors périmètre : icônes de l'appli Android et du site installable (ticket 025).

## Réalisation

## Revue + QA

## PR
