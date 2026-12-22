// main.js — input, HUD, inventory, overlays and the 10-minute smoke timer.
// The room itself is art.js; the lock rules are puzzle.js; sound is audio.js.
import {
  freshState, takeSmoker, smokeHive, pressDialCell, readChart,
  pressKeypadDigit, turnBrassKey, objective, hint, has, TOOL_NAMES, TOOLS,
} from './puzzle.js';
import { drawRoom, drawToolIcon, dialCellCenters, hexPath, spot, HOTSPOTS, W, H } from './art.js';
import { ensureAudio, setHum, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let s = freshState();
let overlay = null; // 'dial' | 'keypad' | 'poster' | 'win' | 'lose' | 'title'
let message = 'Dusk. The bees are restless and the door has three locks. Click around the room.';
let timeLeft = 600, lastProgress = performance.now(), hoverId = null, muted = false;
let started = false;

function stageShot(name) {
  s = freshState(); started = true;
  takeSmoker(s); smokeHive(s);
  if (name === 'dial') {
    pressDialCell(s, 2); pressDialCell(s, 5);
    overlay = 'dial'; timeLeft = 521;
    message = 'Two cells lit. The mural numbers the rest: 3, then 4.';
    return;
  }
  for (const c of [2, 5, 1, 4]) pressDialCell(s, c);
  readChart(s);
  if (name === 'cover') {
    pressKeypadDigit(s, '4'); pressKeypadDigit(s, '1');
    timeLeft = 462;
    message = 'Lock 1 open, dance code half-typed — the brass key is still hiding.';
    return;
  }
  if (name === 'keypad') {
    pressKeypadDigit(s, '4'); pressKeypadDigit(s, '1'); pressKeypadDigit(s, '7');
    overlay = 'keypad'; timeLeft = 438;
    message = 'The waggle dance said 4 · 1 · 7 · 9. One digit to go.';
    return;
  }
  if (name === 'win') {
    for (const d of '4179') pressKeypadDigit(s, d);
    turnBrassKey(s);
    overlay = 'win'; timeLeft = 198;
    message = 'Out into the amber dusk, jar of honey in hand.';
  }
}
if (shot) stageShot(shot); else overlay = 'title';

function progress(msg) { message = msg; lastProgress = performance.now(); }
function fmt(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function pill(x, y, text, bg, fg = '#fff', size = 15) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = bg; rr(x - w / 2, y - (size + 16) / 2, w, size + 16, (size + 16) / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  return w;
}

function drawHud(t) {
  ctx.fillStyle = '#14262e'; ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = '#ffb020'; ctx.font = '900 25px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText("THE BEEKEEPER'S VAULT", 22, 32);
  ctx.fillStyle = '#ffe9b8'; ctx.font = '700 15.5px system-ui, sans-serif';
  ctx.fillText(objective(s), 372, 32);
  const urgent = timeLeft < 120 && !s.escaped;
  pill(1128, 31, `⏳ ${fmt(timeLeft)}`, urgent ? '#b24036' : '#17555a', '#fff', 19);
  // Lock pips.
  [s.lock1, s.lock2, s.lock3].forEach((done, i) => {
    const x = 966 + i * 40;
    ctx.fillStyle = done ? '#1e7a3c' : '#3d4a57';
    ctx.beginPath(); ctx.arc(x, 31, 16, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(i + 1), x, 32);
  });
}

const SLOT = { x: 196, y: 640, w: 96, h: 70, gap: 10 };
function drawInventory() {
  ctx.fillStyle = '#14262e'; ctx.fillRect(0, 632, W, 88);
  ctx.fillStyle = '#ffb020'; ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', 22, 664);
  ctx.fillStyle = '#9fc6c2'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('what you found', 22, 690);
  TOOLS.forEach((tool, i) => {
    const x = SLOT.x + i * (SLOT.w + SLOT.gap);
    const owned = has(s, tool);
    ctx.fillStyle = owned ? '#1e4250' : 'rgba(255,255,255,0.06)';
    rr(x, SLOT.y, SLOT.w, SLOT.h, 12); ctx.fill();
    ctx.strokeStyle = s.selected === tool ? '#ffb020' : 'rgba(255,233,184,0.35)';
    ctx.lineWidth = s.selected === tool ? 3.5 : 1.5; rr(x, SLOT.y, SLOT.w, SLOT.h, 12); ctx.stroke();
    if (owned) {
      drawToolIcon(ctx, tool, x + SLOT.w / 2, SLOT.y + 29, 0.82);
      ctx.fillStyle = '#ffe9b8'; ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(TOOL_NAMES[tool], x + SLOT.w / 2, SLOT.y + 58);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('?', x + SLOT.w / 2, SLOT.y + 36);
    }
  });
  // Buttons: hint (only once stalled), restart, mute.
  const stalled = performance.now() - lastProgress > 40000;
  button(880, 646, 150, 58, stalled || shot ? '💡 HINT (H)' : '💡 hint…', stalled || shot ? '#b24036' : '#2e3d4d');
  button(1044, 646, 104, 58, '↻ RESTART', '#17555a');
  button(1162, 646, 96, 58, muted ? '🔇 MUTED' : '🔊 SOUND', '#17555a');
}
function button(x, y, w, h, text, bg) {
  ctx.fillStyle = bg; rr(x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

function drawMessage() {
  if (!message) return;
  ctx.font = '700 17px system-ui, sans-serif';
  const w = Math.min(1120, ctx.measureText(message).width + 44);
  ctx.fillStyle = 'rgba(20,38,46,0.92)'; rr(W / 2 - w / 2, 586, w, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,32,0.8)'; ctx.lineWidth = 2; rr(W / 2 - w / 2, 586, w, 40, 20); ctx.stroke();
  ctx.fillStyle = '#fff8e7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(message, W / 2, 607);
}

function panel(x, y, w, h, title, close = true) {
  ctx.fillStyle = 'rgba(10,18,24,0.55)'; ctx.fillRect(0, 62, W, 570);
  ctx.fillStyle = '#f7ead0'; rr(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#e8a43c'; ctx.lineWidth = 5; rr(x, y, w, h, 22); ctx.stroke();
  ctx.fillStyle = '#5a3405'; ctx.font = '900 27px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, x + w / 2, y + 40);
  if (close) {
    ctx.fillStyle = '#b24036'; ctx.beginPath(); ctx.arc(x + w - 34, y + 34, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText('✕', x + w - 34, y + 35);
  }
}

function drawDialOverlay() {
  panel(430, 104, 420, 500, 'LOCK 1 · HEX DIAL');
  ctx.fillStyle = '#7a4a10'; ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Tap the four cells in the mural\u2019s glowing order', 640, 168);
  const cells = dialCellCenters(640, 330, 112);
  cells.forEach((p, i) => {
    const done = s.dialProgress.includes(i);
    hexPath(ctx, p.x, p.y, 62);
    ctx.fillStyle = done ? '#ffb020' : '#fff3d6';
    if (done) { ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 24; }
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#5a3405'; ctx.font = '900 38px system-ui, sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : '✿', p.x, p.y + 2);
  });
  hexPath(ctx, 640, 330, 44); ctx.fillStyle = '#17555a'; ctx.fill();
  ctx.fillStyle = '#ffe9b8'; ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText(`${s.dialProgress.length} / 4`, 640, 331);
  pill(640, 548, s.muralRead ? 'mural order: 1 → 2 → 3 → 4' : 'calm the hive to read the mural', '#17555a', '#ffe9b8', 16);
}

function drawKeypadOverlay() {
  panel(470, 104, 340, 500, 'LOCK 2 · KEYPAD');
  ctx.fillStyle = '#0d2b1e'; rr(530, 156, 220, 62, 12); ctx.fill();
  ctx.fillStyle = '#aef2c0'; ctx.font = '900 40px ui-monospace, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText((s.codeEntry + '····').slice(0, 4).split('').join(' '), 640, 188);
  '123456789*0#'.split('').forEach((k, i) => {
    const x = 536 + (i % 3) * 76, y = 238 + Math.floor(i / 3) * 76;
    ctx.fillStyle = '#1c2733'; rr(x, y, 64, 64, 14); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(k, x + 32, y + 34);
  });
  pill(640, 566, s.chartRead ? 'waggle dance: 4 · 1 · 7 · 9' : 'the chart holds the code', '#17555a', '#ffe9b8', 16);
}

function drawPosterOverlay() {
  panel(420, 104, 440, 500, 'THE WAGGLE CHART');
  ctx.strokeStyle = '#b24036'; ctx.lineWidth = 6; ctx.setLineDash([11, 9]);
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
    const x = 640 + Math.sin(a) * 120, y = 320 + Math.sin(a * 2) * 105;
    a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5a3405'; ctx.font = '700 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('A bee dances the way home: angle, waggle, angle, waggle.', 640, 486);
  ctx.fillStyle = s.chartRead ? '#b24036' : 'rgba(90,52,5,0.5)';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(s.chartRead ? '4 · 1 · 7 · 9' : '? · ? · ? · ?', 640, 542);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(10,18,24,0.62)'; ctx.fillRect(0, 62, W, 570);
  panel(330, 140, 620, 420, "THE BEEKEEPER'S VAULT", false);
  ctx.fillStyle = '#5a3405'; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  const lines = [
    'One glass apiary at dusk. Three locks. Ten minutes of smoke.',
    '1 · a 6-cell honeycomb dial, its order glowing on the mural',
    '2 · a keypad fed by a waggle-dance code',
    '3 · a brass key the queen cage is hiding',
    'Click the room. Find 5 tools. Mind the bees.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 238 + i * 42));
  button(490, 462, 300, 64, '▶  ENTER THE APIARY', '#b24036');
}

function drawEnd(win) {
  ctx.fillStyle = win ? 'rgba(60,30,0,0.35)' : 'rgba(10,18,24,0.66)';
  ctx.fillRect(0, 62, W, 570);
  panel(250, 176, 560, 330, win ? '🐝 YOU ESCAPED! 🍯' : 'THE SMOKE RAN OUT', false);
  ctx.fillStyle = '#5a3405'; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  if (win) {
    ctx.fillText(`Out with ${fmt(timeLeft)} of smoke to spare · ${s.moves} moves · ${s.hintsUsed} hints`, 530, 300);
    ctx.fillText('The bees wave you off. The honey jar is yours.', 530, 342);
  } else {
    ctx.fillText('The bees reclaim their vault. Breathe, and try again.', 530, 312);
  }
  button(380, 396, 300, 64, win ? '↻  PLAY AGAIN' : '↻  TRY AGAIN', '#b24036');
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
  const t = ts / 1000;
  if (started && !overlay && !s.escaped) {
    timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; overlay = 'lose'; sfx.dialBad(); }
  }
  setHum(s.escaped ? 0.05 : s.hiveCalm ? 0.25 + (1 - timeLeft / 600) * 0.4 : 0.8);
  drawRoom(ctx, s, t, overlay ? null : hoverId);
  drawHud(t);
  drawInventory();
  if (!overlay) drawMessage();
  if (overlay === 'dial') drawDialOverlay();
  else if (overlay === 'keypad') drawKeypadOverlay();
  else if (overlay === 'poster') drawPosterOverlay();
  else if (overlay === 'title') drawTitle();
  else if (overlay === 'win') drawEnd(true);
  else if (overlay === 'lose') drawEnd(false);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function restart() {
  s = freshState(); overlay = null; timeLeft = 600; started = true;
  progress('Dusk again. Three locks, ten minutes of smoke. Take the smoker.');
  sfx.click();
}

function onHotspot(id) {
  ensureAudio();
  if (id === 'smoker') { const m = takeSmoker(s); progress(m); sfx.pickup(); }
  else if (id === 'hive') {
    const was = s.hiveCalm; progress(smokeHive(s));
    if (!was && s.hiveCalm) sfx.puff(); else sfx.click();
  } else if (id === 'mural') {
    progress(s.muralRead
      ? 'Four cells glow 1-2-3-4. Mirror that order on the cabinet dial.'
      : 'A honeycomb mural. Something is hidden in plain sight — smoke may reveal it.');
    sfx.click();
  } else if (id === 'cabinet') {
    if (s.lock1) { progress('Lock 1 is open: jar, magnifier and wax comb are yours.'); sfx.click(); }
    else { overlay = 'dial'; sfx.click(); }
  } else if (id === 'poster') {
    progress(readChart(s)); overlay = 'poster';
    if (s.chartRead) sfx.unlock(); else sfx.click();
  } else if (id === 'keypad') {
    if (s.lock2) { progress('Lock 2 is open. The queen cage gave up its brass key.'); sfx.click(); }
    else { overlay = 'keypad'; sfx.click(); }
  } else if (id === 'cage') {
    progress(s.drawerOpen
      ? 'The queen nods regally. Her drawer held the brass key.'
      : 'A queen cage with a locked drawer. Something must spring it open.');
    sfx.click();
  } else if (id === 'brasslock' || id === 'door') {
    if (has(s, 'key')) {
      progress(turnBrassKey(s)); sfx.clunk(); sfx.win();
      setTimeout(() => { overlay = 'win'; }, 900);
    } else {
      progress('Three bolts hold this door: hex dial, keypad, and a brass lock with no key in sight.');
      sfx.dialBad();
    }
  }
}

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
const inRect = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;

canvas.addEventListener('pointermove', ev => {
  const p = toGame(ev);
  const hit = HOTSPOTS.find(h => inRect(p, h.x, h.y, h.w, h.h));
  hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit || overlay ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', ev => {
  ensureAudio();
  const p = toGame(ev);
  // Inventory + buttons work under every overlay except title/end screens.
  if (overlay !== 'title' && overlay !== 'win' && overlay !== 'lose') {
    if (inRect(p, 880, 646, 150, 58)) {
      if (performance.now() - lastProgress > 40000 || shot) { progress(hint(s)); sfx.click(); }
      else progress('The room has not stalled yet — keep poking. (Hint unlocks after 40s.)');
      return;
    }
    if (inRect(p, 1044, 646, 104, 58)) { restart(); return; }
    if (inRect(p, 1162, 646, 96, 58)) { muted = toggleMute(); return; }
    for (let i = 0; i < TOOLS.length; i++) {
      const x = SLOT.x + i * (SLOT.w + SLOT.gap);
      if (inRect(p, x, SLOT.y, SLOT.w, SLOT.h) && has(s, TOOLS[i])) {
        s.selected = s.selected === TOOLS[i] ? null : TOOLS[i];
        progress(`${TOOL_NAMES[TOOLS[i]]} ${s.selected ? 'in hand' : 'put away'}.`);
        sfx.click(); return;
      }
    }
  }
  if (overlay === 'title') {
    if (inRect(p, 490, 462, 300, 64)) { overlay = null; started = true; progress(message); sfx.unlock(); }
    return;
  }
  if (overlay === 'win' || overlay === 'lose') {
    if (inRect(p, 380, 396, 300, 64)) restart();
    return;
  }
  if (overlay === 'dial') {
    if (inRect(p, 792, 116, 44, 44)) { overlay = null; return; }
    const cells = dialCellCenters(640, 330, 112);
    const i = cells.findIndex(c => Math.hypot(p.x - c.x, p.y - c.y) < 62);
    if (i >= 0) {
      const r = pressDialCell(s, i);
      if (r === 'open') {
        overlay = null; sfx.unlock();
        progress('LOCK 1 OPEN! The cabinet yields a honey jar, a magnifier and a wax comb.');
      } else if (r === 'wrong') { sfx.dialBad(); progress('The dial resets with a buzz. Watch the mural\u2019s numbers.'); }
      else { sfx.dialGood(s.dialProgress.length); progress(`Cell ${s.dialProgress.length} of 4 lit.`); }
    }
    return;
  }
  if (overlay === 'keypad') {
    if (inRect(p, 776, 116, 44, 44)) { overlay = null; return; }
    '123456789*0#'.split('').forEach((k, i) => {
      const x = 536 + (i % 3) * 76, y = 238 + Math.floor(i / 3) * 76;
      if (inRect(p, x, y, 64, 64) && /\d/.test(k)) keypadPress(k);
    });
    return;
  }
  if (overlay === 'poster') {
    if (inRect(p, 812, 116, 44, 44) || !inRect(p, 420, 104, 440, 500)) overlay = null;
    return;
  }
  const hit = HOTSPOTS.find(h => inRect(p, h.x, h.y, h.w, h.h));
  if (hit) onHotspot(hit.id);
});

function keypadPress(d) {
  const r = pressKeypadDigit(s, d);
  sfx.keypad(d);
  if (r === 'open') {
    overlay = null; sfx.unlock();
    progress('LOCK 2 OPEN! The queen-cage drawer pops — a brass key inside!');
  } else if (r === 'wrong') { sfx.dialBad(); progress('Wrong code. The dance was 4 · 1 · 7 · 9 — check the chart.'); }
  else progress(`Code: ${(s.codeEntry + '····').slice(0, 4)}`);
}

window.addEventListener('keydown', ev => {
  ensureAudio();
  if (ev.key === 'Escape') overlay = null;
  else if (ev.key === 'h' || ev.key === 'H') {
    if (performance.now() - lastProgress > 40000 || shot) progress(hint(s));
    else progress('Hint unlocks once the room stalls (40s).');
  } else if (ev.key === 'm' || ev.key === 'M') muted = toggleMute();
  else if (ev.key === 'r' || ev.key === 'R') restart();
  else if (/^\d$/.test(ev.key) && (overlay === 'keypad' || s.lock1)) {
    if (!s.lock2) { overlay = 'keypad'; keypadPress(ev.key); }
  } else if (ev.key === 'Enter' && overlay === 'title') {
    overlay = null; started = true;
  }
});

// Playtest hook: read-only state snapshot for the headless click-through.
window.__beekeeper = { state: () => JSON.parse(JSON.stringify(s)), overlay: () => overlay };
