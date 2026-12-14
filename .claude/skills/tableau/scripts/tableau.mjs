#!/usr/bin/env node
// Tableau des tickets : lit les fiches Markdown de docs/tickets/ et écrit une page HTML autonome.
// Aucune dépendance. À lancer depuis la racine du dépôt :
//   node .claude/skills/tableau/scripts/tableau.mjs [--tickets <dossier>] [--out <fichier>] [--titre <texte>]
// Les fiches restent la référence : cette page n'est qu'une vue, à régénérer, jamais à corriger à la main.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

// ---------- Options ----------

function lireOptions(argv) {
  const o = { tickets: 'docs/tickets', out: 'docs/tableau.html', titre: '', aide: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--tickets') o.tickets = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--titre') o.titre = argv[++i];
    else if (a === '--aide' || a === '--help' || a === '-h') o.aide = true;
    else {
      console.error(`Option inconnue : ${a}`);
      process.exit(2);
    }
  }
  return o;
}

// ---------- Lecture d'une fiche ----------

const sansCommentaires = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
const sansAccents = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const cle = (s) => sansAccents(s).toLowerCase().trim();

/** Valeur d'une ligne d'en-tête du modèle : « - **Nom** : valeur » (ou « - **Nom :** valeur »). */
function champ(texte, motif) {
  const b = '[^\\S\\r\\n]*'; // des blancs, sans changer de ligne
  const re = new RegExp(`^${b}[-*]${b}\\*\\*(?:${motif})${b}:?\\*\\*${b}:?${b}(.*)$`, 'mi');
  const m = texte.match(re);
  return m ? m[1].trim() : '';
}

/** Contenu placé sous un titre « ## … », jusqu'au titre suivant de niveau 1 ou 2. */
function section(texte, motifTitre) {
  const lignes = texte.split(/\r?\n/);
  const re = new RegExp(`^##\\s+(?:${motifTitre})`, 'i');
  const debut = lignes.findIndex((l) => re.test(l));
  if (debut < 0) return '';
  const corps = [];
  for (let i = debut + 1; i < lignes.length; i++) {
    if (/^#{1,2}\s/.test(lignes[i])) break;
    corps.push(lignes[i]);
  }
  return corps.join('\n').trim();
}

function premierParagraphe(bloc) {
  const paragraphes = bloc.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return paragraphes.length ? paragraphes[0].replace(/\s*\n\s*/g, ' ') : '';
}

/** Retire la mise en forme Markdown la plus courante, pour un affichage en clair. */
function texteSimple(s) {
  return s
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/\*([^*]*)\*/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Range un statut écrit en toutes lettres dans une des colonnes du tableau. */
function colonneDuStatut(statutBrut) {
  const s = cle(statutBrut);
  if (!s) return { col: 'todo', inconnu: true };
  if (/^(termine|corrige|fusionne|fait)/.test(s)) return { col: 'done' };
  if (/^(abandonne|ne sera pas corrige)/.test(s)) return { col: 'dropped' };
  if (/^en cours/.test(s)) return { col: 'doing' };
  if (/^(en revue|revue|en recette|recette)/.test(s) || /a fusionner/.test(s)) return { col: 'review' };
  if (/^(a faire|a corriger|pret|en attente)/.test(s)) return { col: 'todo' };
  return { col: 'todo', inconnu: true };
}

function lireEtape(brut) {
  if (!brut) return null;
  const m = brut.match(/^(\d+)\s*(?:(?:—|–|-|:|\.)\s*(.*))?$/);
  if (!m) return { n: 9999, titre: texteSimple(brut) };
  return { n: Number(m[1]), titre: texteSimple(m[2] || '') };
}

const estUneFiche = (nom) => /\.md$/i.test(nom) && (/^\d{3}/.test(nom) || /^BUG-\d+/i.test(nom));

function analyserFiche(fichier, contenu) {
  const texte = sansCommentaires(contenu.replace(/^﻿/, ''));
  const estBug = /^BUG-\d+/i.test(fichier);
  const h1 = (texte.match(/^#\s+(.+)$/m) || ['', ''])[1].trim();

  const parentChamp = champ(texte, 'Ticket parent');
  const numeroParent = (parentChamp.match(/\d{3}/) || [''])[0];

  let id = '';
  if (estBug) {
    id = (fichier.match(/^(BUG-\d+)/i) || ['', ''])[1].toUpperCase();
  } else {
    const dansNom = fichier.match(/^(\d{3})/);
    const dansTitre = h1.match(/\b(\d{3}(?:-[a-z])?)(?![\w-])/i);
    id = dansTitre ? dansTitre[1].toLowerCase() : dansNom ? dansNom[1] : '';
    if (dansNom && !id.startsWith(dansNom[1])) id = dansNom[1];
    const lettre = fichier.match(/^\d{3}-([a-z])-/i);
    if (lettre && numeroParent && !/-[a-z]$/.test(id)) id = `${id}-${lettre[1].toLowerCase()}`;
  }

  let titre = h1
    .replace(/^(?:Ticket|BUG)[\s-]*[\w-]*\s*(?:—|–|-|:)\s*/i, '')
    .replace(/^\d{3}(?:-[a-z])?\s*(?:—|–|-|:)\s*/i, '')
    .replace(/\s*\(fiche parent\)\s*$/i, '')
    .trim();
  if (!titre) {
    titre = fichier.replace(/\.md$/i, '').replace(/^(BUG-)?\d+(-[a-z])?-/i, '').replace(/-/g, ' ');
  }

  const tailleBrute = champ(texte, 'Taille');
  const estParent = /\(fiche parent\)/i.test(h1) || (!tailleBrute && /^##\s+D[ée]coupage/im.test(texte));
  const estSousTicket = !estBug && !estParent && (/-[a-z]$/.test(id) || numeroParent !== '');

  const statutBrut = champ(texte, 'Statut');
  const { col, inconnu } = colonneDuStatut(statutBrut);
  const dependances = texteSimple(champ(texte, 'D[ée]pendances'));
  const titreResume = estParent ? 'Ce que tu pourras faire' : 'Objectif';

  return {
    fichier,
    id,
    titre: texteSimple(titre),
    type: estBug ? 'bug' : estParent ? 'parent' : estSousTicket ? 'sous-ticket' : 'ticket',
    statutBrut: texteSimple(statutBrut),
    col,
    inconnu: Boolean(inconnu),
    taille: (tailleBrute.match(/^[SML](?![\w])/i) || [''])[0].toUpperCase(),
    etape: lireEtape(champ(texte, '[ÉE]tape')),
    dependances: /^(aucune?|—|-)?$/i.test(dependances) ? '' : dependances,
    parent: estSousTicket ? numeroParent || id.slice(0, 3) : '',
    gravite: texteSimple(champ(texte, 'Gravit[ée]')),
    resume: texteSimple(premierParagraphe(section(texte, titreResume))),
  };
}

// ---------- Fiches en cours sur les branches de travail ----------
// Le statut « en cours » ou « en revue » d'un ticket est écrit sur sa branche (feature/NNN-…, fix/BUG-NNN-…)
// et n'arrive dans la branche commune qu'à la fusion. Sans cette lecture, ces colonnes resteraient vides.

function git(args) {
  try {
    return execFileSync('git', ['-c', 'core.quotepath=off', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

function fichesDesBranches(dossier) {
  const vues = [];
  const racine = git(['rev-parse', '--show-toplevel']);
  if (!racine) return vues;
  const chemin = relative(racine.trim(), dossier).replace(/\\/g, '/');
  if (!chemin || chemin.startsWith('..')) return vues;
  const branches = git(['for-each-ref', '--format=%(refname:short)', 'refs/heads/feature', 'refs/heads/fix']);
  if (!branches) return vues;
  for (const branche of branches.split(/\r?\n/).filter(Boolean)) {
    const m = branche.match(/^(?:feature|fix)\/(((?:BUG-)?\d{3}).*)$/i);
    if (!m) continue;
    const [, suffixe, numero] = m;
    const liste = git(['ls-tree', '-r', '--name-only', branche, '--', chemin]);
    if (!liste) continue;
    const noms = liste.split(/\r?\n/).filter(Boolean).map((p) => p.split('/').pop()).filter(estUneFiche);
    // La branche porte le nom de la fiche (feature/012-a-titre ↔ 012-a-titre.md) ; sinon, on se rabat sur le numéro.
    const voulu = `${suffixe}.md`.toLowerCase();
    const sousTicket = suffixe.match(/^(\d{3}-[a-z])-/i);
    const debut = `${sousTicket ? sousTicket[1] : numero}-`.toLowerCase();
    const fichier =
      noms.find((n) => n.toLowerCase() === voulu) ||
      noms.find((n) => n.toLowerCase().startsWith(debut) && (sousTicket || !/^\d{3}-[a-z]-/i.test(n)));
    if (!fichier) continue;
    const contenu = git(['show', `${branche}:${chemin}/${fichier}`]);
    if (contenu) vues.push({ fichier, contenu, branche });
  }
  return vues;
}

const RANG = { todo: 0, doing: 1, review: 2, done: 3, dropped: 4 };

/** « Ce que tu pourras faire après cette étape », lu dans le plan des étapes s'il existe. */
function lirePlanDesEtapes(dossier) {
  const chemin = ['LISEZMOI.md', 'README.md'].map((f) => join(dossier, f)).find((p) => existsSync(p));
  const plan = new Map();
  if (!chemin) return plan;
  const lignes = sansCommentaires(readFileSync(chemin, 'utf8')).split(/\r?\n/);
  let courant = null;
  for (let i = 0; i < lignes.length; i++) {
    const titre = lignes[i].match(/^#{2,4}\s+.*?[ÉEée]tape\s+(\d+)(?!\d)\s*(.*)$/i);
    if (titre) {
      const nom = texteSimple(titre[2].replace(/^(?:—|–|-|:|\.)\s*/, ''));
      courant = { n: Number(titre[1]), titre: nom, apres: '' };
      plan.set(courant.n, courant);
      continue;
    }
    if (/^#{1,4}\s/.test(lignes[i])) {
      courant = null;
      continue;
    }
    if (courant && !courant.apres && /ce que tu pourras faire/i.test(lignes[i])) {
      const propre = (s) => texteSimple(s).replace(/^[*\s:]+/, '').replace(/\*+$/, '').trim();
      let reste = propre(lignes[i].replace(/^.*?ce que tu pourras faire[^:]*:?/i, ''));
      for (let j = i + 1; !reste && j < lignes.length && !/^#{1,4}\s/.test(lignes[j]); j++) {
        reste = propre(lignes[j]);
      }
      courant.apres = reste;
    }
  }
  return plan;
}

// ---------- Page HTML ----------

const echapper = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const COLONNES = [
  { cle: 'todo', nom: 'À faire', vide: 'Rien en attente.' },
  { cle: 'doing', nom: 'En cours', vide: 'Aucun ticket en cours.' },
  { cle: 'review', nom: 'En revue', vide: 'Rien à vérifier pour l’instant.' },
  { cle: 'done', nom: 'Terminé', vide: 'Rien de terminé pour l’instant.' },
];

const pluriel = (n, mot, mots = `${mot}s`) => `${n} ${n > 1 ? mots : mot}`;
const pourcent = (fait, total) => (total ? Math.round((fait / total) * 100) : 0);

function jauge(fait, total, nom) {
  if (!total) return '<div class="jauge" aria-hidden="true"></div>';
  const p = pourcent(fait, total);
  const texte = `${nom} : ${fait} sur ${total} terminés (${p} %)`;
  return `<div class="jauge" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${fait}" aria-label="${echapper(texte)}" title="${echapper(texte)}"><span style="width:${p}%"></span></div>`;
}

function carte(t) {
  const puces = [];
  if (t.type === 'bug') puces.push(`<span class="puce">Bogue${t.gravite ? ` · gravité ${echapper(t.gravite)}` : ''}</span>`);
  if (t.etape && t.etape.n !== 9999) puces.push(`<span class="puce">Étape ${t.etape.n}</span>`);
  if (t.taille) {
    const sens = { S: 'petit : une demi-journée d’agent', M: 'moyen : une journée d’agent', L: 'gros : à découper' }[t.taille];
    puces.push(`<span class="puce" title="${echapper(sens)}">Taille ${t.taille}</span>`);
  }
  if (t.parent) puces.push(`<span class="puce">Chantier ${echapper(t.parent)}</span>`);
  // Résumé et dépendances sont coupés à quelques lignes pour garder des cartes courtes ; le texte entier reste au survol.
  const attend = t.dependances
    ? `<p class="attend" title="${echapper(`Attend : ${t.dependances}`)}"><span>Attend :</span> ${echapper(t.dependances)}</p>`
    : '';
  const resume = t.resume ? `<p class="resume" title="${echapper(t.resume)}">${echapper(t.resume)}</p>` : '';
  const alerte = t.inconnu
    ? `<p class="attend"><span>Statut non reconnu :</span> « ${echapper(t.statutBrut || 'vide')} »</p>`
    : '';
  return `<li class="carte">
        <p class="num">${echapper(t.id)}</p>
        <h3>${echapper(t.titre)}</h3>
        ${resume}
        ${attend}${alerte}
        ${puces.length ? `<p class="puces">${puces.join('')}</p>` : ''}
      </li>`;
}

function page({ projet, fiches, plan, genereLe }) {
  const parents = fiches.filter((f) => f.type === 'parent');
  const abandonnes = fiches.filter((f) => f.type !== 'parent' && f.col === 'dropped');
  const feuilles = fiches.filter((f) => f.type !== 'parent' && f.col !== 'dropped');
  const parColonne = Object.fromEntries(COLONNES.map((c) => [c.cle, feuilles.filter((f) => f.col === c.cle)]));
  const total = feuilles.length;
  const faits = parColonne.done.length;

  // Étapes : avancement calculé sur les tickets, titre et bénéfice lus dans le plan s'il existe.
  const etapes = new Map();
  for (const f of feuilles) {
    const n = f.etape ? f.etape.n : 9999;
    if (!etapes.has(n)) etapes.set(n, { n, titre: '', total: 0, faits: 0, actifs: 0 });
    const e = etapes.get(n);
    e.total += 1;
    if (f.col === 'done') e.faits += 1;
    if (f.col === 'doing' || f.col === 'review') e.actifs += 1;
    if (!e.titre && f.etape && f.etape.titre) e.titre = f.etape.titre;
  }
  const listeEtapes = [...etapes.values()].sort((a, b) => a.n - b.n);
  const avecEtapes = listeEtapes.some((e) => e.n !== 9999);

  const nomEtape = (n) => {
    if (n === 9999) return 'Sans étape';
    const duPlan = plan.get(n);
    const titre = (etapes.get(n) && etapes.get(n).titre) || (duPlan && duPlan.titre) || '';
    return `Étape ${n}${titre ? ` — ${titre}` : ''}`;
  };

  const lignesEtapes = listeEtapes
    .map((e) => {
      const duPlan = plan.get(e.n);
      const nom = nomEtape(e.n);
      const etat = e.faits === e.total ? 'terminée' : e.faits + e.actifs > 0 ? 'en cours' : 'à venir';
      const apres = duPlan && duPlan.apres ? `<p class="apres"><span>Ensuite, tu pourras :</span> ${echapper(duPlan.apres)}</p>` : '';
      return `<li>
        <div class="ligne">
          <p class="nom">${echapper(nom)} <span class="etat">${etat}</span></p>
          ${jauge(e.faits, e.total, nom)}
          <p class="chiffre">${e.faits} / ${e.total}</p>
        </div>
        ${apres}
      </li>`;
    })
    .join('\n');

  const lignesChantiers = parents
    .map((p) => {
      const enfants = fiches.filter((f) => f.parent === p.id && f.col !== 'dropped');
      const finis = enfants.filter((f) => f.col === 'done').length;
      const nom = `Chantier ${p.id} — ${p.titre}`;
      return `<li>
        <div class="ligne">
          <p class="nom">${echapper(nom)}</p>
          ${jauge(finis, enfants.length, nom)}
          <p class="chiffre">${finis} / ${enfants.length}</p>
        </div>
        ${p.resume ? `<p class="apres"><span>À la fin, tu pourras :</span> ${echapper(p.resume)}</p>` : ''}
      </li>`;
    })
    .join('\n');

  const tuiles = COLONNES.map(
    (c) => `<div class="tuile"><p class="etiquette">${c.nom}</p><p class="valeur">${parColonne[c.cle].length}</p></div>`,
  ).join('\n      ');

  const colonnes = COLONNES.map((c) => {
    const cartes = parColonne[c.cle];
    // Dans une colonne qui mêle plusieurs étapes, un intertitre par étape aide à s'y retrouver.
    const numero = (t) => (t.etape ? t.etape.n : 9999);
    const plusieursEtapes = avecEtapes && new Set(cartes.map(numero)).size > 1;
    const lignes = [];
    let precedente = null;
    for (const t of cartes) {
      if (plusieursEtapes && numero(t) !== precedente) {
        precedente = numero(t);
        lignes.push(`<li class="intertitre">${echapper(nomEtape(precedente))}</li>`);
      }
      lignes.push(carte(t));
    }
    return `<section class="colonne" aria-labelledby="col-${c.cle}">
      <h2 id="col-${c.cle}">${c.nom} <span class="compte">${cartes.length}</span></h2>
      ${cartes.length ? `<ul>\n      ${lignes.join('\n      ')}\n      </ul>` : `<p class="vide">${c.vide}</p>`}
    </section>`;
  }).join('\n    ');

  const synthese = total
    ? `${pluriel(faits, 'ticket terminé', 'tickets terminés')} sur ${total}`
    : 'Aucun ticket pour l’instant';

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tableau des tickets — ${echapper(projet)}</title>
<style>
  :root {
    color-scheme: light;
    --plan: #f9f9f9; --surface: #ffffff;
    --encre: #191919; --encre-2: #666666;
    --filet: #e7e7e7; --bord: rgba(11, 11, 11, 0.10);
    --accent: #257de0; --piste: #cce3fd;
  }
  @media (prefers-color-scheme: dark) {
    :root:where(:not([data-theme="light"])) {
      color-scheme: dark;
      --plan: #0b0b0b; --surface: #191919;
      --encre: #efefef; --encre-2: #9c9c9c;
      --filet: #303030; --bord: rgba(255, 255, 255, 0.10);
      --accent: #338ced; --piste: #0e3d7e;
    }
  }
  :root[data-theme="dark"] {
    color-scheme: dark;
    --plan: #0b0b0b; --surface: #191919;
    --encre: #efefef; --encre-2: #9c9c9c;
    --filet: #303030; --bord: rgba(255, 255, 255, 0.10);
    --accent: #338ced; --piste: #0e3d7e;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 1.5rem; background: var(--plan); color: var(--encre);
    font: 1rem/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  main { max-width: 88rem; margin: 0 auto; }
  h1 { font-size: 1.5rem; margin: 0; }
  h2 { font-size: 1rem; margin: 0 0 0.75rem; }
  h3 { font-size: 0.95rem; margin: 0.15rem 0 0; font-weight: 600; overflow-wrap: anywhere; }
  p { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; }
  .sous-titre { color: var(--encre-2); font-size: 0.9rem; margin-top: 0.25rem; }
  .bloc { background: var(--surface); border: 1px solid var(--bord); border-radius: 0.75rem; padding: 1rem 1.25rem; margin-top: 1.25rem; }

  .synthese { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.5rem; }
  .synthese .phrase { font-weight: 600; flex: 1 1 14rem; }
  .synthese .jauge { flex: 3 1 16rem; }
  .tuiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin-top: 1rem; }
  .tuile { border: 1px solid var(--filet); border-radius: 0.5rem; padding: 0.6rem 0.8rem; }
  .etiquette { color: var(--encre-2); font-size: 0.85rem; }
  .valeur { font-size: 1.75rem; font-weight: 600; line-height: 1.2; }

  .jauge { height: 8px; border-radius: 4px; background: var(--piste); overflow: hidden; min-width: 6rem; }
  .jauge span { display: block; height: 100%; border-radius: 4px; background: var(--accent); }

  .etapes li + li { border-top: 1px solid var(--filet); margin-top: 0.75rem; padding-top: 0.75rem; }
  .ligne { display: grid; grid-template-columns: minmax(12rem, 2fr) minmax(6rem, 3fr) auto; align-items: center; gap: 0.5rem 1rem; }
  .nom { font-weight: 600; overflow-wrap: anywhere; }
  .etat { font-weight: 400; color: var(--encre-2); font-size: 0.85rem; margin-inline-start: 0.35rem; white-space: nowrap; }
  .chiffre { font-variant-numeric: tabular-nums; color: var(--encre-2); white-space: nowrap; }
  .apres { color: var(--encre-2); font-size: 0.9rem; margin-top: 0.3rem; }
  .apres span, .attend span { color: var(--encre); font-weight: 600; }

  .tableau { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; margin-top: 1.25rem; align-items: start; }
  .colonne { background: var(--surface); border: 1px solid var(--bord); border-radius: 0.75rem; padding: 0.9rem; }
  .compte { color: var(--encre-2); font-weight: 400; margin-inline-start: 0.25rem; }
  .colonne ul { display: grid; gap: 0.6rem; }
  .intertitre { color: var(--encre-2); font-size: 0.8rem; font-weight: 600; margin-top: 0.35rem; overflow-wrap: anywhere; }
  .intertitre:first-child { margin-top: 0; }
  .carte { border: 1px solid var(--filet); border-radius: 0.5rem; padding: 0.7rem 0.8rem; background: var(--plan); }
  .num { color: var(--encre-2); font-size: 0.8rem; font-variant-numeric: tabular-nums; }
  .resume { color: var(--encre-2); font-size: 0.88rem; margin-top: 0.35rem; overflow-wrap: anywhere; }
  .attend { color: var(--encre-2); font-size: 0.85rem; margin-top: 0.35rem; overflow-wrap: anywhere; }
  .resume, .attend { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
  .resume { -webkit-line-clamp: 3; line-clamp: 3; }
  .attend { -webkit-line-clamp: 2; line-clamp: 2; }
  .puces { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.5rem; }
  .puce { border: 1px solid var(--bord); border-radius: 999px; padding: 0.05rem 0.5rem; font-size: 0.78rem; color: var(--encre-2); white-space: nowrap; }
  .vide { color: var(--encre-2); font-size: 0.9rem; }
  .pied { color: var(--encre-2); font-size: 0.85rem; margin-top: 1.25rem; }
  .pied li { margin-top: 0.2rem; }

  @media (max-width: 62rem) {
    .tableau { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 36rem) {
    body { padding: 1rem; }
    .tableau, .tuiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tableau { grid-template-columns: minmax(0, 1fr); }
    .ligne { grid-template-columns: minmax(0, 1fr) auto; }
    .ligne .jauge { grid-column: 1 / -1; grid-row: 2; }
  }
</style>
</head>
<body>
<main>
  <header>
    <h1>Tableau des tickets — ${echapper(projet)}</h1>
    <p class="sous-titre">Mis à jour le ${echapper(genereLe)}. Cette page est fabriquée à partir des fiches de <code>docs/tickets/</code> ; pour la rafraîchir, demande « le tableau ».</p>
  </header>

  <section class="bloc" aria-label="Où on en est">
    <div class="synthese">
      <p class="phrase">${synthese}</p>
      ${total ? jauge(faits, total, 'Avancement de tous les tickets') : ''}
    </div>
    <div class="tuiles">
      ${tuiles}
    </div>
  </section>
${
  avecEtapes
    ? `
  <section class="bloc" aria-labelledby="titre-etapes">
    <h2 id="titre-etapes">Les étapes</h2>
    <ul class="etapes">
${lignesEtapes}
    </ul>
  </section>`
    : ''
}${
    parents.length
      ? `
  <section class="bloc" aria-labelledby="titre-chantiers">
    <h2 id="titre-chantiers">Les gros chantiers</h2>
    <ul class="etapes">
${lignesChantiers}
    </ul>
  </section>`
      : ''
  }

  <div class="tableau">
    ${colonnes}
  </div>

  <footer class="pied">
    <p>Taille S : une demi-journée d’agent. Taille M : une journée. « En revue » : le travail est fait et attend d’être vérifié ou fusionné.</p>
    ${
      abandonnes.length
        ? `<p style="margin-top:0.6rem">Tickets abandonnés (hors tableau) :</p><ul>${abandonnes
            .map((t) => `<li>${echapper(t.id)} — ${echapper(t.titre)}</li>`)
            .join('')}</ul>`
        : ''
    }
  </footer>
</main>
</body>
</html>
`;
}

// ---------- Programme ----------

function nomDuProjet() {
  if (!existsSync('CLAUDE.md')) return 'Projet';
  const h1 = (readFileSync('CLAUDE.md', 'utf8').match(/^#\s+(.+)$/m) || ['', ''])[1];
  const nom = h1.replace(/^Projet\s*:\s*/i, '').replace(/\s*\(.*\)\s*$/, '').trim();
  return nom || 'Projet';
}

const ordreNaturel = (a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true });

function principal() {
  const o = lireOptions(process.argv.slice(2));
  if (o.aide) {
    console.log('Usage : node tableau.mjs [--tickets <dossier>] [--out <fichier>] [--titre <texte>]');
    return;
  }
  const dossier = resolve(o.tickets);
  const sortie = resolve(o.out);
  const noms = existsSync(dossier) ? readdirSync(dossier).filter(estUneFiche) : [];
  const parNom = new Map(noms.map((f) => [f, analyserFiche(f, readFileSync(join(dossier, f), 'utf8'))]));
  // La version d'une branche de travail l'emporte quand elle est plus avancée (ou quand la fiche n'existe que là).
  for (const vue of fichesDesBranches(dossier)) {
    const surBranche = analyserFiche(vue.fichier, vue.contenu);
    const ici = parNom.get(vue.fichier);
    if (!ici || RANG[surBranche.col] > RANG[ici.col]) parNom.set(vue.fichier, { ...surBranche, branche: vue.branche });
  }
  const fiches = [...parNom.values()].sort(ordreNaturel);
  // Dans chaque colonne : par étape, puis par numéro.
  fiches.sort((a, b) => (a.etape ? a.etape.n : 9999) - (b.etape ? b.etape.n : 9999) || ordreNaturel(a, b));

  const genereLe = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());
  const html = page({ projet: o.titre || nomDuProjet(), fiches, plan: lirePlanDesEtapes(dossier), genereLe });
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, html, 'utf8');

  const feuilles = fiches.filter((f) => f.type !== 'parent' && f.col !== 'dropped');
  const n = (col) => feuilles.filter((f) => f.col === col).length;
  console.log(
    `Tableau écrit : ${o.out} — ${pluriel(feuilles.length, 'ticket')} (${pluriel(n('done'), 'terminé')}, ${n('review')} en revue, ${n('doing')} en cours, ${n('todo')} à faire).`,
  );
  for (const f of fiches.filter((x) => x.inconnu)) {
    console.log(`Statut non reconnu dans ${f.fichier} : « ${f.statutBrut || 'vide'} » (rangé dans « À faire »).`);
  }
}

principal();
