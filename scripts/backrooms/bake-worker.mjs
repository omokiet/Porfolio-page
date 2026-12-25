// One thread of the light baker. See bake.mjs.
import { parentPort, workerData } from 'node:worker_threads';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const { position, index, vOwner, vProp, quadF, quadI, albedo, propAlbedo, emit, home, W, lmOut, lmPrev, vtxOut, vtxPrev, valid, points } = workerData;

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
const bvh = new MeshBVH(geometry, { targetLeafSize: 6 });
const idx = geometry.index.array;
const vp = geometry.getAttribute('position').array;

let seed = 1;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const ray = new THREE.Ray();
const nEmit = emit.length;
const blocked = (px, py, pz, dx, dy, dz, far) => {
  ray.origin.set(px, py, pz);
  ray.direction.set(dx, dy, dz);
  return bvh.raycastFirst(ray, THREE.DoubleSide, 0.002, far) !== null;
};
const inHome = (x, y, z) => x > home.x0 - 0.02 && x < home.x1 + 0.02 && z > home.z0 - 0.02 && z < home.z1 + 0.02 && y < home.h;

// Light straight from the lamps, with soft shadows.
function direct(px, py, pz, nx, ny, nz, out) {
  let r = 0, g = 0, b = 0;
  const here = inHome(px, py, pz);
  for (let e = 0; e < nEmit; e++) {
    const L = emit[e];
    if (L.only && (L.only === 'home') !== here) continue;
    const cx = L.o[0] + (L.u[0] + L.v[0]) / 2 - px, cy = L.o[1] + (L.u[1] + L.v[1]) / 2 - py, cz = L.o[2] + (L.u[2] + L.v[2]) / 2 - pz;
    const d2 = cx * cx + cy * cy + cz * cz;
    if (d2 > L.cut2) continue;
    const near = L.fine ? 12 : d2 < 2.5 ? 7 : d2 < 9 ? 5 : d2 < 40 ? 3 : 2;
    let vis = 0;
    for (let i = 0; i < near; i++) {
      for (let j = 0; j < near; j++) {
        const a = (i + rnd()) / near, c = (j + rnd()) / near;
        const dx = L.o[0] + L.u[0] * a + L.v[0] * c - px;
        const dy = L.o[1] + L.u[1] * a + L.v[1] * c - py;
        const dz = L.o[2] + L.u[2] * a + L.v[2] * c - pz;
        const q2 = dx * dx + dy * dy + dz * dz;
        const q = Math.sqrt(q2);
        const cosR = (dx * nx + dy * ny + dz * nz) / q;
        if (cosR <= 0) continue;
        const cosL = -(dx * L.n[0] + dy * L.n[1] + dz * L.n[2]) / q;
        if (cosL <= 0) continue;
        if (blocked(px, py, pz, dx / q, dy / q, dz / q, q - 0.02)) continue;
        vis += (cosR * cosL) / Math.max(q2, 0.01);
      }
    }
    const k = (vis * L.area) / (near * near);
    r += k * L.L[0]; g += k * L.L[1]; b += k * L.L[2];
  }
  out[0] = r; out[1] = g; out[2] = b;
}

// Average of (reflectance x light) seen over the hemisphere. Also reports how often a ray saw the inside of something.
function gather(px, py, pz, nx, ny, nz, rays, out) {
  const s = Math.abs(nx) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  let tx = ny * s[2] - nz * s[1], ty = nz * s[0] - nx * s[2], tz = nx * s[1] - ny * s[0];
  const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
  const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
  let r = 0, g = 0, b = 0, back = 0;
  const side = Math.round(Math.sqrt(rays));
  for (let i = 0; i < side; i++) {
    for (let j = 0; j < side; j++) {
      const u1 = (i + rnd()) / side, u2 = ((j + rnd()) / side) * Math.PI * 2;
      const rad = Math.sqrt(u1), z = Math.sqrt(1 - u1);
      const x = rad * Math.cos(u2), y = rad * Math.sin(u2);
      const dx = tx * x + bx * y + nx * z, dy = ty * x + by * y + ny * z, dz = tz * x + bz * y + nz * z;
      ray.origin.set(px, py, pz);
      ray.direction.set(dx, dy, dz);
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0.002, 200);
      if (!hit) continue;
      const f = hit.faceIndex * 3;
      const a = idx[f], b1 = idx[f + 1], c = idx[f + 2];
      const q = vOwner[a];
      if (q >= 0) {
        const k = q * 12;
        const nxq = quadF[k + 9], nyq = quadF[k + 10], nzq = quadF[k + 11];
        if (dx * nxq + dy * nyq + dz * nzq > 0) { back++; continue; }
        const lx = hit.point.x - quadF[k], ly = hit.point.y - quadF[k + 1], lz = hit.point.z - quadF[k + 2];
        const ux = quadF[k + 3], uy = quadF[k + 4], uz = quadF[k + 5];
        const vx = quadF[k + 6], vy = quadF[k + 7], vz = quadF[k + 8];
        const su = (lx * ux + ly * uy + lz * uz) / (ux * ux + uy * uy + uz * uz);
        const sv = (lx * vx + ly * vy + lz * vz) / (vx * vx + vy * vy + vz * vz);
        const m = q * 5;
        const w = quadI[m + 2], h = quadI[m + 3];
        const ti = quadI[m] + Math.max(0, Math.min(w - 1, Math.round(su * (w - 1))));
        const tj = quadI[m + 1] + Math.max(0, Math.min(h - 1, Math.round(sv * (h - 1))));
        const o = (tj * W + ti) * 3, al = quadI[m + 4] * 3;
        r += albedo[al] * lmPrev[o]; g += albedo[al + 1] * lmPrev[o + 1]; b += albedo[al + 2] * lmPrev[o + 2];
      } else {
        const e1x = vp[b1 * 3] - vp[a * 3], e1y = vp[b1 * 3 + 1] - vp[a * 3 + 1], e1z = vp[b1 * 3 + 2] - vp[a * 3 + 2];
        const e2x = vp[c * 3] - vp[a * 3], e2y = vp[c * 3 + 1] - vp[a * 3 + 1], e2z = vp[c * 3 + 2] - vp[a * 3 + 2];
        const gx = e1y * e2z - e1z * e2y, gy = e1z * e2x - e1x * e2z, gz = e1x * e2y - e1y * e2x;
        if (dx * gx + dy * gy + dz * gz > 0) { back += 0.5; continue; }
        const va = vProp[a] * 3, vb = vProp[b1] * 3, vc = vProp[c] * 3;
        r += propAlbedo[0] * (vtxPrev[va] + vtxPrev[vb] + vtxPrev[vc]) / 3;
        g += propAlbedo[1] * (vtxPrev[va + 1] + vtxPrev[vb + 1] + vtxPrev[vc + 1]) / 3;
        b += propAlbedo[2] * (vtxPrev[va + 2] + vtxPrev[vb + 2] + vtxPrev[vc + 2]) / 3;
      }
    }
  }
  const n = side * side;
  out[0] = r / n; out[1] = g / n; out[2] = b / n;
  return back / n;
}

const tmp = [0, 0, 0];
const STRIDE = 8; // px py pz nx ny nz slot rays; a negative slot is a vertex of a thing, not a texel
parentPort.on('message', ({ pass, from, to }) => {
  seed = (pass * 7919 + from * 31 + 17) | 0;
  for (let i = from; i < to; i++) {
    const p = i * STRIDE;
    const nx = points[p + 3], ny = points[p + 4], nz = points[p + 5];
    const px = points[p] + nx * 0.012, py = points[p + 1] + ny * 0.012, pz = points[p + 2] + nz * 0.012;
    const slot = points[p + 6];
    const out = slot >= 0 ? lmOut : vtxOut;
    const o = (slot >= 0 ? slot : -slot - 1) * 3;
    if (pass === 0) {
      direct(px, py, pz, nx, ny, nz, tmp);
    } else {
      const back = gather(px, py, pz, nx, ny, nz, points[p + 7], tmp);
      if (slot >= 0 && back > 0.3) valid[slot] = 0;
    }
    out[o] = tmp[0]; out[o + 1] = tmp[1]; out[o + 2] = tmp[2];
  }
  parentPort.postMessage('next');
});
parentPort.postMessage('ready');
