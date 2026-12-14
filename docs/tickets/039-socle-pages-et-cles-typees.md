# Ticket 039 — Socle des pages : mise en page de l'application à part, clés de traduction vérifiées

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 007 (fusionné). **À faire avant 008 et 032-a** (qui partent tous deux de cette base), et donc avant 033.
- **Besoins** : aucun besoin nouveau ; suite de la revue + QA du ticket 007 (partie « Important », deux points) ; ADR 007, partie « Complément du 2026-12-14 » ; architecture parties 4 et 7.0
- **Recette PO** : sans objet (aucun texte, aucune règle ; voir CA4 pour la seule exception possible)
- **Branche** : `feature/039-socle-pages-cles`

## Besoin (porteur)
Aucun besoin du porteur : ticket technique demandé par l'architecte le 2026-12-14 après la revue du ticket 007. Sans lui, la page de présentation ne pourrait pas être rendue à l'avance (ADR 007), et une faute de frappe dans une clé de traduction ne se verrait qu'à l'écran, en arabe ou en français.

## Objectif
1. La mise en page racine actuelle (langue lue dans le cookie) ne couvre plus que « l'application » ; la place est libre pour les deux mises en page de la page de présentation (`/` et `/ar`, ticket 033), rendues à l'avance.
2. Une clé de traduction inexistante dans `t("…")` fait échouer `pnpm typecheck`.

Aucun changement visible : mêmes adresses, mêmes pages, même rendu.

## Critères d'acceptation
- [ ] CA1 : **groupe de pages `(app)`** : `apps/web/src/app/layout.tsx` devient `apps/web/src/app/(app)/layout.tsx`, sans changement de contenu (langue par cookie, `lang`, `dir`, police) ; la page d'exemple (`exemples/…`) et la page d'accueil provisoire (`page.tsx`) passent dans `(app)/`. Il n'existe plus de `app/layout.tsx`. Les gestionnaires de routes (`langue/route.ts`, `api/…`) restent où ils sont (ils n'ont pas de mise en page). Les adresses ne changent pas.
- [ ] CA2 : **adresse inconnue** : `/une/adresse/inconnue` répond toujours 404 (test e2e). Si Next.js ne la sert plus correctement sans mise en page racine commune, ajouter `app/global-not-found.tsx` (option `experimental.globalNotFound`, prévue par Next.js pour plusieurs mises en page racines) : page minimale, langue `fr`, `data-theme="clay"` en attendant l'identité du produit (032-a). Choix et raison écrits dans « Réalisation ».
- [ ] CA3 : **clés vérifiées par TypeScript** : `use-intl` ajouté en dépendance directe de `apps/web` **à la version déjà verrouillée** (4.16.2 à ce jour, celle qu'utilise next-intl 4.17.3 : aucune montée de version) ; `pnpm why use-intl` ne montre qu'une seule copie. Fichier de déclaration `apps/web/src/i18n/app-config.ts` : `declare module "next-intl" { interface AppConfig { Locale: AppLocale; Messages: Messages } }` (types de `@rdv/i18n`), inclus par le `tsconfig` de `apps/web`.
- [ ] CA4 : **garde-fou** : fichier de vérification de types (compilé par `pnpm typecheck`, jamais exécuté) avec un appel valide et des appels faux marqués `// @ts-expect-error` : clé inexistante avec `getTranslations` (serveur) et avec `useTranslations`, espace de noms inexistant, langue autre que `fr` / `ar`. Si l'augmentation cesse de s'appliquer, les `@ts-expect-error` deviennent inutiles et `pnpm typecheck` échoue. Contre-épreuve faite à la main dans les deux sens et notée. Les appels existants (`common.*`, `sampleElements.*`) passent sans changement ; si un appel existant est faux, il est corrigé (seule exception à « aucun texte » : signaler au PO toute clé ajoutée).
- [ ] CA5 : suite complète verte (`pnpm check` puis `pnpm test:e2e`), mêmes nombres de tests e2e qu'avant plus ceux de ce ticket ; captures inutiles (aucun changement visible).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

Sans objet : aucun écran ni comportement modifié. Le test e2e existant de la page d'exemple (`fr` / `ar`, cookie, `<html lang dir>`) doit rester vert tel quel.

## Textes exacts
Aucun texte visible nouveau.

## Hors périmètre
- Les mises en page de la page de présentation (`/`, `/ar`) et la langue fixée par l'adresse : ticket 033.
- Vérification des **arguments** des messages (`{nom}`…) par TypeScript (option expérimentale `createMessagesDeclaration` de next-intl) : non retenue pour l'instant ; la parité `fr` / `ar` reste vérifiée par le test du ticket 007.
- Toute montée de version (next-intl, use-intl, Next.js).
- La page « introuvable » soignée (maquette, textes) : avec les pages qui l'utilisent (014, 032-b).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : ticket créé après la revue + QA du ticket 007 (deux points « Important »). Raisons et détail : ADR 007, « Complément du 2026-12-14 », points 1 et 2. Ticket à part, et non au début de 008, parce que 008 et 032-a doivent partir en parallèle de la même base : le déplacement de la mise en page racine fait une seule fois, avant eux, évite qu'ils se gênent ; et la vérification des clés doit exister **avant** les premiers écrans. Ordre : 039 juste après 007, à confirmer par le PO.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/web typecheck` ; contre-épreuve : retirer temporairement l'augmentation → rouge.
3. Sur l'appareil de test : sans objet (aucun changement visible).

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
