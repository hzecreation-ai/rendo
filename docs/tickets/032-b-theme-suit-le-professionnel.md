# Ticket 032-b — Le thème suit le professionnel : son espace et les pages de ses clients

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : 032
- **Dépendances** : 002, 008, 032-a
- **Besoins** : décision 19.1 (le thème habille tout l'espace du professionnel et les pages de ses clients) et 19.2 (identité du produit ailleurs, thème A par défaut) ; architecture parties 5.2, 7 ; ADR 007
- **Recette PO** : requise pour les textes de la page « introuvable » seulement (CA9, ajouté le 2026-12-15)
- **Branche** : `feature/032-b-theme-du-professionnel`

## Besoin (porteur)
« Et ce thème est appliqué aussi à ses clients ! » ; « quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) » (décision 19).

## Objectif
Chaque page sait sous quel jeu s'afficher, sans que les écrans aient à s'en occuper : l'espace du professionnel prend son thème ; les pages vues par ses clients prennent le thème du professionnel concerné ; les autres pages prennent l'identité du produit. Les écrans construits ensuite héritent de ce réglage.

## Critères d'acceptation
- [ ] CA1 : fonction serveur unique qui donne le jeu d'une page : thème du professionnel connecté (espace `/pro/…` à partir de P2) ; thème du professionnel du lien (`/{slug}` et ses sous-pages) ; thème du professionnel du rendez-vous (`/rdv/{jeton}`, `/visio/{jeton}`) ; `brand` sinon. Testée pour chaque cas.
- [ ] CA2 : mises en page Next.js de chaque groupe de pages créées ici avec `ThemeScope` (032-a) : espace du professionnel, pages du lien, pages du rendez-vous, pages du produit ; un écran ajouté plus tard dans un groupe prend son jeu sans code de plus.
- [ ] CA3 : P1 (`/pro/connexion`), pages « introuvable » et « lien expiré » : identité du produit ; un professionnel inconnu ou un jeton invalide ne révèle aucun thème.
- [ ] CA4 : nouveau compte : `CLAY` (A) dès P2, sans action du professionnel.
- [ ] CA5 : le thème est lu avec le reste du profil, sans requête de plus par page ; la page du lien reste dans son budget de performance (partie 11).
- [ ] CA6 : jeu de démonstration (`pnpm db:seed`) : **un professionnel fictif par thème** (A, B, C), utilisés par les tests de bout en bout et les captures.
- [ ] CA7 : test « pages du produit sans thème de professionnel » : P1 et les pages communes portent `data-theme="brand"`, quelle que soit la session.
- [ ] CA9 : **page « introuvable »** à l'identité du produit, un seul composant pour deux cas :
  - `app/(app)/not-found.tsx` (appelé par `notFound()` dans une page : lien de professionnel inconnu ou en cours de suppression, page masquée) : langue du visiteur (cookie), comme le reste de `(app)` ;
  - `app/global-not-found.tsx` (adresse qui ne correspond à rien) : remplace le contenu provisoire du ticket 039 ; **plus aucun import d'un chemin interne de Next.js** (`next/dist/…`). Cette page est générée à l'avance et ne peut pas lire le cookie : elle affiche son texte **dans les deux langues**, français puis arabe (bloc `lang="ar" dir="rtl"`), avec un lien vers l'accueil.
  - Statut 404 et `noindex` dans les deux cas ; test e2e de chaque cas, `fr` et `ar` (le test `adresse-inconnue` du 039 est adapté) ; axe sans violation critique ou sérieuse.
- [ ] CA8 : tests automatiques ; suite complète verte ; captures de P1 (produit) et d'une page de l'espace provisoire en A, B, C jointes à la PR.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) et l'identité du produit
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : professionnel inconnu, jeton invalide, compte en cours de suppression
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `notFound.title` / `notFound.text` / `notFound.home` | à fixer par le PO (fr, ar ; vouvoiement ; ne rejette pas la faute sur le visiteur) | ☐ |

Recette PO requise pour ces textes seulement (CA9).

## Hors périmètre
- Changer de thème (032-z).
- Image d'aperçu du lien dans le thème du professionnel (ticket 017).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : C4 ouvert depuis « Mes rendez-vous » (C7, identité du produit) s'affiche dans le thème du professionnel de ce rendez-vous (ADR 007).
- 2026-12-15, architecte (suite du ticket 039) : CA9 ajouté. La page « introuvable » soignée est faite ici, parce que c'est ce ticket qui pose l'identité du produit sur les pages communes (CA3) ; le ticket 014 la réutilise. Elle remplace le `global-not-found.tsx` provisoire du 039, qui importe un chemin interne de Next.js (sans garantie de stabilité) et s'affiche toujours en `fr`. **Langue** : la page des adresses inconnues est générée à l'avance (option `experimental.globalNotFound`) et ne lit pas le cookie ; la rendre à la demande pour lire le cookie n'est pas prévu par Next.js pour ce fichier. D'où un texte court **dans les deux langues** sur la même page, sans choix à faire par le visiteur ; la page appelée par `notFound()` dans `(app)` connaît la langue et n'en affiche qu'une. Maquette : le designer fixe la mise en page bilingue (petite planche, à valider avec les autres captures du ticket). Statut de recette PO passé à « requise » pour ces textes.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
