import assert from 'node:assert/strict';
import test from 'node:test';
import { collide, depthAt, frontOf, lampsOut, ruler, yearAt, zoneAt } from '../../src/backrooms/walk.ts';
import { existsSync } from 'node:fs';
import { frames, home, marbles, panels, route, solids, someone, spawn, trail, uses, years, zones } from './place.mjs';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inside = (p, pad = 0) => solids.some(([x0, x1, z0, z1]) => p.x > x0 - pad && p.x < x1 + pad && p.z > z0 - pad && p.z < z1 + pad);
const clear = (a, b) => {
  const n = Math.ceil(dist(a, b) / 0.05);
  for (let i = 0; i <= n; i++) if (inside({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false;
  return true;
};

test('a visitor can walk the whole route', () => {
  let p = { x: spawn.x, z: spawn.z };
  for (const [x, z] of route) {
    for (let i = 0; i < 4000 && Math.hypot(x - p.x, z - p.z) > 0.15; i++) {
      const d = Math.hypot(x - p.x, z - p.z);
      p = collide(p.x + ((x - p.x) / d) * 0.04, p.z + ((z - p.z) / d) * 0.04, solids);
    }
    assert.ok(Math.hypot(x - p.x, z - p.z) <= 0.15, `stuck at ${p.x.toFixed(2)},${p.z.toFixed(2)} on the way to ${x},${z}`);
  }
});

test('running at a wall never gets through it', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 400; k++) {
    const [x, z] = route[Math.floor(rnd() * route.length)];
    let p = { x, z };
    const a = rnd() * Math.PI * 2;
    for (let i = 0; i < 200; i++) p = collide(p.x + Math.cos(a) * 0.12, p.z + Math.sin(a) * 0.12, solids);
    assert.ok(!inside(p), `inside a wall at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
    assert.notEqual(zoneAt(p.x, p.z, zones), null, `outside the place at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  }
});

test('depth grows along the route and ends at 1', () => {
  const d = route.map(([x, z]) => depthAt(x, z, route));
  assert.equal(d[0], 0);
  assert.equal(d.at(-1), 1);
  d.reduce((a, b) => (assert.ok(b >= a), b));
});

test('years run back from now to the rented room', () => {
  assert.equal(yearAt(0, years), 2026);
  assert.equal(yearAt(1, years), 2007);
  for (let d = 0; d < 1; d += 0.01) assert.ok(yearAt(d + 0.01, years) <= yearAt(d, years));
});

test('the route passes the zones in order', () => {
  const seen = [];
  for (const [x, z] of route) { const n = zoneAt(x, z, zones); if (seen.at(-1) !== n) seen.push(n); }
  assert.deepEqual(seen, ['office', 'wrong', 'hall', 'home']);
});

test('from each marble you can see the next', () => {
  const chain = [spawn, ...trail];
  for (let i = 1; i < chain.length; i++) {
    assert.ok(dist(chain[i - 1], chain[i]) <= 9, `marble ${i} is ${dist(chain[i - 1], chain[i]).toFixed(1)} m away`);
    assert.ok(clear(chain[i - 1], chain[i]), `something hides marble ${i}`);
  }
  assert.equal(zoneAt(trail.at(-1).x, trail.at(-1).z, zones), 'home');
});

test('marbles start wrong and end true to size', () => {
  assert.ok(trail[0].r >= 0.035);
  assert.ok(marbles.some((m) => m.r >= 0.75));
  assert.ok(marbles.at(-1).r <= 0.011);
});

test('photos hang across office and wrong frames; Mona Lisa, Creation of Adam and the ten marble frames stay untouched', () => {
  const photos = frames.filter((f) => f.photo >= 0);
  assert.deepEqual([...new Set(photos.map((f) => f.photo))].sort((a, b) => a - b), [...Array(10).keys()]);
  assert.equal(photos.filter((f) => zoneAt(f.o[0], f.o[2], zones) === 'office').length, 6);
  assert.equal(photos.filter((f) => zoneAt(f.o[0], f.o[2], zones) === 'wrong').length, 9);
  for (const f of frames.filter((f) => f.art === 'art-creation-of-adam.jpg' || f.art === 'art-mona-lisa.jpg')) assert.equal(f.photo, -1);
  const row = frames.filter((f) => f.view && Math.abs(f.o[2] - 12.4) < 0.05);
  assert.equal(row.length, 10);
  for (const f of row) assert.equal(f.photo, -1);
});

test('every usable thing can be reached', () => {
  assert.deepEqual(uses.map((u) => u.id).sort(), ['bed', 'home', 'lost']);
  for (const u of uses) {
    let ok = false;
    for (let a = 0; a < 64 && !ok; a++) for (let r = 0.3; r < u.reach && !ok; r += 0.1) {
      const x = u.x + Math.cos((a / 64) * Math.PI * 2) * r, z = u.z + Math.sin((a / 64) * Math.PI * 2) * r;
      const p = collide(x, z, solids);
      ok = Math.hypot(p.x - x, p.z - z) < 1e-6 && zoneAt(x, z, zones) !== null;
    }
    assert.ok(ok, `${u.id} cannot be reached`);
  }
});

test('a wall may cut a lamp in two, but leaves no sliver of it', () => {
  for (const { x, z } of panels) for (const [x0, x1, z0, z1] of solids) {
    const lamp = [x - 0.3, x + 0.3, z - 0.6, z + 0.6];
    if (x0 >= lamp[1] || x1 <= lamp[0] || z0 >= lamp[3] || z1 <= lamp[2]) continue;
    const left = x1 - x0 < z1 - z0 ? [x0 - lamp[0], lamp[1] - x1] : [z0 - lamp[2], lamp[3] - z1];
    for (const k of left) assert.ok(k <= 0.001 || k >= 0.2, `${(k * 100).toFixed(0)} cm of the lamp at ${x}, ${z} sticks out of a wall`);
  }
});

test('every frame in the offices holds something, and pictures of the room look at the room', () => {
  for (const f of frames) {
    if (zoneAt(f.o[0], f.o[2], zones) === 'office') assert.ok(f.view || f.art, `the frame at ${f.o} is empty`);
    if (!f.view && !f.art) continue;
    assert.ok(f.wrong >= 0 && f.wrong <= 1);
    if (f.art) assert.ok(existsSync(`public/backrooms/${f.art}`), f.art);
    else assert.ok(f.view.to[0] > home.x0 && f.view.to[0] < home.x1 && f.view.to[2] >= home.z0 && f.view.to[2] <= home.z1, `looks at ${f.view.to}`);
  }
  assert.equal(frames.filter((f) => f.art).length, 5);
  assert.ok(frames.some((f) => zoneAt(f.o[0], f.o[2], zones) === 'wrong' && !f.view && !f.art && f.photo >= 0), 'empty frames past the offices hold photos');
});

test('the ten in a row get clearer on the way in', () => {
  const row = frames.filter((f) => f.view && Math.abs(f.o[2] - 12.4) < 0.05).sort((a, b) => a.o[0] - b.o[0]).map((f) => f.wrong);
  assert.deepEqual([row.length, row[0], row[9]], [10, 1, 0]);
  for (let i = 1; i < 10; i++) assert.ok(row[i] < row[i - 1]);
});

// The lamps in the order a visitor leaves them behind, in metres from the start.
const metres = ruler(route, zones);
const lamps = panels.map((p) => metres(p.x, p.z)).sort((a, b) => a - b);

test('a wall between two zones is also a wall between their lamps', () => {
  assert.ok(metres(30, 14) < 41.5, 'in the wrong room');
  assert.ok(metres(30, 14.7) > 43, 'just behind its wall, in the hall');
  assert.equal(metres(41, 29), metres(43.5, 32), 'all of the rented room is the end of the way');
  assert.ok(Math.abs(metres(2.3, 16.2)) < 0.1);
});

test('lamps go out behind the visitor, never near them', () => {
  assert.equal(lampsOut(lamps, 0), 0, 'nothing is dark on arrival');
  let before = 0;
  for (let m = 0; m <= 58; m += 0.5) {
    const out = lampsOut(lamps, m);
    assert.ok(out >= before, `one came back on at ${m} m`);
    before = out;
    assert.ok(frontOf(lamps, out) < m - 4, `at ${m} m the dark is ${(m - frontOf(lamps, out)).toFixed(1)} m away`);
  }
});

test('the offices are dark from the corridor, the wrong room from the hall, and at home every lamp outside is out', () => {
  const dark = (from) => frontOf(lamps, lampsOut(lamps, metres(...from)));
  assert.ok(dark([31, 8.7]) > metres(22.5, 8.7), 'the offices');
  assert.ok(dark([41.6, 23.5]) > metres(38.4, 9.8), 'the room that remembers wrong');
  assert.equal(lampsOut(lamps, Infinity), lamps.length);
  assert.ok(frontOf(lamps, lamps.length) < metres(42, 29), 'the rented room stays lit');
});

test('someone is behind the door of the toilet, and a visitor can go and stand before it', () => {
  assert.ok(someone.x > 43 && someone.x < 43.1 && someone.z1 - someone.z0 > 0.5);
  const p = { x: someone.x + 0.35, z: (someone.z0 + someone.z1) / 2 };
  const q = collide(p.x, p.z, solids);
  assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 0.15, `pushed to ${q.x.toFixed(2)}, ${q.z.toFixed(2)}`);
});
