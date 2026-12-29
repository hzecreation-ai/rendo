# Ticket 061 — Reprise du projet par un autre agent

- **Statut** : terminé, PR #179
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote (ajouté le 2026-12-29)
- **Ticket parent** : aucun
- **Dépendances** : aucune
- **Besoins** : décision 64
- **Recette PO** : sans objet (documentation, aucun texte du produit)
- **Branche** : `feature/061-reprise-du-projet`

## Besoin (porteur)
« donc si par la suite, un autre agent ou autre llm, veut continuer sur ce projet ! ça va etre fluide ? » (2026-12-29)

## Objectif
Un agent, quel que soit l'outil, reprend le projet avec le seul dépôt, sans l'historique de conversation.

## Critères d'acceptation
- [x] CA1 : `AGENTS.md`, 40 lignes au plus, renvoie à `CLAUDE.md` (seule référence des règles), puis à `docs/reprise.md`.
- [x] CA2 : `README.md` : produit, pile technique, prérequis, lancement, tests, plan du dépôt, liens.
- [x] CA3 : `docs/reprise.md` : état daté, tickets restants, non vérifié, numéros libres, pièges, façon de travailler, rôles.
- [x] CA4 : modèle de PR aligné sur les décisions 48 et 62.
- [x] CA5 : `CLAUDE.md` : liste des documents et état des jalons seulement ; aucune règle changée.
- [x] CA6 : chemins cités existants, commandes connues, Prettier vert, aucune donnée personnelle.
- [ ] CA7 : CI réellement verte.

## Hors périmètre
- Changer une règle ou recopier les définitions complètes des agents.
- Corriger les autres documents périmés (voir « Points d'attention »).

## Décisions
- 2026-12-29, porteur : décision 64.

## Réalisation (2026-12-29)
Documentation seule, aucun code.

### Points d'attention pour la revue
- Nombre de vérifications de CI et règle d'envoi des branches : corrigés dans `docs/git-workflow.md` et `docs/deploiement.md` (second commit).
- `.claude/skills/tableau/SKILL.md` dit que le porteur n'est pas développeur ; `CLAUDE.md` dit le contraire depuis le 2026-12-19.
- Une partie de « Travailler avec le porteur » (relances sur les comptes, Render, nombre d'agents) vient des consignes données par le porteur en conversation, confirmé par le chef de projet ; aucune autre trace dans le dépôt.

## Revue + QA (29/12/2026)

**Verdict : vert après corrections** (second passage en fin de section). Premier passage : **rouge**. Reprise fluide dans l'ensemble, mais `docs/reprise.md` donne un état faux sur un point et incomplet sur trois. Corrections de texte seulement.

### Critères
- CA1, CA2, CA4, CA5, CA6 : ✅ (liens, chemins, titres de section et numéros libres contrôlés ; `pnpm install --frozen-lockfile`, `pnpm format:check` et `pnpm lint` verts).
- CA3 : ❌ voir « Important ».
- CA7 : ⚠️ à voir sur la PR. Elle touche `.github/` : la CI complète tournera. Le compte « 18 réussies, 1 sautée » est exact sur les 8 dernières PR.

### Important
1. **« Jamais vérifié », vrai téléphone : faux.** Le porteur a réussi une visio à deux en recette le 2026-12-18 (022-z, « Décisions ») ; caméra et micro ont marché dans l'appli d'essai (006). Proposé : « **Vrai téléphone** : essayés par le porteur : notifications (006, 024), caméra et micro dans l'appli d'essai (006), une visio à deux en recette (022-z, 2026-12-18). Aucun essai noté pour le reste, dont l'appli Android du 025 et la visio en 4G ou sur iPhone. »
2. **021-z** : il manque la relecture de l'arabe des modèles, avant leur dépôt chez Meta. Proposé : ajouter « relecture de l'arabe des modèles avant leur dépôt ».
3. **028** : il manque la vérification d'entreprise Meta et le numéro WhatsApp dédié. C'est le délai le plus long (`docs/deploiement.md`). Proposé : les ajouter.
4. **Quel ticket prendre ?** Il faut le deviner. Proposé, sous le tableau : « **Aucun de ces tickets ne peut commencer sans une action ou un accord du porteur.** Premiers possibles : 012 dès que la clé Resend est posée ; 021-z (première PR) dès l'accord de dépense ; 059-z, temps 1 (administration en recette), dès que le porteur pose ses réglages. Sinon : bugs trouvés et demandes du porteur. »

### Mineur
- « Points d'attention » ci-dessus : les deux premiers points sont périmés, corrigés par le second commit.
- « Quatre agents au plus », « ne pas le relancer sur les comptes » et « Render : lecture libre » : sans trace dans le dépôt, donc non vérifiables ici. Le chef de projet confirme, ou écrit « usage du chef de projet ».
- `AGENTS.md` interdit de lire `.env*`, mais il faut copier `.env.example`. Proposé : « (copier `.env.example` suffit) ».

### Déjà là avant ce ticket
- `CLAUDE.md`, « Règles propres au projet » : « Toute action visible de l'extérieur (push, publication) demande l'accord » contredit, quelques lignes plus bas, l'envoi libre des branches. La plus récente l'emporte.

### Corrections (29/12/2026)
Les quatre points importants et les trois mineurs sont corrigés, textes proposés repris.

### Second passage (29/12/2026)
**Verdict : vert.** Les quatre points importants et les trois mineurs sont corrigés dans `30fdda9` ; rien d'autre n'a bougé. CA3 tenu. L'origine des trois consignes sans trace est attestée par le chef de projet, non vérifiable dans le dépôt. Reste CA7, à lire sur la PR.
