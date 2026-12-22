// playtest.mjs — headless-Chrome click-through + screenshot capture over CDP.
// Usage: node tests/playtest.mjs play | shots
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] || 'play';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const file = join(root, 'game', path === '/' ? 'index.html' : path);
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise(r => server.listen(8931, '127.0.0.1', r));

const chrome = spawn('/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--remote-debugging-port=9333', '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let wsUrl = null;
for (let i = 0; i < 50 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
    wsUrl = list.find(t => t.type === 'page')?.webSocketDebuggerUrl;
  } catch { await sleep(200); }
}
if (!wsUrl) { console.error('chrome CDP never came up'); chrome.kill(); server.close(); process.exit(1); }

const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let seq = 0; const pending = new Map(); const jsErrors = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') {
    jsErrors.push(msg.params.exceptionDetails?.exception?.description || 'exception');
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    jsErrors.push(msg.params.args.map(a => a.value || a.description).join(' '));
  }
});
const send = (method, params = {}) => new Promise(resolve => {
  const id = ++seq; pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

async function navigate(query) {
  await send('Page.navigate', { url: `http://127.0.0.1:8931/index.html${query}` });
  await sleep(900);
}
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(260);
}
async function state() {
  const r = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({s: window.__beekeeper.state(), o: window.__beekeeper.overlay()})',
    returnByValue: true,
  });
  return JSON.parse(r.result.result.value);
}

if (mode === 'shots') {
  const shots = [['1-cover.jpg', '?shot=cover'], ['2-dial.jpg', '?shot=dial'],
    ['3-keypad.jpg', '?shot=keypad'], ['4-escaped.jpg', '?shot=win']];
  for (const [name, query] of shots) {
    await navigate(query);
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    const buf = Buffer.from(r.result.data, 'base64');
    writeFileSync(join(root, 'screenshots', name), buf);
    console.log(`${name}: ${buf.length} bytes`);
  }
} else {
  await navigate('');
  await click(640, 494);            // enter the apiary
  await click(308, 446);            // take smoker
  await click(139, 500);            // smoke the hive
  await click(672, 300);            // open hex dial
  const cells = [0, 1, 2, 3, 4, 5].map(i => {
    const a = -Math.PI / 2 + i * Math.PI / 3;
    return { x: 640 + Math.cos(a) * 112, y: 330 + Math.sin(a) * 112 };
  });
  for (const i of [2, 5, 1, 4]) await click(cells[i].x, cells[i].y); // mural order
  console.log('after dial:', JSON.stringify(await state()));
  await click(891, 212);            // waggle chart (magnifier reads it)
  await click(832, 138);            // close poster
  await click(1056, 380);           // door keypad
  const keyAt = d => {
    const i = '123456789*0#'.indexOf(d);
    return { x: 536 + (i % 3) * 76 + 32, y: 238 + Math.floor(i / 3) * 76 + 32 };
  };
  for (const d of '4179') { const k = keyAt(d); await click(k.x, k.y); }
  console.log('after keypad:', JSON.stringify(await state()));
  await click(1176, 404);           // brass lock with the key
  await sleep(1400);
  const end = await state();
  console.log('final:', JSON.stringify(end));
  console.log(end.s.escaped && end.o === 'win' ? 'PLAYTEST PASS: escaped' : 'PLAYTEST FAIL');
  if (!end.s.escaped) process.exitCode = 1;
}
console.log(`js errors: ${jsErrors.length}${jsErrors.length ? ' — ' + jsErrors.join(' | ') : ''}`);
if (jsErrors.length) process.exitCode = 1;
ws.close(); chrome.kill(); server.close();
