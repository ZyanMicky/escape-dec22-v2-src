// art.js — the amber apiary in one frame: glass walls at dusk, the glowing
// comb mural (clue in plain sight), hive, bench, hex-dial cabinet, waggle
// chart and the triple-locked door. Everything is drawn, nothing is loaded.
import { DIAL_ORDER } from './puzzle.js';

export const W = 1280, H = 720;
export const HOTSPOTS = [
  { id: 'mural', x: 36, y: 92, w: 300, h: 306, label: 'COMB MURAL · CLUE' },
  { id: 'hive', x: 58, y: 448, w: 162, h: 150, label: 'HIVE STACK' },
  { id: 'smoker', x: 262, y: 392, w: 92, h: 104, label: 'SMOKER' },
  { id: 'cage', x: 420, y: 404, w: 104, h: 92, label: 'QUEEN CAGE' },
  { id: 'cabinet', x: 556, y: 140, w: 232, h: 392, label: 'HEX-DIAL CABINET' },
  { id: 'poster', x: 812, y: 100, w: 158, h: 224, label: 'WAGGLE CHART' },
  { id: 'keypad', x: 1002, y: 292, w: 108, h: 188, label: 'KEYPAD' },
  { id: 'brasslock', x: 1128, y: 356, w: 96, h: 96, label: 'BRASS LOCK' },
  { id: 'door', x: 990, y: 88, w: 254, h: 544, label: 'EXIT DOOR' },
];
export const spot = id => HOTSPOTS.find(h => h.id === id);

// Six dial cells in a honeycomb ring; index = cell number used by puzzle.js.
export function dialCellCenters(cx, cy, r) {
  return [0, 1, 2, 3, 4, 5].map(i => {
    const a = -Math.PI / 2 + i * Math.PI / 3;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

export function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function pill(ctx, x, y, text, bg, fg = '#fff8e7', size = 14) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = bg; rr(ctx, x - w / 2, y - size - 7, w, size + 14, (size + 14) / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - size / 2 + 1);
  return w;
}
function label(ctx, x, y, text) { pill(ctx, x, y, text, 'rgba(24,32,38,0.82)', '#ffe9b8', 13); }

function drawGlassWall(ctx, t) {
  const sky = ctx.createLinearGradient(0, 62, 0, 560);
  sky.addColorStop(0, '#3d2b5c'); sky.addColorStop(0.38, '#b34a6b');
  sky.addColorStop(0.68, '#f07f4a'); sky.addColorStop(1, '#ffc65c');
  ctx.fillStyle = sky; ctx.fillRect(0, 62, W, 500);
  // Low sun with a warm halo, left of the door.
  const sun = ctx.createRadialGradient(430, 430, 10, 430, 430, 330);
  sun.addColorStop(0, 'rgba(255,236,170,0.95)'); sun.addColorStop(0.18, 'rgba(255,190,90,0.55)');
  sun.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 62, W, 500);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(430, 430, 46, 0, 7); ctx.fill();
  // Hills + flower meadow silhouette behind the glass.
  ctx.fillStyle = '#5c3358';
  ctx.beginPath(); ctx.moveTo(0, 500);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 478 + Math.sin(x * 0.011) * 26);
  ctx.lineTo(W, 562); ctx.lineTo(0, 562); ctx.fill();
  ctx.fillStyle = '#40264a'; ctx.fillRect(0, 524, W, 38);
  for (let i = 0; i < 90; i++) {
    const x = (i * 149) % W, y = 530 + (i * 37) % 26;
    ctx.fillStyle = ['#ffd166', '#ff8fab', '#f4f1de'][i % 3];
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  // Glass pane frames.
  ctx.strokeStyle = 'rgba(18,52,56,0.9)'; ctx.lineWidth = 7;
  for (let x = 0; x <= W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 62); ctx.lineTo(x, 562); ctx.stroke(); }
  for (const y of [62, 212, 362, 562]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.moveTo(180, 562); ctx.lineTo(520, 62); ctx.lineTo(660, 62); ctx.lineTo(320, 562); ctx.fill();
  ctx.beginPath(); ctx.moveTo(760, 562); ctx.lineTo(1040, 62); ctx.lineTo(1110, 62); ctx.lineTo(830, 562); ctx.fill();
}

function drawFloor(ctx) {
  const g = ctx.createLinearGradient(0, 540, 0, 632);
  g.addColorStop(0, '#8a5a33'); g.addColorStop(1, '#5d3a20');
  ctx.fillStyle = g; ctx.fillRect(0, 540, W, 92);
  ctx.strokeStyle = 'rgba(40,20,8,0.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(0, 550 + i * 10); ctx.lineTo(W, 550 + i * 10); ctx.stroke(); }
  for (let x = 40; x < W; x += 170) { ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x - 60, 632); ctx.stroke(); }
  // Hex rug, centre stage.
  for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) {
    const x = 400 + i * 62 + row * 31, y = 578 + row * 30;
    hexPath(ctx, x, y, 30);
    ctx.fillStyle = (i + row) % 2 ? 'rgba(178,64,54,0.75)' : 'rgba(232,164,60,0.75)';
    ctx.fill(); ctx.strokeStyle = 'rgba(60,26,10,0.6)'; ctx.stroke();
  }
}

function drawMural(ctx, s, t) {
  const m = spot('mural');
  ctx.fillStyle = '#123f42'; rr(ctx, m.x, m.y, m.w, m.h, 18); ctx.fill();
  ctx.strokeStyle = '#e8a43c'; ctx.lineWidth = 5; rr(ctx, m.x + 6, m.y + 6, m.w - 12, m.h - 12, 14); ctx.stroke();
  ctx.fillStyle = '#ffe9b8'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('THE COMB REMEMBERS', m.x + m.w / 2, m.y + 36);
  // Honeycomb field; four cells glow amber with their order numbers.
  const cx = m.x + m.w / 2, cy = m.y + 182, ring = dialCellCenters(cx, cy, 86);
  const cells = [{ x: cx, y: cy }, ...ring];
  cells.forEach((c, i) => {
    hexPath(ctx, c.x, c.y, 44);
    const order = DIAL_ORDER.indexOf(i - 1);
    const lit = i > 0 && order >= 0;
    if (lit && s.muralRead) {
      const pulse = 0.82 + Math.sin(t * 3 + order) * 0.18;
      ctx.fillStyle = `rgba(255,${Math.round(176 * pulse)},40,1)`;
      ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 26;
    } else if (lit) ctx.fillStyle = '#c47b24';
    else ctx.fillStyle = i === 0 ? '#8a5a1e' : '#6e4a22';
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 3; ctx.stroke();
    if (lit) {
      ctx.fillStyle = s.muralRead ? '#3a1c00' : 'rgba(58,28,0,0.55)';
      ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(order + 1), c.x, c.y + 2);
    }
  });
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(s.muralRead ? 'tap the dial in this order' : 'smoke makes the clue glow', cx, m.y + m.h - 22);
  label(ctx, cx, m.y - 4, 'CLUE IN PLAIN SIGHT · COMB MURAL');
}

function drawHiveAndBench(ctx, s, t) {
  // Hive stack, three painted boxes.
  const cols = ['#f4e3bb', '#2a7f7a', '#e8a43c'];
  cols.forEach((c, i) => {
    const y = 540 - (i + 1) * 34;
    ctx.fillStyle = c; rr(ctx, 70, y, 138, 34, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(50,30,10,0.55)'; ctx.lineWidth = 2; rr(ctx, 70, y, 138, 34, 5); ctx.stroke();
    ctx.fillStyle = 'rgba(50,30,10,0.75)'; rr(ctx, 118, y + 20, 42, 8, 4); ctx.fill();
  });
  ctx.fillStyle = '#7a4a22'; rr(ctx, 62, 404, 154, 16, 6); ctx.fill(); // hive roof
  label(ctx, 139, 612, s.hiveCalm ? 'HIVE · CALM ✓' : 'HIVE · RESTLESS');
  // Workbench.
  ctx.fillStyle = '#6e4525'; rr(ctx, 240, 486, 300, 18, 4); ctx.fill();
  ctx.fillStyle = '#4e3018';
  ctx.fillRect(256, 504, 16, 92); ctx.fillRect(508, 504, 16, 92);
  ctx.fillRect(256, 556, 268, 10);
  // Shelf of honey jars above the bench.
  ctx.fillStyle = '#6e4525'; rr(ctx, 352, 382, 196, 12, 4); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const x = 366 + i * 48;
    ctx.fillStyle = 'rgba(255,190,70,0.92)'; rr(ctx, x, 338, 36, 44, 8); ctx.fill();
    ctx.fillStyle = '#b24036'; rr(ctx, x - 2, 330, 40, 12, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; rr(ctx, x + 6, 346, 8, 26, 4); ctx.fill();
  }
  // Smoker on the bench (gone once taken — then it puffs from inventory).
  if (!s.inventory.includes('smoker')) drawToolIcon(ctx, 'smoker', 308, 446, 1.5);
  else { // beekeeper's veil left on the bench once the smoker is taken
    ctx.fillStyle = '#f4e3bb'; ctx.beginPath(); ctx.ellipse(308, 472, 44, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(247,234,208,0.85)';
    ctx.beginPath(); ctx.moveTo(282, 472); ctx.quadraticCurveTo(308, 420, 334, 472); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(122,74,34,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  label(ctx, 308, 522, s.inventory.includes('smoker') ? 'VEIL & TOOLS' : 'BEE SMOKER');
  // Queen cage: little barred box; drawer pops with the key at lock 2.
  ctx.fillStyle = '#2a7f7a'; rr(ctx, 428, 420, 88, 66, 8); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4; rr(ctx, 428, 420, 88, 66, 8); ctx.stroke();
  drawBee(ctx, 472, 456, 1.9, 0); // her majesty, big enough to read
  ctx.fillStyle = '#f2c14e'; // tiny crown
  ctx.beginPath();
  ctx.moveTo(458, 434); ctx.lineTo(462, 422); ctx.lineTo(468, 432); ctx.lineTo(474, 420);
  ctx.lineTo(480, 432); ctx.lineTo(486, 422); ctx.lineTo(488, 434); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,184,0.85)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(442 + i * 16, 428); ctx.lineTo(442 + i * 16, 478); ctx.stroke(); }
  if (s.drawerOpen) {
    ctx.fillStyle = '#123f42'; rr(ctx, 420, 488, 104, 26, 6); ctx.fill();
    drawToolIcon(ctx, 'key', 472, 501, 0.9);
  }
  label(ctx, 472, 522, 'QUEEN CAGE');
}

export function drawToolIcon(ctx, tool, x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (tool === 'smoker') {
    ctx.fillStyle = '#c8ccd4'; ctx.beginPath();
    ctx.moveTo(-16, 22); ctx.lineTo(-11, -14); ctx.lineTo(11, -14); ctx.lineTo(16, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a8f9a'; ctx.beginPath();
    ctx.moveTo(-11, -14); ctx.lineTo(0, -34); ctx.lineTo(11, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b24036'; rr(ctx, 14, -8, 16, 30, 6); ctx.fill(); // bellows
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(-3, -40, 6, 0, 7); ctx.arc(4, -47, 7, 0, 7); ctx.fill();
  } else if (tool === 'jar') {
    ctx.fillStyle = 'rgba(255,190,70,0.95)'; rr(ctx, -16, -16, 32, 40, 9); ctx.fill();
    ctx.fillStyle = '#b24036'; rr(ctx, -18, -26, 36, 13, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; rr(ctx, -10, -8, 8, 24, 4); ctx.fill();
  } else if (tool === 'magnifier') {
    ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-4, -8, 17, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(180,225,255,0.35)'; ctx.beginPath(); ctx.arc(-4, -8, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(20, 22); ctx.stroke();
  } else if (tool === 'comb') {
    [[0, -12], [-15, 6], [15, 6]].forEach(([hx, hy]) => {
      hexPath(ctx, hx, hy, 15); ctx.fillStyle = '#ffb020'; ctx.fill();
      ctx.strokeStyle = '#8a5a1e'; ctx.lineWidth = 3; ctx.stroke();
    });
  } else if (tool === 'key') {
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-14, 0, 11, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(24, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(16, 12); ctx.moveTo(24, 0); ctx.lineTo(24, 15); ctx.stroke();
  }
  ctx.restore();
}

function drawCabinet(ctx, s, t) {
  const c = spot('cabinet');
  ctx.fillStyle = '#17555a'; rr(ctx, c.x, c.y, c.w, c.h, 16); ctx.fill();
  ctx.strokeStyle = '#e8a43c'; ctx.lineWidth = 4; rr(ctx, c.x + 5, c.y + 5, c.w - 10, c.h - 10, 13); ctx.stroke();
  ctx.fillStyle = '#ffe9b8'; ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HEX-COMB DIAL', c.x + c.w / 2, c.y + 34);
  // The dial itself: six big cells, lit as the sequence lands.
  const cx = c.x + c.w / 2, cy = c.y + 138;
  ctx.fillStyle = '#0d3338'; ctx.beginPath(); ctx.arc(cx, cy, 96, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8a43c'; ctx.lineWidth = 3; ctx.stroke();
  dialCellCenters(cx, cy, 58).forEach((p, i) => {
    const done = s.lock1 || s.dialProgress.includes(i);
    hexPath(ctx, p.x, p.y, 34);
    ctx.fillStyle = done ? '#ffb020' : '#f4e3bb';
    if (done) { ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 18; }
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#5a3405'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.textBaseline = 'middle'; ctx.fillText('✿', p.x, p.y + 1);
  });
  hexPath(ctx, cx, cy, 26); ctx.fillStyle = s.lock1 ? '#7ed491' : '#b24036'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(s.lock1 ? '✓' : '🔒', cx, cy + 1);
  pill(ctx, cx, c.y + 262, s.lock1 ? 'LOCK 1 · HEX DIAL — OPEN ✓' : 'LOCK 1 · HEX DIAL — LOCKED',
    s.lock1 ? '#1e7a3c' : '#b24036', '#fff', 15);
  // Cabinet doors below: ajar with a honey glow once open.
  const dy = c.y + 282;
  if (s.cabinetOpen) {
    const glow = ctx.createRadialGradient(cx, dy + 46, 6, cx, dy + 46, 110);
    glow.addColorStop(0, 'rgba(255,200,80,0.95)'); glow.addColorStop(1, 'rgba(255,160,40,0.15)');
    ctx.fillStyle = glow; rr(ctx, c.x + 18, dy, c.w - 36, 92, 10); ctx.fill();
    drawToolIcon(ctx, 'jar', cx - 52, dy + 48, 1.1);
    drawToolIcon(ctx, 'magnifier', cx + 6, dy + 48, 1.1);
    drawToolIcon(ctx, 'comb', cx + 60, dy + 48, 1.0);
  } else {
    ctx.fillStyle = '#123f42'; rr(ctx, c.x + 18, dy, c.w - 36, 92, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(232,164,60,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, dy + 6); ctx.lineTo(cx, dy + 86); ctx.stroke();
    ctx.fillStyle = '#e8a43c';
    ctx.beginPath(); ctx.arc(cx - 14, dy + 46, 6, 0, 7); ctx.arc(cx + 14, dy + 46, 6, 0, 7); ctx.fill();
  }
}

function drawPoster(ctx, s) {
  const p = spot('poster');
  ctx.fillStyle = '#f7ead0'; rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
  ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 5; rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.stroke();
  ctx.fillStyle = '#5a3405'; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WAGGLE DANCE', p.x + p.w / 2, p.y + 28);
  // Figure-eight dance path with a bee on it.
  ctx.strokeStyle = '#b24036'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.15) {
    const x = p.x + p.w / 2 + Math.sin(a) * 46, y = p.y + 104 + Math.sin(a * 2) * 40;
    a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  drawBee(ctx, p.x + p.w / 2 + 30, p.y + 76, 1.5, 0.6);
  ctx.fillStyle = s.chartRead ? '#b24036' : 'rgba(90,52,5,0.45)';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(s.chartRead ? '4 · 1 · 7 · 9' : '? · ? · ? · ?', p.x + p.w / 2, p.y + 186);
  ctx.fillStyle = '#5a3405'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(s.chartRead ? 'the dance code!' : 'read me with a lens', p.x + p.w / 2, p.y + 208);
  label(ctx, p.x + p.w / 2, p.y - 4, 'WAGGLE CHART');
}

export function drawBee(ctx, x, y, k, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-2, -8, 9, 4.5, -0.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -8, 8, 4, 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 7.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2b1c08';
  ctx.fillRect(-5, -7, 4, 14); ctx.fillRect(2, -7.5, 4, 15);
  ctx.beginPath(); ctx.arc(11, 0, 4.5, 0, 7); ctx.fill();
  ctx.restore();
}

function drawDoor(ctx, s, t) {
  const d = spot('door');
  // Arched frame.
  ctx.fillStyle = '#4e3018';
  ctx.beginPath();
  ctx.moveTo(d.x - 8, 632); ctx.lineTo(d.x - 8, 190);
  ctx.quadraticCurveTo(d.x + d.w / 2, 52, d.x + d.w + 8, 190);
  ctx.lineTo(d.x + d.w + 8, 632); ctx.closePath(); ctx.fill();
  const open = s.escaped;
  if (open) {
    const g = ctx.createLinearGradient(0, 90, 0, 632);
    g.addColorStop(0, '#ffd98a'); g.addColorStop(1, '#ff9a4a');
    ctx.fillStyle = g;
  } else ctx.fillStyle = '#14635f';
  ctx.beginPath();
  ctx.moveTo(d.x + 8, 632); ctx.lineTo(d.x + 8, 196);
  ctx.quadraticCurveTo(d.x + d.w / 2, 74, d.x + d.w - 8, 196);
  ctx.lineTo(d.x + d.w - 8, 632); ctx.closePath(); ctx.fill();
  if (open) {
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(d.x + d.w / 2, 300, 58, 0, 7); ctx.fill();
    ctx.fillStyle = '#5c3358';
    ctx.beginPath(); ctx.moveTo(d.x + 8, 520);
    for (let x = 0; x <= d.w; x += 40) ctx.lineTo(d.x + x, 500 + Math.sin(x * 0.05) * 16);
    ctx.lineTo(d.x + d.w - 8, 632); ctx.lineTo(d.x + 8, 632); ctx.fill();
    label(ctx, d.x + d.w / 2, 150, 'THE DOOR IS OPEN!');
    return;
  }
  // Planks + round window.
  ctx.strokeStyle = 'rgba(6,40,40,0.55)'; ctx.lineWidth = 3;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(d.x + 8 + i * 47, 190); ctx.lineTo(d.x + 8 + i * 47, 632); ctx.stroke();
  }
  ctx.fillStyle = '#ffc65c'; ctx.beginPath(); ctx.arc(d.x + d.w / 2, 208, 44, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8a43c'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = 'rgba(78,48,24,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(d.x + d.w / 2 - 44, 208); ctx.lineTo(d.x + d.w / 2 + 44, 208);
  ctx.moveTo(d.x + d.w / 2, 164); ctx.lineTo(d.x + d.w / 2, 252); ctx.stroke();
  drawBee(ctx, d.x + d.w / 2 + Math.sin(t * 2.2) * 22, 196 + Math.cos(t * 3.1) * 14, 1.3, 0.3);
  // Keypad panel on the door: display + 12 keys, readable in the room shot.
  const kp = spot('keypad');
  ctx.fillStyle = '#1c2733'; rr(ctx, kp.x, kp.y, kp.w, kp.h, 12); ctx.fill();
  ctx.strokeStyle = '#e8a43c'; ctx.lineWidth = 3; rr(ctx, kp.x, kp.y, kp.w, kp.h, 12); ctx.stroke();
  ctx.fillStyle = s.lock2 ? '#173d24' : '#0d2b1e'; rr(ctx, kp.x + 10, kp.y + 10, kp.w - 20, 34, 7); ctx.fill();
  ctx.fillStyle = s.lock2 ? '#7ed491' : '#aef2c0';
  ctx.font = '900 24px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const shown = s.lock2 ? 'OPEN' : (s.codeEntry + '····').slice(0, 4).split('').join(' ');
  ctx.fillText(shown, kp.x + kp.w / 2, kp.y + 28);
  const keys = '123456789*0#';
  keys.split('').forEach((k, i) => {
    const kx = kp.x + 12 + (i % 3) * 30, ky = kp.y + 54 + Math.floor(i / 3) * 32;
    ctx.fillStyle = '#2e3d4d'; rr(ctx, kx, ky, 26, 26, 6); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(k, kx + 13, ky + 14);
  });
  pill(ctx, kp.x + kp.w / 2, kp.y - 6, s.lock2 ? 'LOCK 2 · KEYPAD ✓' : 'LOCK 2 · KEYPAD',
    s.lock2 ? '#1e7a3c' : '#b24036', '#fff', 14);
  // Brass lock, big and golden.
  const bl = spot('brasslock'), bx = bl.x + bl.w / 2, by = bl.y + bl.h / 2;
  ctx.fillStyle = '#8a5a10'; ctx.beginPath(); ctx.arc(bx, by, 44, 0, 7); ctx.fill();
  const brass = ctx.createRadialGradient(bx - 12, by - 14, 6, bx, by, 44);
  brass.addColorStop(0, '#ffe9a8'); brass.addColorStop(1, '#c98f1e');
  ctx.fillStyle = brass; ctx.beginPath(); ctx.arc(bx, by, 39, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a2c04';
  ctx.beginPath(); ctx.arc(bx, by - 8, 10, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(bx - 7, by - 4); ctx.lineTo(bx + 7, by - 4);
  ctx.lineTo(bx + 11, by + 24); ctx.lineTo(bx - 11, by + 24); ctx.closePath(); ctx.fill();
  pill(ctx, bx - 8, by + 66, s.lock3 ? 'LOCK 3 · BRASS ✓' : 'LOCK 3 · BRASS',
    s.lock3 ? '#1e7a3c' : '#b24036', '#fff', 14);
  // Three bolt bars that slide away as locks open.
  [s.lock1, s.lock2, s.lock3].forEach((done, i) => {
    const y = 512 + i * 34, slide = 0;
    ctx.fillStyle = done ? 'rgba(126,212,145,0.9)' : '#3d4a57';
    rr(ctx, d.x + 22 + slide, y, 150, 20, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(done ? `BOLT ${i + 1} OPEN ✓` : `BOLT ${i + 1}`, d.x + 97 + slide, y + 11);
  });
  label(ctx, d.x + d.w / 2, 632, 'EXIT DOOR · 3 LOCKS');
}

function drawBeesAndPollen(ctx, s, t) {
  const centres = s.hiveCalm
    ? [[150, 380], [420, 300], [700, 180]]
    : [[150, 360], [300, 300], [880, 260], [640, 160]];
  const n = s.escaped ? 26 : 15;
  for (let i = 0; i < n; i++) {
    const c = centres[i % centres.length];
    const speed = s.hiveCalm ? 0.55 : 1.15;
    const a = t * speed + i * 2.4, r = 42 + (i % 5) * 17;
    const x = c[0] + Math.cos(a) * r + (s.escaped ? (i * 37) % 260 : 0);
    const y = c[1] + Math.sin(a * 1.7) * r * 0.42;
    drawBee(ctx, x, y, 0.95 + (i % 3) * 0.22, Math.sin(a) * 0.5);
  }
  ctx.fillStyle = 'rgba(255,220,140,0.8)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + t * (6 + i % 7)) % W;
    const y = 90 + ((i * 97 + Math.sin(t + i) * 16) % 500 + 500) % 500;
    ctx.beginPath(); ctx.arc(x, y, 1.8 + (i % 3), 0, 7); ctx.fill();
  }
  // Hanging lamps.
  for (const x of [392, 812]) {
    ctx.strokeStyle = '#2b1c08'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 62); ctx.lineTo(x, 118); ctx.stroke();
    const glow = ctx.createRadialGradient(x, 140, 4, x, 140, 90);
    glow.addColorStop(0, 'rgba(255,220,150,0.85)'); glow.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, 140, 90, 0, 7); ctx.fill();
    ctx.fillStyle = '#b24036';
    ctx.beginPath(); ctx.moveTo(x - 30, 142); ctx.lineTo(x, 112); ctx.lineTo(x + 30, 142); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, 146, 9, 0, 7); ctx.fill();
  }
}

function drawStringLightsAndPlants(ctx, t) {
  // Festoon lights sagging across the glass, warm against the dusk.
  ctx.strokeStyle = 'rgba(30,18,8,0.8)'; ctx.lineWidth = 2.5;
  for (const [x0, x1] of [[0, 430], [430, 860], [860, 1280]]) {
    ctx.beginPath(); ctx.moveTo(x0, 66);
    ctx.quadraticCurveTo((x0 + x1) / 2, 128, x1, 66); ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * (x0 + x1) / 2 + u * u * x1;
      const y = (1 - u) * (1 - u) * 66 + 2 * (1 - u) * u * 128 + u * u * 66;
      const glow = 0.65 + Math.sin(t * 2.4 + i * 1.7 + x0) * 0.35;
      ctx.fillStyle = `rgba(255,${Math.round(196 * glow)},90,${0.35 + glow * 0.4})`;
      ctx.beginPath(); ctx.arc(x, y + 9, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, y + 9, 4.5, 0, 7); ctx.fill();
    }
  }
  // Potted lavender flanking the cabinet — the bees' favourite.
  for (const x of [824, 952]) {
    ctx.fillStyle = '#b24036';
    ctx.beginPath(); ctx.moveTo(x - 24, 596); ctx.lineTo(x + 24, 596);
    ctx.lineTo(x + 17, 632); ctx.lineTo(x - 17, 632); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e6b34'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x, 598);
      ctx.quadraticCurveTo(x + i * 9, 562, x + i * 14, 540 + Math.abs(i) * 7); ctx.stroke();
      ctx.fillStyle = '#9b7ede';
      ctx.beginPath(); ctx.ellipse(x + i * 14, 534 + Math.abs(i) * 7, 6, 13, i * 0.22, 0, 7); ctx.fill();
    }
  }
}

export function drawRoom(ctx, s, t, hoverId) {
  drawGlassWall(ctx, t);
  drawFloor(ctx);
  drawStringLightsAndPlants(ctx, t);
  drawMural(ctx, s, t);
  drawHiveAndBench(ctx, s, t);
  drawCabinet(ctx, s, t);
  drawPoster(ctx, s);
  drawDoor(ctx, s, t);
  drawBeesAndPollen(ctx, s, t);
  if (hoverId) {
    const h = spot(hoverId);
    if (h && hoverId !== 'door') {
      ctx.strokeStyle = 'rgba(255,233,184,0.95)'; ctx.lineWidth = 3; ctx.setLineDash([9, 7]);
      rr(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 14); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}
