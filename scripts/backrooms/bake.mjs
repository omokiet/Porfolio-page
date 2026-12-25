// Bakes the light of the whole place and writes what the page needs into public/backrooms.
// Run it after changing place.mjs, shapes.mjs or anything in private/models:
//   node scripts/backrooms/bake.mjs [quality]      1 = final (minutes), 0.25 = quick look
// Needs Python with Pillow for the image files.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import * as THREE from 'three';
import { edgeFor, loadThing, placeMatrix, subdivide } from './models.mjs';
import * as P from './place.mjs';
import { frameParts, tubeParts } from './shapes.mjs';

const Q = Number(process.argv[2] ?? 1);
const OUT = join('public', 'backrooms');
const EMAX = 40; // brightest light the 8-bit files can hold
mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const python = (code, ...args) => execFileSync('python', ['-I', '-c', code, ...args], { stdio: ['ignore', 'inherit', 'inherit'] });

// ---------------------------------------------------------------- things, in world space
const V = { pos: [], nor: [], uv: [] };
const groups = new Map(); // texture + tint -> {tex, tint, index}
const images = [];
const thingTris = [];
const credits = new Map();
const screens = [];
const identity = new THREE.Matrix4();

function addPart(part, matrix, maxEdge) {
  const w = subdivide(part, matrix, maxEdge);
  const base = V.pos.length / 3;
  for (const k of ['pos', 'nor', 'uv']) for (const x of w[k]) V[k].push(x);
  let tex = part.tex ?? null;
  if (part.image) {
    let i = images.findIndex((b) => b.equals(part.image));
    if (i < 0) i = images.push(part.image) - 1;
    tex = `tex-${i}.jpg`;
  }
  const key = `${tex}|${part.tint.join()}|${part.glow}`;
  if (!groups.has(key)) groups.set(key, { tex, tint: part.tint, glow: part.glow, index: [] });
  const g = groups.get(key).index;
  for (const i of w.idx) { g.push(i + base); thingTris.push(i + base); }
}

const lamps = [];
P.things.forEach((t, i) => {
  const { parts, screen, credit, triangles } = loadThing(t);
  const m = placeMatrix(t);
  const edge = edgeFor(parts, m, triangles);
  for (const p of parts) addPart(p, m, edge);
  if (credit) credits.set(credit.source, credit);
  const s = P.screens.find((x) => x.thing === i);
  if (!s) return;
  if (!screen) throw new Error(`the thing behind screen "${s.id}" has no screen`);
  const at = (a, b, c = 0) => new THREE.Vector3(screen.x + a * screen.w, screen.y + b * screen.h, screen.z + c).applyMatrix4(m);
  const o = at(-0.5, -0.5), u = at(0.5, -0.5).sub(o), v = at(-0.5, 0.5).sub(o);
  screens.push({ id: s.id, o: o.toArray(), u: u.toArray(), v: v.toArray(), bulge: screen.bulge });
  lamps.push({ o: at(-0.5, -0.5, 0.04).toArray(), u: u.toArray(), v: v.toArray(), L: s.id === 'home' ? [2.2, 2.6, 3.4] : [4, 4.8, 6.4] });
});
for (const f of P.frames) if (!f.bare) for (const p of frameParts(f)) addPart(p, identity, 0.12);
for (const t of P.tubes) for (const p of tubeParts(t)) addPart(p, identity, 0.12);

const nDrawn = V.pos.length / 3; // everything after this is only traced, never sent to the page

// The giant marble throws a shadow but is drawn by the page itself.
const ghosts = [];
for (const m of P.marbles.filter((k) => k.r > 0.5)) {
  const g = new THREE.SphereGeometry(m.r, 28, 18).translate(m.x, m.y, m.z);
  const base = V.pos.length / 3;
  V.pos.push(...g.attributes.position.array); V.nor.push(...g.attributes.normal.array); V.uv.push(...new Array(g.attributes.uv.count * 2).fill(0));
  ghosts.push(...Array.from(g.index.array, (i) => i + base));
}

// Single points the page asks about: how much light falls on each marble and photo.
const firstProbe = V.pos.length / 3;
const probe = (p, n) => { V.pos.push(...p); V.nor.push(...n); V.uv.push(0, 0); return V.pos.length / 3 - 1; };
const marbleAt = P.marbles.map((m) => probe([m.x, m.y + m.r + 0.01, m.z], [0, 1, 0]));
const frameAt = P.frames.map(({ o, u, v }) => probe(o.map((k, i) => k + (u[i] + v[i]) / 2), new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize().toArray()));
const probes = { office: probe([12.6, 0.01, 9], [0, 1, 0]), hall: probe([39.1, 0.01, 19.4], [0, 1, 0]), home: probe([42.4, 0.05, 29.3], [0, 1, 0]) };
const nV = V.pos.length / 3;

// ---------------------------------------------------------------- lightmap charts
const mul = Math.sqrt(Q) * 1.2;
const charts = P.quads.map((q, i) => {
  const cap = (n) => Math.max(2, Math.min(1000, Math.round(n) + 1));
  return { i, w: cap(Math.hypot(...q.u) * q.d * mul), h: cap(Math.hypot(...q.v) * q.d * mul) };
});
const W = 1024;
let sx = 0, sy = 0, sh = 0;
for (const c of [...charts].sort((a, b) => b.h - a.h || b.w - a.w)) {
  if (sx + c.w > W) { sx = 0; sy += sh; sh = 0; }
  c.x = sx; c.y = sy; sx += c.w; sh = Math.max(sh, c.h);
}
const HT = Math.ceil((sy + sh) / 4) * 4;

const shared = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT));
const nQ = P.quads.length, v0 = nQ * 4;
const quadF = shared(Float32Array, nQ * 12), quadI = shared(Int32Array, nQ * 5);
const position = shared(Float32Array, (v0 + nV) * 3), vOwner = shared(Int32Array, v0 + nV).fill(-1), vProp = shared(Int32Array, v0 + nV);
const indices = [], pts = [];
P.quads.forEach((q, i) => {
  const n = new THREE.Vector3(...q.u).cross(new THREE.Vector3(...q.v)).normalize();
  const c = charts[i];
  quadF.set([...q.o, ...q.u, ...q.v, n.x, n.y, n.z], i * 12);
  quadI.set([c.x, c.y, c.w, c.h, q.m], i * 5);
  const corner = (a, b) => [0, 1, 2].map((k) => q.o[k] + q.u[k] * a + q.v[k] * b);
  position.set([...corner(0, 0), ...corner(1, 0), ...corner(1, 1), ...corner(0, 1)], i * 12);
  vOwner.fill(i, i * 4, i * 4 + 4);
  indices.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  const rays = Math.max(64, (q.d <= 6 ? 400 : q.d > 20 ? 144 : 196) * Math.min(1, Q * 1.2));
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const inset = (k, m) => Math.min(1 - 0.15 / m, Math.max(0.15 / m, k / (m - 1)));
    pts.push(...corner(inset(x, c.w), inset(y, c.h)), n.x, n.y, n.z, (c.y + y) * W + c.x + x, rays);
  }
});
position.set(V.pos, v0 * 3);
for (let i = 0; i < nV; i++) {
  vProp[v0 + i] = i;
  pts.push(V.pos[i * 3], V.pos[i * 3 + 1], V.pos[i * 3 + 2], V.nor[i * 3], V.nor[i * 3 + 1], V.nor[i * 3 + 2], -(i + 1), i >= firstProbe ? 400 : 64);
}
for (const i of thingTris) indices.push(v0 + i);
for (const i of ghosts) indices.push(v0 + i);
const points = shared(Float64Array, pts.length); points.set(pts);
const index = shared(Uint32Array, indices.length); index.set(indices);
const nPts = pts.length / 8;
log(`${nQ} surfaces, ${thingTris.length / 3} triangles of things, lightmap ${W}x${HT}, ${nPts} points`);

// ---------------------------------------------------------------- trace
const lmOut = shared(Float32Array, W * HT * 3), lmPrev = shared(Float32Array, W * HT * 3);
const vtxOut = shared(Float32Array, nV * 3), vtxPrev = shared(Float32Array, nV * 3);
const valid = shared(Uint8Array, W * HT).fill(1);
const emit = [...P.emitters, ...lamps].map((e) => {
  const c = new THREE.Vector3(...e.u).cross(new THREE.Vector3(...e.v));
  const area = c.length();
  c.normalize();
  if (e.face && c.dot(new THREE.Vector3(...e.face)) < 0) c.negate();
  return { ...e, area, n: c.toArray(), fine: e.only === 'home' && area > 0.5, cut2: Math.min(900, Math.max(36, area * Math.max(...e.L) * 60)) };
});
const shareData = { position, index, vOwner, vProp, quadF, quadI, albedo: Object.values(P.ALBEDO).flat(), propAlbedo: [0.3, 0.27, 0.22], emit, home: P.home, W, lmOut, lmPrev, vtxOut, vtxPrev, valid, points };
const workers = await Promise.all(Array.from({ length: Math.max(2, cpus().length - 3) }, () => new Promise((ready, fail) => {
  const w = new Worker(new URL('./bake-worker.mjs', import.meta.url), { workerData: shareData });
  w.once('message', () => ready(w));
  w.once('error', fail);
})));
const pass = (n) => new Promise((resolve) => {
  let at = 0, live = workers.length;
  for (const w of workers) {
    const feed = () => {
      if (at < nPts) { const from = at; at = Math.min(nPts, at + 1500); w.postMessage({ pass: n, from, to: at }); return; }
      w.off('message', feed);
      if (--live === 0) resolve();
    };
    w.on('message', feed);
    feed();
  }
});
await pass(0);
const direct = Float32Array.from(lmOut), directV = Float32Array.from(vtxOut);
lmPrev.set(direct); vtxPrev.set(directV);
log('lamps done');
for (let b = 1; b <= (Q >= 0.6 ? 4 : 2); b++) {
  await pass(b);
  for (let i = 0; i < lmPrev.length; i++) lmPrev[i] = direct[i] + lmOut[i];
  for (let i = 0; i < vtxPrev.length; i++) vtxPrev[i] = directV[i] + vtxOut[i];
  log('bounce', b, 'done');
}
for (const w of workers) w.terminate();

// ---------------------------------------------------------------- tidy the lightmap
// Bounced light is smoothed; texels buried inside a wall borrow from their nearest good neighbour.
const final = new Float32Array(W * HT * 3);
for (const c of charts) {
  const at = (x, y) => (c.y + y) * W + c.x + x;
  const fine = P.quads[c.i].d > 20, R = fine ? 6 : 2, spread = fine ? 20 : 2.4;
  let holes = [];
  const ok = new Uint8Array(c.w * c.h);
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const o = at(x, y);
    if (!valid[o]) { holes.push([x, y]); continue; }
    ok[y * c.w + x] = 1;
    let w = 0; const s = [0, 0, 0];
    for (let j = Math.max(-R, -y); j <= Math.min(R, c.h - 1 - y); j++) for (let i = Math.max(-R, -x); i <= Math.min(R, c.w - 1 - x); i++) {
      const n = at(x + i, y + j);
      if (!valid[n]) continue;
      const k = Math.exp(-(i * i + j * j) / spread);
      w += k; for (let q = 0; q < 3; q++) s[q] += k * lmOut[n * 3 + q];
    }
    for (let q = 0; q < 3; q++) final[o * 3 + q] = direct[o * 3 + q] + s[q] / w;
  }
  for (let round = 0; round < 6 && holes.length; round++) {
    const next = [], filled = [];
    for (const [x, y] of holes) {
      let n = 0; const s = [0, 0, 0];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const X = x + i, Y = y + j;
        if (X < 0 || Y < 0 || X >= c.w || Y >= c.h || !ok[Y * c.w + X]) continue;
        n++; for (let q = 0; q < 3; q++) s[q] += final[at(X, Y) * 3 + q];
      }
      if (n) { for (let q = 0; q < 3; q++) final[at(x, y) * 3 + q] = s[q] / n; filled.push([x, y]); } else next.push([x, y]);
    }
    for (const [x, y] of filled) ok[y * c.w + x] = 1;
    holes = next;
  }
}

// ---------------------------------------------------------------- write
const encode = (v) => Math.pow(Math.min(1, Math.max(0, v) / EMAX), 0.25) * 255; // most of the 8 bits go to the dark
const raw = Buffer.alloc(W * HT * 3);
for (let i = 0; i < raw.length; i++) raw[i] = Math.max(0, Math.min(255, Math.floor(encode(final[i]) + Math.random())));
const tmp = join(tmpdir(), `backrooms-lightmap-${process.pid}.raw`);
writeFileSync(tmp, raw);
python('import sys\nfrom PIL import Image\nw,h=int(sys.argv[2]),int(sys.argv[3])\nImage.frombytes("RGB",(w,h),open(sys.argv[1],"rb").read()).save(sys.argv[4],optimize=True)', tmp, String(W), String(HT), join(OUT, 'lightmap.png'));
rmSync(tmp);
for (const f of readdirSync(OUT)) if (/^tex-\d+\.jpg$/.test(f)) rmSync(join(OUT, f));
images.forEach((b, i) => {
  const src = join(tmpdir(), `backrooms-tex-${process.pid}-${i}`);
  writeFileSync(src, b);
  python('import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nim.thumbnail((768,768),Image.LANCZOS)\nim.save(sys.argv[2],quality=84,optimize=True)', src, join(OUT, `tex-${i}.jpg`));
  rmSync(src);
});

const chunks = [];
let offset = 0;
const push = (arr) => {
  const pad = (4 - (offset % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  const at = offset;
  chunks.push(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength));
  offset += arr.byteLength;
  return [at, arr.length];
};
const lightOf = (i) => [0, 1, 2].map((q) => directV[i * 3 + q] + vtxOut[i * 3 + q]);
const world = {
  position: push(position.slice(0, nQ * 12)),
  info: push(Float32Array.from(charts.flatMap((c) => {
    const u0 = (c.x + 0.5) / W, u1 = (c.x + c.w - 0.5) / W, a = (c.y + 0.5) / HT, b = (c.y + c.h - 0.5) / HT, m = P.quads[c.i].m;
    return [u0, a, m, u1, a, m, u1, b, m, u0, b, m];
  }))),
  normal: push(Int8Array.from(charts.flatMap((c) => Array.from({ length: 4 }, () => [quadF[c.i * 12 + 9] * 127, quadF[c.i * 12 + 10] * 127, quadF[c.i * 12 + 11] * 127, 0]).flat()))),
  index: push(Uint32Array.from(indices.slice(0, nQ * 6))),
};
const props = {
  position: push(Float32Array.from(V.pos.slice(0, nDrawn * 3))),
  uv: push(Float32Array.from(V.uv.slice(0, nDrawn * 2))),
  irr: push(Uint8Array.from({ length: nDrawn * 4 }, (_, k) => (k % 4 === 3 ? 0 : Math.round(encode(directV[(k >> 2) * 3 + (k % 4)] + vtxOut[(k >> 2) * 3 + (k % 4)]))))),
  groups: [...groups.values()].map((g) => ({ tex: g.tex, tint: g.tint, glow: g.glow, index: push(Uint32Array.from(g.index)) })),
};
const short = (v) => (Array.isArray(v) ? v.map(short) : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
const tidy = (list) => list.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, short(v)])));
writeFileSync(join(OUT, 'geometry.bin'), Buffer.concat(chunks));
// Sizes let the page show honest progress; the version keeps a browser from mixing two bakes.
const files = Object.fromEntries(['geometry.bin', 'lightmap.png', ...images.map((_, i) => `tex-${i}.jpg`), ...P.frames.flatMap((f) => f.art ?? [])].map((f) => [f, readFileSync(join(OUT, f))]));
const version = Object.values(files).reduce((h, b) => h.update(b), createHash('sha1')).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'scene.json'), JSON.stringify({
  version, files: Object.fromEntries(Object.entries(files).map(([f, b]) => [f, b.length])), emax: EMAX, world, props, screens: tidy(screens),
  marbles: tidy(P.marbles.map((m, i) => ({ ...m, light: lightOf(marbleAt[i]) }))),
  frames: tidy(P.frames.map((f, i) => ({ ...f, light: lightOf(frameAt[i]) }))),
  panels: tidy(P.panels), tubes: tidy(P.tubes), sky: P.sky, leak: P.leak, solids: P.solids, zones: P.zones, route: P.route, years: P.years, uses: P.uses,
  spawn: P.spawn, someone: P.someone, bed: P.bed, home: P.home, credits: [...credits.values(), ...P.thanks],
  probes: Object.fromEntries(Object.entries(probes).map(([k, i]) => [k, short(lightOf(i)[1])])),
}));
log('light on the floor', JSON.stringify(Object.fromEntries(Object.entries(probes).map(([k, i]) => [k, lightOf(i).map((x) => +x.toFixed(3))]))));
log(`done: geometry ${(offset / 1048576).toFixed(2)} MB, ${images.length} model textures`);
