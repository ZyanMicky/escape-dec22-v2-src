// selftest.mjs — puzzle logic checks, no browser needed.
import { selfTest, solveRun } from '../game/src/puzzle.js';

const checks = selfTest();
let failed = 0;
for (const c of checks) {
  console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}`);
  if (!c.pass) failed++;
}
const run = solveRun();
console.log(`solve run: escaped=${run.state.escaped} moves=${run.state.moves} tools=${run.state.inventory.join(',')}`);
if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
console.log(`selftest: ${checks.length}/${checks.length} PASS`);
