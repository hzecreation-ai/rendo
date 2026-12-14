# Modèles de revue

Trois formats : la passe **« revue + QA »** d'un ticket, faite par l'agent `qa` (section ajoutée dans le ticket lui-même), la **recette PO**, et l'**avis** d'un expert (PO, architecte, designer) sur une question, dans un fichier séparé de `docs/revues/` quand il est long.

---

## 1. Section « Revue + QA » (à coller à la fin du ticket)

```markdown
## Revue + QA (JJ/MM/AAAA)

**Verdict : vert** <!-- vert | rouge (bloquants à corriger) -->. Résumé en une phrase.

### Suite complète
- Commande : <!-- celle de CLAUDE.md -->
- Résultat : <!-- BUILD SUCCESSFUL, nombre de tests par module, 0 échec, N ignorés -->

### Critères d'acceptation
- CA1 : ✅ vérifié par <!-- test X / lecture / capture -->
- CA2 : ✅ …
- CA3 : ⚠️ non vérifié (raison) <!-- ex. pas d'appareil de test disponible -->

### Conditions de vérification
- Thème sombre : ✅ ; police agrandie : ✅ ; petit écran : ✅ ; hors ligne : sans objet ; états vide/erreur/chargement : ✅

### Revue de code
Bloquant :
- (aucun)
Important :
- `chemin/fichier:ligne` — problème — correction proposée.
Mineur :
- …

### Petites corrections faites par la QA (commit séparé)
- <!-- défaut évident et sans risque ; sinon retour au développeur -->

### Tests ajoutés par la QA
- `NomDuTest` : ce qu'il vérifie.

### Contre-épreuves
- Mutation temporaire de `fichier:ligne` (…) → le test X échoue avec « … » ; annulée, `git diff` vide.

### Non vérifié
- <!-- tout ce qui n'a pas pu l'être, dit franchement -->
```

---

## 2. Avis d'un expert (fichier `docs/revues/AAAA-MM-JJ-sujet-auteur.md`)

```markdown
# Avis <PO | architecte | designer> — ticket NNN, sujet

> <agent>, JJ/MM/AAAA. Objet : <question posée, avec le lien vers le ticket>.
> **[F]** fondé sur une source publiée ; **[P]** choix du projet. Le porteur tranche.

## 1. Point examiné — validé / à modifier / refusé
Diagnostic. Recommandation. Justification, sources.

## 2. Point suivant
…

## Textes proposés (si l'avis porte sur des textes visibles)
| Clé | Texte exact |
|---|---|
| | |

## Question au porteur (seulement si c'est un vrai choix)
« Question simple, sans jargon ? » — **Recommandation : …** Conséquence de chaque réponse.

## Relecture humaine à prévoir
<!-- si le domaine l'exige (santé, droit, finance, sécurité) -->

Sources : …
```

---

## 3. Recette PO (section du ticket)

À faire quand le ticket touche une **règle métier**, une **valeur** ou un **texte visible**, après la revue + QA verte.

```markdown
## Recette PO (JJ/MM/AAAA)
**Verdict : accepté** <!-- accepté | accepté avec réserves | refusé -->, **sur dossier** <!-- sur dossier (ticket, captures, textes) | sur appareil -->.
- Comportement : juste / à corriger (…)
- Textes : justes, prudents, ton conforme au CLAUDE.md / à corriger (…)
- Utile à l'utilisateur dans ses conditions d'usage réelles : …
- Sources : règles et valeurs présentes dans docs/sources.md ([F]/[P]).
- Suite : refusé → retour au développeur avec la liste ; avec réserves → tickets ou bugs créés : …
```
