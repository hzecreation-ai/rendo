---
name: tableau
description: Affiche le tableau des tickets du projet (à faire, en cours, en revue, terminé) et l'avancement de chaque étape, à partir des fiches de docs/tickets/. À utiliser dès que le porteur demande « le tableau », « le kanban », « où on en est », « montre-moi les tickets », « l'avancement » ou « qu'est-ce qui reste », et aussi à chaque point d'étape ou après un changement de statut d'un ticket, même s'il ne prononce pas le mot « tableau ».
---

# Tableau des tickets

Le porteur du projet n'est pas développeur. Il a demandé une interface pour **voir** les tickets (décision 18 de `docs/decisions.md`). Ce skill fabrique cette vue : une page qui range les fiches en quatre colonnes et montre où en est chaque étape.

Les fiches Markdown de `docs/tickets/` restent la seule référence : les agents les lisent et les écrivent comme avant. Le tableau n'est qu'une photo de ces fiches, refaite à la demande. On ne corrige donc jamais la page à la main : on corrige la fiche, puis on régénère.

## Ce qu'il faut faire

1. Depuis la racine du dépôt, lancer :

   ```
   node .claude/skills/tableau/scripts/tableau.mjs
   ```

   Le script lit `docs/tickets/` et écrit `docs/tableau.html`. Il affiche une ligne de résumé, puis une ligne par fiche dont le statut n'a pas été reconnu.
2. Montrer `docs/tableau.html` au porteur dans le panneau de l'appli (envoi du fichier avec affichage en ligne). Si ce n'est pas possible, lui donner le lien vers le fichier.
3. Ajouter deux ou trois phrases en français simple : combien de tickets sont terminés, ce qui est en cours, et surtout ce qui **attend quelque chose de lui** (une validation, un essai, un compte à ouvrir). Le tableau montre l'état ; c'est à toi de dire ce qu'il doit faire.

La page est ignorée par Git (`docs/tableau.html` est dans `.gitignore`) : elle se refait à chaque fois, et la versionner créerait des conflits entre les branches de tickets.

## Quand le refaire

- quand le porteur le demande ;
- à chaque point d'étape ;
- après un changement de statut (ticket commencé, passé en revue, fusionné), pour que ce qu'il voit soit vrai.

## Ce que le script lit dans une fiche

Il suit les modèles de `docs/modeles/` (ticket, ticket parent, bug). Les commentaires `<!-- … -->` sont ignorés.

| Dans la fiche | Dans le tableau |
|---|---|
| Nom du fichier `NNN-titre.md`, `NNN-a-titre.md`, `BUG-NNN-titre.md` | le numéro de la carte ; tout autre fichier du dossier est ignoré |
| Le titre `# Ticket NNN — Titre` | le titre de la carte |
| `- **Statut** : …` | la colonne (voir ci-dessous) |
| `- **Taille** : S` ou `M` | l'étiquette « Taille » |
| `- **Étape** : N — titre de l'étape` | le regroupement par étape et les barres d'avancement |
| `- **Dépendances** : …` | la ligne « Attend : … » |
| `- **Ticket parent** : NNN` | l'étiquette « Chantier NNN » |
| `- **Gravité** : …` (bugs) | l'étiquette « Bogue · gravité … » |
| Le premier paragraphe de `## Objectif` | le résumé de la carte |
| Fiche parent : `## Ce que tu pourras faire à la fin` | la ligne du chantier, avec l'avancement de ses sous-tickets |

Les colonnes :

| Statut écrit dans la fiche | Colonne |
|---|---|
| à faire, à corriger | À faire |
| en cours | En cours |
| en revue, revue + QA verte, à fusionner, en recette | En revue |
| terminé…, corrigé… | Terminé |
| abandonné, ne sera pas corrigé | hors tableau (cité en bas de page) |

Un statut que le script ne reconnaît pas est rangé dans « À faire » et signalé sur la carte et dans le terminal. La bonne correction est presque toujours dans la fiche : remettre un des statuts du modèle. Ne modifie le script que si l'équipe adopte vraiment un nouveau statut.

## Deux choses à savoir

- **Les tickets en cours vivent sur leur branche.** Le statut « en cours » ou « en revue » est écrit sur la branche du ticket (`feature/NNN-…`, `fix/BUG-NNN-…`) et n'arrive dans `develop` qu'à la fusion. Le script lit donc aussi la fiche telle qu'elle est sur ces branches locales et garde la version la plus avancée. Un changement de statut pas encore enregistré dans un commit ne se voit pas : c'est une raison de plus de committer le passage à « en cours » dès le début du ticket.
- **« Ensuite, tu pourras… »** vient du plan des étapes, `docs/tickets/LISEZMOI.md` : sous un titre `## Étape N — …`, la phrase qui suit « Ce que tu pourras faire après cette étape ». Si le plan change, le tableau suit.

## Options

```
node .claude/skills/tableau/scripts/tableau.mjs --tickets <dossier> --out <fichier> --titre <nom du projet>
```

Par défaut : `docs/tickets`, `docs/tableau.html`, et le nom lu dans le titre de `CLAUDE.md`. Le script n'a aucune dépendance : Node suffit.
