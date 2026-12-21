// The Beekeeper's Vault — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with the
// kit's buildDossier. Before handing in, it runs a seeded exhibition ladder
// over the game's own puzzle rules: 64 simulated keepers, some fumbling the
// dial and keypad, every one of whom must still be able to escape — proof
// the three locks chain in an order a player can work out.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';
import {
  freshState, takeSmoker, smokeHive, pressDialCell, readChart,
  pressKeypadDigit, turnBrassKey, DIAL_ORDER, DANCE_CODE,
} from './game/src/puzzle.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- seeded exhibition ladder (authored self-check, deterministic) ---
function keeperRun(seed: number): { escaped: boolean; moves: number; fumbles: number } {
  let rng = seed >>> 0;
  const next = () => (rng = (rng * 1664525 + 1013904223) >>> 0) / 4294967296;
  const s = freshState();
  let fumbles = 0;
  takeSmoker(s);
  smokeHive(s);
  // Fumble the dial a seeded number of times, then follow the mural.
  const dialFumbles = Math.floor(next() * 3);
  for (let i = 0; i < dialFumbles; i++) { pressDialCell(s, (DIAL_ORDER[0] + 1 + i) % 6); fumbles++; }
  for (const cell of DIAL_ORDER) pressDialCell(s, cell);
  readChart(s);
  const codeFumbles = Math.floor(next() * 2);
  for (let i = 0; i < codeFumbles; i++) { for (const d of '0000') pressKeypadDigit(s, d); fumbles++; }
  for (const d of DANCE_CODE) pressKeypadDigit(s, d);
  turnBrassKey(s);
  return { escaped: s.escaped, moves: s.moves, fumbles };
}

const ladder = Array.from({ length: 64 }, (_, i) => keeperRun(0xbee5 + i * 7919));
const escapedCount = ladder.filter(r => r.escaped).length;
const totalMoves = ladder.reduce((a, r) => a + r.moves, 0);
const totalFumbles = ladder.reduce((a, r) => a + r.fumbles, 0);
console.log(
  `beekeeper ladder: ${escapedCount}/64 keepers escaped, ` +
  `${totalMoves} moves, ${totalFumbles} fumbles, locks dial=${DIAL_ORDER.join('-')} code=${DANCE_CODE}`,
);
if (escapedCount !== 64) {
  console.error('beekeeper ladder: a keeper could not escape — puzzle chain broken');
  process.exitCode = 1;
}

// --- hand in the game ---
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written: ${Buffer.byteLength(dossier)} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
