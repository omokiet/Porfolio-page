// Visits the page and the memory room under it the way a person would, in a hidden browser that is already installed.
//   node scripts/backrooms/visit.mjs                  starts its own dev server
//   node scripts/backrooms/visit.mjs --only walk,tv   runs some of the checks
//   node scripts/backrooms/visit.mjs --shots dir      also saves pictures of every zone
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { frontOf, lampsOut, ruler, zoneAt } from '../../src/backrooms/walk.ts';

const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const only = arg('--only');
const shots = arg('--shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn, ms = 20000) => {
  const t = Date.now();
  for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error(`timed out waiting for ${what}`); await sleep(60); }
};

const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}/Porfolio-page/`;

// Best is Playwright's browser, which has no windows at all. Edge comes last: Windows lists its tabs in Alt+Tab even when nobody can see them.
const shells = join(homedir(), 'AppData/Local/ms-playwright');
const shell = existsSync(shells) ? readdirSync(shells).filter((d) => d.startsWith('chromium_headless_shell')).map((d) => join(shells, d, 'chrome-headless-shell-win64/chrome-headless-shell.exe')) : [];
const exe = [process.env.BROWSER_PATH, ...shell, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => p && existsSync(p));
assert.ok(exe, 'no Chrome or Edge found; set BROWSER_PATH');
const profile = mkdtempSync(join(tmpdir(), 'backrooms-visit-'));
const browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const port = await until('the browser', () => existsSync(join(profile, 'DevToolsActivePort')) && readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);

// A real pointer lock would take the mouse away from whoever sits at this machine, so every page gets one that only pretends.
const LOCK = `(() => { let held = null; const take = (e) => { if (held !== e) { held = e; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange'))); } };
  Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => held });
  Element.prototype.requestPointerLock = async function () { take(this); };
  Document.prototype.exitPointerLock = () => take(null); })()`;

// `before` runs ahead of the page's own code, to play a browser that lacks something.
async function open({ width = 1280, height = 800, mobile = false, block = [], reduced = false, before = '' } = {}) {
  const tab = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let seq = 0;
  const waiting = new Map(), problems = [], requests = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.reject(new Error(JSON.stringify(m.error))); else w.resolve(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) problems.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; waiting.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  for (const d of ['Page', 'Runtime', 'Network']) await send(`${d}.enable`);
  await send('Storage.clearDataForOrigin', { origin: new URL(base).origin, storageTypes: 'local_storage' }); // no visitor inherits the volume of the last one
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await size(width, height);
  if (mobile) { await send('Emulation.setTouchEmulationEnabled', { enabled: true }); }
  if (reduced) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (block.length) await send('Network.setBlockedURLs', { urls: block });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `${LOCK};${before}` });
  const p = {
    problems, requests, send, run, size,
    goto: (path = '') => send('Page.navigate', { url: base + path }),
    has: (sel) => run(`!!document.querySelector(${JSON.stringify(sel)})`),
    text: (sel) => run(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? ''`),
    async click(sel) {
      await until(sel, () => p.has(sel));
      const [x, y] = await run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    async key(code, key, ms = 40) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
      await sleep(ms);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
    },
    async shot(name) {
      if (!shots) return;
      mkdirSync(shots, { recursive: true });
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      writeFileSync(join(shots, `${name}.jpg`), Buffer.from(data, 'base64'));
    },
    // Walks with a real key held down; only the steering is done from here.
    async walkTo(points) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyW', key: 'w' });
      const stuck = await run(`(async () => { const s = window.backrooms; for (const [x, z] of ${JSON.stringify(points)}) { const t = performance.now();
        while (Math.hypot(s.me.x - x, s.me.z - z) > 0.3) { s.me.yaw = Math.atan2(-(x - s.me.x), -(z - s.me.z)); s.me.pitch = -0.05;
          if (performance.now() - t > 15000) return [x, z, s.me.x, s.me.z]; await new Promise(requestAnimationFrame); } } return null; })()`);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w' });
      assert.equal(stuck, null, `could not reach ${stuck}`);
    },
    // Puts the visitor somewhere, with the lamps as they are for somebody who has just walked there.
    async place(x, z, tx, ty, tz) {
      const lamps = await run('backrooms.lampAt');
      const out = lampsOut(lamps, zoneAt(x, z, place.zones) === 'home' ? Infinity : ruler(place.route, place.zones)(x, z));
      await run(`Object.assign(backrooms, { furthest: 0, out: ${out} }); backrooms.dark.gone.value = ${frontOf(lamps, out)}`);
      await run(`(() => { const s = window.backrooms.me; const dx = ${tx} - ${x}, dz = ${tz} - ${z}; Object.assign(s, { x: ${x}, z: ${z}, vx: 0, vz: 0, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(${ty} - 1.58, Math.hypot(dx, dz)) }); s.look = s.yaw; s.tilt = s.pitch; })()`);
    },
    // Average colour and contrast of the middle of what the visitor sees.
    async look(w = 480, h = 300, up = 0) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      return run(`(async () => { const b = await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob()), c = new OffscreenCanvas(240, 150), g = c.getContext('2d');
        g.drawImage(b, (b.width - ${w}) / 2, (b.height - ${h}) / 2 - ${up}, ${w}, ${h}, 0, 0, 240, 150); const d = g.getImageData(0, 0, 240, 150).data, s = [0, 0, 0]; let q = 0;
        for (let i = 0; i < d.length; i += 4) { for (let k = 0; k < 3; k++) s[k] += d[i + k] / 36000; q += ((d[i] + d[i + 1] + d[i + 2]) / 3) ** 2 / 36000; }
        const mean = (s[0] + s[1] + s[2]) / 3; return { r: s[0], g: s[1], b: s[2], mean, contrast: Math.sqrt(q - mean ** 2) }; })()`);
    },
    close: async () => { await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`); ws.close(); },
  };
  return p;
}
// Lets a check listen: a second pair of ears on whatever goes to the speakers.
const EARS = `(() => { const real = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode) { const a = this.context.createAnalyser(); a.fftSize = 8192; a.smoothingTimeConstant = 0; real.call(this, a); window.ears = { a, ctx: this.context }; }
    return real.call(this, to, ...rest); };
  window.hear = async (lo, hi, ms = 2600) => { const { a, ctx } = window.ears, d = new Float32Array(a.frequencyBinCount), hz = ctx.sampleRate / a.fftSize; let sum = 0, n = 0;
    for (const t = performance.now(); performance.now() - t < ms; n++) { a.getFloatFrequencyData(d); for (let i = Math.round(lo / hz); i < hi / hz; i++) sum += 10 ** (d[i] / 10); await new Promise((r) => setTimeout(r, 90)); }
    return sum / n; }; })()`;
const enter = async (p) => {
  if (await p.run('location.protocol === "about:"')) await p.goto('#backrooms');
  else await p.run(`location.hash = '#backrooms'`);
  await until('the scene', () => p.run('!!window.backrooms'));
  await p.click('[data-act="go"]');
  await until('the menu to close', async () => !(await p.has('[data-act="go"]')));
};
// The song takes a moment to arrive, longer on a busy machine. Before that there is nothing to measure.
const song = (p) => until('the song', async () => { const loud = await p.run('hear(500, 5000, 1500)'); return loud > 1e-5 && loud; });
const gone = async (p) => {
  await until('the portfolio', () => p.has('#contact'));
  await sleep(300);
  assert.equal(await p.has('canvas[data-backrooms]'), false, 'no 3D canvas is left behind');
  assert.equal(await p.has('iframe'), false, 'no player is left behind');
  assert.equal(await p.run('!!window.backrooms'), false, 'the scene is gone');
};
const place = JSON.parse(readFileSync('public/backrooms/scene.json', 'utf8'));
// In front of something that can be used, looking at it.
const standBy = (p, id) => {
  const [x, z] = { home: [42.4, 29.2], lost: [37.6, 10.4], bed: [42.6, 28.95] }[id];
  const use = place.uses.find((u) => u.id === id);
  return p.place(x, z, use.x, use.y, use.z);
};

const checks = {
  // The page above it all: what it says first, both languages, any width, and the floor at the end of it.
  async portfolio() {
    const p = await open();
    await p.goto();
    await until('the floor', () => p.has('#contact button'));
    assert.equal(await p.text('h1'), 'Cao Võ Tuấn Kiệt');
    for (const lang of ['vi', 'en']) {
      assert.equal(await p.run('document.documentElement.lang'), lang);
      for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1280, 800], [1536, 730], [2560, 1300]]) {
        await p.size(w, h);
        await sleep(120);
        assert.equal(await p.run('document.documentElement.scrollWidth <= innerWidth'), true, `nothing hangs over the side at ${w} px, ${lang}`);
        assert.ok(await p.run(`document.querySelector('#projects h3').getBoundingClientRect().top + scrollY < innerHeight * 2.2`), `the first project is close at ${w} px, ${lang}`);
      }
      await p.click('nav button');
      await sleep(200);
      if (lang === 'en') break;
      await p.goto();
      await until('the page again', () => p.has('#contact button'));
    }
    assert.equal(await p.run('document.documentElement.lang'), 'vi', 'and back to Vietnamese');
    await p.size(1280, 800);
    assert.deepEqual(await p.run(`[...document.querySelectorAll('a[href^="#"]')].map((a) => a.hash).filter((h) => !document.querySelector(h))`), [], 'every link inside the page leads somewhere');
    assert.deepEqual(await p.run(`(async () => { const bad = []; for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => bad.push(i.src)); } return bad; })()`), [], 'every picture loads');
    const date = () => p.run(`document.querySelector('[data-date]').dataset.date.split('.').pop()`);
    assert.equal(await date(), String(new Date().getFullYear()));

    // The same push that brings somebody to the end must not throw them through it.
    const push = async (n, gap = 0) => { for (let i = 0; i < n; i++) { await p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 400, deltaX: 0, deltaY: 120 }); await sleep(gap); } await sleep(150); };
    const broken = () => p.run(`document.querySelectorAll('#contact [data-gone]').length`);
    await p.run(`document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.documentElement.scrollHeight - innerHeight - 700); 0`);
    await sleep(300);
    await push(20);
    assert.equal(await p.run('scrollY + innerHeight >= document.documentElement.scrollHeight - 4'), true, 'at the floor');
    assert.equal(await broken(), 1, 'one tile is missing, no more');
    assert.equal(await date(), '2007');
    await p.shot('02-floor');
    await sleep(400);
    await push(12);
    assert.ok(await broken() > 2, 'pushing on breaks the floor');
    assert.ok(await broken() < 12, 'but one flick of the wheel does not throw anybody through it');
    await sleep(3200);
    assert.equal(await broken(), 1, 'leaving it alone mends it');
    await push(14, 100);
    await until('the scene', () => p.run('!!window.backrooms'));
    await p.run('history.back(); 0');
    await gone(p);
    assert.equal(await p.run('scrollY + innerHeight >= document.documentElement.scrollHeight - 8'), true, 'the back button leads to the floor as well');
    assert.deepEqual(p.problems, []);
    await p.close();

    const idle = await open();
    await idle.goto();
    await until('the page', () => idle.has('#contact button'));
    await sleep(4000);
    await idle.send('Performance.enable');
    const busy = async () => (await idle.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
    const from = await busy();
    await sleep(3000);
    assert.ok((await busy()) - from < 0.15, 'the page rests when nobody touches it');
    await idle.close();
  },
  async walk() {
    const p = await open();
    await p.goto();
    await until('the footer button', () => p.has('#contact button'));
    await p.run(`document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('#contact').scrollIntoView({ behavior: 'instant', block: 'end' })`);
    await sleep(400);
    const y = await p.run('scrollY');
    assert.ok(y > 1000);
    await p.click('#contact button');
    await until('the scene', () => p.run('!!window.backrooms'));
    const start = await p.run('({ x: backrooms.me.x, z: backrooms.me.z })');
    await p.key('KeyW', 'w', 400);
    assert.deepEqual(await p.run('({ x: backrooms.me.x, z: backrooms.me.z })'), start, 'nobody walks while the menu is open');
    await p.click('[data-act="go"]');
    await until('the menu to close', async () => !(await p.has('[data-act="go"]')));
    assert.equal(await p.run('document.pointerLockElement === document.querySelector("canvas[data-backrooms]")'), true, 'the mouse turns the head');
    await p.walkTo(place.route.slice(1));
    assert.equal(await p.run('backrooms.zone'), 'home');
    assert.equal(await p.run('backrooms.year'), 2007);
    assert.deepEqual(p.requests.filter((u) => /youtube|ytimg|googlevideo/.test(u)), [], 'nothing asks YouTube for anything yet');
    await p.run('document.exitPointerLock()');
    await until('the menu', () => p.has('[data-act="leave"]'));
    await p.click('[data-act="leave"]');
    await gone(p);
    assert.ok(Math.abs((await p.run('scrollY')) - y) < 8, 'back where the visitor fell from');
    assert.equal(await p.run('location.hash'), '');
    assert.deepEqual(p.problems, []);
    await p.close();
  },
  async brokenDownload() {
    for (const lost of ['*geometry.bin*', '*BackroomsExperience*']) {
      const p = await open({ block: [lost] });
      await p.goto('#backrooms');
      await until(`the error screen without ${lost}`, () => p.has('[data-state="failed"]'));
      await p.click('[data-act="leave"]');
      await gone(p);
      await p.close();
    }
  },
  async lostPicture() {
    const p = await open({ before: EARS });
    await enter(p);
    await until('sound', () => p.run('window.ears?.ctx.state === "running"'));
    await p.run(`document.querySelector('canvas[data-backrooms]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`);
    await until('the error screen', () => p.has('[data-state="failed"]'));
    await until('silence', () => p.run('ears.ctx.state === "closed"'), 3000);
    assert.equal(await p.run('!!window.backrooms'), false, 'nothing keeps drawing');
    await p.click('[data-act="leave"]');
    await gone(p);
    await p.close();
  },
  async leavingWhileLoading() {
    for (const way of [(p) => p.run('history.back()'), (p) => p.click('[data-state="loading"] [data-act="leave"]')]) {
      const p = await open();
      await p.goto();
      await until('the page', () => p.has('#contact'));
      await p.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: 300 * 1024, uploadThroughput: 300 * 1024 });
      await p.run(`location.hash = '#backrooms'`);
      await until('loading', () => p.has('[data-state="loading"]'), 60000);
      const words = await p.text('[data-state="loading"]');
      assert.match(words, /%/, 'progress is visible');
      await way(p);
      await gone(p);
      await sleep(1500);
      assert.deepEqual(p.problems, []);
      await p.close();
    }
  },
  async phone() {
    // Older Safari on phones says every touch moved by 0
    const p = await open({ width: 390, height: 844, mobile: true, before: `for (const k of ['movementX', 'movementY']) Object.defineProperty(MouseEvent.prototype, k, { get: () => 0 });` });
    await enter(p);
    await sleep(1200);
    const before = await p.run('({ x: backrooms.me.x, z: backrooms.me.z })');
    const [x, y] = await p.run(`(() => { const r = document.querySelector('[data-act="walk"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await sleep(900);
    await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const after = await p.run('({ x: backrooms.me.x, z: backrooms.me.z })');
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 1.2, 'holding the button walks');
    await sleep(600);
    const from = await p.run('({ x: backrooms.me.x, z: backrooms.me.z, yaw: backrooms.me.yaw })');
    const walk = { x, y, id: 1 };
    await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [walk] });
    for (let i = 0; i <= 10; i++) { await p.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart', touchPoints: [walk, { x: 100 + i * 12, y: 300, id: 2 }] }); await sleep(30); }
    await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const to = await p.run('({ x: backrooms.me.x, z: backrooms.me.z, yaw: backrooms.me.yaw })');
    assert.ok(Math.abs(to.yaw - from.yaw) > 0.3, `one thumb looks (turned ${(to.yaw - from.yaw).toFixed(2)})`);
    assert.ok(Math.hypot(to.x - from.x, to.z - from.z) > 0.5, 'while the other one walks');
    assert.equal(await p.run('document.documentElement.scrollWidth <= innerWidth'), true, 'nothing hangs over the side');
    await p.shot('phone');
    assert.deepEqual(p.problems, []);
    await p.close();
  },
  async stingyBrowser() {
    const p = await open({ before: `delete Element.prototype.requestPointerLock; delete window.AudioContext;` });
    await enter(p);
    await sleep(1200);
    const [x, z, yaw] = await p.run('[backrooms.me.x, backrooms.me.z, backrooms.me.yaw]');
    await p.key('KeyW', 'w', 900);
    assert.ok((await p.run(`Math.hypot(backrooms.me.x - ${x}, backrooms.me.z - ${z})`)) > 0.8, 'the visitor can walk in silence');
    const mouse = (type, px, buttons) => p.send('Input.dispatchMouseEvent', { type, x: px, y: 400, buttons, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', clickCount: 1 });
    await mouse('mousePressed', 600, 1);
    await mouse('mouseReleased', 600, 0);
    await mouse('mouseMoved', 700, 0);
    assert.equal(await p.run('backrooms.me.yaw'), yaw, 'a mouse that is not pressed leaves the view alone');
    await mouse('mousePressed', 600, 1);
    await mouse('mouseMoved', 700, 1);
    await mouse('mouseReleased', 700, 0);
    assert.ok(Math.abs((await p.run('backrooms.me.yaw')) - yaw) > 0.2, 'dragging turns it');
    assert.deepEqual(p.problems, []);
    await p.close();
  },
  async sound() {
    const p = await open({ before: EARS });
    await p.goto('#backrooms');
    await until('the scene', () => p.run('!!window.backrooms'));
    assert.equal(await p.run('!!window.ears'), false, 'silent until somebody steps in');
    await p.click('[data-act="go"]');
    await until('sound', () => p.run('window.ears?.ctx.state === "running"'));
    await p.place(42.6, 29.2, 41.4, 0.6, 30.7);
    await song(p);
    const near = await p.run('hear(700, 5000)');
    await p.place(2.3, 16.2, 12, 1.4, 9.5);
    await sleep(3000);
    const far = await p.run('hear(700, 5000)');
    const hum = await p.run('hear(80, 420)');
    assert.ok(hum > 0, 'the lights hum');
    assert.ok(near > far * 6, `the song is clear at home (${(near / far).toFixed(1)} times the treble)`);
    await p.key('Escape', 'Escape');
    await until('the menu', () => p.has('input[type="range"]'));
    await p.run(`(() => { const e = document.querySelector('input[type="range"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, '0'); e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await sleep(700);
    assert.ok((await p.run('hear(80, 5000, 500)')) < near * 1e-3, 'volume zero is silence');
    assert.equal(await p.run(`localStorage.getItem('backrooms_audio_volume')`), '0');
    await p.click('[data-act="leave"]');
    await gone(p);
    assert.equal(await p.run('ears.ctx.state'), 'closed', 'nothing keeps playing');
    assert.deepEqual(p.problems, []);
    await p.close();
  },
  async tv() {
    const p = await open({ before: EARS });
    await p.goto();
    await until('the portfolio', () => p.has('#contact'));
    await enter(p);
    await sleep(1500);
    const asked = () => p.requests.some((u) => /youtube|ytimg|googlevideo/.test(u));
    const screen = () => p.run(`(() => { const f = document.querySelector('[data-tv-screen]'); if (!f) return null; const r = f.getBoundingClientRect(); return { kind: document.querySelector('[data-tv]')?.dataset.tv, w: r.width, h: r.height, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, bar: document.querySelector('[data-act="leave-tv"]').getBoundingClientRect().top >= r.bottom - 1 }; })()`);
    const fits = (f, what) => { assert.ok(f.w >= 480 && f.h >= 270, `${what}: ${f.w} x ${f.h}`); assert.ok(f.inside, `${what}: inside the window`); assert.ok(f.bar, `${what}: nothing lies over the player`); };

    await standBy(p, 'home');
    await until('the hint', async () => /tivi/i.test(await p.text('[data-hint]')));
    assert.equal(asked(), false, 'no YouTube requests');
    await p.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyE', key: 'e' });
    for (let i = 0; i < 50; i++) { await sleep(33); await p.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyE', key: 'e', autoRepeat: true }); }
    await p.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyE', key: 'e' });
    assert.equal(await p.has('[data-tv]'), true, 'the television stays on while E is held down');
    const first = await until('the screen', screen);
    assert.equal(first.kind, 'standby', 'home television starts on standby');
    fits(first, 'at 1280 x 800');
    assert.equal(await p.run('!!document.pointerLockElement'), false, 'the mouse is free for the controls');
    await p.shot('50-home-tv');
    await p.click('[data-act="next"]');
    await until('note channel', async () => (await screen())?.kind === 'note');
    for (const label of ['1/3', '2/3', '3/3']) {
      await p.click('[data-act="next"]');
      await until(`tv photo ${label}`, async () => (await p.text('[data-tv-screen]')).includes(label));
      assert.equal(await p.run(`!!document.querySelector('[data-tv-screen] canvas')`), true, `home TV canvas renders ${label}`);
    }
    for (const [w, h] of [[700, 520], [1500, 700], [1000, 900]]) { await p.size(w, h); await sleep(500); fits(await screen(), `at ${w} x ${h}`); }
    await p.size(1280, 800);
    await p.key('KeyE', 'e');
    await until('the tv to close', async () => !(await p.has('[data-tv]')));
    await sleep(900);
    const z = await p.run('backrooms.me.z');
    await p.key('KeyS', 's', 500);
    assert.ok(Math.abs((await p.run('backrooms.me.z')) - z) > 0.3, 'free to walk again');

    await standBy(p, 'lost');
    await until('the hint', async () => /tivi/i.test(await p.text('[data-hint]')));
    await p.key('KeyE', 'e');
    assert.equal((await until('the screen', screen)).kind, 'snow', 'lost television starts on snow');
    await p.click('[data-act="next"]');
    await until('bars channel', async () => (await screen())?.kind === 'bars');
    await p.click('[data-act="next"]');
    await until('note channel', async () => (await screen())?.kind === 'note');
    assert.equal(asked(), false, 'still zero YouTube requests');
    await p.shot('51-lost-tv');
    await p.run('history.back()');
    await gone(p);
    assert.equal(await p.run('ears.ctx.state'), 'closed');
    assert.deepEqual(p.problems, []);
    await p.close();
  },
  async tvOnPhone() {
    const p = await open({ width: 390, height: 844, mobile: true });
    await enter(p);
    await sleep(1200);
    await standBy(p, 'home');
    await until('the button', () => p.has('[data-act="use"]'));
    // the title is part of the picture: its top is this far above the bottom of it (see lensFrag)
    for (const [w, h] of [[844, 390], [390, 844]]) {
      await p.size(w, h);
      await sleep(400);
      const [use, walk] = await p.run(`['use', 'walk'].map((a) => { const r = document.querySelector('[data-act="' + a + '"]').getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; })`);
      const title = h * (1 - 0.065 - 0.4 * Math.max(0.22, Math.min(0.4, Math.min(4 / 3, w / h) * 0.3)));
      assert.ok(use.bottom <= walk.top, `at ${w} x ${h} the two buttons lie on each other: ${JSON.stringify([use, walk])}`);
      assert.ok(use.bottom <= title, `at ${w} x ${h} the button hides the title, which begins at ${title.toFixed(0)}: ${JSON.stringify(use)}`);
    }
    await p.click('[data-act="use"]');
    const f = await until('the screen', () => p.run(`(() => { const r = document.querySelector('[data-tv-screen]')?.getBoundingClientRect(); return r && [r.width, r.height, r.left, r.right]; })()`));
    assert.ok(f[0] >= 370 && f[1] >= 200 && f[2] >= 0 && f[3] <= 390, `the screen fills the phone's width: ${f}`);
    await sleep(1000);
    await p.shot('52-phone-tv');
    await p.size(844, 390);
    await sleep(600);
    const [side, words, bar] = await p.run(`['[data-tv-screen]', '[data-tv] [role="status"]', '[data-act="leave-tv"]'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, w: r.width, h: r.height }; })`);
    await p.shot('53-phone-tv-sideways');
    assert.ok(side.top >= 0 && side.w >= 200 && side.h >= 200, `the screen is whole when the phone lies on its side: ${JSON.stringify(side)}`);
    assert.ok(words.top >= side.bottom - 1 && bar.top >= side.bottom - 1 && bar.bottom <= 390, `nothing lies over it: ${JSON.stringify([side, words, bar])}`);
    await p.size(390, 844);
    await p.click('[data-act="leave-tv"]');
    await sleep(1200);
    assert.equal(await p.run('!!document.pointerLockElement'), false, 'a phone has no mouse to take');
    const yaw = await p.run('backrooms.me.yaw');
    for (let i = 0; i <= 10; i++) { await p.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart', touchPoints: [{ x: 100 + i * 12, y: 300 }] }); await sleep(20); }
    await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.ok(Math.abs((await p.run('backrooms.me.yaw')) - yaw) > 0.3, 'a thumb still turns the view');
    await p.close();
  },
  async lyingDown() {
    for (const reduced of [false, true]) {
      const p = await open({ reduced, before: EARS });
      await p.goto();
      await until('the footer button', () => p.has('#contact button'));
      await p.run(`document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('#contact').scrollIntoView({ behavior: 'instant', block: 'end' })`);
      await sleep(300);
      const y = await p.run('scrollY');
      await p.click('#contact button');
      await until('the scene', () => p.run('!!window.backrooms'));
      await p.click('[data-act="go"]');
      await sleep(1200);
      await standBy(p, 'bed');
      await until('the hint', async () => /Nằm xuống/.test(await p.text('[data-hint]')));
      const t = Date.now();
      await p.key('KeyE', 'e');
      if (!reduced) { await sleep(3200); await p.shot('60-lying-down'); await sleep(1300); await p.shot('61-fading'); }
      await until('the portfolio', () => p.has('#contact'), 9000);
      const took = Date.now() - t;
      assert.ok(reduced ? took < 2500 : took > 3500, `took ${took} ms with reduced motion ${reduced}`);
      await gone(p);
      const after = await p.run('scrollY');
      const maxY = await p.run('document.documentElement.scrollHeight - innerHeight');
      assert.ok(Math.abs(after - y) < 8, `awake where the fall began (reduced=${reduced}, y=${y}, after=${after}, maxY=${maxY})`);
      assert.equal(await p.run('ears.ctx.state'), 'closed');
      assert.deepEqual(p.problems, []);
      await p.close();
    }
  },
  async lightsOut() {
    const p = await open();
    await enter(p);
    await sleep(1500);
    assert.equal(await p.run('backrooms.out'), 0, 'everything is lit on arrival');
    await p.walkTo(place.route.slice(1, 6));
    await until('the offices to go dark', () => p.run('backrooms.out > 28'), 15000);
    await sleep(700);
    // back where the corridor begins, facing the offices, first as they are and then with every lamp back on
    const face = (yaw) => p.run(`Object.assign(backrooms.me, { yaw: ${yaw}, look: ${yaw}, pitch: 0, tilt: 0 }); backrooms.settle()`);
    await p.run('backrooms.setTape(false)');
    await face(Math.PI / 2);
    await sleep(500);
    const dark = await p.look(220, 140); // only the opening at the end of the corridor
    await p.shot('80-dark-behind');
    await p.run('Object.assign(backrooms, { out: 0, furthest: -99, darken: () => {} }); backrooms.lampsGone.value = 0; backrooms.dark.gone.value = -10; backrooms.settle()');
    await sleep(500);
    const bright = await p.look(220, 140);
    assert.ok(dark.mean < bright.mean * 0.6, `behind the visitor it is dark: ${dark.mean.toFixed(0)} against ${bright.mean.toFixed(0)}`);
    assert.deepEqual(p.problems, []);
    await p.close();
    // the rented room keeps its light when every other lamp has gone out
    const q = await open();
    await enter(q);
    await sleep(1500);
    await q.place(43.1, 28.4, 41.9, 0.9, 30.7);
    await q.run('backrooms.settle()');
    await sleep(700);
    assert.equal(await q.run('backrooms.out === backrooms.lamps.length'), true, 'every lamp outside is out');
    const home = await q.look(700, 500);
    await q.run('Object.assign(backrooms, { darken: () => {} }); backrooms.dark.gone.value = -10; backrooms.settle()');
    await sleep(700);
    const before = await q.look(700, 500);
    assert.ok(Math.abs(home.mean / before.mean - 1) < 0.05, `the rented room does not change: ${home.mean.toFixed(1)} and ${before.mean.toFixed(1)}`);
    await q.close();
  },
  async someone() {
    const p = await open({ before: EARS, block: ['*clair-de-lune*'] });
    await enter(p);
    await sleep(1500);
    await p.place(43.5, 31.0, 43.03, 0.1, 31.62);
    await p.run('backrooms.settle()');
    await sleep(900);
    await p.shot('81-under-the-door');
    const light = await p.look(160, 120);
    assert.ok(light.r > light.b * 1.5 && light.contrast > 20, `warm light under the door: ${JSON.stringify(light)}`);
    const water = () => p.run('hear(300, 2500, 11000)');
    const near = await water();
    await p.place(39.1, 17, 42.6, 1.8, 27.6);
    await sleep(1500);
    const far = await water();
    assert.ok(near > far * 5, `the tap is heard at the door (${(near / far).toFixed(1)} times as loud as in the hall)`);
    assert.deepEqual(p.problems.filter((t) => !/ERR_BLOCKED|clair/.test(t)), []);
    await p.close();
  },
  async title() {
    const p = await open();
    await enter(p);
    await sleep(1500);
    const written = async () => (await p.run('backrooms.film.stampText')).split('\n')[0];
    assert.equal(await written(), '', 'no title in the offices');
    await standBy(p, 'home');
    await until('the title', async () => (await written()) === 'My very first home', 6000);
    assert.equal(await p.text('[data-title]'), 'My very first home', 'and for those who cannot see it');
    await sleep(400);
    await p.shot('82-title');
    await p.key('KeyE', 'e');
    await until('the player', () => p.has('[data-tv]'));
    assert.equal(await written(), '', 'not half hidden by a player');
    await p.key('KeyE', 'e');
    await until('the title again', async () => (await written()) === 'My very first home', 6000);
    await p.run('backrooms.setTape(false)');
    await sleep(400);
    assert.equal((await p.run('backrooms.film.stampText')).trim(), 'My very first home', 'it stays when the camcorder look is off, the date does not');
    await p.shot('83-title-without-tape');
    await p.close();
  },
  async frames() {
    const p = await open();
    await enter(p);
    await sleep(1500);
    await p.run('backrooms.setTape(false)');
    const look = async (f) => {
      const [x, y, z] = f.o.map((o, i) => o + (f.u[i] + f.v[i]) / 2);
      const n = [f.u[1] * f.v[2] - f.u[2] * f.v[1], 0, f.u[0] * f.v[1] - f.u[1] * f.v[0]], k = (Math.hypot(...f.u) * 1.1) / Math.hypot(...n);
      await p.place(x + n[0] * k, z + n[2] * k, x, y, z);
      await p.run('backrooms.settle()');
      await sleep(500);
      return p.look();
    };
    const row = place.frames.filter((f) => f.view && Math.abs(f.o[2] - 12.4) < 0.05).sort((a, b) => b.wrong - a.wrong);
    const first = await look(row[0]), last = await look(row[9]), mona = await look(place.frames.find((f) => f.art?.includes('mona')));
    await p.shot('70-mona-lisa');
    assert.ok(last.contrast > first.contrast * 1.5, `the marbles come clear: ${first.contrast.toFixed(1)} to ${last.contrast.toFixed(1)}`);
    assert.ok(mona.contrast > 12, `a painting hangs there: ${mona.contrast.toFixed(1)}`);
    const sealed = JSON.parse(readFileSync('public/backrooms/photos/list.json', 'utf8'));
    if (sealed.length > 0) {
      await until('sealed photos', () => sealed.every(({ file }) => p.requests.some((u) => u.endsWith(`/photos/${file}`))));
      await sleep(500);
      const office = await look(place.frames.find((f) => f.photo === 0));
      const wrong = await look(place.frames.find((f) => f.photo === 6));
      const family = await look(place.frames.find((f) => f.photo === 7));
      assert.ok(office.contrast > 12, `a sealed photo hangs in office: ${office.contrast.toFixed(1)}`);
      assert.ok(wrong.contrast > 12, `a sealed photo hangs in wrong: ${wrong.contrast.toFixed(1)}`);
      assert.ok(family.contrast > 12, `a sealed family photo hangs in wrong: ${family.contrast.toFixed(1)}`);
    }
    await p.run(`(async () => { const c = new OffscreenCanvas(60, 40), g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 60, 40); backrooms.hang([await createImageBitmap(c)]); })()`);
    const red = await look(place.frames.find((f) => f.photo === 0));
    assert.ok(red.r > red.g * 2.5, `a real photo takes the place of the remembered one: ${JSON.stringify(red)}`);
    assert.deepEqual(p.problems, []);
    await p.close();
  },
  async pictures() {
    if (!shots) return;
    const p = await open({ width: 1200, height: 900 });
    await p.goto('#backrooms');
    await until('the scene', () => p.run('!!window.backrooms'));
    await sleep(1200);
    await p.shot('00-menu');
    await p.click('[data-act="go"]');
    await sleep(1500);
    const views = {
      '11-offices': [2.3, 16.2, 12, 1.4, 9.5], '12-photo-wall': [18.6, 9.2, 22, 1.4, 12.4], '13-big-frame': [12.6, 9.6, 16.2, 1.2, 12.2], '14-corridor': [22.4, 8.9, 34, 1.3, 8.6], '15-first-frame': [5.3, 13.2, 4.7, 1.45, 11.3], '16-row': [18.4, 9.6, 22.4, 1.45, 12.4], '17-adam': [9.2, 12.9, 10, 2.45, 10.8], '18-bed': [14.2, 8.6, 14.4, 1.5, 6.8], '19-clearer': [22.9, 10.8, 23.2, 1.45, 12.4],
      '28-last-supper': [28.4, 8.3, 29, 1.35, 9.8], '29-athens': [30.4, 9.3, 30.8, 1.8, 7.6], '30-hunters': [39.4, 5.4, 40.6, 1.5, 2],
      '21-corridor': [25, 8.9, 33, 1.35, 8.5], '22-wrong-room': [33.6, 9, 41.5, 1.1, 7.4], '23-amps': [40, 5.6, 44.2, 1.3, 2.4], '24-bed': [39.4, 5.2, 37, 0.9, 2.1], '25-lost-tv': [38.3, 9.6, 36.2, 0.3, 12.3], '26-tiles': [36.4, 6.6, 39, 0.2, 10.6], '27-door': [41.6, 11.6, 45, 1.2, 10.2],
      '31-hall': [39.1, 15.4, 42.6, 1.8, 27.6], '34-room-behind': [39.1, 21, 39.1, 1.3, 14.3], '32-closer': [38.6, 21, 42.4, 1.5, 28], '33-door': [43.6, 24.4, 42.9, 1.4, 29],
      '41-inside': [43.2, 28, 42, 1.0, 30.9], '42-tv': [42.4, 29.1, 41.9, 0.8, 30.9], '43-passage': [43.35, 28.9, 43.4, 1.1, 32.2], '47-someone': [42.9, 29.0, 43.35, 0.2, 31.7], '48-looking-out': [42.6, 30.0, 43.2, 1.2, 27.5], '44-bed': [43.1, 30.3, 41, 0.5, 28.1], '45-box': [42.7, 29.5, 41.6, 0.05, 28.85], '46-loft': [42.6, 28.2, 41.2, 2.2, 30.4],
    };
    for (const [name, v] of Object.entries(views)) { await p.place(...v); await p.run('backrooms.settle()'); await sleep(900); await p.shot(name); }
    console.log('  mean frame', await p.run('backrooms.frame.toFixed(1)'), 'ms');
    assert.deepEqual(p.problems, []);
    await p.close();
  },
};

let failed = 0;
try {
  for (const [name, check] of Object.entries(checks)) {
    if (only && !only.split(',').includes(name)) continue;
    try { await check(); console.log('ok     ', name); } catch (e) { failed++; console.log('NOT OK ', name, '\n  ', e.message); }
  }
} finally {
  // Ask the browser to leave properly; killing only its first process would strand the others.
  const { webSocketDebuggerUrl } = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json());
  const ws = new WebSocket(webSocketDebuggerUrl);
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
  await Promise.race([new Promise((r) => browser.once('exit', r)), sleep(5000)]);
  browser.kill();
  await Promise.race([server.close(), sleep(2000)]);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system clears its own temp folder */ }
}
process.exit(failed ? 1 : 0);
