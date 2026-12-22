// puzzle.js — the beekeeper's three locks, as pure state and rules.
// Chain: smoker calms the hive -> the comb mural's glowing cells give the
// hex-dial order (lock 1) -> cabinet holds jar + magnifier -> magnifier on
// the waggle chart reads the 4-digit dance code -> keypad (lock 2) pops the
// queen-cage drawer with the brass key -> brass key turns lock 3, door opens.

export const DIAL_ORDER = [2, 5, 1, 4]; // 6 cells, click these four in order
export const DANCE_CODE = '4179'; // waggle angles, read through the magnifier
export const TOOLS = ['smoker', 'jar', 'magnifier', 'comb', 'key'];
export const TOOL_NAMES = {
  smoker: 'Bee smoker', jar: 'Honey jar', magnifier: 'Magnifier',
  comb: 'Wax comb', key: 'Brass key',
};

export function freshState() {
  return {
    inventory: [], selected: null,
    hiveCalm: false, muralRead: false,
    dialProgress: [], lock1: false, cabinetOpen: false,
    chartRead: false, codeEntry: '', lock2: false, drawerOpen: false,
    lock3: false, escaped: false, moves: 0, hintsUsed: 0,
  };
}

export const has = (s, tool) => s.inventory.includes(tool);
export function give(s, tool) { if (!has(s, tool)) s.inventory.push(tool); }

export function takeSmoker(s) {
  if (has(s, 'smoker')) return 'The smoker is already in your hand, puffing gently.';
  give(s, 'smoker'); s.moves++;
  return 'Took the bee smoker. The bees respect a calm puff of smoke.';
}

export function smokeHive(s) {
  if (s.hiveCalm) return 'The hive hums low and content. The comb mural glows clear.';
  if (!has(s, 'smoker')) return 'The hive seethes. You need the smoker from the bench first.';
  s.hiveCalm = true; s.muralRead = true; s.moves++;
  return 'Puff… puff. The bees settle, and four comb cells on the mural glow in order.';
}

// Returns 'progress' | 'wrong' | 'open' | 'already'
export function pressDialCell(s, cell) {
  if (s.lock1) return 'already';
  const want = DIAL_ORDER[s.dialProgress.length];
  if (cell !== want) { s.dialProgress = []; s.moves++; return 'wrong'; }
  s.dialProgress.push(cell); s.moves++;
  if (s.dialProgress.length === DIAL_ORDER.length) {
    s.lock1 = true; s.cabinetOpen = true;
    give(s, 'jar'); give(s, 'magnifier'); give(s, 'comb');
    return 'open';
  }
  return 'progress';
}

export function readChart(s) {
  if (s.chartRead) return `The waggle dance spells ${DANCE_CODE.split('').join(' · ')}.`;
  if (!has(s, 'magnifier')) return 'Tiny dance marks cover the chart — too small to read bare-eyed.';
  s.chartRead = true; s.moves++;
  return `Through the magnifier the dance reads ${DANCE_CODE.split('').join(' · ')}.`;
}

// Returns 'typing' | 'wrong' | 'open' | 'already'
export function pressKeypadDigit(s, digit) {
  if (s.lock2) return 'already';
  s.codeEntry = (s.codeEntry + digit).slice(-4); s.moves++;
  if (s.codeEntry.length < 4) return 'typing';
  if (s.codeEntry !== DANCE_CODE) { s.codeEntry = ''; return 'wrong'; }
  s.lock2 = true; s.drawerOpen = true; give(s, 'key');
  return 'open';
}

export function turnBrassKey(s) {
  if (s.escaped) return 'already';
  if (!has(s, 'key')) return 'A heavy brass lock. Its key must be somewhere in this room.';
  s.lock3 = true; s.escaped = true; s.moves++;
  return 'The brass key turns with a deep, honeyed clunk. The door swings wide.';
}

export function objective(s) {
  if (s.escaped) return 'You escaped the amber apiary!';
  if (!has(s, 'smoker')) return 'Objective: find a way past the bees — take the smoker';
  if (!s.hiveCalm) return 'Objective: calm the hive with smoke, then read the comb mural';
  if (!s.lock1) return 'Objective: LOCK 1 — tap the hex dial in the mural\u2019s glowing order';
  if (!s.chartRead) return 'Objective: read the waggle chart with the magnifier';
  if (!s.lock2) return 'Objective: LOCK 2 — enter the 4-digit dance code on the keypad';
  return 'Objective: LOCK 3 — turn the brass key in the door';
}

export function hint(s) {
  s.hintsUsed++;
  if (!has(s, 'smoker')) return 'Hint: the smoker sits on the workbench, left of the hive.';
  if (!s.hiveCalm) return 'Hint: click the hive stack — smoke settles restless bees.';
  if (!s.lock1) return 'Hint: the mural numbers its glowing cells 1-2-3-4. Mirror them on the dial.';
  if (!s.chartRead) return 'Hint: click the waggle chart — the magnifier does the reading.';
  if (!s.lock2) return `Hint: the dance code is ${DANCE_CODE}. Type it on the door keypad.`;
  return 'Hint: click the brass lock on the door.';
}

// A full honest solve, used by the self-test and main.ts's exhibition ladder.
export function solveRun() {
  const s = freshState(); const log = [];
  log.push(takeSmoker(s)); log.push(smokeHive(s));
  for (const cell of DIAL_ORDER) log.push(pressDialCell(s, cell));
  log.push(readChart(s));
  for (const d of DANCE_CODE) log.push(pressKeypadDigit(s, d));
  log.push(turnBrassKey(s));
  return { state: s, log };
}

export function selfTest() {
  const checks = [];
  const ok = (name, cond) => checks.push({ name, pass: !!cond });
  const s = freshState();
  ok('hive refuses without smoker', smokeHive(s).includes('smoker') && !s.hiveCalm);
  takeSmoker(s); smokeHive(s);
  ok('mural read after smoke', s.muralRead);
  ok('wrong dial cell resets', pressDialCell(s, 0) === 'wrong' && s.dialProgress.length === 0);
  for (const c of DIAL_ORDER) pressDialCell(s, c);
  ok('lock1 opens cabinet tools', s.lock1 && has(s, 'jar') && has(s, 'magnifier') && has(s, 'comb'));
  ok('chart needs magnifier chain', readChart(s).includes('4'));
  ok('wrong code rejected', ['1', '1', '1', '1'].map(d => pressKeypadDigit(s, d)).pop() === 'wrong' && !s.lock2);
  for (const d of DANCE_CODE) pressKeypadDigit(s, d);
  ok('lock2 yields brass key', s.lock2 && has(s, 'key'));
  turnBrassKey(s);
  ok('lock3 escapes', s.escaped && s.lock3);
  const run = solveRun();
  ok('full solve run escapes', run.state.escaped && run.state.moves >= 10);
  ok('objective tracks end', objective(run.state).includes('escaped'));
  return checks;
}
