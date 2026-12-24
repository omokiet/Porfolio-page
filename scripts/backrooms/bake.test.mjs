import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { readModel } from './models.mjs';

const OUT = 'public/backrooms';
const load = () => JSON.parse(readFileSync(join(OUT, 'scene.json'), 'utf8'));
const files = (scene) => ['scene.json', 'geometry.bin', 'lightmap.png', ...scene.props.groups.map((g) => g.tex).filter((t) => t && !t.startsWith('@')), 'bolero.mp3']
  .filter((f) => f !== 'bolero.mp3' || existsSync(join(OUT, f)));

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
