// The whole place as data: walls, lights, things, marbles, photo frames and the way through.
// Metres, y up, z grows south. bake.mjs turns this into light and geometry for the page.

export const M = {
  WALL: 0, CARPET: 1, CEIL: 2, TALLWALL: 3, HOME: 4, TILE: 5, PLASTIC: 6, PANEL_OFF: 7, IRON: 8, WOOD: 9, DOOR: 10, BREEZE: 11,
};

// Average reflectance per material (linear), used for bounced light.
export const ALBEDO = {
  [M.WALL]: [0.6, 0.51, 0.24],
  [M.CARPET]: [0.3, 0.235, 0.105],
  [M.CEIL]: [0.62, 0.57, 0.4],
  [M.TALLWALL]: [0.6, 0.51, 0.24],
  [M.HOME]: [0.3, 0.5, 0.45],
  [M.TILE]: [0.46, 0.35, 0.2],
  [M.PLASTIC]: [0.6, 0.56, 0.44],
  [M.PANEL_OFF]: [0.4, 0.38, 0.3],
  [M.IRON]: [0.16, 0.24, 0.23],
  [M.WOOD]: [0.24, 0.14, 0.07],
  [M.DOOR]: [0.32, 0.4, 0.44],
  [M.BREEZE]: [0.5, 0.5, 0.46],
};

const H = 2.8; // office ceiling
const HALL_H = 8;
const deg = Math.PI / 180;

export const quads = []; // {m, o, u, v, d}: a rectangle, u x v points out, d = light samples per metre
export const solids = []; // what a visitor bumps into, in plan view
export const emitters = []; // {o, u, v, L, only?}
export const panels = []; // ceiling lights that are on: {x, y, z, level}
export const tubes = []; // bare fluorescent tubes: {a, b, level}
export const things = []; // {slot | shape, pos, rot, scale?, args?, home?}
export const frames = []; // {o, u, v, photo, bare?}: photo -1 stays empty
export const screens = []; // {id, thing}: index into `things`

const quad = (m, o, u, v, d = 10) => quads.push({ m, o, u, v, d });
const solid = (...r) => solids.push(r);

// Axis-aligned box. `faces` picks which sides exist: N(-z) S(+z) W(-x) E(+x) T B
function box(x0, x1, y0, y1, z0, z1, m, { faces = 'NSWE', d = 10, hard = true, mats = {} } = {}) {
  const w = x1 - x0, h = y1 - y0, l = z1 - z0;
  const mat = (f) => mats[f] ?? m;
  if (faces.includes('N')) quad(mat('N'), [x1, y0, z0], [-w, 0, 0], [0, h, 0], d);
  if (faces.includes('S')) quad(mat('S'), [x0, y0, z1], [w, 0, 0], [0, h, 0], d);
  if (faces.includes('W')) quad(mat('W'), [x0, y0, z0], [0, 0, l], [0, h, 0], d);
  if (faces.includes('E')) quad(mat('E'), [x1, y0, z1], [0, 0, -l], [0, h, 0], d);
  if (faces.includes('T')) quad(mat('T'), [x0, y1, z1], [w, 0, 0], [0, 0, -l], d);
  if (faces.includes('B')) quad(mat('B'), [x0, y0, z0], [w, 0, 0], [0, 0, l], d);
  if (hard && y0 < 1.6 && y1 > 0.35) solid(x0, x1, z0, z1);
}
const floor = (x0, x1, z0, z1, m, y = 0, d = 10) => quad(m, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], d);
const ceil = (x0, x1, z0, z1, m, y, d = 8) => quad(m, [x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], d);

// A wall along x or z with doorways cut out of it. gaps: [from, to, lintel height]
function wall(axis, from, to, t0, t1, h, gaps = [], { m = M.WALL, d = 10 } = {}) {
  const put = (a, b, y0, faces, hard) => (axis === 'x' ? box(a, b, y0, h, t0, t1, m, { faces, hard, d }) : box(t0, t1, y0, h, a, b, m, { faces, hard, d }));
  let at = from;
  for (const [a, b, lintel] of gaps) {
    if (a > at) put(at, a, 0, 'NSWE', true);
    if (lintel < h) put(a, b, lintel, axis === 'x' ? 'NSB' : 'WEB', false);
    at = b;
  }
  if (at < to) put(at, to, 0, 'NSWE', true);
}

// ================================================================ 1. The offices: now, and wrong about it
floor(0, 24, 0, 18, M.CARPET);
ceil(0, 24, 0, 18, M.CEIL, H);
wall('x', -0.3, 24.3, -0.3, 0, H);
wall('x', -0.3, 24.3, 18, 18.3, H);
wall('z', 0, 18, -0.3, 0, H);
wall('z', 0, 18, 24, 24.3, H, [[7.6, 9.8, 2.25]]);
wall('z', 0, 11, 6.6, 6.9, H, [[4.6, 6.6, H]]);
wall('x', 2.6, 6.9, 11, 11.3, H);
wall('x', 9.4, 16.2, 13.6, 13.9, H, [[11.6, 13, 2.25]]);
wall('z', 10.6, 13.9, 16.2, 16.5, H);
wall('z', 0, 3.4, 12.6, 12.9, H);
wall('x', 17.6, 24, 5.6, 5.9, H, [[19.2, 20.6, 2.25]]);
wall('z', 13.9, 18, 20.4, 20.7, H, [[15.2, 16.8, H]]);
wall('x', 18.6, 24, 12.4, 12.7, H);
for (const [x, z] of [[10, 6.4], [10, 10.4], [14.4, 6.4], [3.4, 6.2], [15.4, 16.2]]) {
  box(x - 0.38, x + 0.38, 0, H, z - 0.38, z + 0.38, M.WALL);
}

// ================================================================ 2. The corridor and the room that gets it wrong
floor(24, 33, 7.6, 9.8, M.CARPET);
ceil(24, 33, 7.6, 9.8, M.CEIL, H);
wall('x', 24.3, 33, 7.3, 7.6, H);
wall('x', 24.3, 33, 9.8, 10.1, H);
floor(33, 45, 2, 14.3, M.CARPET, 0, 13);
ceil(33, 45, 2, 14.3, M.CEIL, H);
wall('x', 32.7, 45.3, 1.7, 2, H);
wall('z', 2, 14, 32.7, 33, H, [[7.6, 9.8, 2.25]]);
wall('z', 2, 14, 45, 45.3, H);
wall('x', 32.7, 45.3, 14, 14.3, H, [[38, 40.2, 2.25]]);
export const leak = { x: 38.2, z: 9.6, r: 3.1 }; // where the tiles of the rented room show through the carpet

// ================================================================ 3. The hall at the bottom
const tall = (d) => ({ m: M.TALLWALL, d });
floor(25, 62, 14.3, 19.5, M.CARPET, 0, 5);
floor(25, 36, 19.5, 27.44, M.CARPET, 0, 5);
floor(36, 50, 19.5, 27.44, M.CARPET, 0, 19); // the carpet at the door carries sharper light
floor(50, 62, 19.5, 27.44, M.CARPET, 0, 5);
floor(25, 62, 27.44, 52, M.CARPET, 0, 5);
ceil(25, 62, 14.3, 52, M.CEIL, HALL_H, 1.5);
wall('x', 25, 62, 14.3, 14.6, HALL_H, [[38, 40.2, 2.25]], tall(4));
wall('x', 25, 62, 52, 52.3, HALL_H, [], tall(3));
wall('z', 14.3, 52, 24.7, 25, HALL_H, [], tall(3));
wall('z', 14.3, 52, 62, 62.3, HALL_H, [], tall(3));
for (const [x, z] of [[30, 22], [36, 20.6], [48, 21.4], [56, 24], [30, 33], [35.4, 37], [49.4, 32.6], [57, 38], [41, 43.6], [50, 45]]) {
  box(x - 0.55, x + 0.55, 0, HALL_H, z - 0.55, z + 0.55, M.TALLWALL, { d: 4 });
}

// ================================================================ 4. The rented room: the one place that is right
const R = { x0: 40.2, x1: 43.8, z0: 27.6, z1: 32.2, h: 3.6, t: 0.16, y: 0.03 };
const LOFT = { z: 29.75, y: 2.05 };
const DOOR = { x0: 42.25, mid: 42.87, x1: 43.65, top: 2.15, over: 2.5 };
const HOLE = { x0: 43.1, x1: 43.7, y0: 1.2, y1: 1.8 };
{
  const d = 30, { x0, x1, z0, z1, h, t } = R;
  const inward = (f) => ({ d, mats: Object.fromEntries([...`${f}TB`].map((k) => [k, M.HOME])) });
  floor(x0, x1, z0, z1, M.TILE, R.y, d);
  // front wall: door, and barred light above it
  box(x0 - t, DOOR.x0, 0, h, z0 - t, z0, M.WALL, { ...inward('SE'), faces: 'NSWET' });
  box(DOOR.x0, DOOR.x1, DOOR.over + 0.05, h, z0 - t, z0, M.WALL, { ...inward('S'), faces: 'NSBT', hard: false });
  box(DOOR.x1, x1 + t, 0, h, z0 - t, z0, M.WALL, { ...inward('SW'), faces: 'NSWET' });
  // back wall with a patch of breeze blocks at the end of the passage
  box(x0 - t, HOLE.x0, 0, h, z1, z1 + t, M.WALL, { ...inward('NE'), faces: 'NSWET' });
  box(HOLE.x0, HOLE.x1, 0, HOLE.y0, z1, z1 + t, M.WALL, { ...inward('N'), faces: 'NST' });
  box(HOLE.x0, HOLE.x1, HOLE.y1, h, z1, z1 + t, M.WALL, { ...inward('N'), faces: 'NSBT', hard: false });
  box(HOLE.x1, x1 + t, 0, h, z1, z1 + t, M.WALL, { ...inward('NW'), faces: 'NSWET' });
  // side walls
  box(x0 - t, x0, 0, h, z0, z1, M.WALL, { ...inward('E'), faces: 'WET' });
  box(x1, x1 + t, 0, h, z0, z1, M.WALL, { ...inward('W'), faces: 'WET' });
  // the wall behind the television, the toilet behind that, its door shut
  box(x0, 43, 0, LOFT.y, 30.9, 31, M.HOME, { d, faces: 'NE' });
  box(42.92, 43, 0, LOFT.y, 31, z1, M.HOME, { d, faces: 'E' });
  box(43, 43.025, R.y, 1.86, 31.28, 31.96, M.DOOR, { d, faces: 'NSET', hard: false });
  // the loft
  box(x0, x1, LOFT.y, LOFT.y + 0.08, LOFT.z, z1, M.WOOD, { d: 16, faces: 'BT', hard: false });
  box(x0, x1, LOFT.y - 0.09, LOFT.y + 0.1, LOFT.z - 0.035, LOFT.z, M.WOOD, { d, faces: 'NSTB', hard: false });
  for (const x of [41.1, 42.3]) box(x - 0.035, x + 0.035, LOFT.y - 0.09, LOFT.y, LOFT.z, 30.9, M.WOOD, { d, faces: 'WEB', hard: false });
  for (const y of [2.36, 2.62]) box(40.86, x1, y, y + 0.035, LOFT.z - 0.03, LOFT.z, M.WOOD, { d, faces: 'NSTB', hard: false });
  for (const x of [40.86, 41.6, 42.35, 43.1, 43.76]) box(x, x + 0.04, 2.15, 2.62, LOFT.z - 0.03, LOFT.z, M.WOOD, { d, faces: 'NSWE', hard: false });
  // the low shelf
  box(40.95, 42.78, R.y, 0.5, 30.42, 30.9, M.WOOD, { d, faces: 'NWET' });
}

// An iron door leaf: a sheet below, bars above. `z` is its middle; it lies along x.
function ironLeaf(x0, x1, z, y0, y1, d = 26) {
  const t = 0.022, o = { d, faces: 'NSWETB', hard: false };
  const bar = (a, b, c, e) => box(a, b, c, e, z - t / 2, z + t / 2, M.IRON, o);
  bar(x0, x0 + 0.035, y0, y1); bar(x1 - 0.035, x1, y0, y1);
  bar(x0, x1, y0, y0 + 0.04); bar(x0, x1, y1 - 0.04, y1);
  const split = y0 + (y1 - y0) * 0.44;
  box(x0, x1, y0, split, z - 0.006, z + 0.006, M.IRON, { ...o, faces: 'NS' });
  bar(x0, x1, split - 0.02, split + 0.02);
  bar(x0, x1, (split + y1) / 2 - 0.012, (split + y1) / 2 + 0.012);
  const n = Math.round((x1 - x0) / 0.1);
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    box(x - 0.009, x + 0.009, split, y1, z - 0.009, z + 0.009, M.IRON, { ...o, faces: 'NSWE' });
  }
}
{
  const z = R.z0 - 0.08;
  ironLeaf(DOOR.x0, DOOR.mid, z, R.y, DOOR.top);
  solid(DOOR.x0, DOOR.mid, z - 0.04, z + 0.04);
  box(DOOR.x0, DOOR.x1, DOOR.top, DOOR.top + 0.05, z - 0.03, z + 0.03, M.IRON, { d: 26, faces: 'NSTB', hard: false });
  box(DOOR.x0, DOOR.x1, DOOR.over, DOOR.over + 0.05, z - 0.03, z + 0.03, M.IRON, { d: 26, faces: 'NSTB', hard: false });
  for (let x = DOOR.x0 + 0.1; x < DOOR.x1 - 0.02; x += 0.1) box(x - 0.009, x + 0.009, DOOR.top + 0.05, DOOR.over, z - 0.009, z + 0.009, M.IRON, { d: 26, faces: 'NSWE', hard: false });
  // the open leaf, folded back against the side wall
  box(43.68, 43.7, R.y, DOOR.top, R.z0 + 0.02, R.z0 + 0.66, M.IRON, { d: 26, faces: 'NSWET', hard: false });
  // the same door again in the wrong room, shut on nothing but wallpaper
  things.push({ shape: 'ironDoor', pos: [44.97, 0, 10.2], rot: [0, -90 * deg, 0] });
  // breeze blocks
  const zb = R.z1 + 0.08, s = 0.2, r = 0.017, o = { d: 40, faces: 'NSWETB', hard: false };
  const put = (a, b, c, e) => box(a, b, c, e, zb - 0.04, zb + 0.04, M.BREEZE, o);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = HOLE.x0 + i * s, y = HOLE.y0 + j * s, c = s / 2;
    put(x, x + s, y, y + r); put(x, x + s, y + s - r, y + s); put(x, x + r, y + r, y + s - r); put(x + s - r, x + s, y + r, y + s - r);
    put(x + r, x + c - 0.035, y + c - r / 2, y + c + r / 2); put(x + c + 0.035, x + s - r, y + c - r / 2, y + c + r / 2);
    put(x + c - r / 2, x + c + r / 2, y + r, y + c - 0.035); put(x + c - r / 2, x + c + r / 2, y + c + 0.035, y + s - r);
    put(x + c - 0.035, x + c + 0.035, y + c - 0.035, y + c + 0.035);
  }
}

// Little ivory outlets. One of them is nowhere near where an outlet should be.
for (const [x, y, z, f] of [[6.55, 0.32, 9.2, 'W'], [12.95, 0.32, 1.6, 'E'], [11, 0.32, 13.55, 'N'], [23.95, 0.32, 3, 'W'], [28.6, 2.35, 7.65, 'S'], [42.86, 0.98, 30.87, 'N']]) {
  const a = 0.036, b = 0.052, t = 0.01, o = { d: 60, faces: 'NSWETB', hard: false };
  if (f === 'W' || f === 'E') box(x - t, x + t, y - b, y + b, z - a, z + a, M.PLASTIC, o);
  else box(x - a, x + a, y - b, y + b, z - t, z + t, M.PLASTIC, o);
}

// ================================================================ lights
const WARM = [1.0, 0.965, 0.79];
function panel(x, z, level, y = H) {
  const w = 0.6, l = 1.2;
  if (level > 0) {
    panels.push({ x, y, z, level });
    emitters.push({ o: [x - w / 2, y - 0.01, z - l / 2], u: [w, 0, 0], v: [0, 0, l], L: WARM.map((c) => c * 7 * level) });
  } else ceil(x - w / 2, x + w / 2, z - l / 2, z + l / 2, M.PANEL_OFF, y - 0.01, 8);
}
// Dead panels are chosen by hand so the light thins out toward the corridor.
const dead = new Set(['0,0', '1,4', '2,2', '3,0', '3,5', '4,3', '5,1', '5,4', '5,5', '6,0', '6,2', '6,5', '7,1', '7,4', '7,5', '2,5']);
for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
  const aside = i === 1 && j === 3 ? 0.6 : 0; // or a wall leaves a sliver of this one in the first thing a visitor sees
  panel(1.5 + i * 3, 1.8 + j * 3 - aside, dead.has(`${i},${j}`) ? 0 : 1);
}
for (const [x, z, k] of [[26.7, 9, 0], [30.3, 9, 0.55], [35.1, 4.8, 0.9], [38.7, 4.8, 1], [42.9, 4.8, 0.7], [35.1, 10.8, 0], [38.7, 10.8, 0.8], [42.9, 10.8, 0.9]]) panel(x, z, k);
for (const [x, z, k] of [[27.3, 46.8, 0.5], [57.3, 27, 0.4], [33.3, 28.8, 0.26], [51.3, 19.2, 0.22], [45.3, 48, 0.35], [28.5, 17.4, 0.1], [58.5, 48, 0.3]]) panel(x, z, k, HALL_H);

// A tube runs from a to b on a wall; `face` is the way it shines.
function tube(a, b, face, level) {
  tubes.push({ a, b, level });
  const along = b.map((v, i) => v - a[i]);
  const side = [face[1] * along[2] - face[2] * along[1], face[2] * along[0] - face[0] * along[2], face[0] * along[1] - face[1] * along[0]];
  const len = Math.hypot(...side), wide = side.map((v) => (v / len) * 0.05);
  emitters.push({ o: a.map((v, i) => v + face[i] * 0.02 - wide[i] / 2), u: along, v: wide, L: [52, 57, 50].map((c) => c * level), face });
}
tube([R.x0 + 0.04, 2.42, 28.25], [R.x0 + 0.04, 2.42, 29.45], [1, 0, 0], 2.3);
tube([33.03, 0.3, 12.7], [33.03, 1.5, 12.7], [1, 0, 0], 0.22); // the same tube, standing up

// Daybreak behind the breeze blocks: a hard little source for the pattern, a soft one for the glow.
emitters.push({ o: [43.36, 2.72, R.z1 + 1.72], u: [0.09, 0, 0], v: [0, 0.09, 0], L: [7500, 11500, 17500], only: 'home', face: [0, 0, -1] });
emitters.push({ o: [HOLE.x0 - 0.2, HOLE.y0 - 0.2, R.z1 + 0.5], u: [1, 0, 0], v: [0, 1, 0], L: [2.2, 3.4, 5.2], only: 'home', face: [0, 0, -1] });
export const sky = { o: [HOLE.x1 + 0.6, HOLE.y0 - 0.5, R.z1 + 0.45], u: [-1.8, 0, 0], v: [0, 1.6, 0] };
// What leaks out of the room through the bars, onto the carpet of the hall.
emitters.push({ o: [42.55, 2.02, 29.2], u: [0.045, 0, 0], v: [0, 0.045, 0], L: [9800, 9900, 7800], only: 'hall', face: [0, 0, -1] });

// ================================================================ things
const put = (what, pos, rot = [0, 0, 0], more = {}) => things.push({ ...what, pos, rot, ...more }) - 1;
// the rented room
put({ shape: 'ladder' }, [40.54, R.y, 29.12], [0, 0, 0], { args: [2.55, 0.62] });
put({ slot: 'bed' }, [41.2, R.y, 28.1], [0, 0, 0]);
put({ shape: 'pillow' }, [40.45, R.y + 0.27, 28.1], [0, 4 * deg, 0]);
put({ slot: 'amp' }, [41.4, 0.5, 30.66], [0, 180 * deg, 0]);
put({ slot: 'deck' }, [41.4, 0.6, 30.62], [0, 180 * deg, 0]);
screens.push({ id: 'home', thing: put({ slot: 'tv' }, [42.1, 0.5, 30.66], [0, 180 * deg, 0]) });
put({ shape: 'speaker' }, [41.14, 1.3, 30.79], [0, 180 * deg, 0]);
put({ shape: 'speaker' }, [42.6, 1.3, 30.79], [0, 180 * deg, 0]);
put({ shape: 'marbleBox' }, [41.62, R.y, 28.86], [0, 14 * deg, 0]);
solid(40.2, 42.18, 27.76, 28.44);
solid(40.3, 40.76, 29.1, 29.75);
// the same things, remembered wrong
put({ slot: 'bed' }, [37.5, 0.34, 2.06], [0, 17 * deg, 0]);
put({ shape: 'ladder' }, [34.7, 0, 4.7], [0, 0, 0], { args: [3.3, 0.8] });
['aadaaadaadaa', 'daaadaadaaaa'].forEach((pile, i) => {
  let y = 0;
  [...pile].forEach((kind, j) => {
    const [slot, high] = { a: ['amp', 0.101], d: ['deck', 0.155] }[kind];
    put({ slot, rough: true }, [43.58 + i * 0.93, y, 2.45 + ((i * 7 + j * 5) % 4) * 0.04], [0, (((i * 5 + j * 3) % 5) - 2) * 1.8 * deg, 0], { scale: 2 });
    y += high * 2;
  });
});
screens.push({ id: 'lost', thing: put({ slot: 'woodenTv' }, [36.3, -0.02, 12.1], [0, 146 * deg, 0]) });
put({ shape: 'speaker' }, [33.9, 2.42, 13.8], [0, 160 * deg, 0], { scale: 1.9 });
solid(36.55, 38.5, 2, 2.75);
solid(34.45, 34.95, 4.65, 5.55);
solid(43.05, 45, 2, 2.95);
solid(36.05, 36.55, 11.85, 12.35);

// ================================================================ marbles
export const trail = [
  [4.9, 13.6, 0.046, 0.55], [10.9, 11.7, 0.044, 0.98], [15.6, 9.6, 0.041, 0.4], [22.6, 9, 0.04, 0.6], [30.2, 8.2, 0.037, 0.52],
  [35.4, 9.5, 0.035, 0.45], [39, 12, 0.032, 0.0], [39.4, 16.6, 0.03, 0.58], [41.3, 21.4, 0.028, 0.5], [43.05, 25.6, 0.024, 0.35],
  [43.08, 28.5, 0.013, 0.6], [42.1, 28.98, 0.009, 0.98],
].map(([x, z, r, hue]) => ({ x, y: (z > R.z0 && x > R.x0 && x < R.x1 ? R.y : 0) + r, z, r, hue }));
const giant = { x: 41.7, y: 0.78, z: 8.1, r: 0.8, hue: 0.56 };
solid(giant.x - 0.66, giant.x + 0.66, giant.z - 0.66, giant.z + 0.66);
const inBox = [];
for (let i = 0; i < 42; i++) {
  const row = Math.floor(i / 7), a = -14 * deg, r = 0.0085;
  const lx = ((i % 7) - 3) * 0.0245 + (row % 2) * 0.011, lz = (row % 4 - 1.5) * 0.031 + ((i * 37) % 5) * 0.002;
  inBox.push({
    x: 41.62 + lx * Math.cos(a) - lz * Math.sin(a), y: R.y + 0.006 + r + (row > 3 ? 0.014 : 0), z: 28.86 + lx * Math.sin(a) + lz * Math.cos(a), r, hue: (i * 0.37) % 1,
  });
}
export const marbles = [...trail, giant, ...inBox];

// ================================================================ photo frames
// `side` is the way the frame faces; x/z is the wall surface, y the middle of the frame.
// `held` is the picture in it. From a child's height, `view` looks from one point of the rented room to another; `art` is a
// painting everyone knows. `wrong` says how badly it is remembered: 1 is a yellow blur, 0 is right.
function frame(side, x, y, z, w, h, photo, tilt = 0, held = {}) {
  const right = { N: [-1, 0, 0], S: [1, 0, 0], W: [0, 0, 1], E: [0, 0, -1] }[side];
  const out = { N: [0, 0, -1], S: [0, 0, 1], W: [-1, 0, 0], E: [1, 0, 0] }[side];
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const u = [right[0] * c, s, right[2] * c].map((v) => v * w);
  const v = [-right[0] * s, c, -right[2] * s].map((k) => k * h);
  frames.push({ o: [x, y, z].map((k, i) => k + out[i] * 0.012 - (u[i] + v[i]) / 2), u, v, photo, ...held });
}
const view = (from, to, wrong, mirror) => ({ view: { from, to }, wrong, ...(mirror && { mirror }) });
frame('S', 4.7, 1.5, 11.3, 0.62, 0.42, 0, 0, view([41.2, 1, 28.95], [41.95, 0.72, 30.6], 0.55, true)); // the television, the wrong way round
frame('S', 10, 2.52, 10.78, 0.5, 0.34, -1, 0, { art: 'art-creation-of-adam.jpg', wrong: 0.35 }); // up by the ceiling, where it belongs
frame('W', 16.2, 1.12, 12.15, 2.5, 1.7, 1, 0, view([43, 1.35, 24.7], [42.9, 1.3, 27.65], 0.4)); // the door of the room, as big as the door
for (let i = 0; i < 10; i++) frame('N', 23.55 - i * 0.5, 1.5, 12.4, 0.38, 0.265, -1, 0, view([41.95, 0.85, 29.35], [41.68, 0.03, 28.86], i / 9)); // the marbles, clearer every time
frame('E', 6.9, 0.3, 9.6, 0.11, 0.075, 2, 0, view([41.74, 0.34, 29.06], [41.62, 0.04, 28.86], 0.5));
frame('S', 14.4, 1.5, 6.78, 0.46, 0.31, 4, Math.PI, view([42.2, 1.05, 29.3], [41.05, 0.25, 28.1], 0.45, true)); // the bed
frame('W', 24, 1.5, 12.24, 0.66, 0.44, 5, 0, view([43.35, 1.05, 29], [43.4, 1.35, 32.15], 0.25)); // daybreak at the end of the passage
frames.push({ o: [14.0, 0.012, 8.35], u: [0.3, 0, -0.09], v: [-0.06, 0, -0.2], photo: 3, bare: true, ...view([42.1, 0.95, 29.7], [42, 0.77, 30.5], 0.5) });
const art = (name, wrong, more) => ({ art: `art-${name}.jpg`, wrong, ...more });
for (const [side, x, y, z, w, h, photo, tilt, held] of [
  ['S', 25.4, 1.5, 7.6, 0.62, 0.42, -1, 0, art('mona-lisa', 0.4, { sideways: true })], ['N', 26.4, 1.5, 9.8, 0.5, 0.34, 6, 0], ['S', 27.6, 1.62, 7.6, 0.38, 0.265, 0, 0.05], ['N', 29.0, 1.3, 9.8, 0.62, 0.42, 8, -0.09, art('last-supper', 0.35, { mirror: true })],
  ['S', 30.8, 1.9, 7.6, 0.8, 0.54, 9, 0.16, art('school-of-athens', 0.25)], ['N', 31.6, 1.05, 9.8, 0.38, 0.265, 1, 0.3], ['E', 33, 1.7, 5.6, 0.9, 0.62, 2, -0.22], ['E', 33, 0.7, 11.4, 0.5, 0.34, 3, 0.5],
  ['S', 40.6, 1.5, 2, 1.4, 0.95, 7, 0.1, art('hunters-in-the-snow', 0.15)], ['W', 45, 1.9, 5.4, 0.5, 0.34, 4, -0.7],
]) frame(side, x, y, z, w, h, photo, tilt, held);
/** People to thank who made no model. */
export const thanks = [{
  title: 'Clair de lune (Claude Debussy)', author: 'Laurens Goedhart (https://soundcloud.com/laurensgoedhart)', license: 'CC-BY-3.0 (https://creativecommons.org/licenses/by/3.0/)',
  source: 'https://commons.wikimedia.org/wiki/File:Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg',
}];

// ================================================================ the way through
export const zones = { office: [0, 24, 0, 18], wrong: [24, 45.3, 1.7, 14.3], hall: [25, 62, 14.3, 52], home: [R.x0, R.x1, R.z0, R.z1] };
/** The crack under the shut door of the toilet. There is light in it, and somebody's feet. */
export const someone = { x: 43.028, y: R.y, z0: 31.3, z1: 31.94 };
export const spawn = { x: 2.3, z: 16.2, yaw: -0.98, pitch: -0.02 };
export const route = [
  [2.3, 16.2], [8.2, 12.5], [12.6, 9], [17.5, 8.8], [22, 8.7], [28.5, 8.7], [34, 8.7], [38.4, 9.8], [39.1, 13], [39.1, 17],
  [41.6, 23.5], [43.24, 26.6], [43.24, 28.4], [42.3, 29.4],
];
export const years = [[0, 2026], [0.36, 2023], [0.68, 2012], [0.93, 2010], [1, 2007]];
export const uses = [
  { id: 'lost', x: 36.4, y: 0.2, z: 12, reach: 2.3 },
  { id: 'home', x: 41.99, y: 0.77, z: 30.55, reach: 2.1 },
  { id: 'bed', x: 41.2, y: 0.3, z: 28.1, reach: 2 },
];
export const bed = { x: 40.72, y: 0.52, z: 28.1, yaw: -2.34, pitch: 0.3 }; // head on the pillow, looking past the television up to the loft
export const home = R;
