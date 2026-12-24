// Reads .gltf and .glb files without a browser and turns things into world-space triangles.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { SHAPES } from './shapes.mjs';

await MeshoptSimplifier.ready;

const READ = { 5120: ['getInt8', 1], 5121: ['getUint8', 1], 5122: ['getInt16', 2], 5123: ['getUint16', 2], 5125: ['getUint32', 4], 5126: ['getFloat32', 4] };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function accessor(g, bins, i) {
  const a = g.accessors[i];
  const bv = g.bufferViews[a.bufferView];
  const [get, size] = READ[a.componentType];
  const n = WIDTH[a.type];
  const buf = bins[bv.buffer];
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const start = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const stride = bv.byteStride || n * size;
  const top = { 5121: 255, 5123: 65535 }[a.componentType];
  const out = new (a.type === 'SCALAR' ? Uint32Array : Float32Array)(a.count * n);
  for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) {
    const v = view[get](start + e * stride + c * size, true);
    out[e * n + c] = a.normalized && top ? v / top : v;
  }
  return out;
}

/** `file` is a path to a .gltf or .glb, or the bytes of a .glb. */
export function readModel(file) {
  const bytes = Buffer.isBuffer(file) ? file : readFileSync(file);
  let g, bins;
  if (bytes.toString('ascii', 0, 4) === 'glTF') {
    const n = bytes.readUInt32LE(12);
    g = JSON.parse(bytes.toString('utf8', 20, 20 + n));
    bins = [bytes.subarray(28 + n)];
  } else {
    g = JSON.parse(bytes.toString('utf8'));
    bins = g.buffers.map((b) => readFileSync(join(dirname(file), decodeURIComponent(b.uri))));
  }
  const imageOf = (index) => {
    const im = g.images[g.textures[index].source];
    if (im.uri) return readFileSync(join(dirname(file), decodeURIComponent(im.uri)));
    const bv = g.bufferViews[im.bufferView];
    return Buffer.from(bins[bv.buffer].subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength));
  };

  const parts = [];
  const visit = (ni, parent) => {
    const node = g.nodes[ni];
    const m = new THREE.Matrix4();
    if (node.matrix) m.fromArray(node.matrix);
    else m.compose(new THREE.Vector3(...(node.translation ?? [0, 0, 0])), new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(node.scale ?? [1, 1, 1])));
    m.premultiply(parent);
    for (const p of node.mesh === undefined ? [] : g.meshes[node.mesh].primitives) {
      const mat = g.materials?.[p.material] ?? {};
      if (mat.alphaMode === 'BLEND') continue; // panes of glass are left out
      const pbr = mat.pbrMetallicRoughness ?? {};
      const pos = accessor(g, bins, p.attributes.POSITION);
      const idx = p.indices === undefined ? Uint32Array.from({ length: pos.length / 3 }, (_, i) => i) : accessor(g, bins, p.indices);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex([...idx]);
      if (p.attributes.NORMAL === undefined) geo.computeVertexNormals();
      else geo.setAttribute('normal', new THREE.BufferAttribute(accessor(g, bins, p.attributes.NORMAL), 3));
      geo.applyMatrix4(m);
      parts.push({
        pos: geo.attributes.position.array, nor: geo.attributes.normal.array, idx,
        uv: p.attributes.TEXCOORD_0 === undefined ? new Float32Array((pos.length / 3) * 2) : accessor(g, bins, p.attributes.TEXCOORD_0),
        tint: (pbr.baseColorFactor ?? [1, 1, 1]).slice(0, 3), image: pbr.baseColorTexture ? imageOf(pbr.baseColorTexture.index) : null,
      });
    }
    for (const c of node.children ?? []) visit(c, m);
  };
  for (const n of g.scenes[g.scene ?? 0].nodes) visit(n, new THREE.Matrix4());

  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) box.expandByPoint(v.fromArray(p.pos, i));
  return { parts, box, size: box.getSize(new THREE.Vector3()), credit: g.asset?.extras ?? null };
}

/**
 * At most `triangles` of them. Leaves out what is smaller than a tolerance, the same for the whole thing,
 * and widens that until enough is gone.
 */
export function lighten(parts, triangles) {
  const count = (list) => list.reduce((n, idx) => n + idx.length / 3, 0);
  let kept = parts.map((p) => p.idx);
  if (count(kept) <= triangles) return parts;
  const box = new THREE.Box3();
  for (const p of parts) box.union(new THREE.Box3().setFromArray(p.pos));
  for (let slack = box.getSize(new THREE.Vector3()).length() * 0.0003; count(kept) > triangles; slack *= 1.3) {
    kept = parts.map((p) => MeshoptSimplifier.simplify(p.idx, p.pos, 3, 0, slack, ['ErrorAbsolute', 'Prune'])[0]);
  }
  return parts.flatMap((p, i) => {
    const used = [...new Set(kept[i])], place = new Map(used.map((v, n) => [v, n]));
    const take = (from, w) => Float32Array.from({ length: used.length * w }, (_, k) => from[used[Math.floor(k / w)] * w + (k % w)]);
    return used.length ? [{ ...p, pos: take(p.pos, 3), nor: take(p.nor, 3), uv: take(p.uv, 2), idx: kept[i].map((v) => place.get(v)) }] : [];
  });
}

// Things the owner of the site chooses on Sketchfab. Drop `private/models/<slot>.glb` in and bake again.
// `turn` spins a model that does not face +z; `screen` is where the glass is, as shares of width, height and depth.
// `triangles` is what one copy may cost on the page; `rough` is the same for copies that stand in a pile.
const SLOTS = {
  tv: {
    width: 0.54, turn: 0, triangles: 5000, screen: { x: 0.5, y: 0.603, w: 0.75, h: 0.547, inset: 0.034 },
    standin: 'private/models/standin/television_02/television_02.gltf',
    credit: { title: 'Television 02', author: 'Poly Haven (https://polyhaven.com)', license: 'CC0-1.0 (https://creativecommons.org/publicdomain/zero/1.0/)', source: 'https://polyhaven.com/a/television_02' },
  },
  amp: { width: 0.44, turn: 0, triangles: 5000, rough: 1300, standin: null },
  bed: { width: 1.82, turn: 0, triangles: 7000, standin: null },
};

/** Fetches the free stand-ins (CC0, Poly Haven) that are still needed and not here yet. */
export async function borrowStandins() {
  for (const [slot, { standin }] of Object.entries(SLOTS)) {
    if (!standin || existsSync(standin) || existsSync(`private/models/${slot}.glb`)) continue;
    const dir = dirname(standin), name = dir.split('/').at(-1);
    const { gltf } = await fetch(`https://api.polyhaven.com/files/${name}`).then((r) => r.json());
    const main = gltf['1k'].gltf;
    const files = { [`${name}.gltf`]: main.url, ...Object.fromEntries(Object.entries(main.include).map(([f, { url }]) => [f, url])) };
    for (const [f, url] of Object.entries(files)) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} for ${url}`);
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), Buffer.from(await res.arrayBuffer()));
    }
  }
}

/** Parts in their own space (floor at 0, centred, front +z), who made them, what they may cost, and the screen if there is one. */
export function loadThing({ slot, shape, args = [], rough = false }) {
  if (shape) return { parts: SHAPES[shape](...args), credit: null };
  const s = SLOTS[slot];
  const own = `private/models/${slot}.glb`;
  const file = existsSync(own) ? own : s.standin;
  if (!file) return { parts: SHAPES[slot](), credit: null };
  const model = readModel(file);
  const triangles = rough ? s.rough : s.triangles;
  const m = new THREE.Matrix4().makeRotationY(s.turn);
  const box = model.box.clone().applyMatrix4(m);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = s.width / size.x;
  m.premultiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z)).premultiply(new THREE.Matrix4().makeScale(k, k, k));
  const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
  const parts = lighten(model.parts, triangles / 2).map((p) => { // the other half is for splitting long edges
    const pos = Float32Array.from(p.pos), nor = Float32Array.from(p.nor);
    for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).applyMatrix4(m).toArray(pos, i); v.fromArray(nor, i).applyMatrix3(nm).normalize().toArray(nor, i); }
    return { ...p, pos, nor };
  });
  size.multiplyScalar(k);
  const g = s.screen;
  const screen = g && { x: (g.x - 0.5) * size.x, y: g.y * size.y, z: (0.5 - g.inset) * size.z, w: g.w * size.x, h: g.h * size.y };
  return { parts, screen, triangles, credit: file === own ? model.credit : s.credit };
}

export function placeMatrix({ pos, rot, scale = 1 }) {
  return new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), new THREE.Vector3(scale, scale, scale));
}

/** World-space copy with long edges split, so light kept per vertex has somewhere to live. */
export function subdivide(part, matrix, maxEdge) {
  const nm = new THREE.Matrix3().getNormalMatrix(matrix), v = new THREE.Vector3();
  const pos = [], nor = [], uv = Array.from(part.uv), idx = [];
  for (let i = 0; i < part.pos.length; i += 3) {
    v.fromArray(part.pos, i).applyMatrix4(matrix); pos.push(v.x, v.y, v.z);
    v.fromArray(part.nor, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
  }
  const len2 = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
  const mids = new Map();
  const mid = (a, b) => {
    const key = a < b ? a * 4194304 + b : b * 4194304 + a;
    if (mids.has(key)) return mids.get(key);
    const i = pos.length / 3;
    for (let k = 0; k < 3; k++) pos.push((pos[a * 3 + k] + pos[b * 3 + k]) / 2);
    v.set(nor[a * 3] + nor[b * 3], nor[a * 3 + 1] + nor[b * 3 + 1], nor[a * 3 + 2] + nor[b * 3 + 2]).normalize();
    nor.push(v.x, v.y, v.z);
    for (let k = 0; k < 2; k++) uv.push((uv[a * 2 + k] + uv[b * 2 + k]) / 2);
    mids.set(key, i);
    return i;
  };
  const stack = [];
  for (let i = 0; i < part.idx.length; i += 3) stack.push([part.idx[i], part.idx[i + 1], part.idx[i + 2]]);
  while (stack.length) {
    const [a, b, c] = stack.pop();
    const ab = len2(a, b), bc = len2(b, c), ca = len2(c, a), m = Math.max(ab, bc, ca);
    if (m <= maxEdge * maxEdge) { idx.push(a, b, c); continue; }
    if (m === ab) { const d = mid(a, b); stack.push([a, d, c], [d, b, c]); }
    else if (m === bc) { const d = mid(b, c); stack.push([a, b, d], [a, d, c]); }
    else { const d = mid(c, a); stack.push([a, b, d], [d, b, c]); }
  }
  return { pos, nor, uv, idx };
}

/** How finely a thing can be split without costing more than `triangles`, which must be more than it has already. */
export function edgeFor(parts, matrix, triangles) {
  let edge = 0.12;
  while (parts.reduce((n, p) => n + subdivide(p, matrix, edge).idx.length / 3, 0) > triangles) edge *= 1.25;
  return edge;
}
