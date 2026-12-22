// audio.js — every sound synthesized with WebAudio: bee hum, clicks, chimes.
let ctx = null, humGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  // Restless-bee hum: two detuned saws through a lowpass, breathing slowly.
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  humGain = ctx.createGain(); humGain.gain.value = muted ? 0 : 0.016;
  for (const f of [118, 121.5, 236]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth'; osc.frequency.value = f;
    const g = ctx.createGain(); g.gain.value = f > 200 ? 0.25 : 0.6;
    osc.connect(g); g.connect(filter); osc.start();
  }
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.35;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.006;
  lfo.connect(lfoGain); lfoGain.connect(humGain.gain); lfo.start();
  filter.connect(humGain); humGain.connect(ctx.destination);
}

export function setHum(level) { // 0 calm .. 1 furious
  if (humGain) humGain.gain.setTargetAtTime(muted ? 0 : 0.008 + level * 0.03, ctx.currentTime, 0.4);
}
export function toggleMute() {
  muted = !muted;
  if (humGain) humGain.gain.value = muted ? 0 : 0.016;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

export const sfx = {
  click: () => tone(720, 0.07, 'triangle', 0.08),
  pickup: () => { tone(520, 0.12, 'triangle', 0.1); tone(780, 0.16, 'triangle', 0.1, 0.07); },
  puff: () => tone(160, 0.5, 'sine', 0.14, 0, -90),
  dialGood: n => tone(440 + n * 110, 0.22, 'sine', 0.13),
  dialBad: () => tone(150, 0.3, 'square', 0.05, 0, -60),
  keypad: d => tone(600 + Number(d) * 40, 0.09, 'square', 0.045),
  unlock: () => [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, i * 0.09)),
  clunk: () => { tone(90, 0.4, 'sine', 0.2, 0, -40); tone(1046, 0.5, 'sine', 0.08, 0.18); },
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.13, i * 0.13)),
};
