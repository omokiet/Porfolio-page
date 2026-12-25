// The rules of walking through the place. No imports, so `node --test` can use this file as it is.

export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
export type Point = readonly [x: number, z: number];
export type Zone = 'office' | 'wrong' | 'hall' | 'home';

export const RADIUS = 0.28;

/** Pushes a visitor of RADIUS out of every solid they overlap. */
export function collide(x: number, z: number, solids: readonly Rect[]): { x: number; z: number } {
  for (let pass = 0; pass < 3; pass++) {
    for (const [x0, x1, z0, z1] of solids) {
      const cx = Math.max(x0, Math.min(x, x1));
      const cz = Math.max(z0, Math.min(z, z1));
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        x = cx + (dx / d) * RADIUS;
        z = cz + (dz / d) * RADIUS;
        continue;
      }
      const out = Math.min(x - x0, x1 - x, z - z0, z1 - z);
      if (out === x - x0) x = x0 - RADIUS;
      else if (out === x1 - x) x = x1 + RADIUS;
      else if (out === z - z0) z = z0 - RADIUS;
      else z = z1 + RADIUS;
    }
  }
  return { x, z };
}

/** How far along the route the nearest point of it is: 0 where the visitor lands, 1 at its end. */
export function depthAt(x: number, z: number, route: readonly Point[]): number {
  let total = 0;
  let best = Infinity;
  let at = 0;
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1];
    const dx = route[i][0] - ax;
    const dz = route[i][1] - az;
    const len = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d <= best) {
      best = d;
      at = total + t * len;
    }
    total += len;
  }
  return at / total;
}

/** The year the camcorder believes it is, by depth. */
export function yearAt(depth: number, stops: readonly (readonly [depth: number, year: number])[]): number {
  for (let i = 1; i < stops.length; i++) {
    const [d0, y0] = stops[i - 1];
    const [d1, y1] = stops[i];
    if (depth <= d1) return Math.round(y0 + (y1 - y0) * Math.max(0, (depth - d0) / (d1 - d0)));
  }
  return stops[stops.length - 1][1];
}

/** `home` is checked first because it stands inside the hall. */
export function zoneAt(x: number, z: number, zones: Readonly<Record<Zone, Rect>>): Zone | null {
  for (const name of ['home', 'office', 'wrong', 'hall'] as const) {
    const [x0, x1, z0, z1] = zones[name];
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return name;
  }
  return null;
}

/** How far gone the song is. At 0 it is slow, dull, echoing and scratched; at 1 it is simply the song. */
export function wear(depth: number): { rate: number; cutoff: number; wet: number; crackle: number; level: number } {
  const k = Math.max(0, Math.min(1, depth)) ** 1.25;
  const mix = (a: number, b: number) => (k === 1 ? b : a + (b - a) * k);
  return { rate: mix(0.8, 1), cutoff: k === 1 ? 7000 : 480 * (7000 / 480) ** k, wet: mix(0.8, 0.08), crackle: mix(0.5, 0), level: mix(0.5, 1) };
}
