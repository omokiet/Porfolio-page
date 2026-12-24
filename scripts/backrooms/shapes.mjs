// Things simple enough to build in code. Each returns parts {pos, nor, uv, idx, tex, tint} in its own space:
// floor at y = 0, middle at x = z = 0, front toward +z. A tex starting with "@" is drawn by the page itself.
import * as THREE from 'three';

const WOOD = [0.2, 0.115, 0.055];
const DARK = [0.035, 0.034, 0.036];
const STEEL = [0.42, 0.44, 0.45];
const IRON = [0.07, 0.17, 0.16];

const V = (a) => new THREE.Vector3(...a);

function part(geometry, tint, tex = null) {
  geometry.computeVertexNormals();
  const { position, normal, uv } = geometry.attributes;
  const n = position.count;
  return {
    pos: Float32Array.from(position.array), nor: Float32Array.from(normal.array), uv: uv ? Float32Array.from(uv.array) : new Float32Array(n * 2),
    idx: geometry.index ? Uint32Array.from(geometry.index.array) : Uint32Array.from({ length: n }, (_, i) => i), tint, tex,
  };
}

const block = (w, h, d, x, y, z, tint) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), tint);

// A square bar from a to b. `up` turns it around its own axis.
function bar(a, b, w, t, tint, up = [0, 0, 1]) {
  const dir = V(b).sub(V(a));
  const y = dir.clone().normalize();
  const x = new THREE.Vector3().crossVectors(y, V(up)).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
  return part(new THREE.BoxGeometry(w, dir.length(), t).applyMatrix4(m).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), tint);
}

function pipe(points, r, tint) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const a = V(points[i - 1]), b = V(points[i]), dir = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const mid = a.add(b).multiplyScalar(0.5);
    out.push(part(new THREE.CylinderGeometry(r, r, dir.length() + r, 8, 1).applyQuaternion(q).translate(mid.x, mid.y, mid.z), tint));
  }
  return out;
}

function ladder(height = 2.55, lean = 0.6) {
  const out = [];
  for (const x of [-0.2, 0.2]) out.push(bar([x, 0, 0], [x, height, lean], 0.032, 0.062, WOOD));
  for (let y = 0.26; y < height - 0.1; y += 0.27) out.push(bar([-0.2, y, (y / height) * lean], [0.2, y, (y / height) * lean], 0.05, 0.022, WOOD, [0, 1, 0]));
  return out;
}

// The canvas folding bed: steel pipe, three pairs of legs, a sheet that sags where someone always lies.
function bed() {
  const L = 0.91, W = 0.35, h = 0.36, out = [];
  out.push(...pipe([[-L, h, -W], [L, h, -W], [L, h, W], [-L, h, W], [-L, h, -W]], 0.0125, STEEL));
  for (const x of [-0.66, 0, 0.66]) out.push(...pipe([[x - 0.05, h, -W], [x + 0.05, 0.012, -W], [x + 0.05, 0.012, W], [x - 0.05, h, W]], 0.011, STEEL));
  const g = new THREE.PlaneGeometry(L * 2, W * 2, 20, 8).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / L, z = p.getZ(i) / W;
    p.setY(i, h + 0.012 - 0.05 * (1 - z * z) * (1 - x ** 4) * (1 + 0.35 * Math.cos(x * 2.2)));
  }
  out.push(part(g, [1, 1, 1], '@canvas'));
  const pillow = new THREE.SphereGeometry(1, 18, 12);
  const q = pillow.attributes.position;
  const round = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i < q.count; i++) q.setXYZ(i, round(q.getX(i), 0.55) * 0.14, q.getY(i) * 0.052, round(q.getZ(i), 0.55) * 0.23);
  out.push(part(pillow.translate(-L + 0.2, h + 0.035, 0), [0.52, 0.47, 0.36]));
  return out;
}

// The karaoke amplifier every house on the street seemed to have.
function amp() {
  const out = [block(0.44, 0.13, 0.33, 0, 0.078, -0.008, DARK)];
  out.push(part(new THREE.PlaneGeometry(0.44, 0.13).translate(0, 0.078, 0.158), [1, 1, 1], '@amp'));
  for (const [x, z] of [[-0.18, -0.13], [0.18, -0.13], [-0.18, 0.12], [0.18, 0.12]]) out.push(block(0.03, 0.013, 0.03, x, 0.0065, z, DARK));
  const knob = (x, y, r, d) => out.push(part(new THREE.CylinderGeometry(r * 0.9, r, d, 10).rotateX(Math.PI / 2).translate(x, y, 0.158 + d / 2), [0.5, 0.42, 0.22]));
  knob(0.166, 0.082, 0.026, 0.022);
  for (let i = 0; i < 6; i++) knob(-0.128 + i * 0.042, 0.052, 0.0105, 0.014);
  for (let i = 0; i < 4; i++) knob(-0.022 + i * 0.036, 0.104, 0.0085, 0.013);
  return out;
}

function speaker() {
  return [
    block(0.25, 0.42, 0.2, 0, 0.21, -0.004, [0.13, 0.07, 0.035]),
    part(new THREE.PlaneGeometry(0.232, 0.4).translate(0, 0.21, 0.0975), [1, 1, 1], '@speaker'),
  ];
}

function marbleBox() {
  const c = [0.33, 0.22, 0.11], w = 0.22, d = 0.16, h = 0.06, t = 0.005;
  const lid = [block(w + 0.012, t, d + 0.012, 0, 0, 0, c), block(w + 0.012, 0.02, t, 0, -0.01, d / 2 + 0.006, c), block(w + 0.012, 0.02, t, 0, -0.01, -d / 2 - 0.006, c)];
  const m = new THREE.Matrix4().makeTranslation(0.2, 0.026, 0.03).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.02, 0.5, -0.14)));
  for (const p of lid) {
    const v = new THREE.Vector3(), n = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.pos.length; i += 3) { v.fromArray(p.pos, i).applyMatrix4(m).toArray(p.pos, i); v.fromArray(p.nor, i).applyMatrix3(n).toArray(p.nor, i); }
  }
  return [
    block(w, t, d, 0, t / 2, 0, c), block(w, h, t, 0, h / 2, d / 2, c), block(w, h, t, 0, h / 2, -d / 2, c),
    block(t, h, d, w / 2, h / 2, 0, c), block(t, h, d, -w / 2, h / 2, 0, c), ...lid,
  ];
}

// Both leaves shut, for the wall it does not belong on.
function ironDoor() {
  const out = [];
  for (const [x0, x1] of [[-0.66, -0.01], [0.01, 0.66]]) {
    const b = (a, c, w = 0.035, t = 0.024) => out.push(bar(a, c, w, t, IRON));
    b([x0 + 0.018, 0, 0], [x0 + 0.018, 2.15, 0]); b([x1 - 0.018, 0, 0], [x1 - 0.018, 2.15, 0]);
    for (const y of [0.02, 0.95, 1.55, 2.13]) out.push(bar([x0, y, 0], [x1, y, 0], 0.024, 0.035, IRON, [0, 1, 0]));
    out.push(block(x1 - x0, 0.93, 0.008, (x0 + x1) / 2, 0.485, 0, IRON));
    for (let i = 1; i < 6; i++) b([x0 + ((x1 - x0) * i) / 6, 0.95, 0], [x0 + ((x1 - x0) * i) / 6, 2.13, 0], 0.016, 0.016);
  }
  return out;
}

// Four thin strips around a photo, in world space. No glass, no back: an empty frame shows the wall.
export function frameParts({ o, u, v }) {
  const O = V(o), U = V(u), W = V(v), n = new THREE.Vector3().crossVectors(U, W).normalize();
  const at = (a, b) => O.clone().addScaledVector(U, a).addScaledVector(W, b).addScaledVector(n, 0.004).toArray();
  const w = Math.max(0.008, Math.min(0.026, U.length() * 0.045)), tint = [0.1, 0.06, 0.03], up = n.toArray();
  const eu = w / 2 / U.length(), ev = w / 2 / W.length();
  return [
    bar(at(-eu * 2, 0 - ev), at(1 + eu * 2, 0 - ev), w, 0.018, tint, up), bar(at(-eu * 2, 1 + ev), at(1 + eu * 2, 1 + ev), w, 0.018, tint, up),
    bar(at(-eu, 0), at(-eu, 1), w, 0.018, tint, up), bar(at(1 + eu, 0), at(1 + eu, 1), w, 0.018, tint, up),
  ];
}

export function tubeParts({ a, b }) {
  const d = V(b).sub(V(a)).normalize().multiplyScalar(0.03);
  const p = V(a).sub(d).toArray(), q = V(b).add(d).toArray();
  const back = (k) => [k[0] - 0.022, k[1], k[2]];
  return [bar(back(p), back(q), 0.036, 0.022, [0.55, 0.55, 0.5], [1, 0, 0])];
}

export const SHAPES = { ladder, bed, amp, speaker, marbleBox, ironDoor };
