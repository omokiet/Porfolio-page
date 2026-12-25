// Surfaces drawn by hand on a canvas, so nothing here is borrowed from anyone's film.

type Pen = CanvasRenderingContext2D;

function sheet(w: number, h = w): [HTMLCanvasElement, Pen] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('2D canvas unavailable');
  return [c, g];
}

// Small seeded random, so the walls look the same on every visit.
function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function speckle(g: Pen, w: number, h: number, rnd: () => number, amount: number): void {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n * 0.8;
  }
  g.putImageData(img, 0, 0);
}

/** 1.06 m of wallpaper: two rolls side by side, thin stripes with faded arrows between them. */
export function wallpaper(): HTMLCanvasElement {
  const S = 1024;
  const [c, g] = sheet(S);
  const rnd = random(7);
  g.fillStyle = '#d3c483';
  g.fillRect(0, 0, S, S);
  const cols = 10;
  const w = S / cols;
  const rows = 16;
  const h = S / rows;
  for (let i = 0; i < cols; i++) {
    const x = i * w;
    g.fillStyle = i % 2 ? 'rgba(120, 96, 34, 0.10)' : 'rgba(255, 240, 170, 0.07)';
    g.fillRect(x, 0, w, S);
    g.fillStyle = 'rgba(112, 88, 28, 0.36)';
    g.fillRect(x + 1, 0, 3, S);
    g.fillRect(x + 10, 0, 2, S);
    g.lineWidth = 8;
    for (let r = 0; r < rows; r++) {
      g.strokeStyle = `rgba(118, 92, 30, ${0.35 + rnd() * 0.13})`;
      const cx = x + w * 0.56;
      const cy = r * h + h * 0.5;
      g.beginPath();
      g.moveTo(cx - w * 0.27, cy + h * 0.24);
      g.lineTo(cx, cy - h * 0.2);
      g.lineTo(cx + w * 0.27, cy + h * 0.24);
      g.stroke();
    }
  }
  for (const x of [0, S / 2]) {
    g.fillStyle = 'rgba(70, 54, 18, 0.5)';
    g.fillRect(x, 0, 2, S);
    g.fillStyle = 'rgba(255, 244, 190, 0.22)';
    g.fillRect(x + 3, 0, 2, S);
  }
  speckle(g, S, S, rnd, 16);
  return c;
}

/** 2 m of short office carpet. */
export function carpet(): HTMLCanvasElement {
  const S = 1024;
  const [c, g] = sheet(S);
  const rnd = random(21);
  g.fillStyle = '#9a8650';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const a = rnd() * Math.PI;
    const l = 2 + rnd() * 4;
    g.strokeStyle = rnd() < 0.5 ? `rgba(60, 48, 20, ${0.12 + rnd() * 0.26})` : `rgba(214, 196, 138, ${0.1 + rnd() * 0.2})`;
    g.lineWidth = 1 + rnd();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  speckle(g, S, S, rnd, 22);
  return c;
}

/** 2.4 m of drop ceiling: 4 x 4 tiles on a metal grid. */
export function ceiling(): HTMLCanvasElement {
  const S = 1024;
  const [c, g] = sheet(S);
  const rnd = random(33);
  const t = S / 4;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const k = 0.93 + rnd() * 0.08;
      g.fillStyle = `rgb(${212 * k}, ${204 * k}, ${172 * k})`;
      g.fillRect(i * t, j * t, t, t);
      for (let s = 0; s < 620; s++) {
        g.fillStyle = `rgba(96, 88, 60, ${0.12 + rnd() * 0.3})`;
        const r = 0.6 + rnd() * 1.7;
        g.fillRect(i * t + rnd() * t, j * t + rnd() * t, r * (1 + rnd() * 2), r);
      }
      g.strokeStyle = 'rgba(58, 52, 30, 0.75)';
      g.lineWidth = 3;
      g.strokeRect(i * t + 6, j * t + 6, t - 12, t - 12);
      g.strokeStyle = 'rgb(222, 215, 186)';
      g.lineWidth = 9;
      g.strokeRect(i * t, j * t, t, t);
    }
  }
  speckle(g, S, S, rnd, 10);
  return c;
}

/** 0.4 m of patterned cement tile: four 20 cm tiles whose corners meet in a flower. */
export function flowerTile(): HTMLCanvasElement {
  const S = 512;
  const [c, g] = sheet(S);
  const rnd = random(5);
  const t = S / 2;
  const rings: [number, string][] = [[0.6, '#b98a4a'], [0.55, '#dccb9c'], [0.46, '#96593a'], [0.37, '#d2a858'], [0.2, '#96593a'], [0.1, '#e3d5ae']];
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      g.save();
      g.beginPath();
      g.rect(i * t, j * t, t, t);
      g.clip();
      g.translate(i * t, j * t);
      g.fillStyle = '#d8c08a';
      g.fillRect(0, 0, t, t);
      for (const [x, y] of [[0, 0], [t, 0], [0, t], [t, t]]) {
        for (const [r, col] of rings) {
          g.fillStyle = col;
          g.beginPath();
          g.arc(x, y, r * t, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = '#ead9ae';
        g.lineWidth = 5;
        for (let a = 0; a < 12; a++) {
          const q = (a / 12) * Math.PI * 2 + 0.13;
          g.beginPath();
          g.moveTo(x + Math.cos(q) * t * 0.21, y + Math.sin(q) * t * 0.21);
          g.lineTo(x + Math.cos(q) * t * 0.35, y + Math.sin(q) * t * 0.35);
          g.stroke();
        }
      }
      g.fillStyle = '#5d6b4a';
      g.beginPath();
      g.moveTo(t / 2, t * 0.36);
      g.lineTo(t * 0.64, t / 2);
      g.lineTo(t / 2, t * 0.64);
      g.lineTo(t * 0.36, t / 2);
      g.fill();
      g.restore();
      g.strokeStyle = 'rgba(60, 40, 22, 0.55)';
      g.lineWidth = 3;
      g.strokeRect(i * t, j * t, t, t);
    }
  }
  speckle(g, S, S, rnd, 14);
  return c;
}

/** Black cloth in a wooden rim, with the round shapes behind it just showing. */
function speakerCloth(): HTMLCanvasElement {
  const W = 232;
  const H = 400;
  const [c, g] = sheet(W, H);
  const rnd = random(3);
  g.fillStyle = '#3a2210';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#121113';
  g.fillRect(9, 9, W - 18, H - 18);
  for (const [y, r] of [[262, 82], [96, 36]]) {
    const s = g.createRadialGradient(W / 2, y, r * 0.2, W / 2, y, r);
    s.addColorStop(0, 'rgba(70, 68, 72, 0.5)');
    s.addColorStop(0.8, 'rgba(30, 29, 32, 0.6)');
    s.addColorStop(1, 'rgba(18, 17, 19, 0)');
    g.fillStyle = s;
    g.fillRect(9, 9, W - 18, H - 18);
  }
  g.fillStyle = '#b89a55';
  g.fillRect(W / 2 - 26, H - 34, 52, 9);
  speckle(g, W, H, rnd, 26);
  return c;
}

export const DRAWN: Record<string, () => HTMLCanvasElement> = { '@speaker': speakerCloth };

// The camcorder's own lettering, 5 x 7 dots per character, stored as columns.
export const FONT: Record<string, number[]> = {
  0: [62, 81, 73, 69, 62], 1: [0, 66, 127, 64, 0], 2: [114, 73, 73, 73, 70], 3: [33, 65, 73, 77, 51], 4: [24, 20, 18, 127, 16],
  5: [39, 69, 69, 69, 57], 6: [60, 74, 73, 73, 49], 7: [65, 33, 17, 9, 7], 8: [54, 73, 73, 73, 54], 9: [70, 73, 73, 41, 30],
  '.': [0, 0, 96, 96, 0], ':': [0, 0, 54, 54, 0],
  M: [127, 2, 28, 2, 127], e: [56, 84, 84, 84, 24], f: [8, 126, 9, 1, 2], h: [127, 8, 4, 4, 120], i: [0, 68, 125, 64, 0], m: [124, 4, 24, 4, 120],
  o: [56, 68, 68, 68, 56], r: [124, 8, 4, 4, 8], s: [72, 84, 84, 84, 32], t: [4, 63, 68, 64, 32], v: [28, 32, 64, 32, 28], y: [12, 80, 80, 80, 60],
};
/** Room for a title, the date and the time. */
export const STAMP = { width: 220, height: 64 };

export function drawStamp(g: Pen, lines: readonly string[]): void {
  g.clearRect(0, 0, STAMP.width, STAMP.height);
  lines.forEach((line, row) => {
    for (const [colour, shift] of [['rgba(0, 0, 0, 0.75)', 1], ['#f4f3ea', 0]] as const) {
      g.fillStyle = colour;
      [...line].forEach((ch, i) =>
        FONT[ch]?.forEach((bits, x) => {
          for (let y = 0; y < 7; y++) if (bits & (1 << y)) g.fillRect((i * 6 + x) * 2 + shift + 2, (row * 10 + y) * 2 + shift + 2, 2, 2);
        })
      );
    }
  });
}
