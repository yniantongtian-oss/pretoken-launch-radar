// Peer-calibrated pre-token launch radar entrypoint (Node 22, standard library only).
//
// Reads /input/snapshot.json (or --input <file|dir>), fits the double-gate Joint LAD power-law +
// bounded vintage age + L2-shrunk 7d log-return + Sector EB valuation model and Day-0 TGE Weibull
// Cure-Survival launch-odds model at runtime, writes /output/board.json and /output/data.js, copies
// dashboard/ and screenshots/ to /output, and writes /output/dossier.json byte-for-byte via vendor/makefun-board.ts.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const DASHBOARD_CAPS = { max_files: 400, max_bytes: 4_194_304 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit === undefined ? fallback : hit.slice(prefix.length);
}

const skipDossier = process.argv.includes('--skip-dossier');
const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`pretoken-radar: no snapshot at ${inputFile}\n`);
  process.exit(2);
}

const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`pretoken-radar: board failed gate check: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(out, 'data.js'), dataScript(radar));

function copyFlat(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const copied: string[] = [];
  for (const name of names) {
    if (name.startsWith('.')) continue;
    const src = join(from, name);
    const st = statSync(src);
    if (st.isFile()) {
      copyFileSync(src, join(to, name));
      copied.push(name);
    } else if (st.isDirectory()) {
      const sub = copyFlat(src, join(to, name));
      for (const s of sub) copied.push(`${name}/${s}`);
    }
  }
  return copied;
}

const dashFiles = copyFlat(join(here, 'dashboard'), join(out, 'dashboard'));
const shotFiles = copyFlat(join(here, 'screenshots'), join(out, 'screenshots'));

if (!skipDossier) {
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    process.stderr.write(`pretoken-radar: screenshots/ holds ${shotFiles.length} images (expected 3 or 4)\n`);
    process.exit(1);
  }
  for (const name of shotFiles) {
    if (!IMAGE_NAME.test(name)) {
      process.stderr.write(`pretoken-radar: invalid screenshot filename: ${name}\n`);
      process.exit(1);
    }
  }
  const dossierBytes = buildDossier(out, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
    dashboard: DASHBOARD_CAPS,
  });
  writeFileSync(join(out, 'dossier.json'), dossierBytes);
}

const triageSum = radar.triage.reduce((s, t) => s + t.count, 0);
process.stdout.write(
  `pretoken-radar: audited ${triageSum}/${snapshot.protocols.length} protocols | ${radar.watchlist_size}/${radar.watchlist_size} watchlist + ${radar.early_size} early = ${board.length} ranked\n` +
    `pretoken-radar: model ${radar.model.version} | N=${radar.model.calibration_n} peers | LOO MedX=${radar.model.loo_medx}x (RMSE ${radar.model.loo_rmse}) | 10F=${radar.model.k10_medx}x | WF MedX=${radar.model.wf_medx}x | Launch AUC=${radar.launch_model.loo_auc} (ECE ${radar.launch_model.ece_pct}%)\n` +
    `pretoken-radar: verdicts FARM=${radar.verdict_counts.FARM}, WATCH=${radar.verdict_counts.WATCH}, SKIP=${radar.verdict_counts.SKIP} | dash=${dashFiles.length} files, shots=${shotFiles.length}\n`,
);
