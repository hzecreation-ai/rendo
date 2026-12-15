# Ticket 008 — Connexion et inscription du professionnel par code e-mail (écran P1)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 002, 007, 039 (pages dans le groupe `(app)`, clés de traduction vérifiées par TypeScript) ; identité visuelle validée ; maquette de l'écran P1 validée
- **Besoins** : périmètre point 1 ; règle de conception 1 ; décision 19.2 (P1 porte l'identité du produit) ; architecture parties 7.0, 7.2 (P1), 9.3, 10 ; ADR 005, 007
- **Recette PO** : requise (textes visibles, e-mail du code)
- **Branche** : `feature/008-connexion-pro-email`

## Besoin (porteur)
« Le professionnel crée son compte et indique ses créneaux en deux minutes » (décision 16.1) ; « Google ou code par e-mail pour le professionnel ; […] Ni mot de passe ni SMS » (décision 17.7).

## Objectif
Un professionnel saisit son adresse e-mail, reçoit un code à 6 chiffres, le saisit, et entre dans l'appli ; à la première connexion, son compte est créé et il arrive sur « Votre profil » (P2). L'envoi de l'e-mail passe par une interface de `packages/integrations` avec un **faux** (en local et en test, le code est écrit dans le journal du serveur) ; l'envoi réel vient au ticket 012.

## Critères d'acceptation
- [ ] CA0 (premier commit, à part) : retirer `use-intl` des dépendances directes de `apps/web` (`package.json` et `pnpm-lock.yaml` par `pnpm install`) ; `pnpm typecheck` reste vert et le garde-fou `apps/web/src/i18n/translation-keys.type-test.ts` reste actif (contre-épreuve : `app-config.ts` retiré → rouge) ; une seule copie de `use-intl` (décision de l'architecte du 2026-12-15, ticket 039).
- [ ] CA1 : Better Auth installé dans `apps/web` (adaptateur Prisma, plugin code par e-mail) ; code à 6 chiffres valable 5 minutes, 3 essais ; session par cookie `httpOnly`, `Secure`, `SameSite=Lax`, durée 60 jours glissants.
- [ ] CA2 : écran P1 conforme à la maquette : une action principale (recevoir le code), puis saisie du code (une action : valider) ; le bouton Google n'apparaît pas encore (ticket 013).
- [ ] CA3 : interface `EmailSender` dans `packages/integrations` avec son faux ; aucun appel réseau en test.
- [ ] CA4 : première connexion → compte créé → redirection vers P2 (écran provisoire si 009 n'est pas fusionné) ; connexion suivante → agenda (écran provisoire si 016 n'est pas fusionné) ; P1 ouvert par un professionnel **déjà connecté** → directement son espace, sans rien redemander (maquette P1 ; nécessaire à la page de présentation, identique pour tous, ticket 033).
- [ ] CA5 : erreurs claires au vouvoiement : adresse invalide, code faux, code expiré, trop d'essais ; jamais de code technique affiché.
- [ ] CA6 : limitation de débit sur l'envoi de codes, par adresse e-mail et par adresse IP (valeurs notées dans « Décisions ») ; outil de limitation réutilisable par les tickets suivants.
- [ ] CA7 : déconnexion possible (lien provisoire, déplacé dans les Réglages au ticket 020) ; pages du professionnel inaccessibles sans session (redirection vers P1), test pour chaque page.
- [ ] CA8 : P1 est à `/pro/connexion` ; les pages du professionnel sont sous `/pro/…`, dans le groupe de pages `(app)` (ticket 039) ; tant que la page de présentation (ticket 033) n'existe pas, `/` redirige vers P1 (remplace la page provisoire du ticket 001, `app/(app)/page.tsx`, que 033 supprimera).
- [ ] CA8 bis : chaque appel `t("…")` / `getTranslations("…")` de ce ticket est vérifié par TypeScript (ticket 039) : `pnpm typecheck` vert, sans contournement (`as any`, clé construite par concaténation de texte libre).
- [ ] CA9 : tests automatiques (unitaires, intégration, Playwright du parcours en `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (P1 ne prend jamais un thème de professionnel) : vérifiée une fois, dès que le ticket 032-b l'applique ; avant, P1 s'affiche dans le thème A
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : adresse e-mail très longue
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : surtout sur ordinateur, aussi sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proLogin.title` | à fixer par le PO (fr, ar) | ☐ |
| `proLogin.emailLabel` | à fixer par le PO | ☐ |
| `proLogin.sendCode` | à fixer par le PO | ☐ |
| `proLogin.codeLabel` | à fixer par le PO | ☐ |
| `proLogin.validate` | à fixer par le PO | ☐ |
| `proLogin.error.invalidEmail` | à fixer par le PO | ☐ |
| `proLogin.error.wrongCode` | à fixer par le PO | ☐ |
| `proLogin.error.expiredCode` | à fixer par le PO | ☐ |
| `proLogin.error.tooManyAttempts` | à fixer par le PO | ☐ |
| `email.loginCode.subject` / `email.loginCode.body` | à fixer par le PO (fr, ar) | ☐ |

## Hors périmètre
- « Continuer avec Google » (ticket 013) ; envoi réel des e-mails (ticket 012).
- Mot de passe, SMS (décision 17.7).
- Page de présentation du produit : ticket 033 (décision 19.2).
- Lien vers la page de confidentialité : ajouté par le ticket 037.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : P1 porte l'identité du produit, comme la page de présentation dont il est la suite ; dès P2, le professionnel est dans son thème (A pour un nouveau compte). Adresse `/pro/connexion` (ADR 007, architecture partie 7.0).
- 2026-12-14, porteur (rapporté par le chef de projet) : « faut pas parler de theme sur la page ! » — P1 ne mentionne pas les thèmes ; le thème A est attribué d'office à la création du compte, sans écran ni texte qui l'annonce.
- 2026-12-14, architecte (après la revue + QA du ticket 007 ; ADR 007, « Complément du 2026-12-14 ») : ce ticket part de la base du ticket 039 (mise en page de l'application dans `app/(app)/`, clés de traduction vérifiées par TypeScript), d'où CA8 et CA8 bis. La page de présentation sera rendue à l'avance et identique pour tous : c'est P1 qui envoie un professionnel déjà connecté dans son espace (CA4). P1 garde la langue par cookie ; la page de présentation y mène par `/langue` pour que la langue suive.
- 2026-12-15, PO (décision 34 du porteur : e-mail et téléphone obligatoires pour le professionnel) : **ce ticket ne change pas**. L'e-mail reste demandé et prouvé ici (code ou Google) ; le numéro WhatsApp est demandé sur P2 (ticket 009). Un compte créé ici sans numéro est renvoyé sur P2 tant qu'il n'en a pas (009, CA6). Avis : `docs/revues/2026-12-15-decision-34-identifiants-po.md`.
- 2026-12-15, architecte : CA0 ajouté. La dépendance directe à `use-intl` posée par le ticket 039 ne sert à rien (prouvé par contre-épreuve au 039) et obligerait à suivre la version de next-intl à la main : elle est retirée ici, en une ligne, plutôt que de retoucher la PR du 039 déjà verte.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
