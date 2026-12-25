import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import * as P from './place.mjs';
import { edgeFor, leaveOut, lighten, readModel, subdivide } from './models.mjs';

const OUT = 'public/backrooms';
const load = () => JSON.parse(readFileSync(join(OUT, 'scene.json'), 'utf8'));
const files = (scene) => ['scene.json', 'geometry.bin', 'clair-de-lune.mp3', 'tap.mp3', ...Object.keys(scene.files)].filter((f, i, all) => all.indexOf(f) === i);

test('baked files exist and stay within 6 MB together', () => {
  let sum = 0;
  for (const f of files(load())) sum += statSync(join(OUT, f)).size;
  assert.ok(sum <= 6 * 1024 * 1024, `${(sum / 1048576).toFixed(2)} MB`);
});

test('slices stay inside geometry.bin', () => {
  const scene = load();
  const size = statSync(join(OUT, 'geometry.bin')).size;
  const check = (name, [at, length], bytes) => {
    assert.equal(at % 4, 0, `${name} starts off a 4-byte step`);
    assert.ok(length > 0 && at + length * bytes <= size, `${name} runs past the end`);
  };
  for (const [name, bytes] of [['position', 4], ['info', 4], ['normal', 1], ['index', 4]]) check(`world.${name}`, scene.world[name], bytes);
  for (const [name, bytes] of [['position', 4], ['uv', 4], ['irr', 1]]) check(`props.${name}`, scene.props[name], bytes);
  for (const g of scene.props.groups) check('group', g.index, 4);
});

test('every marble and photo frame knows how much light it stands in', () => {
  const scene = load();
  for (const m of [...scene.marbles, ...scene.frames]) assert.equal(m.light.length, 3);
  assert.ok(scene.marbles.some((m) => m.light[1] > 0.3));
});

test('light arrives where the story needs it', () => {
  const { office, hall, home } = load().probes;
  assert.ok(office > 0.5, `offices ${office}`);
  assert.ok(home > 0.5, `home ${home}`);
  assert.ok(hall < office / 8, `hall ${hall} against offices ${office}`);
});

test('a .glb with an embedded texture can stand in for a slot', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64');
  const f32 = (...v) => Buffer.from(Float32Array.from(v).buffer);
  const parts = [f32(0, 0, 0, 2, 0, 0, 0, 4, 0), f32(0, 0, 1, 0, 0, 1, 0, 0, 1), f32(0, 0, 1, 0, 0, 1), Buffer.from(Uint16Array.of(0, 1, 2, 0).buffer), png];
  const views = [];
  let at = 0;
  for (const p of parts) { views.push({ buffer: 0, byteOffset: at, byteLength: p.length }); at += Math.ceil(p.length / 4) * 4; }
  const bin = Buffer.alloc(at);
  parts.forEach((p, i) => p.copy(bin, views[i].byteOffset));
  const json = Buffer.from(JSON.stringify({
    asset: { version: '2.0', extras: { author: 'Someone (https://sketchfab.com/someone)', license: 'CC-BY-4.0', source: 'https://sketchfab.com/x', title: 'Thing' } },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, translation: [10, 0, 0] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }], textures: [{ source: 0 }], images: [{ bufferView: 4, mimeType: 'image/png' }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }, { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: 3, type: 'VEC2' }, { bufferView: 3, componentType: 5123, count: 3, type: 'SCALAR' }],
    bufferViews: views, buffers: [{ byteLength: bin.length }],
  }));
  const pad = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(20);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + pad.length + bin.length, 8); head.writeUInt32LE(pad.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const binHead = Buffer.alloc(8);
  binHead.writeUInt32LE(bin.length, 0); binHead.writeUInt32LE(0x004e4942, 4);
  const model = readModel(Buffer.concat([head, pad, binHead, bin]));
  assert.equal(model.parts.length, 1);
  assert.deepEqual([...model.parts[0].pos], [10, 0, 0, 12, 0, 0, 10, 4, 0]);
  assert.ok(model.parts[0].image.equals(png));
  assert.equal(model.credit.title, 'Thing');
  assert.deepEqual(model.size.toArray(), [2, 4, 0]);
});

test('a heavy download is made light, keeps its shape and carries nothing unused', () => {
  const ball = new THREE.SphereGeometry(1, 120, 80);
  const heavy = [{ pos: ball.attributes.position.array, nor: ball.attributes.normal.array, uv: ball.attributes.uv.array, idx: Uint32Array.from(ball.index.array), tint: [1, 0, 0], image: null }];
  assert.ok(heavy[0].idx.length / 3 > 18000);
  const [light, ...more] = lighten(heavy, 1500);
  assert.equal(more.length, 0);
  assert.deepEqual(light.tint, [1, 0, 0]);
  const triangles = light.idx.length / 3, points = light.pos.length / 3;
  assert.ok(triangles <= 1500 && triangles > 500, `${triangles} triangles`);
  assert.equal(new Set(light.idx).size, points, 'every point is used');
  assert.ok(light.idx.every((i) => i < points));
  assert.deepEqual([light.nor.length / 3, light.uv.length / 2], [points, points]);
  for (let i = 0; i < points * 3; i++) assert.ok(Math.abs(light.pos[i] - light.nor[i]) < 1e-6, 'points keep their own normals'); // true of a ball of radius 1
  const box = new THREE.Box3().setFromArray(light.pos).getSize(new THREE.Vector3());
  assert.ok(Math.min(...box.toArray()) > 1.95, `still a ball: ${box.toArray()}`);
  assert.equal(lighten(heavy, 20000), heavy, 'a light one is left alone');
});

test('splitting long edges for the light never costs more than the thing can afford', () => {
  const slats = Array.from({ length: 40 }, (_, i) => {
    const g = new THREE.BoxGeometry(0.4, 0.002, 0.004).translate(0, i * 0.01, 0);
    return { pos: g.attributes.position.array, nor: g.attributes.normal.array, uv: g.attributes.uv.array, idx: Uint32Array.from(g.index.array) };
  });
  const at = new THREE.Matrix4().makeScale(1.6, 1.6, 1.6);
  const cost = (edge) => slats.reduce((n, p) => n + subdivide(p, at, edge).idx.length / 3, 0);
  assert.ok(cost(0.12) > 5000, `${cost(0.12)} when split as finely as everything else`);
  const n = cost(edgeFor(slats, at, 1300));
  assert.ok(n <= 1300 && n >= 480, `${n} triangles`);
  assert.equal(edgeFor(slats, at, 1e6), 0.12, 'as fine as the rest when there is room');
});

test('what a model only has for show can be left out, and leaves nothing behind', () => {
  const cube = (x) => new THREE.BoxGeometry(1, 1, 1).translate(x, 0, 0);
  const pos = [0, 9].flatMap((x) => [...cube(x).attributes.position.array]), n = 24;
  const both = { pos: Float32Array.from(pos), nor: new Float32Array(pos.length), uv: new Float32Array(n * 4), idx: Uint32Array.from([0, n].flatMap((k) => Array.from(cube(0).index.array, (i) => i + k))), tint: [1, 1, 1] };
  const sticker = { ...both, pos: Float32Array.from(both.pos, (v, i) => (i % 3 === 0 ? v + 20 : v)) };
  const left = leaveOut([both, sticker], (x) => x > 5);
  assert.equal(left.length, 1, 'a part with nothing left is gone');
  assert.equal(left[0].idx.length / 3, 12);
  assert.equal(left[0].pos.length / 3, n);
  assert.ok(left[0].pos.filter((_, i) => i % 3 === 0).every((x) => x < 1));
  assert.equal(leaveOut([both, sticker], (x, y, z, part) => part === 1).length, 1, 'a whole part can go by its number');
});

test('the meters of the cassette deck are lit from inside', () => {
  const lit = load().props.groups.filter((g) => g.glow);
  assert.ok(lit.length > 0);
  assert.ok(lit.every((g) => g.tex && g.tint[0] > g.tint[2]), 'warm, and still showing their scale');
});

test('each television knows where its glass is and how it curves', () => {
  const { screens } = load();
  assert.deepEqual(screens.map((s) => s.id).sort(), ['home', 'lost']);
  for (const s of screens) {
    assert.ok(s.bulge.length === 2 && s.bulge.every((k) => k >= 0 && k < 0.05), `${s.id} ${s.bulge}`);
    const [w, h] = [Math.hypot(...s.u), Math.hypot(...s.v)];
    assert.ok(w > 0.3 && w < 0.5 && w / h > 1.2 && w / h < 1.4, `${s.id}: ${w.toFixed(2)} x ${h.toFixed(2)} m`);
  }
});

test('scene.json says what place.mjs says', () => {
  const scene = load();
  const round = (v) => JSON.parse(JSON.stringify(v), (_, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 + 0 : x)); // + 0 turns -0 into 0
  for (const k of ['someone', 'uses', 'bed', 'route', 'years', 'zones', 'solids', 'spawn']) assert.deepEqual(round(scene[k]), round(P[k]), k);
  assert.deepEqual(scene.frames.map(({ light, ...f }) => round(f)), P.frames.map(round));
  for (const f of P.frames) if (f.art) assert.ok(scene.files[f.art], `${f.art} is not among the files`);
});
