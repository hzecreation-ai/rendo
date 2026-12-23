// Découpage des tests de bout en bout en parties équilibrées pour la CI (ticket 057).
//
// Pourquoi pas `--shard` : avec `fullyParallel`, Playwright coupe la liste des tests en tranches CONTIGUËS, dans
// l'ordre des projets. Les dernières tranches reçoivent WebKit et les projets des autres serveurs, deux à trois fois
// plus lents par test que Chromium : sur la PR #110 (4 parties), la plus courte durait 8 min 24 et la plus longue
// 18 min 48. Ici, les tests sont distribués TOUR À TOUR (le 1er à la partie 1, le 2e à la partie 2…) : chaque partie
// reçoit le même mélange de fichiers, de navigateurs et de serveurs, donc à peu près la même durée.
//
// La liste vient de `playwright test --list` sur le commit testé, recalculée dans chaque partie : un test ajouté est
// toujours placé dans une partie, sans fichier à tenir à jour. La partie est passée à Playwright par `--test-list`.
//
// Usage (depuis e2e/) :
//   node scripts/split-tests.mjs --part 3/10 --out <fichier>   écrit la liste des tests de la partie 3 sur 10, puis
//                                                              vérifie que Playwright retient exactement ces tests
//   node scripts/split-tests.mjs --check 10                    vérifie que les 10 parties, relues par Playwright,
//                                                              donnent exactement la liste complète (ni perte ni doublon)
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const playwrightCli = path.join(path.dirname(require.resolve("@playwright/test/package.json")), "cli.js");

/** Lance `playwright test --list` (avec des options en plus) et rend les lignes des tests, dans l'ordre. */
function listTests(extraArgs = []) {
  const result = spawnSync(process.execPath, [playwrightCli, "test", "--list", ...extraArgs], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout + result.stderr);
    throw new Error(`playwright test --list a échoué (code ${result.status}).`);
  }
  const lines = result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^\[[^\]]+\] › /.test(line));
  const total = /Total: (\d+) tests?/.exec(result.stdout);
  if (!total || Number(total[1]) !== lines.length) {
    throw new Error(
      `Liste illisible : ${lines.length} lignes lues, total annoncé « ${total?.[0] ?? "absent"} ».`,
    );
  }
  return lines;
}

/** Tests de la partie `current` sur `total` (1 à total), distribués tour à tour. */
function pickPart(tests, current, total) {
  return tests.filter((_, index) => index % total === current - 1);
}

function parsePart(value) {
  const match = /^(\d+)\/(\d+)$/.exec(value ?? "");
  const current = Number(match?.[1]);
  const total = Number(match?.[2]);
  if (!match || current < 1 || current > total) {
    throw new Error(`Partie attendue sous la forme N/T (1 ≤ N ≤ T), reçu « ${value} ».`);
  }
  return { current, total };
}

const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

if (option("--part") !== undefined) {
  const { current, total } = parsePart(option("--part"));
  const out = option("--out");
  if (!out) throw new Error("Option --out manquante.");
  const tests = listTests();
  const part = pickPart(tests, current, total);
  writeFileSync(out, `${part.join("\n")}\n`);
  console.log(
    `Partie ${current}/${total} : ${part.length} tests sur ${tests.length}, liste écrite dans ${out}.`,
  );
  // Ce que Playwright lancera réellement avec cette liste : exactement ces tests, sinon on s'arrête. Toutes les parties
  // partent de la même liste complète et se la partagent tour à tour : ensemble, elles couvrent donc tous les tests.
  const actual = listTests([`--test-list=${out}`]);
  const missing = part.filter((test) => !actual.includes(test));
  if (actual.length !== part.length || missing.length > 0) {
    for (const test of missing.slice(0, 20)) console.error(`  non retenu : ${test}`);
    console.error(
      `::error::Playwright retient ${actual.length} tests au lieu de ${part.length} pour la partie ${current}/${total}.`,
    );
    process.exit(1);
  }
  console.log(`Vérifié : Playwright retient exactement ces ${actual.length} tests.`);
} else if (option("--check") !== undefined) {
  const total = Number(option("--check"));
  if (!Number.isInteger(total) || total < 1) throw new Error("--check attend un nombre de parties.");
  const all = listTests();
  const seen = new Map(all.map((test) => [test, 0]));
  const directory = mkdtempSync(path.join(tmpdir(), "rdv-e2e-parts-"));
  let ok = true;
  try {
    for (let current = 1; current <= total; current++) {
      const wanted = pickPart(all, current, total);
      const file = path.join(directory, `part-${current}.txt`);
      writeFileSync(file, `${wanted.join("\n")}\n`);
      // Ce que Playwright lancera réellement avec cette liste.
      const actual = listTests([`--test-list=${file}`]);
      for (const test of actual) seen.set(test, (seen.get(test) ?? 0) + 1);
      const missing = wanted.filter((test) => !actual.includes(test));
      console.log(
        `Partie ${current}/${total} : ${actual.length} tests retenus par Playwright (${wanted.length} demandés).`,
      );
      if (actual.length !== wanted.length || missing.length > 0) {
        ok = false;
        for (const test of missing.slice(0, 10)) console.error(`  non retenu : ${test}`);
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
  const lost = [...seen].filter(([, count]) => count === 0).map(([test]) => test);
  const twice = [...seen].filter(([, count]) => count > 1).map(([test]) => test);
  const extra = [...seen.keys()].filter((test) => !all.includes(test));
  console.log(
    `Liste complète : ${all.length} tests ; perdus : ${lost.length} ; en double : ${twice.length}.`,
  );
  for (const test of [...lost, ...twice, ...extra].slice(0, 20)) console.error(`  ${test}`);
  if (!ok || lost.length > 0 || twice.length > 0 || extra.length > 0) {
    console.error(
      "::error::Le découpage des tests de bout en bout perd ou double des tests (e2e/scripts/split-tests.mjs).",
    );
    process.exit(1);
  }
} else {
  console.error("Usage : node scripts/split-tests.mjs --part N/T --out <fichier> | --check T");
  process.exit(2);
}
