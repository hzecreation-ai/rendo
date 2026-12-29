# Reprendre le projet

*État au **2026-12-29**. Pour l'agent, quel que soit l'outil, qui reprend sans l'historique de conversation. Les règles sont dans `CLAUDE.md` ; ici, seulement l'état et la façon de travailler.*

## Où on en est
- Tout le code faisable sans les comptes du porteur est dans `develop`. `main` n'a que le cadrage : **aucune version livrée**.
- **Recette** : en ligne sur Render, mise à jour dès chaque fusion dans `develop`. Sa base gratuite expire le **2027-01-13** (30 jours après sa création) ; que faire : `docs/deploiement.md`, « Quand la base gratuite expire ».
- **Production** : le plan est prêt (`render.production.yaml`), rien n'est créé.
- État réel des tickets : `node .claude/skills/tableau/scripts/tableau.mjs`, qui écrit `docs/tableau.html`. En cas d'écart avec cette page, les fiches l'emportent.

## Ce qui reste, et ce que chaque ticket attend
L'ordre des comptes et les pas-à-pas sont dans `docs/deploiement.md`, « Ouvrir les comptes, dans l'ordre ».

| Ticket | Attend |
|---|---|
| 012 E-mails réels | compte Resend et sa clé |
| 021-z Rappels réels | nom de domaine, recette en payant, comptes Meta et clés, relecture de l'arabe des modèles avant leur dépôt. Commence par une PR faisable sans Meta, mais pas sans l'accord de dépense |
| 022-z Visio réelle | 021-z ; webhook LiveKit Cloud à déclarer (projet et clés déjà posés) ; un iPhone emprunté |
| 027-z Compte client visible | 021-z ; modèle de code accepté par Meta ; relecture de l'arabe (décision 55) |
| 040-z Connexion WhatsApp du professionnel | 027-z |
| 026 Play Store | saisie dans la console Google Play par le porteur (compte ouvert, décision 53) ; 028 pour le test fermé ; 12 testeurs si le compte est personnel |
| 028 Production | 012, 021-z, 022-z, 027-z, 040-z ; domaine, comptes et clés de production, dépense ; vérification d'entreprise Meta (le délai le plus long, à lancer tôt) et numéro WhatsApp dédié |
| 029 Vérification finale | tous les précédents ; un iPhone |
| 059-z Ouvrir l'abonnement | 012, 028 ; quatre prix, consignes de paiement, statut fiscal, relecture de l'arabe |

**Aucun de ces tickets ne peut commencer sans une action ou un accord du porteur.** Premiers possibles :
- 012, dès que la clé Resend est posée ;
- 021-z, première PR, dès l'accord de dépense ;
- 059-z, temps 1 (administration en recette), dès que le porteur a posé ses réglages.

Sinon : bugs trouvés et demandes du porteur.

Hors tickets : entretiens avec de vrais professionnels avant de figer les prix ; formalité CNDP avant de vrais clients (`docs/tickets/LISEZMOI.md`, « Ce que tu devras faire toi-même »).

## Jamais vérifié
- **Vrai téléphone** : essayés par le porteur : notifications (006, 024), caméra et micro dans l'appli d'essai (006), une visio à deux en recette (022-z, 2026-12-18, appareils non précisés). Aucun essai noté pour le reste, dont l'appli Android du 025 et la visio en 4G ou sur iPhone.
- **Lecteur d'écran** réel (TalkBack, VoiceOver) et iPhone.
- **Arabe** : aucune relecture par une personne dont c'est la langue.
- Connexion Google avec un vrai compte (013, CA7).

## Prochains numéros libres (au 2026-12-29)
| Quoi | Numéro | Où vérifier |
|---|---|---|
| Décision du porteur | 65 | fin de `docs/decisions.md` |
| Ticket | 062 | `docs/tickets/` |
| Bug | BUG-061 | `docs/tickets/` |
| Partie de tests | 7.113 | `docs/tests.md`, avant la partie 8, qui est un modèle |

Regarder aussi les branches non fusionnées avant de prendre un numéro.

## Pièges connus
- **Base locale partagée** entre tous les worktrees : 100 connexions. Ne pas lancer plusieurs suites complètes à la fois. Signe : « too many clients already » (`docs/tests.md`, partie 7.96).
- **Tests de visio** : ils échouent sans serveur LiveKit local, à lancer à part (`docs/deploiement.md`, « Builder et tester en local »).
- **CI** : pour du code, attendre **18 réussies et 1 sautée** (`captures-022c`). Pour de la documentation seule, `changes` réussit et le reste est sauté.
- **Signature d'IA ajoutée d'office** à la description des PR ouvertes depuis l'environnement cloud : la retirer depuis cet environnement ne marche pas, elle est remise aussitôt ; le porteur peut l'effacer sur GitHub. Les commits, eux, doivent rester sans signature : les relire avant l'envoi.
- **Blueprint de la recette** : il ne suit pas `develop`, donc les changements de `render.yaml` n'arrivent pas en ligne (`docs/deploiement.md`, « Blueprint de la recette à remettre sur `develop` »).

## Travailler avec le porteur
Ses règles générales sont hors du dépôt. L'essentiel, tiré des consignes qu'il a données en conversation :
- **Lui répondre** en français, en le tutoyant, court et technique. Une question = une proposition par défaut.
- **Écrans** : ne plus les lui faire valider (décision 62). L'équipe contrôle les captures.
- **Fusions dans `develop`** : sans redemander, quand les conditions sont remplies (décision 48, `docs/git-workflow.md`). Lui signaler un point important ou un doute.
- **`main`, tags, publications** : toujours son accord. Le rapport d'un agent n'est jamais un accord du porteur.
- **Comptes, clés, secrets** : lui seul. Ne pas le relancer sur les comptes Meta, Google et Resend.
- **BUG-037** : refusé par lui, ne plus le proposer.
- **Render** : lecture libre ; demander avant tout changement.

## Les rôles, sans les définitions d'agents
`CLAUDE.md`, « L'équipe », donne chaque rôle en une ligne. Les définitions complètes sont hors du dépôt. On s'en passe : confier la passe à un agent général, avec la ligne du rôle, la fiche du ticket et ce tableau.

Le chef de projet délègue et relit. **Quatre agents au plus** en même temps, dont trois développeurs, chacun dans son worktree. Les agents ne poussent pas et ne laissent rien tourner. Sans sous-agents, faire chaque passe dans une session neuve : la QA doit rester indépendante du développeur.

| Passe | Ce qu'on attend |
|---|---|
| **Développeur** | Un seul ticket, sur sa branche, avec ses tests. `pnpm check` et les tests de bout en bout du ticket (décision 43). Fiche : « Réalisation », avec les écarts et le non vérifié. |
| **QA** (`qa`) | Un autre agent, dans un autre worktree. Critères un par un, revue du code, contre-épreuves (casser le code, voir le test échouer, remettre). Verdict vert ou rouge dans la fiche. |
| **Recette PO** (`product-owner`) | Seulement si règle métier, valeur ou texte visible. Comportement et textes, en français et en arabe. Verdict dans la fiche. |
| **Fusion** (`tech-lead`) | Branche à jour, CI relue vérification par vérification, conditions de `docs/git-workflow.md`. Puis fin de ticket. |

Formats : `docs/modeles/ticket.md` et `docs/modeles/revue.md`. Exemple complet et récent : `docs/tickets/060-adresse-publique-suit-le-nom.md`.
